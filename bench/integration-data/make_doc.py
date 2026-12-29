#!/usr/bin/env python3
# make_doc.py ANALYSIS_DIR SWEEPS.jsonl PROSE.md CHANGES.md OUT : INTEGRATION.md. Every table and every {slot} of PROSE.md is
# computed here from cells.json and tables.md (analyze.py) and sweeps.jsonl (compact.py); the prose holds no measured table.
import json, math, os, re, sys
from collections import defaultdict
from statistics import median, pstdev
an, sweeps, prose, changes, out = sys.argv[1:6]
C = json.load(open(os.path.join(an, "cells.json")))
T = open(os.path.join(an, "tables.md")).read().replace("**", "").replace(" ‡ |", " † |")
secs = {}
for part in T.split("\n### "):
    title, _, body = part.lstrip("# ").partition("\n")
    secs[title.strip()] = body.strip("\n")
S = defaultdict(list)
for l in open(sweeps):
    x = json.loads(l)
    S[x["k"]].append(x)
geo = lambda xs: (lambda v: math.exp(sum(map(math.log, v)) / len(v)))(list(xs))
f2 = lambda x: "%.2f" % x
f3 = lambda x: "%.3f" % x


def r(job, cell, key="median"):
    c = C[job]["cells"][cell]
    return c["int"][key] / c["main"][key]


V = {}
# Averages per suite
rows = [[x.strip() for x in l.strip("|").split("|")] for l in secs["Collection: per suite"].splitlines() if l.startswith("|")][2:]
V["suite"] = "\n".join(["| suite | programs | † | run, 1 thread | run, 10 threads (ports) | emit + clang | emit | clang | memory, run | memory, emit | memory, clang |",
                        "| --- |" + " ---: |" * 10] + ["| " + " | ".join([x[0], x[1], x[2], x[3], x[6], x[8], x[9], x[10], x[11], x[12], x[13]]) + " |" for x in rows])
al = next(x for x in rows if x[0] == "all")
V["ports"] = str(sum(1 for j, d in C.items() if j.startswith("prog-") and "main" in d["cells"].get("run10", {})) - 2)
none = lambda n: "none" if n == "0" else n
(V["w1"], a), (V["w10"], b) = al[4].split(" / "), al[7].split(" / ")
V["l1"], V["l10"] = none(a), none(b)
V.update(n=al[1], napart=al[2], nmain=str(int(al[1]) - int(al[2])), run1=f2(float(al[3])), run10=f2(float(al[6])), comp=f2(float(al[8])),
         emit=f2(float(al[9])), clang=f2(float(al[10])), rrss=f2(float(al[11])), erss=f2(float(al[12])), crss=f2(float(al[13])))

# Perf gate
g = [x.strip() for x in secs["Perf gate: time"].splitlines()[-1].strip("|").split("|")]
gm = [x.strip() for x in next(l for l in secs["Perf gate: peak RSS (median of the runs) and outputs"].splitlines() if l.startswith("| geomean")).strip("|").split("|")]
V["gate"] = " / ".join(f2(float(g[i])) for i in (6, 9, 12))
V["gatemem"] = " / ".join(f2(float(gm[i])) for i in (3, 6, 9))
V["gatetime"], V["gaterss"] = secs["Perf gate: time"], secs["Perf gate: peak RSS (median of the runs) and outputs"]

# Checker benches
CK = defaultdict(list)
for x in S["chk"]:
    CK[x["src"].split("/")[1]].append((x["node"], x["main"], x["int"]))
