# compact.py OUT IN.jsonl.. : the lines of cl.ts's jobs in short form, one JSON a line. Times in ms, memory in MB.
#   {"k":"pos","src","th","node","main":[..],"int":[..],"mb":[main,int]}   run.py: wall time at each of 16 code positions, median peak memory
#   {"k":"chk","src","node","main":[..],"int":[..]}        chk.py: wall time of each run
#   {"k":"gpu","src","node","main":[..],"int":[..]}        gpu.py: wall time of each run
#   {"k":"emit"|"clang","src","node","ms":{commit:median},"mb":{commit:peak}}   emit.py, cct.py
import json, sys
from statistics import median
ID = {"main": "6dda2093", "@c": "ccec2c29", "@h": "5e9802d2", "@n": "3db49ed4"}
ms = lambda v: [round(x[0] * 1e3, 3) for x in v]
with open(sys.argv[1], "w") as out:
    say = lambda **k: out.write(json.dumps(k, separators=(",", ":")) + "\n")
    for f in sys.argv[2:]:
        for l in open(f):
            x = json.loads(l); t, _, b = x["line"].partition(" "); n = x["node"].replace("cluster-", "")
            if t not in ("@@R", "@@K", "@@G", "@@E", "@@T"): continue
            j = json.loads(b); r = j["res"]; src = (j.get("src") or j.get("f")).replace("benchmarks/", "")
            if t == "@@R":
                assert not j["wrong"], (src, j["wrong"])
                say(k="pos", src=src, th=j["th"], node=n, main=ms(r["main"]["p"]), int=ms(r["@n"]["p"]), mb=[round(median(v[3] for v in r[s]["e"] + r[s]["p"]) / 2**20, 2) for s in ("main", "@n")])
            elif t in ("@@K", "@@G"):
                assert len({str(o) for o in j["outs"].values()}) == 1, (src, j["outs"])
                say(k="chk" if t == "@@K" else "gpu", src=src, node=n, main=ms(r["main"]), int=ms(r["@n"]))
            elif t == "@@E":
                assert all(v["rc"] == 0 for v in r.values()), src
                say(k="emit", src=src, node=n, ms={ID[s]: round(median(v["ms"]), 1) for s, v in r.items()}, mb={ID[s]: v["rss"] for s, v in r.items()})
            else:
                say(k="clang", src=src, node=n, ms={ID[s]: round(1e3 * median(a for a, _ in v), 1) for s, v in r.items()}, mb={ID[s]: max(a for _, a in v) for s, v in r.items()})
