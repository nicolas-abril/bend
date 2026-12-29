#!/usr/bin/env python3
"""shapes.py OUTDIR : small programs, one per (how the string is made) x (what reads it)."""
import sys,os
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
BASE='''import Base

def chr(+n: U32) -> Char:
  Chr{n}

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def tok(m: Nat) -> String:
  match m:
    case 0n: "div"
    case 1n: "br"
    case 2n: "span"
    case _: "wbr"

# the same chars, built at run time
def tokb(m: Nat, +k: U32) -> String:
  match m:
    case 0n: SCon{Chr{(100 + k : U32)}, SCon{Chr{(105 + k : U32)}, SCon{Chr{(118 + k : U32)}, SNil{}}}}
    case 1n: SCon{Chr{(98 + k : U32)}, SCon{Chr{(114 + k : U32)}, SNil{}}}
    case 2n: SCon{Chr{(115 + k : U32)}, SCon{Chr{(112 + k : U32)}, SCon{Chr{(97 + k : U32)}, SCon{Chr{(110 + k : U32)}, SNil{}}}}}
    case _: SCon{Chr{(119 + k : U32)}, SCon{Chr{(98 + k : U32)}, SCon{Chr{(114 + k : U32)}, SNil{}}}}
'''
MK={ # maker: (code, words repetitions divisor)
"lit":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  tok(m)\n",1),
"built":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  tokb(m, k)\n",1),
"one":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  match m:\n    case 0n: SCon{Chr{(97 + k : U32)}, SNil{}}\n    case 1n: \"b\"\n    case 2n: SCon{Chr{(98 + k : U32)}, SNil{}}\n    case _: \"\"\n",1),
"long":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  rep(40n, (97 + k : U32), tokb(m, k))\n",10),
"longlit":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  match m:\n    case 0n: \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadiv\"\n    case 1n: \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabr\"\n    case _: \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaspan\"\n",10),
"uni":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  rep(3n, (233 + k : U32), tokb(m, k))\n",2),
"front":("def mk(m: Nat, +k: U32, +sh: String) -> String:\n  SCon{Chr{(98 + k : U32)}, SCon{Chr{(114 + k : U32)}, sh}}\n",1),
}
USE={
"void":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32("+" || ".join(f'String.eq(t, "{w}")' for w in "area base br col embed hr img input link meta source track wbr".split())+")\n",9000),
"eqlit":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.eq(t, \"area\"))\n",60000),
"liteq":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.eq(\"wbr\", t))\n",60000),
"eqvar":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.eq(t, b))\n",40000),
"vareq":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.eq(b, t))\n",40000),
"starts":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.starts_with(t, \"wb\"))\n",40000),
"startsv":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.starts_with(b, t))\n",40000),
"lt":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.is_lt(t, b))\n",20000),
"pat":("def use(+t: String, +b: String) -> U32:\n  match t:\n    case \"area\": 1\n    case \"base\": 2\n    case \"br\": 3\n    case \"span\": 4\n    case \"wbr\": 5\n    case _: 0\n",40000),
"head":("def use(+t: String, +b: String) -> U32:\n  match t:\n    case SCon{Chr{c}, r}: c\n    case SNil{}: 7\n",60000),
"skip":("def skip(s: String, acc: U32) -> U32:\n  match s:\n    case SNil{}: acc\n    case SCon{'r', t}: (acc + 100 : U32)\n    case SCon{c, t}: skip(t, (acc + 1 : U32))\n\ndef use(+t: String, +b: String) -> U32:\n  skip(t, 0)\n",40000),
"rest":("def skip(s: String) -> String:\n  match s:\n    case SNil{}: SNil{}\n    case SCon{'r', t}: t\n    case SCon{c, t}: skip(t)\n\ndef use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.is_empty(skip(t)))\n",30000),
"len":("def use(+t: String, +b: String) -> U32:\n  U32.from_nat(String.length(t))\n",40000),
"empty":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.is_empty(t))\n",80000),
"hash":("def hash(s: String, acc: U32) -> U32:\n  match s:\n    case SNil{}: acc\n    case SCon{Chr{c}, t}: hash(t, ((acc * 31 : U32) + c : U32))\n\ndef use(+t: String, +b: String) -> U32:\n  hash(t, 7)\n",40000),
"has":("def use(+t: String, +b: String) -> U32:\n  Bool.to_u32(String.contains(t, \"pa\"))\n",15000),
"get":("def got(r: Maybe<&2, Char>) -> U32:\n  match r:\n    case Some{Chr{c}}: c\n    case None{}: 3\n\ndef use(+t: String, +b: String) -> U32:\n  got(String.get(t, 1n))\n",30000),
}
TAIL='''
def words(+n: Nat, +k: U32, +sh: String) -> List<&2, String>:
  match n:
    case 0n: []
    case 1n+t:
      +u = t
      mk(Nat.mod(u, 4n), k, sh) <> words(u, k, sh)

def scan(xs: List<&2, String>, +b: String, acc: U32) -> U32:
  match xs:
    case Nil{}: acc
    case +x <> t: scan(t, b, (acc + use(x, b) : U32))

def rounds(n: Nat, +xs: List<&2, String>, +b: String, acc: U32) -> U32:
  match n:
    case 0n: acc
    case 1n+t: rounds(t, xs, b, scan(xs, b, acc))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +b : String = %s
    IO.print(U32.show(rounds(%dn, words(1000n, k, tokb(0n, k)), b, 0)))
'''
# a string made afresh, read once: unique
FRESH='''
def fresh(n: Nat, +k: U32, +sh: String, +b: String, acc: U32) -> U32:
  match n:
    case 0n: acc
    case 1n+t:
      +u = t
      fresh(u, k, sh, b, (acc + use(mk(Nat.mod(u, 4n), k, sh), b) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +b : String = %s
    IO.print(U32.show(fresh(%dn, k, tokb(0n, k), b, 0)))
'''
for m,(mc,dv) in MK.items():
    b="rep(40n, (97 + k : U32), tokb(3n, k))" if m.startswith("long") else "tokb(3n, k)" if m!="uni" else "rep(3n, (233 + k : U32), tokb(3n, k))"
    for u,(uc,n) in USE.items():
        mm=mc
        slow=dv if u not in("eqlit","head","empty","get","void","starts","pat") else 1
        open(f"{out}/{m}-{u}.bend","w").write(BASE+"\n"+mm+"\n"+uc+TAIL%(b,n//slow))
        if u in("eqlit","liteq","eqvar","starts","pat","head","skip","hash","len","lt","void"):
            uo=uc.replace("use(+t:","use(t:") if u not in("void",) else uc
            open(f"{out}/{m}-{u}-fresh.bend","w").write(BASE+"\n"+mm+"\n"+uo+FRESH%(b,min(n,20000)*1000//slow))