sd = lambda x: "%.0f ms ± %.1f ms" % (median(x), pstdev(x))
CR = {b: geo(median(y) / median(x) for _, x, y in v) for b, v in CK.items()}
V["chk"] = f2(geo(CR.values()))
V["chkslow"] = " and ".join("%s %.2f" % (b, x) for b, x in sorted(CR.items(), key=lambda x: -x[1]) if x > 1.01)
V["chkrange"] = "%.2f to %.2f" % (min(CR.values()), max(CR.values()))
t = ["| bench | main | int | × | runs, main / int | nodes |", "|---|---:|---:|---:|---:|---|"]
t += ["| %s | %s | %s | %.3f | %d / %d | %s |" % (b, sd([z for _, x, _ in v for z in x]), sd([z for _, _, y in v for z in y]), CR[b],
      sum(len(x) for _, x, _ in v), sum(len(y) for _, _, y in v), ", ".join(sorted(n for n, _, _ in v))) for b, v in sorted(CK.items())]
V["chktable"] = "\n".join(t + ["| geomean | | | %.3f | | |" % geo(CR.values())])

# Demos
tars = [j for j in C if re.match(r"tar-(create|list|extract)", j)]
tarn = [j for j in C if re.match(r"tarnew-(create|list|extract)", j)]
comp = lambda j: sum(C[j]["cells"][k]["int"]["median"] for k in ("emit", "cc")) / sum(C[j]["cells"][k]["main"]["median"] for k in ("emit", "cc"))
size = lambda j: (lambda s: s["int"] / s["main"])({i["side"]: i["bsize"] for i in C[j]["info"] if "bsize" in i})


def steps(ds):
    s = C["card-" + ds]["cells"][ds + "-steps"]["steps"]
    return geo(median(s["int"][k]) / median(s["main"][k]) for k in s["main"])


V["tar"] = f2(geo(r(j, j[4:]) for j in tars))
V["tarnew"] = f2(geo(r(j, j[7:]) for j in tarn))
V["card"] = f2(geo([r("card-b40k", "b40k"), r("card-b250k", "b250k")]))
row = lambda name, run, rss, j: "| %s | %s | %s | %s | %s | %s | %s | %s |" % (name, run, rss, f2(comp(j)), f2(r(j, "emit")), f2(r(j, "cc")), f2(r(j, "emit", "rss")), f2(size(j)))
V["demo"] = "\n".join(["| demo | run time | peak memory | emit + clang | emit | clang | memory, emit | binary |", "|---|---:|---:|---:|---:|---:|---:|---:|",
    row("tar `d1fe1e3d`: create, list, extract at 1 and 10 threads", V["tar"], f2(geo(r(j, j[4:], "rss") for j in tars)), "tar-compile"),
    row("tar `704f489a`: create at 1 and 10 threads, list, extract", V["tarnew"], f2(geo(r(j, j[7:], "rss") for j in tarn)), "tarnew-compile"),
    row("CardDemo chain, b40k / b250k", f2(r("card-b40k", "b40k")) + " / " + f2(r("card-b250k", "b250k")), f2(geo([r("card-b40k", "b40k", "rss"), r("card-b250k", "b250k", "rss")])), "card-compile"),
    "| CardDemo's Bend steps alone, b40k / b250k | %s / %s | | | | | | |" % (f2(steps("b40k")), f2(steps("b250k")))])
V["democells"] = secs["Demos"].replace("| tarnew |", "| tar `704f489a` |")

# Compile time of the collection
P = [j for j in C if j.startswith("prog-")]
short = lambda j: j[5:].replace("__main", "").replace("__", "/")
for k in ("emit", "cc"):
    t = {j: (C[j]["cells"][k]["main"]["median"], C[j]["cells"][k]["int"]["median"]) for j in P}
    V[k + "tot"] = "%.0f s against main's %.0f" % (sum(b for _, b in t.values()), sum(a for a, _ in t.values()))
    V[k + "top"] = ", ".join("%s %.2f (%s to %s)" % (short(j), t[j][1] / t[j][0], *("%.2f s" % x for x in t[j])) for j in sorted(t, key=lambda j: -t[j][1] / t[j][0])[:3])
    small = [t[j] for j in P if t[j][0] < 0.15]
    V[k + "small"] = "The %d programs under 0.15 s on main average %.2f, median %.0f ms against %.0f" % (len(small), geo(b / a for a, b in small), 1e3 * median(b for _, b in small), 1e3 * median(a for a, _ in small))
