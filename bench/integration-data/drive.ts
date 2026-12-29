// drive.ts OUTDIR [FILTER] : runs every measurement job (perf gate cells, checker benches, the
// 356 collection programs, the demos) on the cluster minis, main vs opt/integration, one job per
// node at a time, both sides of a cell on the same node (nodejob.py). Each job's whole output goes
// to OUTDIR/raw/<job>.txt with its node. Skips nodes with other people's load.
import * as child from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { lib, lock, free } from "./slots.ts";

const G = "/private/tmp/bend-opt/doc-exp";
const R = "/Users/macolas/Software/bend-opt-results/consolidate/doc";
const S = "/Users/macolas/Software";
const [outdir, filter] = process.argv.slice(2);
const raw = path.join(outdir, "raw");
fs.mkdirSync(raw, { recursive: true });

function tgz(dir: string): Buffer {
  const t = child.spawnSync("tar", ["-czf", "-", "-C", dir, "."], { maxBuffer: 2 ** 31 });
  if (t.status !== 0) throw new Error("tar " + dir);
  return t.stdout;
}
// the exports are of pinned commits, so every round of this measurement has the same programs
const PIN: Record<string, string> = { "bend-benchmarks": "5cc91a3", "bend2-tar-demo": "d1fe1e3", "bend2-libs": "c3edbab",
  "bend-migrations": "427257a" };
function archive(repo: string, into: string): void {
  fs.mkdirSync(into, { recursive: true });
  const r = child.spawnSync("sh", ["-c", `git -C ${repo} archive ${PIN[path.basename(repo)] ?? "HEAD"} | tar -xf - -C ${into}`]);
  if (r.status !== 0) throw new Error("archive " + repo + ": " + r.stderr);
}
function bend2(side: string, into: string): void {
  fs.cpSync(path.join(G, side, "bend2"), path.join(into, side, "bend2"), { recursive: true,
    filter: (p) => fs.statSync(p).isDirectory() ? !/\/(docs|pack)$/.test(p) : /\.(ts|bend|c|js|m|h)$/.test(p) });
}

// Packs
const tmp = fs.mkdtempSync("/tmp/gains-pack-");
const base = path.join(tmp, "base");
bend2("main", base);
bend2("int", base);
fs.copyFileSync("/opt/homebrew/Cellar/hyperfine/1.20.0/bin/hyperfine", path.join(base, "hyperfine"));
fs.chmodSync(path.join(base, "hyperfine"), 0o755);
archive(path.join(S, "bend-benchmarks"), path.join(base, "benchmarks"));
fs.cpSync(path.join(G, "int", "bench", "runtime"), path.join(base, "runtime"), { recursive: true });
fs.copyFileSync(path.join(R, "tools", "nodejob.py"), path.join(base, "nodejob.py"));
const BASE = tgz(base);
const SUM = crypto.createHash("sha1").update(BASE).digest("hex").slice(0, 12);
console.error("base pack " + (BASE.length >> 20) + " MB " + SUM);

