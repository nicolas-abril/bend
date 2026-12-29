#!/usr/bin/env python3
# analyze.py RAWDIR OUTDIR : parses nodejob.py outputs (raw/<job>.txt), checks them, and writes
#   cells.json      every cell's summary (no per-run arrays)
#   data.json       every cell with its per-run times and peak RSS (the raw hyperfine samples)
#   tables.md       the markdown tables INTEGRATION.md is built from
#   problems.txt    failed jobs, output mismatches
import json, math, os, re, sys
from collections import defaultdict

rawdir, outdir = sys.argv[1:3]
os.makedirs(outdir, exist_ok=True)

HOIST = set(["koka-extra/" + p + "/main.bend" for p in
             "msort msort-fip qsort qsort-fip rbtree-clrs rbtree-fip tmap tmap-std lookup".split()] +
            ["clbg/binary-trees/main.bend", "koka-extra/binarytrees-fbip/main.bend",
             "osprey/binarytrees/bend-par/binarytrees.bend", "osprey/binarytrees/bend/binarytrees.bend",
             "parallel-ml/ocaml-binarytrees5/main.bend"])
DEAD = {"perceus/rbtree-ck/main.bend", "perceus/rbtree-ck-unsafe/main.bend"}


def gone(r):
    # integration's run is start-up only (under 2 ms) where main's took over 10x longer: the work was
    # done at compile time (#66) or memoized away (#104)
    c = r.get("run1")
    return c is not None and c["int"]["median"] < 0.002 and c["int"]["median"] / c["main"]["median"] < 0.1


# tacle and operf-micro: none is set apart. Every program there was also run with three times its work
# (nodejob.py's instr2), and on both builds its instructions tripled (grew ninefold in the quadratic
# flat_map_fold), so no build computes a repeated loop once.
def apart(p):
    return p.startswith("awfy/") or p in HOIST or p in DEAD


def parse(f):
    d = {"node": None, "cells": {}, "checks": [], "fails": [], "info": [], "done": False}
    for line in open(f):
        if line.startswith("@@NODE"):
            d["node"] = line.split()[1]
        elif line.startswith("@@R "):
            r = json.loads(line[4:])
            d["cells"][r["cell"]] = r
        elif line.startswith("@@C "):
            d["checks"].append(json.loads(line[4:]))
        elif line.startswith("@@F "):
            d["fails"].append(json.loads(line[4:]))
        elif line.startswith("@@I "):
            d["info"].append(json.loads(line[4:]))
        elif line.startswith("@@DONE"):
            d["done"] = True
    return d


jobs = {f[:-4]: parse(os.path.join(rawdir, f)) for f in sorted(os.listdir(rawdir)) if f.endswith(".txt")}
problems = []
for j, d in jobs.items():
    bad = [c for c in d["checks"] if c.get("ok") is False or c.get("identical") is False]
    errs = [c for c in d["cells"].values() if "error" in c]
    if not d["done"] or d["fails"] or bad or errs:
        problems.append("%s %s done=%s fails=%s bad=%s errs=%s" % (j, d["node"], d["done"], d["fails"], bad, errs))


def fs(x):  # seconds
    if x is None:
        return "-"
    if x < 0.001:
        return "%.0f µs" % (x * 1e6)
    if x < 1:
        return "%.1f ms" % (x * 1e3) if x < 0.1 else "%.0f ms" % (x * 1e3)
    return "%.2f s" % x


def fpm(c):
    return "%s ± %s" % (fs(c["mean"]), fs(c["sd"]))


def fmb(b):
    if b is None:
        return "-"
    m = b / 1048576
    return "%.1f MB" % m if m < 100 else "%.0f MB" % m


def ratio(c, key="median"):
    return c["int"][key] / c["main"][key]


def fr(x):
    return "%.3f" % x if x is not None else "-"


def geo(xs):
    xs = [x for x in xs if x is not None]
    return math.exp(sum(math.log(x) for x in xs) / len(xs)) if xs else None


