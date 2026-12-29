# Many drops in a device's code: every leaf makes 8 lists, and each of 9
# arms reads one or none and drops them all. Metal takes long over each
# copy of a drop's walk, so past a number of them they are calls.
#c+ seg_sink(e, _

import Base

def Ls() -> Data:
  List<&2, U32>

def head(xs: Ls()) -> U32:
  match xs:
    case Nil{}: 0
    case x <> _: x

def pick(k: U32, a: Ls(), b: Ls(), c: Ls(), d: Ls(), e: Ls(), f: Ls(), g: Ls(), h: Ls())
  -> U32:
  match k:
    case 0: head(a)
    case 1: head(b)
    case 2: head(c)
    case 3: head(d)
    case 4: head(e)
    case 5: head(f)
    case 6: head(g)
    case 7: head(h)
    case _: 9

def run(+n: Nat, +i: U32, +a: Ls(), +b: Ls(), +c: Ls(), +d: Ls(), +e: Ls(), +f: Ls(),
  +g: Ls(), +h: Ls()) -> U32:
  match n:
    case 0n: pick((i % 9 : U32), i <> a, i <> b, i <> c, i <> d,
      i <> e, i <> f, i <> g, i <> h)
    case 1n+p:
      x y = run(p, (i * 2 : U32), a, b, c, d, e, f, g, h) run(p, (i * 2 + 1 : U32), a, b, c, d, e, f, g, h)
      (x * 31 + y * 7 + 1 : U32)

def ls(+k: U32) -> Ls():
  k <> (k * 3 : U32) <> Nil{}

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(run!(8n, (k + 1 : U32), ls((k + 1 : U32)), ls((k + 2 : U32)), ls((k + 3 : U32)), ls((k + 4 : U32)), ls((k + 5 : U32)), ls((k + 6 : U32)), ls((k + 7 : U32)), ls((k + 8 : U32)))))
#|1160320962