const lazy = new Map<string, Buffer>();
function pack(name: string): Buffer {
  const got = lazy.get(name);
  if (got) return got;
  const d = path.join(tmp, name);
  if (name.startsWith("chk-")) {
    fs.cpSync(path.join(G, "int", "bench", "checker", name.slice(4)), path.join(d, name.slice(4)), { recursive: true });
  } else if (name === "tar") {
    archive(path.join(S, "bend2-tar-demo"), path.join(d, "d", "bend2-tar-demo"));
    archive(path.join(S, "bend2-libs"), path.join(d, "d", "bend2-libs"));
    fs.cpSync(path.join(S, "bend2-tar-demo", "bench", "corpus", "silesia"), path.join(d, "corpus"), { recursive: true });
  } else if (name === "tarnew") {
    // the tar tool and libraries as they are now (origin/main), beside the pinned ones (2026-12-26)
    for (const [r, c] of [["bend2-tar-demo", "704f489"], ["bend2-libs", "45d040b"]]) {
      fs.mkdirSync(path.join(d, "d", r), { recursive: true });
      const q = child.spawnSync("sh", ["-c", `git -C ${path.join(S, r)} archive ${c} | tar -xf - -C ${path.join(d, "d", r)}`]);
      if (q.status !== 0) throw new Error("archive " + r + ": " + q.stderr);
    }
    fs.cpSync(path.join(S, "bend2-tar-demo", "bench", "corpus", "silesia"), path.join(d, "corpus"), { recursive: true });
  } else if (name === "card") {
    archive(path.join(S, "bend-migrations"), path.join(d, "mig-main"));
    archive(path.join(S, "bend-migrations"), path.join(d, "mig-int"));
    for (const ds of ["b40k", "b250k"]) {
      fs.cpSync(path.join(S, "bend-migrations", "build", "data-bench", ds), path.join(d, "data", ds), { recursive: true });
    }
  } else if (name === "svg") {
    archive(path.join(S, "bend2-svg-demo"), path.join(d, "svg"));
    fs.cpSync(path.join(process.env.HOME!, ".bend", "lib"), path.join(d, "lib"), { recursive: true });
  }
  const b = tgz(d);
  fs.rmSync(d, { recursive: true, force: true });
  lazy.set(name, b);
  console.error("pack " + name + " " + (b.length >> 20) + " MB");
  return b;
}

