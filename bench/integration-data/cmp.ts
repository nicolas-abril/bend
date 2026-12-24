// cmp.ts OUT.jsonl SPECS.json : runs nodecmp.py specs on cluster nodes, one per node. A side is a
// commit (7+ hex digits) of the fork; its bend2/ is exported and packed.
import * as child from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { lib, lock, free } from "./slots.ts";
const G = "/private/tmp/bend-opt/rem2/int", S = "/Users/macolas/Software";
const [out, specf] = process.argv.slice(2);
type Spec = { id: string; sides: string[] };
const specs = JSON.parse(fs.readFileSync(specf, "utf8")) as Spec[];
const tmp = fs.mkdtempSync("/tmp/remeasure2-cmp-");
const sh = (c: string) => { const r = child.spawnSync("sh", ["-c", c]); if (r.status !== 0) throw new Error(c + r.stderr); };
for (const s of new Set(specs.flatMap((x) => x.sides))) sh(`mkdir -p ${tmp}/${s} && git -C ${G} archive ${s} bend2 | tar -xf - -C ${tmp}/${s} && rm -rf ${tmp}/${s}/bend2/docs ${tmp}/${s}/bend2/pack`);
sh(`mkdir -p ${tmp}/benchmarks && git -C ${S}/bend-benchmarks archive 5cc91a3 | tar -xf - -C ${tmp}/benchmarks`);
sh(`mkdir -p ${tmp}/d/bend2-tar-demo ${tmp}/d/bend2-libs && git -C ${S}/bend2-tar-demo archive d1fe1e3 | tar -xf - -C ${tmp}/d/bend2-tar-demo && git -C ${S}/bend2-libs archive c3edbab | tar -xf - -C ${tmp}/d/bend2-libs`);
sh(`mkdir -p ${tmp}/mig && git -C ${S}/bend-migrations archive 427257a | tar -xf - -C ${tmp}/mig`);
sh(`cp -R ${G}/bench/runtime ${tmp}/runtime; cp -R ${G}/bench/checker ${tmp}/checker; cp nodecmp.py ${tmp}/`);
const tgz = child.spawnSync("tar", ["-czf", "-", "-C", tmp, "."], { maxBuffer: 2 ** 31 }).stdout;
fs.rmSync(tmp, { recursive: true, force: true });
const id = crypto.createHash("sha1").update(tgz).digest("hex").slice(0, 10);
const all = lock(Number(process.env.WANT ?? "1"), Number(process.env.LEAVE ?? "1"));
const nodes: number[] = [];
await Promise.all(all.map(async (n) => {
  const g = await lib.ssh(n, "sysctl -n vm.loadavg; ps -Ao pcpu,comm -r | sed -n 2p", undefined, 40_000);
  const [la, top] = g.out.trim().split("\n");
  if (g.code === 0 && Number((la ?? "").split(/\s+/)[1]) < 2 && Number((top ?? "").trim().split(/\s+/)[0]) < 50) nodes.push(n);
}));
console.error(nodes.length + " nodes, " + specs.length + " specs, pack " + (tgz.length >> 20) + " MB");
const used = new Set<string>();
try {
  await lib.node_pool(nodes.sort((a, b) => a - b), specs.map((s) => async (node: number) => {
    const W = `$HOME/remeasure2/c-${id}-${s.id}`;
    const g = await lib.ssh(node, `${lib.BUN_OK} rm -rf ${W}; mkdir -p ${W}/b ${W}/w; tar -xzf - -C ${W}/b || exit 3; cd ${W}/w; B=${W}/b /usr/bin/python3 -I ../b/nodecmp.py '${JSON.stringify(s)}' 2>&1; cd; rm -rf ${W}`, tgz, 100 * 60 * 1000);
    if (!g.out.includes("@@") && !g.out.includes("Traceback")) throw new Error("node", { cause: g.err });
    used.add(lib.node_name(node));
    const l = g.out.split("\n").find((x) => x.startsWith("@@S "));
    if (l) fs.appendFileSync(out, JSON.stringify({ node: lib.node_name(node), ...JSON.parse(l.slice(4)) }) + "\n");
    console.log(lib.node_name(node) + " " + s.id + (l && !g.out.includes("@@F") ? "" : "  FAIL " + g.out.slice(-400)));
  }));
} finally { fs.appendFileSync(path.join(path.dirname(out), "cmp-used-nodes.txt"), [...used].join("\n") + "\n"); free(); }
console.log("ALL-DONE"); process.exit(0);