cells_out = {}
data_out = {}
for j, d in jobs.items():
    cells_out[j] = {"node": d["node"], "info": d["info"], "checks": d["checks"], "fails": d["fails"],
                    "cells": {k: {kk: ({kkk: vvv for kkk, vvv in vv.items() if kkk not in ("times", "mems")} if isinstance(vv, dict) and "times" in vv else vv)
                                  for kk, vv in v.items()} for k, v in d["cells"].items()}}
    data_out[j] = {"node": d["node"], "cells": {k: {s: {"times": v[s]["times"], "rss": v[s]["mems"]} for s in ("main", "int") if s in v}
                                                for k, v in d["cells"].items() if "main" in v}}
json.dump(cells_out, open(os.path.join(outdir, "cells.json"), "w"), indent=1)
json.dump(data_out, open(os.path.join(outdir, "data.json"), "w"), separators=(",", ":"))
open(os.path.join(outdir, "problems.txt"), "w").write("\n".join(problems) + "\n")

md = []
# Perf gate
# =========
gate = defaultdict(dict)
for j, d in jobs.items():
    m = re.match(r"gate-(.+)-(\d)$", j)
    if m:
        gate[m.group(1)][int(m.group(2))] = d
MODES = ["SEQ-CPU", "PAR-CPU", "PAR-GPU"]
md.append("### Perf gate: time\n")
md.append("| bench | compiler main | compiler int | × | " + " | ".join("%s main | %s int | ×" % (m, m) for m in MODES) + " |")
md.append("|---|" + "---:|" * 12)
gr = defaultdict(list)
for b in sorted(gate):
    row = [b]
    c = gate[b].get(0, {}).get("cells", {}).get("compiler")
    row += [fpm(c["main"]), fpm(c["int"]), fr(ratio(c))] if c and "main" in c else ["-"] * 3
    if c and "main" in c:
        gr["compiler"].append(ratio(c))
    for m in range(3):
        c = gate[b].get(m, {}).get("cells", {}).get("run")
        if c and "main" in c:
            row += [fpm(c["main"]), fpm(c["int"]), fr(ratio(c))]
            gr[MODES[m]].append(ratio(c))
            gr[MODES[m] + " rss"].append(c["int"]["rss"] / c["main"]["rss"])
        else:
            row += ["-"] * 3
    md.append("| " + " | ".join(row) + " |")
md.append("| **geomean** | | | **%s** | " % fr(geo(gr["compiler"])) + " | ".join("| | **%s**" % fr(geo(gr[m])) for m in MODES) + " |")
md.append("\n### Perf gate: peak RSS (median of the runs) and outputs\n")
md.append("| bench | " + " | ".join("%s main | %s int | ×" % (m, m) for m in MODES) + " | output (both) | nodes |")
md.append("|---|" + "---:|" * 9 + "---|---|")
for b in sorted(gate):
    row = [b]
    outs = set()
    nodes = []
    for m in range(3):
        d = gate[b].get(m)
        c = d.get("cells", {}).get("run") if d else None
        if d:
            nodes.append(d["node"].replace("cluster-", ""))
        if c and "main" in c:
            row += [fmb(c["main"]["rss"]), fmb(c["int"]["rss"]), fr(c["int"]["rss"] / c["main"]["rss"])]
            outs |= set(c["out"].values())
        else:
            row += ["-"] * 3
    row += [" / ".join(sorted(outs)), ",".join(nodes)]
    md.append("| " + " | ".join(row) + " |")
md.append("| **geomean** | " + " | ".join("| | **%s**" % fr(geo(gr[m + " rss"])) for m in MODES) + " | | |")
md.append("\n### Perf gate: checker\n")
md.append("| bench | main | int | × | runs/side | node |")
md.append("|---|---:|---:|---:|---:|---|")
cr = []
for j, d in sorted(jobs.items()):
    if j.startswith("chk-"):
        c = d["cells"].get("check")
        if c and "main" in c:
            cr.append(ratio(c))
            md.append("| %s | %s | %s | %s | %d | %s |" % (j[4:], fpm(c["main"]), fpm(c["int"]), fr(ratio(c)), c["main"]["n"], d["node"]))
        else:
            md.append("| %s | - | - | - | - | %s |" % (j[4:], d["node"]))
