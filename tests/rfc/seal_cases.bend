# seal at first share, the walk's own cases: a constructor with up to 8 box
# words has a case of its own (no loop, no mask), one with more goes through
# the loop. Records of 8 and of 9 trees and a list, 40 of them in a list (the
# spine pushes each record, so past 16 the case hands one to seal_deep), in a
# record beside an array of lists (the case goes down into the array), all
# built unsealed, shared, then read by both sides of a fork. The count is a
# runtime Nat: a literal one unrolls mkr past the arity limit on integration.
import Base

type T is Data:
  L{}
  N{l: T, k: U32, r: T}

type E8 is Data:
  E8{a: T, b: T, c: T, d: T, e: T, f: T, g: T, h: T}

type E9 is Data:
  E9{a: T, b: T, c: T, d: T, e: T, f: T, g: T, h: T, i: T}

type M is Data:
  M{x: U32, e: E8, n: E9, xs: List<&2, U32>}

type R is Type:
  R{ms: List<&2, M>, a: Array<List<&2, U32>>}

def tr(+d: Nat, +i: U32) -> T:
  match d:
    case 0n:
      L{}
    case 1n+p:
      N{tr(p, (i * 2 : U32)), i, tr(p, (i * 2 + 1 : U32))}

def row(+n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+p:
      i <> row(p, (i + 1 : U32))

def fill(+n: Nat, +i: U32, a: Array<List<&2, U32>>) -> Array<List<&2, U32>>:
  match n:
    case 0n:
      a
    case 1n+p:
      fill(p, i, Array.set(List<&2, U32>, a, U32.from_nat(p), row(3n, (i + U32.from_nat(p) : U32))))

def mk(+i: U32) -> M:
  M{i, E8{tr(2n, i), tr(1n, (i + 1 : U32)), tr(3n, (i + 2 : U32)), tr(0n, i), tr(2n, (i + 4 : U32)), tr(1n, (i + 5 : U32)), tr(2n, (i + 6 : U32)), tr(3n, (i + 7 : U32))},
    E9{tr(1n, i), tr(2n, (i + 1 : U32)), tr(1n, (i + 2 : U32)), tr(3n, (i + 3 : U32)), tr(0n, i), tr(2n, (i + 5 : U32)), tr(1n, (i + 6 : U32)), tr(2n, (i + 7 : U32)), tr(3n, (i + 8 : U32))},
    row(4n, i)}

def ms(+n: Nat, +i: U32) -> List<&2, M>:
  match n:
    case 0n:
      []
    case 1n+p:
      mk(i) <> ms(p, (i + 3 : U32))

def sum(t: T, +a: U32) -> U32:
  match t:
    case L{}:
      a
    case N{l, k, r}:
      sum(r, (sum(l, (a * 31 : U32)) + k : U32))

def lsum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{x, t}:
      lsum(t, (a * 3 + x : U32))

def e8(e: E8, +s: U32) -> U32:
  match e:
    case E8{a, b, c, d, e, f, g, h}:
      sum(h, sum(g, sum(f, sum(e, sum(d, sum(c, sum(b, sum(a, s))))))))

def e9(e: E9, +s: U32) -> U32:
  match e:
    case E9{a, b, c, d, e, f, g, h, i}:
      sum(i, sum(h, sum(g, sum(f, sum(e, sum(d, sum(c, sum(b, sum(a, s)))))))))

def asum(+n: Nat, g: Array<List<&2, U32>> & List<&2, U32>, +acc: U32) -> U32:
  match n:
    case 0n:
      (b, xs) = g
      lsum(xs, acc)
    case 1n+p:
      (b, xs) = g
      asum(p, Array.get(List<&2, U32>, b, U32.from_nat(p)), lsum(xs, (acc * 7 : U32)))

def msum(m: M, +s: U32) -> U32:
  match m:
    case M{x, e, n, xs}:
      lsum(xs, e9(n, e8(e, (s * 5 + x : U32))))

def all(xs: List<&2, M>, +s: U32) -> U32:
  match xs:
    case Nil{}:
      s
    case Con{m, t}:
      all(t, msum(m, s))

def rsum(r: R, +s: U32) -> U32:
  match r:
    case R{xs, a}:
      asum(3n, Array.get(List<&2, U32>, a, 3), all(xs, s))

def rd(a: Array<R>, +s: U32) -> U32:
  match a:
    case ALeaf{r}:
      rsum(r, s)
    case ANode{l, r}:
      (rd(l, s) + rd(r, s) : U32)

def two(h: Array<R> & Array<R>) -> U32:
  (p, q) = h
  x y = rd(p, 1) rd(q, 2)
  (x + y : U32)

def mkr(+n: Nat, +i: U32) -> R:
  R{ms(n, i), fill(4n, (i + 8 : U32), Array.new(List<&2, U32>, 2n, []))}

def main() -> IO(Unit):
  IO.print(U32.show(two(Array.fork(R, ALeaf{mkr(U32.to_nat(40), 1)}))))

#|2409486401
