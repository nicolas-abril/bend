#!/usr/bin/env python3
# nodejob.py KIND ARGS... : one measurement job on a cluster mini, main vs opt/integration.
# Runs from the job's work dir (cwd); the base (both compilers, hyperfine, the benchmarks,
# bench/runtime, this file) is in $B. Every timed cell is hyperfine, in four rounds A B B A
# (A = main, B = integration), each round --warmup 1 --runs ceil(N/2), where N comes from
# an untimed check run's time t: N = max(10, ceil(3/t)) under 0.3 s, else max(5, ceil(3/t)),
# at most 300. Prints one "@@R {json}" line per cell: per side n, mean, sd, median, min,
# max, rss (median peak RSS, bytes, from hyperfine's memory_usage_byte), times, mems.
import hashlib, json, math, os, re, shlex, subprocess, sys, time

B = os.environ["B"]
W = os.getcwd()
HF = os.path.join(B, "hyperfine")
SIDES = ["main", "int"]
HOME = os.environ["HOME"]
INPUTS = os.path.join(HOME, "remeasure2", "inputs")
CC_BENCH = ["cc", "-std=c11", "-O3", "-w"]


def say(kind, obj):
    print("@@" + kind + " " + json.dumps(obj), flush=True)


def runs_for(t):
    t = max(t, 1e-4)
    n = math.ceil(3.0 / t)
    n = max(10, n) if t < 0.3 else max(5, n)
    return min(n, 300)


def timed(argv, cwd=None, env=None, shell=False, out=None, timeout=1800):
    t0 = time.time()
    r = subprocess.run(argv, cwd=cwd, env=env, shell=shell, stdout=subprocess.PIPE if out is None else out,
                       stderr=subprocess.PIPE, timeout=timeout)
    return r, time.time() - t0


def again(argv, first, cwd=None, env=None, shell=False):
    # a first run under 2 s may pay cold caches: time a second one and keep the faster
    if first >= 2:
        return first
    _, t = timed(argv, cwd=cwd, env=env, shell=shell, out=subprocess.DEVNULL)
    return min(first, t)


def stats(xs):
    xs = list(xs)
    n = len(xs)
    m = sum(xs) / n
    sd = math.sqrt(sum((x - m) ** 2 for x in xs) / (n - 1)) if n > 1 else 0.0
    s = sorted(xs)
    med = s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
    return n, m, sd, med, s[0], s[-1]