md.append("| **geomean** | | | **%s** | | |" % fr(geo(cr)))

# Collection
# ==========
here = os.path.dirname(os.path.abspath(__file__))
pf = os.path.join(here, "progs.txt") if os.path.exists(os.path.join(here, "progs.txt")) else os.path.join(here, "..", "progs.txt")
progs = [l.strip() for l in open(pf) if l.strip().endswith(".bend")]
rows = {}
for p in progs:
    j = "prog-" + p.replace("/", "__")[:-5]
    d = jobs.get(j)
    if d is None:
        continue
    c = d["cells"]
    r = {"p": p, "suite": p.split("/")[0], "node": d["node"], "apart": apart(p), "ok": d["done"] and not d["fails"]
         and all(x.get("ok", True) for x in d["checks"]) and all("error" not in v for v in c.values())}
    for k in ("emit", "cc", "run1", "run10"):
        if k in c and "main" in c[k]:
            r[k] = c[k]
    if "emit" in r and "cc" in r:
        r["comp_main"] = r["emit"]["main"]["median"] + r["cc"]["main"]["median"]
        r["comp_int"] = r["emit"]["int"]["median"] + r["cc"]["int"]["median"]
        r["comp_ratio"] = r["comp_int"] / r["comp_main"]
    sizes = {i["side"]: i for i in d["info"] if "bsize" in i}
    r["sizes"] = sizes
    rows[p] = r

SUITES = ["bend-runtime", "osprey", "perceus", "koka-extra", "awfy", "kostya", "clbg", "parallel-ml", "polybench",
          "respelled", "closures", "calx", "scimark", "tacle", "operf-micro"]


def summ(rs, key):
    xs = [ratio(r[key]) for r in rs if key in r]
    return geo(xs), sum(x < 0.97 for x in xs), sum(x > 1.03 for x in xs), len(xs)


md.append("\n### Collection: per suite\n")
md.append("Ratios are integration / main of the medians; geomeans over the suite's programs outside the set-apart ones "
          "(the column `with set-apart` includes them). Wins/losses: ratio below 0.97 / above 1.03.\n")
md.append("| suite | programs | set apart | run 1T geomean | wins / losses | with set-apart | run 10T geomean (ports) | wins / losses | compile (emit+cc) geomean | emit geomean | cc geomean | RSS 1T geomean | emit RSS | cc RSS |")
md.append("|---|" + "---:|" * 13)
allk = defaultdict(list)


def suite_row(name, rs):
    keep = [r for r in rs if not r["apart"]]
    g1, w1, l1, n1 = summ(keep, "run1")
    ga, _, _, _ = summ(rs, "run1")
    g10, w10, l10, n10 = summ(keep, "run10")
    gc = geo([r["comp_ratio"] for r in keep if "comp_ratio" in r])
    ge = summ(keep, "emit")[0]
    gcc = summ(keep, "cc")[0]
    grss = geo([r["run1"]["int"]["rss"] / r["run1"]["main"]["rss"] for r in keep if "run1" in r])
    mem = lambda k: geo([r[k]["int"]["rss"] / r[k]["main"]["rss"] for r in keep if k in r])
    return "| %s | %d | %d | %s | %d / %d | %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (
        name, len(rs), len(rs) - len(keep), fr(g1), w1, l1, fr(ga), fr(g10) if n10 else "-", ("%d / %d" % (w10, l10)) if n10 else "-",
        fr(gc), fr(ge), fr(gcc), fr(grss), fr(mem("emit")), fr(mem("cc")))


for s in SUITES:
    rs = [r for r in rows.values() if r["suite"] == s]
    if rs:
        md.append(suite_row(s, rs))
md.append(suite_row("**all**", list(rows.values())))
nogone = [r for r in rows.values() if not gone(r)]
md.append(suite_row("all without §", nogone))
md.append("\n§ programs: " + ", ".join(r["p"] for r in rows.values() if gone(r) and not r["apart"]))

