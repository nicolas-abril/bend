#!/usr/bin/env python3
# emit.py REPS SIDES SRC... : emits each SRC (under $P) with every side, interleaved, main before every 8th side. Prints per SRC
# side -> {ms[], rss, rc, sha (C text), host, dev (hashes of the C preprocessed for the CPU and for Metal), size}
import sys,os,subprocess,hashlib,json,time,re
def sd(s):  # a side: main = integration; @x = pack side x; else integration with the drafts s (plus-separated) off
    return ("int",{}) if s=="main" else (s[1:],{}) if s[0]=="@" else ("abl",{"BEND_OFF":s.replace("+",",")})
P=os.environ["P"]; reps=int(sys.argv[1]); sides=sys.argv[2].split(","); srcs=sys.argv[3:]
env=dict(os.environ,BEND_NO_TELEMETRY="1",BUN_JSC_forceRAMSize="3000000000",BEND_LIB=os.getcwd()+"/nolib",NO_COLOR="1")
H=lambda b:hashlib.sha1(b).hexdigest()[:14]
def order(r):
    o=[]; s=sides if r%2==0 else sides[::-1]
    for i,x in enumerate(s):
        if i%8==0: o.append("main")
        if x!="main": o.append(x)
    return o+["main"]
def pp(t,dev):
    if dev: t=re.sub(rb'(?m)^\s*#\s*(include|import)\b.*$',b'',t)
    a=["cc","-E","-P","-w","-O3","-std=c11","-x","c"]+(["-D__METAL_VERSION__=320"] if dev else [])+["-"]
    r=subprocess.run(a,input=t,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    return H(r.stdout) if r.returncode==0 else "ERR "+r.stderr.decode()[-200:]
for n,src in enumerate(srcs):
    res={}; seen={}
    for r in range(-1 if n==0 else 0,reps):
        for s in order(r):
            if os.path.exists("o.c"): os.remove("o.c")
            f=f"{P}/{src}"
            t=time.perf_counter()
            try: p=subprocess.run(["/usr/bin/time","-l","/usr/local/bun/bin/bun",f"{P}/sides/{sd(s)[0]}/bend2/main.ts",f,"-o",os.getcwd()+"/o.c"],cwd=os.path.dirname(f),env=dict(env,**sd(s)[1]),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=600)
            except subprocess.TimeoutExpired: res[s]={"rc":"timeout","ms":[]}; continue
            w=time.perf_counter()-t
            if r<0: continue
            e=p.stderr.decode(errors="replace"); d=res.setdefault(s,{"ms":[],"rss":0,"rc":p.returncode})
            d["ms"].append(round(w*1000,1)); m=re.search(r"(\d+)\s+maximum resident",e); d["rss"]=max(d["rss"],int(m[1])>>20)
            if p.returncode or not os.path.exists("o.c"): d["rc"]=p.returncode or "noc"; d["err"]=(p.stdout.decode(errors="replace")+e)[:400]; continue
            t=open("o.c","rb").read(); h=H(t)
            if d.get("sha",h)!=h: d["unstable"]=1
            d["sha"]=h; d["size"]=len(t)
            if h not in seen: seen[h]=(pp(t,0),pp(t,1))
            d["host"],d["dev"]=seen[h]
    print("@@E "+json.dumps({"src":src,"res":res}),flush=True)
