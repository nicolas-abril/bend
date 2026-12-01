# Fusion of a consumer with its producer (c(p(xs)) runs as c<p) where it
# meets the other passes: a producer that forks into a consumer that loops
# (not fused: the loop would run the fork's calls one after the other), an
# erased field before the live ones, a closed call literal folding may run,
# a field the arm reads twice, a nested pattern, a producer that ends in a
# call, a default arm, a chain past three levels, a lambda through a Base
# map, a consumer that builds (tail modulo cons) and one that forks. Every
# size comes from the command line's length (1 in the harness).
import Base

type L is Data:
  N{}
  C{h: U32, t: L}

type T is Data:
  Tip{v: U32}
  Fork{l: T, r: T}

type E is Data:
  EN{}
  EC{-n: Nat, v: U32, -m: Nat, t: E}

type TL is Data:
  TN{}
  TC{t: T, rest: TL}

def grow(+d: Nat, +s: U32) -> T:
  match d:
    case 0n:
      Tip{(s * 2654435761 : U32)}
    case 1n+p:
      Fork{grow(p, (s * 3 + 1 : U32)), grow(p, (s * 5 + 2 : U32))}

def tsum(t: T) -> U32:
  match t:
    case Tip{v}:
      v
    case Fork{l, r}:
      ((tsum(l) * 7 : U32) + tsum(r) : U32)

# two calls in the result: a fork
def trees(k: Nat, +d: Nat, +i: U32) -> TL:
  match k:
    case 0n:
      TN{}
    case 1n+p:
      TC{grow(d, i), trees(p, d, (i + 1 : U32))}

# a loop over the list
def tfold(ts: TL, +acc: U32) -> U32:
  match ts:
    case TN{}:
      acc
    case TC{t, rest}:
      tfold(rest, U32.xor((acc * 33 : U32), tsum(t)))

def mk(n: Nat, +i: U32) -> L:
  match n:
    case 0n:
      N{}
    case 1n+p:
      C{(i * 31 + 7 : U32), mk(p, (i + 1 : U32))}

def sum(l: L, +a: U32) -> U32:
  match l:
    case N{}:
      a
    case C{h, t}:
      sum(t, (a * 31 + h : U32))

def inc(l: L) -> L:
  match l:
    case N{}:
      N{}
    case C{h, t}:
      C{(h * 3 + 1 : U32), inc(t)}

def ecount(n: Nat, +i: U32) -> E:
  match n:
    case 0n:
      EN{}
    case 1n+p:
      EC{p, (i * 17 : U32), n, ecount(p, (i + 3 : U32))}

def esum(e: E, +a: U32) -> U32:
  match e:
    case EN{}:
      a
    case EC{n, v, m, t}:
      esum(t, (a * 5 + v : U32))

def heavy(n: Nat, +i: U32) -> U32:
  match n:
    case 0n:
      i
    case 1n+p:
      heavy(p, (i * 1103515245 + 12345 : U32))

def hl(n: Nat, +i: U32) -> L:
  match n:
    case 0n:
      N{}
    case 1n+p:
      C{heavy(50n, i), hl(p, (i + 1 : U32))}

# reads its field twice
def sq(l: L, +a: U32) -> U32:
  match l:
    case N{}:
      a
    case C{+h, t}:
      sq(t, (a + h * h : U32))

# a nested pattern
def pairs(l: L) -> U32:
  match l:
    case C{a, C{b, t}}:
      ((a * b : U32) + pairs(t) : U32)
    case C{a, N{}}:
      a
    case N{}:
      0

# ends in a call of a def that is not recursive
def tail3(+i: U32) -> L:
  C{i, C{(i + 1 : U32), C{(i + 2 : U32), N{}}}}

def mkt(n: Nat, +i: U32) -> L:
  match n:
    case 0n:
      tail3(i)
    case 1n+p:
      C{i, mkt(p, (i * 2 : U32))}

# a default arm
def heads(l: L) -> U32:
  match l:
    case C{h, t}:
      (h + heads(t) : U32)
    case _:
      1

def lsum(xs: List<U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case h <> t:
      lsum(t, (a * 3 + h : U32))

def upto(n: Nat, +i: U32) -> List<U32>:
  match n:
    case 0n:
      []
    case 1n+p:
      i <> upto(p, (i + 1 : U32))

def bump(t: T, +k: U32) -> T:
  match t:
    case Tip{v}:
      Tip{U32.xor(v, k)}
    case Fork{l, r}:
      a b = bump(l, k) bump(r, k)
      Fork{a, b}

def run(+k: Nat) -> String:
  +z = U32.from_nat(k)
  U32.show(tfold(trees(Nat.mul(k, 40n), Nat.mul(k, 8n), z), 1)) ++ " "
    ++ U32.show(esum(ecount(Nat.mul(k, 500n), z), 3)) ++ " "
    ++ U32.show(sum(mk(5n, 9), 0)) ++ " "
    ++ U32.show(sq(hl(Nat.mul(k, 300n), z), 0)) ++ " "
    ++ U32.show(pairs(mk(Nat.mul(k, 301n), z))) ++ " "
    ++ U32.show(sum(mkt(Nat.mul(k, 20n), z), 0)) ++ " "
    ++ U32.show(heads(mk(Nat.mul(k, 77n), z))) ++ " "
    ++ U32.show(sum(inc(inc(inc(inc(mk(Nat.mul(k, 1000n), z))))), 0)) ++ " "
    ++ U32.show(lsum(List.map(~U32, ~U32, ~(x => (x * 3 + 7 : U32)), upto(Nat.mul(k, 600n), z)), 0)) ++ " "
    ++ U32.show(tsum(bump(bump(grow(Nat.mul(k, 12n), z), 5), 9)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    IO.print(run(List.length(&1, String, args)))

#|1057893633 4108151273 273917340 2278376978 60921392 2923795020 93633 2993326924 1110638660 3238058496
