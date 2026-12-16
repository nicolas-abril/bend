#!/usr/bin/env python3
# cmpsum.py FILE.jsonl [METRIC]: per spec, each side against the first: the median over positions of
# (least of the position's runs, side / first side), its range, and instructions.
import json, sys
from statistics import median
M = sys.argv[2] if len(sys.argv) > 2 else "cycles"
for l in open(sys.argv[1]):
    r = json.loads(l); sp = r["spec"]; a = sp["sides"][0]; A = r["res"][a]
    same = len({json.dumps(o) for o in r["outs"].values()}) == 1
    print("%s %s kind=%s t=%s load %s outputs %s" % (sp["id"], r["node"], sp["kind"], sp.get("threads", 1), r["load"].split()[1], "same" if same else r["outs"]))
    for s in sp["sides"]:
        R = r["res"][s]
        if not R: print("   %s no data" % s); continue
        agg = min if len(R) > 1 else median
        q = {m: sorted(agg(R[k][m]) / agg(A[k][m]) for k in R) for m in (M, "wall", "instr")}
        print("   %-9s %s med %.4f (%.3f..%.3f)  wall med %.4f  instr %.4f  [%.4f s]" % (s, M, median(q[M]), q[M][0], q[M][-1], median(q["wall"]), median(q["instr"]), median(agg(R[k]["wall"]) for k in R)))