def hf(label, cmds, est, cwd=None, env=None, shell=False, prepare=None, runs=None, extra=None):
    # cmds: side -> command string (hyperfine syntax). Interleaved A B B A.
    n = runs or runs_for(est)
    k = math.ceil(n / 2)
    got = {s: {"times": [], "mems": []} for s in SIDES}
    order = ["main", "int", "int", "main"]
    for i, s in enumerate(order):
        f = os.path.join(W, "hf-%s-%d.json" % (s, i))
        argv = [HF, "--style", "none", "--warmup", "1", "--runs", str(k), "--export-json", f]
        if not shell:
            argv.append("-N")
        if prepare is not None:
            argv += ["--prepare", prepare[s]]
        argv.append(cmds[s])
        r = subprocess.run(argv, cwd=cwd, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=3600)
        if r.returncode != 0:
            say("R", {"cell": label, "error": "hyperfine %s: %s" % (s, r.stderr.decode()[-400:])})
            return None
        res = json.load(open(f))["results"][0]
        got[s]["times"] += res["times"]
        got[s]["mems"] += res.get("memory_usage_byte", [])
        os.remove(f)
    rec = {"cell": label, "runs_per_side": 2 * k, "est": est}
    for s in SIDES:
        n_, m, sd, med, lo, hi = stats(got[s]["times"])
        ms = sorted(got[s]["mems"])
        rec[s] = {"n": n_, "mean": m, "sd": sd, "median": med, "min": lo, "max": hi,
                  "rss": ms[len(ms) // 2] if ms else None,
                  "times": [round(x, 6) for x in got[s]["times"]], "mems": got[s]["mems"]}
    if extra:
        rec.update(extra)
    say("R", rec)
    return rec


def load():
    la = subprocess.run(["sysctl", "-n", "vm.loadavg"], stdout=subprocess.PIPE).stdout.decode().strip()
    top = subprocess.run("ps -Ao pcpu,comm -r | sed -n 2,3p", shell=True, stdout=subprocess.PIPE).stdout.decode()
    return la + " | " + " ; ".join(l.strip() for l in top.splitlines())


def compiler(side):
    return os.path.join(B, side, "bend2", "main.ts")


BUN = "/usr/local/bun/bin/bun"


def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# Collection program
# ==================

def expected_for(path):
    d = os.path.dirname(path)
    for p in [os.path.join(d, "expected.txt"), os.path.join(os.path.dirname(d), "expected.txt")]:
        if os.path.exists(p):
            return p
    return None


def prog_args(path, root):
    f = os.path.join(os.path.dirname(path), "args.txt")
    if not os.path.exists(f):
        return []
    suite = os.path.relpath(path, root).split(os.sep)[0]
    d = os.path.join(INPUTS, suite)
    sh = os.path.join(root, suite, "inputs.sh")
    if os.path.exists(sh):
        subprocess.run(["sh", sh, d], check=True, stdout=subprocess.DEVNULL)
    return [w.replace("$INPUTS", d) for w in open(f).read().split()]


def retired(argv):
    r, _ = timed(["/usr/bin/time", "-l"] + argv, cwd=W)
    err = r.stderr.decode(errors="replace")
    f = lambda k: int(re.search(r"(\d+)\s+" + k, err).group(1))
    return {"instr": f("instructions retired"), "cycles": f("cycles elapsed")}


def instr(rel, args):
    # one run per side under /usr/bin/time -l: instructions and cycles. tacle's and operf-micro's
    # programs run their work (a base count) x (the number of command-line words): also with two
    # words, so a loop the compiler computes once shows as instructions that do not double.
    for s in SIDES:
        base = [os.path.join(W, s), "+RTS", "--threads", "1", "--gpu", "off", "-RTS"]
        rec = {"side": s, "instr1": retired(base + args)}
        if rel.split("/")[0] in ("tacle", "operf-micro"):
            rec["instr2"] = retired(base + ["x", "x"])
        say("I", rec)


def job_prog(rel, threads):
    root = os.path.join(B, "benchmarks")
    p = os.path.join(root, rel)
    pdir = os.path.dirname(p)
    say("I", {"load": load()})
    ests = {}
    for s in SIDES:
        r, t = timed([BUN, compiler(s), p, "-o", os.path.join(W, s + ".c")], cwd=pdir)
        if r.returncode != 0:
            say("F", {"side": s, "stage": "emit", "msg": (r.stdout + r.stderr).decode()[-600:]})
            return
        ests.setdefault("emit", []).append(again([BUN, compiler(s), p, "-o", os.path.join(W, s + ".c")], t, cwd=pdir))
        r, t = timed(CC_BENCH + [s + ".c", "-o", s, "-lpthread", "-lm"], cwd=W)
        if r.returncode != 0:
            say("F", {"side": s, "stage": "cc", "msg": r.stderr.decode()[-600:]})
            return
        ests.setdefault("cc", []).append(again(CC_BENCH + [s + ".c", "-o", s, "-lpthread", "-lm"], t, cwd=W))
        say("I", {"side": s, "csize": os.path.getsize(os.path.join(W, s + ".c")), "bsize": os.path.getsize(os.path.join(W, s))})
    args = prog_args(p, root)
    exp = expected_for(p)
    expected = open(exp).read().rstrip("\n") if exp else None
    run_est = {}
    for th in threads:
        for s in SIDES:
            r, t = timed([os.path.join(W, s), "+RTS", "--threads", th, "--gpu", "off", "-RTS"] + args, cwd=W)
            out = r.stdout.decode(errors="replace").rstrip("\n")
            ok = r.returncode == 0 and expected is not None and out == expected
            say("C", {"side": s, "threads": th, "rc": r.returncode, "ok": ok, "secs": t,
                      "out": out[-200:] if not ok else "", "err": r.stderr.decode(errors="replace")[-300:] if not ok else ""})
            if not ok:
                return
            run_est.setdefault(th, []).append(again([os.path.join(W, s), "+RTS", "--threads", th, "--gpu", "off", "-RTS"] + args, t, cwd=W))
    if threads[0] == "1":
        instr(rel, args)
    for s in SIDES:
        os.makedirs(os.path.join(W, "e-" + s), exist_ok=True)
    hf("emit", {s: shlex.join([BUN, compiler(s), p, "-o", os.path.join(W, "e-" + s, "x.c")]) for s in SIDES},
       max(ests["emit"]), cwd=pdir)
    hf("cc", {s: shlex.join(CC_BENCH + [s + ".c", "-o", os.path.join("e-" + s, "x"), "-lpthread", "-lm"]) for s in SIDES},
       max(ests["cc"]), cwd=W)
    for th in threads:
        hf("run" + th, {s: shlex.join([os.path.join(W, s), "+RTS", "--threads", th, "--gpu", "off", "-RTS"] + args) for s in SIDES},
           max(run_est[th]), cwd=W)
    say("I", {"load_end": load()})


# Perf gate
# =========

GATE_CC = "cc -std=c11 -O3"
GATE_BUILD = [GATE_CC + " {c} -lpthread", GATE_CC + " {c} -lpthread",
              GATE_CC + " -DBEND_METAL=1 -x objective-c -fobjc-arc {c} -lpthread -framework Metal -framework Foundation"]
MEMORY = {"tree-bitonic": "768MB", "gameoflife": "512MB", "kmeans": "768MB", "mandelbrot": "512MB", "merkle": "768MB",
          "nbody": "768MB", "queens": "512MB", "raytrace": "512MB", "symreg": "512MB", "terrain": "1GB"}


def gate_nt():
    n = int(subprocess.run(["getconf", "_NPROCESSORS_ONLN"], stdout=subprocess.PIPE).stdout)
    nt = 1
    while nt < n and nt < 256:
        nt *= 2
    return nt


def gate_flags(bench, mode):
    return [["+RTS", "--threads", "1", "--gpu", "off"], ["+RTS", "--threads", str(gate_nt()), "--gpu", "off"],
            ["+RTS", "--gpu", MEMORY.get(bench, "on")]][mode]


def job_gate(bench, mode):
    mode = int(mode)
    src = os.path.join(B, "runtime", bench, "main.bend")
    say("I", {"load": load()})
    ests = []
    for s in SIDES:
        if mode == 0:
            r, t = timed([BUN, compiler(s), src, "-o", os.path.join(W, s + ".full")], cwd=W)
            if r.returncode != 0:
                say("F", {"side": s, "stage": "bend -o", "msg": (r.stdout + r.stderr).decode()[-600:]})
                return
            ests.append(again([BUN, compiler(s), src, "-o", os.path.join(W, s + ".full")], t, cwd=W))
        r, _ = timed([BUN, compiler(s), src, "-o", os.path.join(W, s + ".c")], cwd=W)
        if r.returncode != 0:
            say("F", {"side": s, "stage": "emit", "msg": (r.stdout + r.stderr).decode()[-600:]})
            return
        cmd = GATE_BUILD[mode].format(c=s + ".c") + " -o " + s + ".cell"
        r, _ = timed(cmd, cwd=W, shell=True)
        if r.returncode != 0:
            say("F", {"side": s, "stage": "cc", "msg": r.stderr.decode()[-600:]})
            return
    if mode == 0:
        hf("compiler", {s: shlex.join([BUN, compiler(s), src, "-o", os.path.join(W, s + ".full")]) for s in SIDES}, max(ests), cwd=W)
    run_est = []
    outs = {}
    for s in SIDES:
        r, t = timed([os.path.join(W, s + ".cell")] + gate_flags(bench, mode), cwd=W)
        lines = [l.strip() for l in r.stdout.decode(errors="replace").split("\n") if l.strip()]
        outs[s] = lines[-1] if lines else ""
        say("C", {"side": s, "rc": r.returncode, "out": outs[s], "secs": t, "err": r.stderr.decode(errors="replace")[-300:] if r.returncode else ""})
        if r.returncode != 0:
            return
        run_est.append(again([os.path.join(W, s + ".cell")] + gate_flags(bench, mode), t, cwd=W))
    hf("run", {s: shlex.join([os.path.join(W, s + ".cell")] + gate_flags(bench, mode)) for s in SIDES}, max(run_est), cwd=W,
       extra={"out": outs})
    say("I", {"load_end": load()})


def job_chk(bench):
    say("I", {"load": load()})
    src = os.path.join(W, bench, "main.bend")
    ests = []
    for s in SIDES:
        r, t = timed([BUN, compiler(s), src], cwd=W)
        out = (r.stdout + r.stderr).decode(errors="replace")
        ok = r.returncode == 0 and "ALL PROOFS CHECK" in out
        say("C", {"side": s, "rc": r.returncode, "ok": ok, "secs": t, "out": out[-300:] if not ok else ""})
        if not ok:
            return
        ests.append(again([BUN, compiler(s), src], t, cwd=W))
    hf("check", {s: shlex.join([BUN, compiler(s), src]) for s in SIDES}, max(ests), cwd=W)
    say("I", {"load_end": load()})


# Demos
# =====

def cli_build(c, binpath, cwd):
    # the build `bend x.bend -o x` runs (bend2/main.ts cli_build, macOS)
    text = open(c, errors="replace").read()
    bangs = re.search(r"^#define BANGS\s+0$", text, re.M) is None
    objc = ["-x", "objective-c", "-fobjc-arc", "-fmodules"] if bangs or re.search(r"^#import ", text, re.M) else []
    cpu = objc + ["-std=c11", "-O3", c, "-lpthread", "-lm", "-o", binpath]
    argv = ["clang", "-DBEND_METAL=1"] + cpu if bangs else ["clang"] + cpu
    return argv, bangs


def demo_build(s, src, cwd, env=None):
    c = os.path.join(W, s + ".c")
    r, te = timed([BUN, compiler(s), src, "-o", c], cwd=cwd, env=env)
    if r.returncode != 0:
        say("F", {"side": s, "stage": "emit", "msg": (r.stdout + r.stderr).decode()[-600:]})
        return None
    binp = os.path.join(W, s + ".bin")
    argv, bangs = cli_build(c, binp, W)
    r, tc = timed(argv, cwd=W)
    if r.returncode != 0:
        say("F", {"side": s, "stage": "cc", "msg": r.stderr.decode()[-600:]})
        return None
    if bangs:
        subprocess.run([binp, "+RTS", "--gpu-build"], cwd=W, env=dict(os.environ, BENDRTS=""))
    say("I", {"side": s, "csize": os.path.getsize(c), "bsize": os.path.getsize(binp), "bangs": bangs, "emit1": te, "cc1": tc})
    return binp, te, tc, argv


def demo_compile(src, cwd, env=None):
    say("I", {"load": load()})
    got = {}
    for s in SIDES:
        b = demo_build(s, src, cwd, env)
        if b is None:
            return
        got[s] = b
    for s in SIDES:
        os.makedirs(os.path.join(W, "e-" + s), exist_ok=True)
    hf("emit", {s: shlex.join([BUN, compiler(s), src, "-o", os.path.join(W, "e-" + s, "x.c")]) for s in SIDES},
       max(got[s][1] for s in SIDES), cwd=cwd, env=env)
    ccs = {}
    for s in SIDES:
        argv = list(got[s][3])
        argv[argv.index("-o") + 1] = os.path.join(W, "e-" + s, "x")
        ccs[s] = shlex.join(argv)
    hf("cc", ccs, max(got[s][2] for s in SIDES), cwd=W)
    say("I", {"load_end": load()})


def tar_paths():
    return os.path.join(W, "d", "bend2-tar-demo"), os.path.join(W, "corpus")


def job_tar_compile():
    tdir, _ = tar_paths()
    demo_compile("tar.bend", tdir)


def job_tar(cell):
    # cell: create1 create10 list1 list10 extract1 extract10
    tdir, corpus = tar_paths()
    say("I", {"load": load()})
    bins = {}
    for s in SIDES:
        b = demo_build(s, "tar.bend", tdir)
        if b is None:
            return
        bins[s] = b[0]
    files = sorted(os.listdir(corpus))
    kind, th = re.match(r"([a-z]+)(\d+)", cell).groups()
    env = dict(os.environ, BENDRTS="--threads " + th)
    arch = {s: os.path.join(W, "o-%s.tgz" % s) for s in SIDES}
    # every cell first makes each side's archive (10 threads) and checks identity and the round trip
    for s in SIDES:
        r, t = timed([bins[s], "-czf", arch[s]] + files, cwd=corpus, env=dict(os.environ, BENDRTS="--threads 10"))
        if r.returncode != 0:
            say("F", {"side": s, "stage": "create", "msg": r.stderr.decode()[-400:]})
            return
    same = md5(arch["main"]) == md5(arch["int"])
    say("C", {"archive_md5": {s: md5(arch[s]) for s in SIDES}, "archive_bytes": os.path.getsize(arch["int"]), "identical": same})
    if not same:
        return
    if kind == "create":
        ests = []
        for s in SIDES:
            r, t = timed([bins[s], "-czf", arch[s]] + files, cwd=corpus, env=env)
            ests.append(t)
            ok = r.returncode == 0 and md5(arch[s]) == md5(arch["main"] if s == "int" else arch["int"])
            say("C", {"side": s, "threads": th, "ok": ok, "secs": t})
            if not ok:
                return
        hf(cell, {s: shlex.join([bins[s], "-czf", os.path.join(W, "h-%s.tgz" % s)] + files) for s in SIDES}, max(ests), cwd=corpus, env=env)
        for s in SIDES:
            ok = md5(os.path.join(W, "h-%s.tgz" % s)) == md5(arch["main"])
            say("C", {"side": s, "after": "hyperfine archive identical", "ok": ok})
    elif kind == "list":
        ests, outs = [], {}
        for s in SIDES:
            r, t = timed([bins[s], "-tzf", arch[s]], cwd=W, env=env)
            outs[s] = r.stdout.decode()
            ests.append(t)
        ok = outs["main"] == outs["int"] and outs["int"].split() == files
        say("C", {"threads": th, "ok": ok, "lines": len(outs["int"].split())})
        if not ok:
            return
        hf(cell, {s: shlex.join([bins[s], "-tzf", arch[s]]) for s in SIDES}, max(ests), cwd=W, env=env)
    else:
        ests = []
        for s in SIDES:
            x = os.path.join(W, "x-" + s)
            subprocess.run(["rm", "-rf", x])
            os.makedirs(x)
            r, t = timed([bins[s], "-xzf", arch[s]], cwd=x, env=env)
            diff = subprocess.run(["diff", "-r", "-q", corpus, x], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
            ok = r.returncode == 0 and diff.returncode == 0
            say("C", {"side": s, "threads": th, "ok": ok, "secs": t, "diff": diff.stdout.decode()[-300:]})
            if not ok:
                return
            ests.append(t)
        x = {s: os.path.join(W, "x-" + s) for s in SIDES}
        hf(cell, {s: "cd %s && %s -xzf %s" % (shlex.quote(x[s]), shlex.quote(bins[s]), shlex.quote(arch[s])) for s in SIDES},
           max(ests), cwd=W, env=env, shell=True, prepare={s: "rm -rf %s && mkdir %s" % (x[s], x[s]) for s in SIDES})
        for s in SIDES:
            diff = subprocess.run(["diff", "-r", "-q", corpus, x[s]], stdout=subprocess.PIPE)
            say("C", {"side": s, "after": "hyperfine extract round trip", "ok": diff.returncode == 0})
    say("I", {"load_end": load()})


def card_roots():
    return {s: os.path.join(W, "mig-" + s) for s in SIDES}


def job_card_compile():
    demo_compile("bend/main.bend", card_roots()["main"])


def job_card(ds):
    roots = card_roots()
    say("I", {"load": load()})
    for s in SIDES:
        b = demo_build(s, "bend/main.bend", roots[s])
        if b is None:
            return
        os.makedirs(os.path.join(roots[s], "build", "bend"), exist_ok=True)
        os.rename(b[0], os.path.join(roots[s], "build", "bend", "carddemo"))
    data = os.path.join(W, "data", ds)
    env = dict(os.environ, STMT_CARDS="9999")
    if ds == "b250k":
        env["STMT_TX"] = "50"
    ests = []
    for s in SIDES:
        out = os.path.join(W, "out-" + s)
        r, t = timed(["bash", os.path.join(roots[s], "bend", "run-chain.sh"), data, out], cwd=W, env=env, timeout=1800)
        say("C", {"side": s, "rc": r.returncode, "secs": t, "err": r.stderr.decode()[-300:]})
        if r.returncode != 0:
            return
        ests.append(t)
    diff = subprocess.run(["diff", "-r", "-q", os.path.join(W, "out-main"), os.path.join(W, "out-int")], stdout=subprocess.PIPE)
    files = sorted(os.listdir(os.path.join(W, "out-int")))
    say("C", {"identical": diff.returncode == 0, "files": len(files), "diff": diff.stdout.decode()[-300:],
              "md5": {f: md5(os.path.join(W, "out-int", f)) for f in files}})
    if diff.returncode != 0:
        return
    times = {s: os.path.join(W, "times-" + s + ".txt") for s in SIDES}
    # the per-step times (run-chain's TIMES) of every hyperfine run, one file per side
    for s in SIDES:
        open(times[s], "w").close()
    envs = {}
    cmds = {}
    for s in SIDES:
        cmds[s] = "TIMES=%s bash %s %s %s" % (times[s], os.path.join(roots[s], "bend", "run-chain.sh"), data, os.path.join(W, "h-" + s))
    hf(ds, cmds, max(ests), cwd=W, env=env, shell=True)
    steps = {}
    for s in SIDES:
        per = {}
        for l in open(times[s]):
            k, v = l.split()
            per.setdefault(k, []).append(float(v))
        steps[s] = per
    say("R", {"cell": ds + "-steps", "steps": steps})
    # peak RSS of each Bend step: one more chain per side, the binary run under /usr/bin/time -l
    rss = {}
    for s in SIDES:
        b = os.path.join(roots[s], "build", "bend", "carddemo")
        os.rename(b, b + ".real")
        log = os.path.join(W, "rss-" + s + ".txt")
        with open(b, "w") as f:
            f.write("#!/bin/sh\n/usr/bin/time -l -a -o %s %s \"$@\"\n" % (log, b + ".real"))
        os.chmod(b, 0o755)
        r = subprocess.run(["bash", os.path.join(roots[s], "bend", "run-chain.sh"), data, os.path.join(W, "r-" + s)], cwd=W, env=env,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        rss[s] = [int(m) for m in re.findall(r"(\d+)\s+maximum resident set size", open(log).read())] if os.path.exists(log) else []
    say("R", {"cell": ds + "-rss", "steps": ["posttran", "intcalc", "creastmt", "tranrept"], "rss": rss})
    say("I", {"load_end": load()})


def svg_env():
    return dict(os.environ, BEND_LIB=os.path.join(W, "lib"))


def job_svg_compile():
    demo_compile("render.bend", os.path.join(W, "svg"), env=svg_env())


def job_svg():
    sdir = os.path.join(W, "svg")
    say("I", {"load": load()})
    bins = {}
    for s in SIDES:
        b = demo_build(s, "render.bend", sdir, env=svg_env())
        if b is None:
            return
        bins[s] = b[0]
    fx = sorted(f for f in os.listdir(os.path.join(sdir, "fixtures")) if f.endswith(".svg"))
    sums = {}
    ests = []
    for s in SIDES:
        t0 = time.time()
        sums[s] = {}
        for f in fx:
            r = subprocess.run([bins[s]], cwd=sdir, env=dict(os.environ, SVG_INPUT=os.path.join(sdir, "fixtures", f)),
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=600)
            sums[s][f] = [r.returncode, hashlib.md5(r.stdout).hexdigest(), len(r.stdout)]
        ests.append(time.time() - t0)
    same = sums["main"] == sums["int"]
    say("C", {"identical": same, "fixtures": len(fx), "rc_nonzero": [f for f in fx if sums["int"][f][0] != 0],
              "diff": [f for f in fx if sums["main"][f] != sums["int"][f]], "secs": ests})
    if not same:
        return
    loop = "for f in fixtures/*.svg; do SVG_INPUT=$PWD/$f %s > /dev/null || true; done"
    hf("render", {s: loop % shlex.quote(bins[s]) for s in SIDES}, max(ests), cwd=sdir, shell=True)
    say("I", {"load_end": load()})


def main():
    kind = sys.argv[1]
    a = sys.argv[2:]
    {"prog": lambda: job_prog(a[0], a[1].split(",")), "gate": lambda: job_gate(a[0], a[1]), "chk": lambda: job_chk(a[0]),
     "tar-compile": job_tar_compile, "tar": lambda: job_tar(a[0]), "card-compile": job_card_compile,
     "card": lambda: job_card(a[0]), "svg-compile": job_svg_compile, "svg": job_svg}[kind]()
    print("@@DONE", flush=True)


main()
