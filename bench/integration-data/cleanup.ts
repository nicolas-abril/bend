// cleanup.ts USED-NODES-FILES... : on every node named in the files (the nodes the runs used; a short
// ssh each, no slot taken), kills this work's leftover processes and removes
// its folder ($HOME/remeasure2), then counts what is left (processes and folder).
import * as fs from "node:fs";
import { lib } from "./slots.ts";
const nodes = [...new Set(process.argv.slice(2).flatMap((f) => fs.readFileSync(f, "utf8").split("\n"))
  .filter((l) => l.startsWith("cluster-")).map((l) => parseInt(l.slice(8), 16)))];
const out: string[] = [];
// the pattern is split so this script's own command line does not match it
const script = `p="$HOME/remeas"ure2; pkill -9 -f "$p/" 2>/dev/null; sleep 1; rm -rf "$p";`
  + ` echo left=$(pgrep -f "$p/" | wc -l | tr -d ' ') dir=$([ -e "$p" ] && echo yes || echo no) hf=$(pgrep -x hyperfine | wc -l | tr -d ' ')`;
await Promise.all(nodes.map(async (n) => {
  const g = await lib.ssh(n, script, undefined, 60_000);
  out.push(lib.node_name(n) + " " + g.code + " " + (g.out.trim() || g.err.trim().split("\n").pop()));
}));
console.log(out.sort().join("\n"));
process.exit(0);