// Jobs
type J = { id: string; args: string; pack?: string };
const jobs: J[] = [];
for (const t of ["create1", "create10", "list1", "list10", "extract1", "extract10"]) jobs.push({ id: "tar-" + t, args: "tar " + t, pack: "tar" });
for (const t of ["create1", "create10", "list1", "extract1"]) jobs.push({ id: "tarnew-" + t, args: "tar " + t, pack: "tarnew" });
jobs.push({ id: "tarnew-compile", args: "tar-compile", pack: "tarnew" });
jobs.push({ id: "card-b250k", args: "card b250k", pack: "card" }, { id: "card-b40k", args: "card b40k", pack: "card" });
jobs.push({ id: "tar-compile", args: "tar-compile", pack: "tar" }, { id: "card-compile", args: "card-compile", pack: "card" });
for (const b of fs.readdirSync(path.join(G, "int", "bench", "checker")).filter((f) => !f.startsWith("_")).sort()) {
  jobs.push({ id: "chk-" + b, args: "chk " + b, pack: "chk-" + b });
}
for (const b of fs.readdirSync(path.join(G, "int", "bench", "runtime")).filter((f) => !f.startsWith("_")).sort()) {
  for (const m of [0, 1, 2]) jobs.push({ id: "gate-" + b + "-" + m, args: "gate " + b + " " + m });
}
const progs = fs.readFileSync(path.join(R, "progs.txt"), "utf8").split("\n").filter((l) => l.endsWith(".bend"));
const par = (p: string): boolean => p.startsWith("parallel-ml/") || /^osprey\/[^/]+\/bend-par\//.test(p) || /^calx\/par/.test(p);
const progJobs = progs.map((p) => ({ id: "prog-" + p.replace(/\//g, "__").replace(/\.bend$/, ""), args: "prog " + p + " " + (par(p) ? "1,10" : "1") }));
jobs.push(...progJobs.filter((j) => j.args.endsWith("1,10")), ...progJobs.filter((j) => !j.args.endsWith("1,10")));
let todo = jobs.filter((j) => (filter === undefined || new RegExp(filter).test(j.id)) && !fs.existsSync(path.join(raw, j.id + ".txt")));
console.error(todo.length + " jobs");

// Nodes: skip those with another user's load (a process over 50% CPU, or load1 over 2)
const all = lock(Number(process.env.WANT ?? "2"), Number(process.env.LEAVE ?? "1"));
const skip = new Set((process.env.SKIP ?? "").split(",").filter((x) => x !== ""));
const nodes: number[] = [];
const probes: string[] = [];
await Promise.all(all.map(async (n) => {
  const g = await lib.ssh(n, "sysctl -n vm.loadavg; ps -Ao pcpu,comm -r | sed -n 2p; ioreg -r -d 1 -c AGXAccelerator | grep -oE '\"(Device Utilization %|In use system memory)\"=[0-9]+' | tr '\\n' ' '", undefined, 40_000);
  const [la, top, gp] = g.out.trim().split("\n");
  const l1 = Number((la ?? "").replace(/[{}]/g, "").trim().split(/\s+/)[0]);
  const cpu = Number((top ?? "").trim().split(/\s+/)[0]);
  const gu = Number(/Utilization %"=(\d+)/.exec(gp ?? "")?.[1] ?? 0), gm = Number(/system memory"=(\d+)/.exec(gp ?? "")?.[1] ?? 0);
  const ok = g.code === 0 && gu < 60 && gm < 2e9 && l1 < 2 && cpu < 50 && !skip.has(lib.node_name(n));
  probes.push(lib.node_name(n) + " " + (ok ? "use" : "skip") + " " + (la ?? "") + " gpu " + gu + "% " + (gm / 1e9).toFixed(1) + " GB | " + (top ?? g.err.trim().split("\n").pop()));
  if (ok) nodes.push(n);
}));
fs.appendFileSync(path.join(outdir, "nodes.txt"), new Date().toISOString() + "\n" + probes.sort().join("\n") + "\n");
nodes.sort((a, b) => a - b);
console.error(nodes.length + " nodes used of " + all.length);

const has = new Set<number>();
const used = new Set<number>();
let done = 0;
const t0 = Date.now();
async function job(j: J, node: number): Promise<void> {
  used.add(node);
  const B = "$HOME/bend-doc/base-" + SUM;
  const script = `${lib.BUN_OK} B=${B}; [ -f $B/ok ] || { echo @@NEEDBASE; exit 0; }; W=$HOME/bend-doc/w-${j.id};`
    + ` rm -rf $W; mkdir -p $W; cd $W; ${j.pack ? "tar -xzf - || exit 3;" : ""} B=$B /usr/bin/python3 -I $B/nodejob.py ${j.args} 2>&1;`
    + ` cd; rm -rf $W`;
  for (let tries = 0; ; tries++) {
    const got = await lib.ssh(node, script, j.pack ? pack(j.pack) : undefined, 90 * 60 * 1000);
    if (got.out.includes("@@NEEDBASE") && tries < 2) {
      const s = await lib.ssh(node, `rm -rf $HOME/bend-doc/base-*; mkdir -p ${B} && tar -xzf - -C ${B} && touch ${B}/ok && echo OK`, BASE, 10 * 60 * 1000);
      if (!s.out.includes("OK")) throw new Error("node", { cause: s.err });
      has.add(node);
      continue;
    }
    if (!got.out.includes("@@")) throw new Error("node", { cause: got.err });
    fs.writeFileSync(path.join(raw, j.id + ".txt"), "@@NODE " + lib.node_name(node) + " " + new Date().toISOString() + " code " + got.code + "\n" + got.out
      + (got.err.trim() ? "\n@@STDERR " + got.err.slice(-2000) : ""));
    done++;
    const bad = got.out.includes("@@DONE") && !/@@F |"ok": false|"identical": false|"error"/.test(got.out) ? "" : "  <-- CHECK";
    console.log(`${done}/${todo.length} ${((Date.now() - t0) / 60000).toFixed(1)}m ${lib.node_name(node)} ${j.id}${bad}`);
    return;
  }
}
try {
  await lib.node_pool(nodes, todo.map((j) => (node: number) => job(j, node)));
} finally {
  fs.appendFileSync(path.join(outdir, "used-nodes.txt"), [...used].sort((a, b) => a - b).map(lib.node_name).join("\n") + "\n");
  fs.rmSync(tmp, { recursive: true, force: true });
  free();
}
console.log("ALL-DONE");
process.exit(0);
