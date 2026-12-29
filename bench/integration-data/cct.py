#!/usr/bin/env python3
# cct.py REPS SIDES SRC... : clang's time for the C each side emits (cc -std=c11 -O3 -w), sides interleaved; one @@T line a program
import json,os,re,subprocess,sys,time
P=os.environ["P"]; reps=int(sys.argv[1]); sides=sys.argv[2].split(","); env=dict(os.environ,BEND_NO_TELEMETRY="1")
for src in sys.argv[3:]:
    f=f"{P}/{src}"; res={s:[] for s in sides}; sz={}
    for i,s in enumerate(sides):
        d="int" if s=="main" else s[1:]
        r=subprocess.run(["/usr/local/bun/bin/bun",f"{P}/sides/{d}/bend2/main.ts",f,"-o",f"{os.getcwd()}/s{i}.c"],cwd=os.path.dirname(f),env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
        if r.returncode: print("@@F",src,s,r.stdout.decode()[-300:].replace("\n"," "),flush=True); sys.exit(1)
        sz[s]=os.path.getsize(f"s{i}.c")
    for r in range(-1,reps):
        for i in (range(len(sides)) if r%2 else reversed(range(len(sides)))):
            t=time.perf_counter(); q=subprocess.run(["/usr/bin/time","-l","cc","-std=c11","-O3","-w",f"s{i}.c","-o",f"s{i}.b","-lpthread","-lm"],stderr=subprocess.PIPE); w=time.perf_counter()-t
            if r>=0: res[sides[i]].append([round(w,4),int(re.search(r"(\d+)\s+maximum resident",q.stderr.decode())[1])>>20])
    print("@@T "+json.dumps({"src":src,"res":res,"csize":sz,"bsize":{s:os.path.getsize(f"s{i}.b") for i,s in enumerate(sides)}}),flush=True)