md.append("\n### Collection: per program\n")
for s in SUITES:
    rs = [r for r in rows.values() if r["suite"] == s]
    if not rs:
        continue
    md.append("<details><summary>%s (%d programs)</summary>\n" % (s, len(rs)))
    has10 = any("run10" in r for r in rs)
    head = "| program | run 1T main | run 1T int | × | runs |" + (" run 10T main | run 10T int | × |" if has10 else "") + \
           " compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |"
    md.append(head)
    md.append("|" + "---|" + "---:|" * (head.count("|") - 2))
    for r in sorted(rs, key=lambda r: r["p"]):
        name = r["p"][len(s) + 1:].replace("/main.bend", "").replace(".bend", "")
        mark = " ‡" if r["p"] in DEAD else (" †" if r["apart"] else (" §" if gone(r) else ""))
        if not r["ok"] or "run1" not in r:
            md.append("| %s%s | FAILED (see problems) |" % (name, mark))
            continue
        c = r["run1"]
        row = [name + mark, fpm(c["main"]), fpm(c["int"]), "**%s**" % fr(ratio(c)), str(c["main"]["n"])]
        if has10:
            c10 = r.get("run10")
            row += [fpm(c10["main"]), fpm(c10["int"]), "**%s**" % fr(ratio(c10))] if c10 else ["", "", ""]
        row += [fs(r["comp_main"]), fs(r["comp_int"]), fr(r["comp_ratio"]), fr(ratio(r["emit"])), fr(ratio(r["cc"])), fmb(c["main"]["rss"]), fmb(c["int"]["rss"]), r["node"].replace("cluster-", "")]
        md.append("| " + " | ".join(row) + " |")
    md.append("\n</details>\n")

# Demos
# =====
md.append("\n### Demos\n")
md.append("| demo | cell | main | int | × | runs/side | RSS main | RSS int | node |")
md.append("|---|---|---:|---:|---:|---:|---:|---:|---|")
for j, d in sorted(jobs.items()):
    if j.startswith("tar") or j.startswith("card"):
        for k, c in d["cells"].items():
            if "main" in c:
                md.append("| %s | %s | %s | %s | %s | %d | %s | %s | %s |" % (j.split("-")[0], k, fpm(c["main"]), fpm(c["int"]), fr(ratio(c)),
                                                                          c["main"]["n"], fmb(c["main"]["rss"]), fmb(c["int"]["rss"]), d["node"]))
            elif k.endswith("-rss"):
                for i, step in enumerate(c["steps"]):
                    a, b = c["rss"]["main"][i], c["rss"]["int"][i]
                    md.append("| card | %s %s peak RSS | %s | %s | %s | 1 | | | %s |" % (k[:-4], step, fmb(a), fmb(b), fr(b / a), d["node"]))
            elif k.endswith("-steps"):
                import statistics
                for step in sorted(c["steps"]["main"]):
                    a = statistics.median(c["steps"]["main"][step])
                    b = statistics.median(c["steps"]["int"][step])
                    md.append("| %s | %s %s | %s | %s | %s | %d | | | %s |" % ("card", k[:-6], step, fs(a), fs(b), fr(b / a), len(c["steps"]["main"][step]), d["node"]))
        sz = [i for i in d["info"] if "bsize" in i]
        if j.endswith("compile") and sz:
            s2 = {i["side"]: i for i in sz}
            md.append("| %s | binary size | %d B | %d B | %s | | | | |" % (j.split("-")[0], s2["main"]["bsize"], s2["int"]["bsize"], fr(s2["int"]["bsize"] / s2["main"]["bsize"])))
            md.append("| %s | C size | %d B | %d B | %s | | | | |" % (j.split("-")[0], s2["main"]["csize"], s2["int"]["csize"], fr(s2["int"]["csize"] / s2["main"]["csize"])))

open(os.path.join(outdir, "tables.md"), "w").write("\n".join(md) + "\n")
print("jobs %d, problems %d" % (len(jobs), len(problems)))
