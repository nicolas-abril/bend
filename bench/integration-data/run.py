#!/usr/bin/env python3
# run.py SPEC : times several compilers' builds of one program on one node. SPEC {src, sides:[main,...], th:[1,10], R, P, root?}
# For every side: emit, real build (timed, twice; main between), then the same C with a pad of nops before the segments as assembly,
# so 16 code positions only cost an assembler run each. A side whose padded assembly equals main's is reported as same code and not run.
# main runs twice as "main" and "aa" (the same binary) for the noise floor. Prints @@V, @@R, @@F lines.
import json,os,re,subprocess,sys,time,hashlib
def sd(s):  # a side: main = integration; @x = pack side x; else integration with the drafts s (plus-separated) off
    return ("int",{}) if s=="main" else (s[1:],{}) if s[0]=="@" else ("abl",{"BEND_OFF":s.replace("+",",")})
P=os.environ["P"]; W=os.getcwd(); sp=json.loads(sys.argv[1]); src=f"{P}/{sp['src']}"; sides=sp["sides"]; BUN="/usr/local/bun/bin/bun"
env=dict(os.environ,BEND_NO_TELEMETRY="1",BEND_LIB=W+"/nolib"); env.pop("BENDRTS",None)
say=lambda k,o:print("@@"+k+" "+json.dumps(o),flush=True)
def args_of():
    f=os.path.join(os.path.dirname(src),"args.txt")
    if not os.path.exists(f): return []
    root=P+"/benchmarks"; suite=os.path.relpath(src,root).split(os.sep)[0]; d=W+"/inputs"; sh=f"{root}/{suite}/inputs.sh"
    if os.path.exists(sh): subprocess.run(["sh",sh,d],check=True,stdout=subprocess.DEVNULL)
    return [w.replace("$INPUTS",d) for w in open(f).read().split()]
def expected():
    d=os.path.dirname(src)
    for p in (d+"/expected.txt",os.path.dirname(d)+"/expected.txt"):
        if os.path.exists(p): return open(p).read().rstrip("\n")
la=subprocess.run(["sysctl","-n","vm.loadavg"],stdout=subprocess.PIPE).stdout.decode().strip()
A=args_of(); exp=expected(); CC=["cc","-std=c11","-O3","-w"]; L=["-lpthread","-lm"]
M='// Segments\n'; PAD='__attribute__((used, noinline)) void sg_pad(void) { __asm__ volatile(""); }\n'
bins={}; asmh={}; cc={s:[] for s in sides}; bad=set(); same=[]
for s in sides:
    r=subprocess.run([BUN,f"{P}/sides/{sd(s)[0]}/bend2/main.ts",src,"-o",f"{W}/{s}.c"],cwd=os.path.dirname(src),env=dict(env,**sd(s)[1]),stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if r.returncode: say("F",{"side":s,"stage":"emit","msg":r.stdout.decode()[-300:]}); bad.add(s); continue
    t=open(f"{W}/{s}.c").read()
    if M not in t: say("F",{"side":s,"stage":"pad","msg":"no marker"}); bad.add(s); continue
    open(f"{W}/{s}.p.c","w").write(t.replace(M,PAD+M,1))
    r=subprocess.run(CC+["-S",f"{s}.p.c","-o",f"{s}.s"],cwd=W,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if r.returncode: say("F",{"side":s,"stage":"cc","msg":r.stdout.decode()[-300:]}); bad.add(s); continue
    asmh[s]=hashlib.sha1(re.sub(rb'(?m)^\s*\.file.*$',b'',open(f"{W}/{s}.s","rb").read())).hexdigest()
if "main" in bad: sys.exit(1)
ok=[s for s in sides if s not in bad]
for r in range(2):
    for i,s in enumerate(ok if r==0 else ok[::-1]):
        for x in ([s] if i%4 or s=="main" else ["main",s]):
            t0=time.perf_counter(); q=subprocess.run(CC+[f"{x}.c","-o",f"{x}.b"]+L,cwd=W,stdout=subprocess.PIPE,stderr=subprocess.STDOUT); cc[x].append(round(time.perf_counter()-t0,4))
            if q.returncode: say("F",{"side":x,"stage":"cc","msg":q.stdout.decode()[-300:]}); bad.add(x)
rep={}
for s in ok:
    if s in bad: continue
    if s!="main" and asmh[s] in rep: same.append([s,rep[asmh[s]]]); continue
    rep[asmh[s]]=s
run=[s for s in ok if s not in bad and s not in [x[0] for x in same]]
say("V",{"cc":cc,"same":same,"load":la,"bsize":{s:os.path.getsize(f"{W}/{s}.b") for s in run}})
for s in run: os.path.exists(f"{W}/{s}.p.c") and os.remove(f"{W}/{s}.p.c")
def pads(s,k):
    f=f"{W}/{s}.{k}"
    t=open(f"{W}/{s}.s").read(); assert t.count("\n_sg_pad:")==1
    open(f+".s","w").write(t.replace("\n_sg_pad:","\n_sg_pad:\n\t.rept %d\n\tnop\n\t.endr"%(k+1),1))
    subprocess.run(["cc",f+".s","-o",f]+L,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); os.remove(f+".s")
    subprocess.run([f,"+RTS","--help"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
if len(run)>1:
    import shutil
    run.insert(1,"aa"); shutil.copy(f"{W}/main.b",f"{W}/aa.b"); shutil.copy(f"{W}/main.s",f"{W}/aa.s")
    PN=sp.get("P",16); ST=(16//PN)*sp.get("S",1)
    for s in run:
        subprocess.run([f"{W}/{s}.b","+RTS","--help"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for k in range(PN): pads(s,k*ST)
    rex={n:re.compile(r"(\d+)\s+"+m) for n,m in (("c","cycles elapsed"),("i","instructions retired"),("m","maximum resident"))}
    wrong={}
    def go(b,th):
        t0=time.perf_counter()
        try: p=subprocess.run(["/usr/bin/time","-l",b,"+RTS","--threads",str(th),"--gpu","off","-RTS"]+A,cwd=W,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=600)
        except subprocess.TimeoutExpired: return None,"timeout",-1
        w=time.perf_counter()-t0; e=p.stderr.decode(errors="replace")
        return [round(w,6)]+[int(rex[n].search(e)[1]) for n in ("c","i","m")],p.stdout.decode(errors="replace").rstrip("\n"),p.returncode
    for th in sp["th"]:
        res={s:{"e":[],"p":[]} for s in run}; want=exp; live=list(run)
        def one(s,b,key):
            global want
            x,o,rc=go(b,th)
            if want is None and s=="main": want=o
            if rc or (want is not None and o!=want): wrong.setdefault(f"{s}@{th}",[rc,o[-160:]]); live.remove(s); return
            if key: res[s][key].append(x)
        for s in list(live): one(s,f"{W}/{s}.b",None)
        for r in range(sp.get("R",5)):
            o=live[r%len(live):]+live[:r%len(live)]
            for s in (o[::-1] if r%2 else o): s in live and one(s,f"{W}/{s}.b","e")
        for k in range(PN):
            o=live[k%len(live):]+live[:k%len(live)]
            for s in (o[::-1] if k%2 else o): s in live and one(s,f"{W}/{s}.{k*ST}","p")
        say("R",{"th":th,"res":res,"wrong":wrong,"src":sp["src"],"noexp":exp is None})
