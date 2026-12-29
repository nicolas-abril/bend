// cleanup.ts USED-NODES-FILES... : on every node named in the files, ends what is ours in $HOME/bend-doc (never a GPU
// program: "GPU LEFT") and removes the folder, then counts what is left and reads the GPU's load and memory.
import * as fs from "node:fs";
import { lib } from "./slots.ts";
import { ours } from "/Users/macolas/Software/bend-opt-results/consolidate/streq/tools/ours.ts";
const nodes = [...new Set(process.argv.slice(2).flatMap((f) => fs.readFileSync(f, "utf8").split("\n"))
  .filter((l) => l.startsWith("cluster-")).map((l) => parseInt(l.slice(8), 16)))];
const out: string[] = [];
const script = `${ours("bend-doc")}; echo left=$(ps -axo command= | grep "bend-do[c]/" | wc -l | tr -d ' ') dir=$([ -e "$HOME/bend-doc" ] && echo yes || echo no) hf=$(pgrep -x hyperfine | wc -l | tr -d ' ') $(ioreg -r -d 1 -c AGXAccelerator | grep -oE '"(Device Utilization %|In use system memory)"=[0-9]+' | tr '\\n' ' ')`;
let i = 0;
await Promise.all(Array.from({ length: 16 }, async () => { while (i < nodes.length) { const n = nodes[i++]!;
  const g = await lib.ssh(n, script, undefined, 60_000);
  out.push(lib.node_name(n) + " " + g.code + " " + (g.out.trim() || g.err.trim().split("\n").pop()));
}}));
console.log(out.sort().join("\n"));
process.exit(0);
