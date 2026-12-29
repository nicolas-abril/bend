#!/usr/bin/env python3
# gpu.py SPEC : the perf gate's GPU cell for several compilers on one node. SPEC {src, sides, R}. Builds as gates/perf.ts does
# (cc -std=c11 -O3 -DBEND_METAL=1 -x objective-c -fobjc-arc ... Metal), one untimed run each (compiles the shader), R interleaved rounds.
import json,os,re,subprocess,sys,time
def sd(s):  # a side: main = integration; @x = pack side x; else integration with the drafts s (plus-separated) off
    return ("int",{}) if s=="main" else (s[1:],{}) if s[0]=="@" else ("abl",{"BEND_OFF":s.replace("+",",")})
P=os.environ["P"]; W=os.getcwd(); sp=json.loads(sys.argv[1]); src=f"{P}/{sp['src']}"; BUN="/usr/local/bun/bin/bun"
MEM={"tree-bitonic":"768MB","gameoflife":"512MB","kmeans":"768MB","mandelbrot":"512MB","merkle":"768MB","nbody":"768MB","queens":"512MB","raytrace":"512MB","symreg":"512MB","terrain":"1GB"}
say=lambda k,o:print("@@"+k+" "+json.dumps(o),flush=True)
env=dict(os.environ,BEND_NO_TELEMETRY="1"); env.pop("BENDRTS",None)
fl=["+RTS","--gpu",MEM.get(sp["src"].split("/")[1],"on")]
live=[]
for s in sp["sides"]:
    r=subprocess.run([BUN,f"{P}/sides/{sd(s)[0]}/bend2/main.ts",src,"-o",f"{W}/{s}.c"],cwd=W,env=dict(env,**sd(s)[1]),stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if r.returncode: say("F",{"side":s,"stage":"emit","msg":r.stdout.decode()[-300:]}); continue
    r=subprocess.run(f"cc -std=c11 -O3 -DBEND_METAL=1 -x objective-c -fobjc-arc {s}.c -lpthread -framework Metal -framework Foundation -o {s}.b",shell=True,cwd=W,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if r.returncode: say("F",{"side":s,"stage":"cc","msg":r.stdout.decode()[-300:]}); continue
    live.append(s)
if len(live)>1 and live[0]=="main":
    import shutil; shutil.copy(f"{W}/main.b",f"{W}/aa.b"); live.insert(1,"aa")
res={s:[] for s in live}; outs={}
for r in range(-1,sp.get("R",7)):
    o=live[max(r,0)%len(live):]+live[:max(r,0)%len(live)]
    for s in (o[::-1] if r%2 else o):
        t=time.perf_counter(); p=subprocess.run(["/usr/bin/time","-l",f"{W}/{s}.b"]+fl,cwd=W,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=3000); w=time.perf_counter()-t
        lines=[l.strip() for l in p.stdout.decode(errors="replace").split("\n") if l.strip()]
        outs.setdefault(s,set()).add("%d %s"%(p.returncode,lines[-1] if lines else ""))
        if r>=0: res[s].append([round(w,5),int(re.search(r"(\d+)\s+maximum resident",p.stderr.decode())[1])])
say("G",{"src":sp["src"],"res":res,"outs":{s:sorted(v) for s,v in outs.items()}})
