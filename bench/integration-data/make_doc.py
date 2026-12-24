#!/usr/bin/env python3
# make_doc.py ANALYSIS_DIR OLD_INTEGRATION.md PROSE.json OUT SWEEPS.jsonl : INTEGRATION.md from the analysis
# (tables.md and cells.json of analyze.py), the prose of PROSE.json (head, losses, demos, method: strings with
# {name} slots filled from the cells) and the Changes section of OLD_INTEGRATION.md, kept as it is.
import json, math, os, re, statistics, sys

an, old, prose, out, sweeps = sys.argv[1:6]
P = json.load(open(prose))
C = json.load(open(os.path.join(an, "cells.json")))
T = open(os.path.join(an, "tables.md")).read().replace("**", "").replace(" ‡ |", " † |")
secs = {}
for part in T.split("\n### "):
    title, _, body = part.lstrip("# ").partition("\n")
    secs[title.strip()] = body.strip("\n")


def geo(xs):
    xs = list(xs)
    return math.exp(sum(map(math.log, xs)) / len(xs))


def r(job, cell, key="median"):
    c = C[job]["cells"][cell]
    return c["int"][key] / c["main"][key]


# The suite table: the columns the document keeps of analyze.py's
rows = [[x.strip() for x in l.strip("|").split("|")] for l in secs["Collection: per suite"].splitlines() if l.startswith("|")][2:]
suite = ["| suite | programs | † | run, 1 thread | run, 10 threads (ports) | compile | emit | clang | peak RSS |",
         "| --- |" + " ---: |" * 8]
suite += ["| " + " | ".join([x[0], x[1], x[2], x[3], x[6], x[8], x[9], x[10], x[11]]) + " |" for x in rows]
al = next(x for x in rows if x[0] == "all")
w1, l1 = al[4].split(" / ")
w10, l10 = al[7].split(" / ")
nports = sum(1 for j, d in C.items() if j.startswith("prog-") and "main" in d["cells"].get("run10", {})) - 2
none = lambda n: "none" if n == "0" else n

gate = secs["Perf gate: time"].splitlines()[-1]
g = [x.strip() for x in gate.strip("|").split("|")]
gm = [x.strip() for x in next(l for l in secs["Perf gate: peak RSS (median of the runs) and outputs"].splitlines() if l.startswith("| geomean")).strip("|").split("|")]
# the checker benches: several nodes each, from the sweeps' chk- runs
CK = {}
for l in open(sweeps):
    w = json.loads(l)
    m = re.match(r"chk-(\w+_\d+)-\d$", w["spec"]["id"])
    if m:
        a, b = (w["res"][x]["0"]["wall"] for x in w["spec"]["sides"])
        CK.setdefault(m[1], []).append((w["node"].replace("cluster-", ""), a, b))
sd = lambda x: "%.0f ms ± %.1f ms" % (statistics.median(x) * 1e3, statistics.pstdev(x) * 1e3)
CR = {b: geo(statistics.median(y) / statistics.median(x) for _, x, y in v) for b, v in CK.items()}
chk = geo(CR.values())
CKT = ["| bench | main | int | × | runs/side | nodes |", "|---|---:|---:|---:|---:|---|"]
CKT += ["| %s | %s | %s | %.3f | %d | %s |" % (b, sd([t for _, x, _ in v for t in x]), sd([t for _, _, y in v for t in y]), CR[b],
                                           sum(len(x) for _, x, _ in v), ", ".join(sorted(n for n, _, _ in v))) for b, v in sorted(CK.items())]
CKT.append("| geomean | | | %.3f | | |" % chk)
tars = [j for j in C if re.match(r"tar-(create|list|extract)", j)]
tar = geo(r(j, j[4:]) for j in tars)
tarn = [j for j in C if re.match(r"tarnew-(create|list|extract)", j)]
tar_rss = geo(r(j, j[4:], "rss") for j in tars)
comp = lambda j: sum(C[j]["cells"][k]["int"]["median"] for k in ("emit", "cc")) / sum(C[j]["cells"][k]["main"]["median"] for k in ("emit", "cc"))
size = lambda j: (lambda s: s["int"] / s["main"])({i["side"]: i["bsize"] for i in C[j]["info"] if "bsize" in i})


