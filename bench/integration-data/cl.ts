// cl.ts OUT PACKDIR JOBS.json : each job {id, cmd} runs on one node (one at a time per node) with PACKDIR unpacked
// at $P and an empty cwd. Lines starting "@@" go to OUT as {id,node,line}; a job already ended in OUT is skipped. WANT slots, LEAVE free.
import * as child from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import { lib, lock, free } from "./slots.ts";
import { ours } from "/Users/macolas/Software/bend-opt-results/consolidate/streq/tools/ours.ts";
const [out, dir, jf] = process.argv.slice(2);
type J = { id: string; cmd: string };
let jobs = JSON.parse(fs.readFileSync(jf, "utf8")) as J[];
if (fs.existsSync(out)) {
  const done = new Set<string>();
  for (const l of fs.readFileSync(out, "utf8").split("\n")) if (l) { const x = JSON.parse(l); if (x.line === "@@END 0") done.add(x.id); }
  jobs = jobs.filter((j) => !done.has(j.id));
}
const tgz = child.spawnSync("tar", ["-cJhf", "-", "--options", "xz:compression-level=3", "-C", dir, "."], { maxBuffer: 2 ** 31 }).stdout;
const sum = crypto.createHash("sha1").update(tgz).digest("hex").slice(0, 12);
for (let i = 0; i < 360 && [0, 1, 2, 3].filter((n) => !fs.existsSync(`/tmp/bend-cluster-slots/slot${n}`)).length <= Number(process.env.LEAVE ?? "1") - (i > 90 ? 1 : 0); i++) await new Promise((r) => setTimeout(r, 5_000));
const all = lock(Number(process.env.WANT ?? "2"), Number(process.env.LEAVE ?? "1"));
const nodes: number[] = [];
for (let t = 0; t < 8; t++) { // the last tenant's load takes a minute to fade
  nodes.length = 0;
  await Promise.all(all.map(async (n) => {
    const g = await lib.ssh(n, "sysctl -n vm.loadavg; ps -Ao pcpu,comm -r | sed -n 2p", undefined, 40_000);
    const [la, top] = g.out.trim().split("\n");
    if (g.code === 0 && Number((la ?? "").split(/\s+/)[1]) < 2.5 && Number((top ?? "").trim().split(/\s+/)[0]) < 60) nodes.push(n);
  }));
  if (nodes.length >= 0.6 * all.length) break;
  await new Promise((r) => setTimeout(r, 20_000));
}
console.error(`${nodes.length} nodes of ${all.length}, ${jobs.length} jobs, pack ${tgz.length >> 20} MB ${sum}`);
const used = new Set<number>(), has = new Set<number>();
const t0 = Date.now(); let done = 0;
const R = "$HOME/bend-doc", P = `${R}/p-${sum}`;
try {
  await lib.node_pool(nodes.sort((a, b) => a - b), jobs.map((j) => async (node: number) => {
    const W = `${R}/w-${process.pid}-${j.id.replace(/[^A-Za-z0-9_.-]/g, "_")}`;
    used.add(node);
    if (!has.has(node)) {
      const s = await lib.ssh(node, `test -x ${lib.BUN} || exit 97; rm -rf ${R}; mkdir -p ${P} && tar -xJf - -C ${P} && echo OK`, tgz, 600_000);
      if (!s.out.includes("OK")) throw new Error("node", { cause: s.err });
      has.add(node);
    }
    const g = await lib.ssh(node, `test -x ${lib.BUN} || exit 97; export P=${P}; mkdir -p ${W}; cd ${W}; ${j.cmd} 2>&1; echo "@@END $?"; cd; rm -rf ${W}`, undefined, 90 * 60 * 1000);
    if (!g.out.includes("@@")) throw new Error("node", { cause: g.err });
    let buf = "";
    for (const l of g.out.split("\n")) if (l.startsWith("@@")) buf += JSON.stringify({ id: j.id, node: lib.node_name(node), line: l }) + "\n";
    fs.appendFileSync(out, buf);
    done++;
    console.log(`${done}/${jobs.length} ${((Date.now() - t0) / 1000).toFixed(0)}s ${lib.node_name(node)} ${j.id}` + (g.out.includes("@@END 0") ? "" : " FAIL " + (g.out + g.err).slice(-600)));
  }));
} finally {
  await Promise.all([...used].map((n) => lib.ssh(n, ours("bend-doc"), undefined, 60_000).then((r) => { const o = r.out.trim(); if (o) console.log(lib.node_name(n), o); })));
  fs.appendFileSync(new URL("../used-nodes.txt", import.meta.url).pathname, [...used].map(lib.node_name).join("\n") + "\n");
  free();
}
console.log("ALL-DONE"); process.exit(0);
