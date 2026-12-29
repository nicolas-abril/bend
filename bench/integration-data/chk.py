#!/usr/bin/env python3
# chk.py REPS SIDES FILE : `bend FILE` (check) with every side, interleaved, main between every 6th. FILE under $P.
import json,os,re,subprocess,sys,time
def sd(s): return ("int",{}) if s=="main" else (s[1:],{}) if s[0]=="@" else ("abl",{"BEND_OFF":s.replace("+",",")})
TMO=int(os.environ.get("TMO","1500")); dead=set()
P=os.environ["P"]; reps=int(sys.argv[1]); sides=sys.argv[2].split(","); f=f"{P}/{sys.argv[3]}"
env=dict(os.environ,BEND_NO_TELEMETRY="1",NO_COLOR="1")
res={}; outs={}
for r in range(-1,reps):
    o=[]
    for i,s in enumerate(sides if r%2==0 else sides[::-1]):
        if i%6==0: o.append("main")
        if s!="main": o.append(s)
    for s in o+["main"]:
        if s in dead: continue
        t=time.perf_counter()
        try: p=subprocess.run(["/usr/bin/time","-l","/usr/local/bun/bin/bun",f"{P}/sides/{sd(s)[0]}/bend2/main.ts",f]+os.environ.get("ARGS","").split(),cwd=os.path.dirname(f),env=dict(env,**sd(s)[1]),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=TMO)
        except subprocess.TimeoutExpired: dead.add(s); outs.setdefault(s,set()).add("timeout %d"%TMO); continue
        w=time.perf_counter()-t
        e=p.stderr.decode(errors="replace"); g=lambda n:int(re.search(r"(\d+)\s+"+n,e)[1])
        outs.setdefault(s,set()).add("%d %s"%(p.returncode,p.stdout.decode(errors="replace").strip()[-80:]))
        if r>=0: res.setdefault(s,[]).append([round(w,4),g("instructions retired"),g("maximum resident")>>20])
print("@@K "+json.dumps({"f":sys.argv[3],"res":res,"outs":{s:sorted(v) for s,v in outs.items()}}),flush=True)