def steps(ds):
    s = C["card-" + ds]["cells"][ds + "-steps"]["steps"]
    return geo(statistics.median(s["int"][k]) / statistics.median(s["main"][k]) for k in s["main"])


f2 = lambda x: "%.2f×" % x
V = dict(n=al[1], napart=al[2], nmain=str(int(al[1]) - int(al[2])), run1=f2(float(al[3])), w1=w1, l1=none(l1), run10=f2(float(al[6])), w10=w10,
         l10=none(l10), nports=str(nports), gate=" / ".join(f2(float(g[i])) for i in (6, 9, 12)),
         gatemem="%.3f× / %.2f× / %.2f×" % tuple(float(gm[i]) for i in (3, 6, 9)), chk=f2(chk), tar=f2(tar),
         card=f2(geo([r("card-b40k", "b40k"), r("card-b250k", "b250k")])), comp=f2(float(al[8])),
         suite="\n".join(suite))
demo = ["| demo | run time | peak RSS | compile (emit + clang) | binary |", "|---|---:|---:|---:|---:|",
        "| tar `d1fe1e3d`: create, list, extract at 1 and 10 threads | %s | %s | %s (emit %s, clang %s) | %s |" % (
            f2(tar), f2(tar_rss), f2(comp("tar-compile")), f2(r("tar-compile", "emit")), f2(r("tar-compile", "cc")), f2(size("tar-compile"))),
        "| tar `2e91a8b0`: create at 1 and 10 threads, list, extract | %s | %s | %s (emit %s, clang %s) | %s |" % (
            f2(geo(r(j, j[7:]) for j in tarn)), f2(geo(r(j, j[7:], "rss") for j in tarn)), f2(comp("tarnew-compile")),
            f2(r("tarnew-compile", "emit")), f2(r("tarnew-compile", "cc")), f2(size("tarnew-compile"))),
        "| CardDemo chain, b40k / b250k | %s / %s | %s | %s (emit %s, clang %s) | %s |" % (
            f2(r("card-b40k", "b40k")), f2(r("card-b250k", "b250k")), f2(geo([r("card-b40k", "b40k", "rss"), r("card-b250k", "b250k", "rss")])),
            f2(comp("card-compile")), f2(r("card-compile", "emit")), f2(r("card-compile", "cc")), f2(size("card-compile"))),
        "| CardDemo Bend steps, b40k / b250k (4 steps each) | %s / %s | 1.00× | | |" % (f2(steps("b40k")), f2(steps("b250k")))]
V["demo"] = "\n".join(demo)


def fill(s):
    for k, v in V.items():
        s = s.replace("{" + k + "}", v)
    assert not re.search(r"\{[a-z0-9]+\}", s), re.search(r"\{[a-z0-9]+\}", s).group(0)
    return s


# The perf gate's tables go inside bend-runtime's
prog = secs["Collection: per program"].strip("\n")
at = prog.index("</details>")
gatemd = "\n\n".join(["\n" + P["gate"], secs["Perf gate: time"], secs["Perf gate: peak RSS (median of the runs) and outputs"],
                      "Checker benches (`bench/checker`): 15 interleaved runs a side on each of 5 nodes, × the geomean over the nodes of the ratio of medians.", "\n".join(CKT)])
prog = prog[:at] + gatemd + "\n\n" + prog[at:]
text = open(old).read()
changes = text[text.index("## Changes"):]
doc = "\n\n".join([fill(P["head"]), fill(P["collection"]), prog, "## Demos", fill(P["demos"]),
                   "<details><summary>All demo cells</summary>\n\n" + secs["Demos"].replace("| tarnew |", "| tar `2e91a8b0` |") + "\n\n</details>", "## Method", fill(P["method"]), changes])
open(out, "w").write(re.sub(r"\n{4,}", "\n\n\n", doc.rstrip("\n")) + "\n")
print({k: v for k, v in V.items() if k not in ("suite", "demo")})
print("\n".join(demo))