m = {j: (C[j]["cells"]["emit"]["main"]["rss"] / 2**20, C[j]["cells"]["emit"]["int"]["rss"] / 2**20) for j in P}
V["emitmem"] = ", ".join("%s %.0f MB (main %.0f)" % (short(j), m[j][1], m[j][0]) for j in sorted(m, key=lambda j: -m[j][1])[:3])
V["emitmemtop"] = ", ".join("%s %.2f (%.0f to %.0f MB)" % (short(j), m[j][1] / m[j][0], *m[j]) for j in sorted(m, key=lambda j: -m[j][1] / m[j][0])[:3])

# Per program, and the small String programs
V["progs"] = secs["Collection: per program"].strip("\n")
pos = defaultdict(list)  # (program, threads) -> [(node, ratio of the medians over the 16 positions, ms on main)]
for x in S["pos"]:
    pos[(x["src"], x["th"])].append((x["node"], median(x["int"]) / median(x["main"]), median(x["main"])))
sh = {k[0][7:-5]: v for k, v in pos.items() if k[0].startswith("shapes/")}
W = {s: geo(x[1] for x in v) for s, v in sh.items()}
V["nshape"], V["shapegeo"] = str(len(W)), f2(geo(W.values())) if W else "-"
V["shapeover"] = str(sum(w > 1.05 for w in W.values()))
V["shapeunder"] = str(sum(w < 0.95 for w in W.values()))
over = sorted((s for s in W if W[s] > 1.05), key=lambda s: -W[s])
V["shapetable"] = "\n".join(["| program | × main | by node | time on main |", "|---|---:|---|---:|"] + ["| %s | %.2f | %s | %.0f ms |" % (
    s, W[s], ", ".join("%.2f" % x[1] for x in sh[s]), sh[s][0][2]) for s in over])

fresh1 = [W[s] for s in over if s.startswith("one-") and s.endswith("-fresh")]
V["shape1"] = "%.2f to %.2f" % (min(fresh1), max(fresh1))
V["n1"] = str(len(fresh1))
V["shapelt"] = "%.2f to %.2f" % (min(W[s] for s in ("built-lt", "front-lt", "lit-lt", "longlit-lt")), max(W[s] for s in ("built-lt", "front-lt", "lit-lt", "longlit-lt")))
has = [W[s] for s in over if s.endswith("-has")]
V["shapehas"], V["nhas"] = "%.2f to %.2f" % (min(has), max(has)), str(len(has))
V["shapefront"] = f2(W["front-lt-fresh"])
print("shapes over 1.05:", over)

# The sweep over 16 code positions, and the GPU cells on more machines
prg = {k: geo(x[1] for x in v) for k, v in pos.items() if not k[0].startswith("shapes/")}
print("sweep, highest:", [(k, round(v, 3), len(pos[k])) for k, v in sorted(prg.items(), key=lambda x: -x[1])[:9]])
V["nswept1"], V["nswept10"], V["nswept16"] = (str(sum(k[1] == t for k in prg)) for t in (1, 10, 16))
for name, key in (("bitonic16", ("runtime/tree-bitonic/main.bend", 16)), ("kmeans", ("runtime/kmeans/main.bend", 1)), ("raytrace", ("runtime/raytrace/main.bend", 1))):
    v = [x[1] for x in pos[key]]
    V[name] = "%.3f" % geo(v)
    V[name + "r"] = "%.2f to %.2f" % (min(v), max(v))
for b in ("terrain", "raytrace"):
    v = [median(x["int"]) / median(x["main"]) for x in S["gpu"] if "/" + b + "/" in x["src"]]
    V["gpu" + b], V["gpu" + b + "r"], V["gpunodes"] = f2(geo(v)), "%.2f to %.2f" % (min(v), max(v)), str(len(v))
