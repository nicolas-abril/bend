// Holds up to WANT free cluster slots (48 minis each) in this process, keeps
// their locks fresh (the lock goes stale after 20 minutes), and frees them on
// exit. Uses the gate library's ssh; a node's first session opens its mux.
import * as fs from "node:fs";
import * as path from "node:path";
import * as lib from "/private/tmp/bend-opt/doc-exp/int/gates/_lib.ts";

export { lib };

const DIR = "/tmp/bend-cluster-slots";
const STALE = 20 * 60 * 1000;
const held: string[] = [];
// SLOTS: which slots this run may take (GPU programs: 0,3 only). Left out: 26 and 168 (no bun), 8, 16, 156 (no answer)
// and every node of STUCK-GPU-NODES.txt.
const MAY = new Set((process.env.SLOTS ?? "0,3").split(",").map(Number));
const OUT = new Set([26, 168, 8, 16, 156, 78, ...fs.readFileSync("/Users/macolas/Software/bend-opt-results/consolidate/STUCK-GPU-NODES.txt", "utf8").split("\n").map((l) => parseInt(l)).filter((n) => n > 0)]);

function take(slot: number): boolean {
  if (!MAY.has(slot)) return false;
  const dir = path.join(DIR, "slot" + String(slot));
  const file = path.join(dir, "lock.json");
  try {
    const lock = JSON.parse(fs.readFileSync(file, "utf8")) as { pid: number; time: number };
    let dead = Date.now() - lock.time > STALE;
    try { process.kill(lock.pid, 0); } catch { dead = true; }
    if (dead) fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
  try {
    fs.mkdirSync(dir);
    fs.writeFileSync(file, JSON.stringify({ pid: process.pid, time: Date.now() }));
    held.push(dir);
    return true;
  } catch {
    return false;
  }
}

export function free(): void {
  for (const d of held.splice(0)) fs.rmSync(d, { recursive: true, force: true });
}

// Answers the nodes of the slots taken (at most want, leaving `leave` free).
export function lock(want: number, leave = 1): number[] {
  fs.mkdirSync(DIR, { recursive: true });
  const nodes: number[] = [];
  let free_slots = 0;
  for (let s = 0; s < 4; s++) {
    const dir = path.join(DIR, "slot" + String(s));
    if (!fs.existsSync(dir)) free_slots++;
  }
  const can = Math.min(want, Math.max(1, free_slots - leave));
  for (let s = 0; s < 4 && held.length < can; s++) {
    if (take(s)) {
      const first = 2 + 48 * s;
      for (let i = 0; i < 48; i++) nodes.push(first + i);
    }
  }
  if (held.length === 0) {
    console.error("no free slot");
    process.exit(2);
  }
  nodes.splice(0, nodes.length, ...nodes.filter((n) => !OUT.has(n)));
  const t = setInterval(() => {
    for (const d of held) {
      try { fs.writeFileSync(path.join(d, "lock.json"), JSON.stringify({ pid: process.pid, time: Date.now() })); } catch {}
    }
  }, 60_000);
  t.unref();
  process.on("exit", free);
  process.on("SIGINT", () => { free(); process.exit(130); });
  process.on("SIGTERM", () => { free(); process.exit(143); });
  console.error("slots " + held.map((d) => path.basename(d)).join(",") + ": " + nodes.length + " nodes");
  return nodes;
}
