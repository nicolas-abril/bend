#!/usr/bin/env python3
# nodecmp.py SPEC-JSON : several compilers (folders $B/<side>/bend2) on one program, on one node, runs
# interleaved. SPEC: id, src (under $B), kind run|gpu|chk|emit, threads, sides, pads (code positions: a pad of 4*(k+1)
# bytes of nops before the segments; 0 = the C as emitted), reps, flags. Prints one "@@S {json}" line:
# side -> position -> {wall, cycles, instr} lists, and the outputs.
import json, os, re, shlex, subprocess, sys, time
B, W = os.environ["B"], os.getcwd()
sp = json.loads(sys.argv[1])
src = os.path.join(B, sp["src"])
BUN = "/usr/local/bun/bin/bun"
sides, pads, reps, kind = sp["sides"], sp.get("pads", 0), sp.get("reps", 3), sp["kind"]
env = dict(os.environ, BEND_NO_TELEMETRY="1")


def args_of():
    f = os.path.join(os.path.dirname(src), "args.txt")
    if not os.path.exists(f):
        return []
    root = os.path.join(B, "benchmarks")
    suite = os.path.relpath(src, root).split(os.sep)[0]
    d = os.path.join(W, "inputs")
    sh = os.path.join(root, suite, "inputs.sh")
    if os.path.exists(sh):
        subprocess.run(["sh", sh, d], check=True, stdout=subprocess.DEVNULL)
    return [w.replace("$INPUTS", d) for w in open(f).read().split()]


def pad(s, k):
    m = "// Segments\n"
    assert m in s
    return s.replace(m, '__attribute__((used, noinline)) void sg_pad(void) { __asm__ volatile(".rept %d\\n nop\\n .endr"); }\n' % (k + 1) + m, 1)


la = subprocess.run(["sysctl", "-n", "vm.loadavg"], stdout=subprocess.PIPE).stdout.decode().strip()
cmds = {}
for s in sides:
    cc = os.path.join(B, s, "bend2", "main.ts")
    if kind == "chk":
        cmds[(s, 0)] = [BUN, cc, src] + sp.get("extra", [])
        continue
    if kind == "emit":
        cmds[(s, 0)] = [BUN, cc, src, "-o", os.path.join(W, s + ".c")]
        continue
    c = os.path.join(W, s + ".c")
    r = subprocess.run([BUN, cc, src, "-o", c], cwd=os.path.dirname(src), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if r.returncode:
        print("@@F", json.dumps({"side": s, "msg": r.stdout.decode()[-300:]}), flush=True)
        continue
    text = open(c).read()
    if kind == "cc":
        # the build `bend x.bend -o x` runs, timed: clang -std=c11 -O3 x.c -lpthread -lm
        cmds[(s, 0)] = ["clang", "-std=c11", "-O3", c, "-lpthread", "-lm", "-o", os.path.join(W, s)]
        print("@@I", s, os.path.getsize(c), text.count("\n"), flush=True)
        continue
    for k in range(max(pads, 1)):
        f = os.path.join(W, "%s.%d" % (s, k))
        open(f + ".c", "w").write(pad(text, k) if pads else text)
        g = ["-DBEND_METAL=1", "-x", "objective-c", "-fobjc-arc"] if kind == "gpu" else ["-w"]
        l = ["-framework", "Metal", "-framework", "Foundation"] if kind == "gpu" else ["-lm"]
        subprocess.run(["cc", "-std=c11", "-O3"] + g + [f + ".c", "-o", f, "-lpthread"] + l, check=True, stderr=subprocess.DEVNULL)
        os.remove(f + ".c")
        fl = ["--gpu", sp.get("gm", "on")] if kind == "gpu" else ["--threads", str(sp.get("threads", 1)), "--gpu", "off"]
        cmds[(s, k)] = [f, "+RTS"] + fl + ["-RTS"] + args_of()
res = {s: {} for s in sides}
outs = {}
keys = list(cmds)
for r in range(-1, reps):
    for i in range(len(keys)):
        s, k = keys[(i + max(r, 0) * 7) % len(keys)] if r % 2 == 0 else keys[-1 - i]
        if r < 0 and (kind not in ("chk", "emit", "gpu")) and k:
            continue
        t0 = time.perf_counter()
        p = subprocess.run(["/usr/bin/time", "-l"] + cmds[(s, k)], cwd=W, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        dt = time.perf_counter() - t0
        if r < 0:
            continue
        e = p.stderr.decode(errors="replace")
        f = lambda n: int(re.search(r"(\d+)\s+" + n, e).group(1))
        d = res[s].setdefault(str(k), {"wall": [], "cycles": [], "instr": [], "rss": []})
        d["wall"].append(round(dt, 6)); d["cycles"].append(f("cycles elapsed")); d["instr"].append(f("instructions retired")); d["rss"].append(f("maximum resident set size"))
        outs.setdefault(s, set()).add((p.returncode, p.stdout.decode(errors="replace").rstrip("\n")[-200:]))
print("@@S " + json.dumps({"spec": sp, "load": la, "res": res, "outs": {s: sorted(map(list, o)) for s, o in outs.items()}}), flush=True)