rest = sorted((v for k, v in prg.items() if k not in (("runtime/tree-bitonic/main.bend", 16), ("runtime/kmeans/main.bend", 1), ("runtime/raytrace/main.bend", 1))), reverse=True)
V["restmax"] = f2(rest[0])

# Emit and clang at four commits, side by side
for k in ("emit", "clang"):
    for c, n in (("ccec2c29", "c"), ("5e9802d2", "h"), ("3db49ed4", "n")):
        V[k + "at" + n] = f2(geo(x["ms"][c] / x["ms"]["6dda2093"] for x in S[k]))
        V[k + "tot" + n] = "%.0f" % (sum(x["ms"][c] for x in S[k]) / 1e3)
    d = sorted(((x["ms"]["3db49ed4"] / x["ms"]["5e9802d2"], x["src"].replace("/main.bend", ""), x["ms"]["5e9802d2"] / 1e3, x["ms"]["3db49ed4"] / 1e3) for x in S[k]), reverse=True)
    V[k + "rise"] = ", ".join("%s %.2f s to %.2f" % (n, a, b) for _, n, a, b in d[:3])
for n, j in (("tar", "tar-compile"), ("card", "card-compile"), ("tarnew", "tarnew-compile")):
    V[n + "e"], V[n + "c"], V[n + "m"] = f2(r(j, "emit")), f2(r(j, "cc")), f2(r(j, "emit", "rss"))
V["cardmb"] = "%.0f MB against %.0f" % tuple(C["card-compile"]["cells"]["emit"][s]["rss"] / 2**20 for s in ("int", "main"))

# Memory of a run, over 1.05 of main's
mem = defaultdict(list)
for j, d in C.items():
    for k, c in d["cells"].items():
        if k in ("run1", "run10", "run") and "main" in c and c["int"]["rss"] > 1.05 * c["main"]["rss"] and (j.startswith("prog-") or j.startswith("gate-")):
            lane = {"run1": "1 thread", "run10": "10 threads"}.get(k) or ["1 thread", "16 threads", "GPU"][int(j[-1])]
            mem[lane].append((c["int"]["rss"] / c["main"]["rss"], (c["int"]["rss"] - c["main"]["rss"]) / 2**20, short(j) if j.startswith("prog-") else j[5:-2]))
V["memlist"] = "\n".join("- %s, %d programs: %s." % (l, len(mem[l]), ", ".join("%s %.2f (+%.1f MB)" % (n, a, b) for a, b, n in sorted(mem[l], reverse=True))) for l in ("1 thread", "10 threads", "16 threads", "GPU") if mem[l])
V["nmem"] = str(sum(map(len, mem.values())))
big = lambda j, k: (lambda c: "%.2f, +%.1f MB" % (c["int"]["rss"] / c["main"]["rss"], (c["int"]["rss"] - c["main"]["rss"]) / 2**20))(C[j]["cells"][k])
V["nbrs"], V["kmeansgpu"], V["nbrs19"] = big("prog-parallel-ml__nearest-nbrs__main", "run10"), big("gate-kmeans-2", "run"), next(f2(x["mb"][1] / x["mb"][0]) for x in S["pos"] if x["th"] == 10 and "/nearest-nbrs/" in x["src"])
V["nodes"] = os.environ["NODES"]
V["rerun"] = os.environ["RERUN"]
for k, x in zip(("tokint", "tokmain", "tokbint", "tokbmain"), os.environ["TOK"].split()):
    V[k] = "{:,}".format(int(x))

text = open(prose).read().rstrip("\n") + "\n\n" + open(changes).read()


def slot(m):
    if m[1] not in V:
        raise SystemExit("no slot " + m[1])
    return V[m[1]]


text = re.sub(r"\{\{(\w+)\}\}", slot, text)
open(out, "w").write(re.sub(r"\n{3,}", "\n\n", text.rstrip("\n")) + "\n")
print({k: v for k, v in V.items() if len(v) < 700})
