# A flat generic def called at a record or word type runs as a copy at that
# instance's layout. Shared records (one value passed twice, kept in a list,
# read again after the call), a record holding a list, a fork whose two sides
# call the same copy, a self-call that keeps the instance (a loop) and one
# that grows it (polymorphic recursion, also through a wrapper of the same
# words, where copies must stop) must all give the same results.
import Base

type V3 is Data:
  V3{x: U32, y: U32, z: U32}

type UL is Data:
  UC{h: U32, t: UL}
  UN{}

type Tagged is Data:
  Tagged{t: U32, xs: UL}

def ul_sum(xs: UL) -> U32:
  match xs:
    case UC{h, t}:
      (h + ul_sum(t) : U32)
    case UN{}:
      0

type Two<-A: Data> is Data:
  Two{a: A, b: A}

def sum3(v: V3) -> U32:
  V3{+x, +y, +z} = v
  (x + y * 3 + z * 7 : U32)

def tsum(t: Tagged) -> U32:
  Tagged{+t, xs} = t
  (t + ul_sum(xs) : U32)

def first(-A: Data, p: Two<A>) -> A:
  match p:
    case Two{a, b}:
      a

def swap(-A: Data, +n: Nat, a: A, b: A) -> A:
  match n:
    case 0n:
      a
    case 1n+p:
      swap(A, p, b, a)

def deep(-A: Data, +n: Nat, +x: A, +s: U32) -> U32:
  match n:
    case 0n:
      s
    case 1n+p:
      deep(Two<A>, p, Two{x, x}, (s * 3 + 1 : U32))

type Wrap<-A: Data> is Data:
  Wrap{v: A}

def wrapn(-A: Data, +n: Nat, +x: A, +s: U32) -> U32:
  match n:
    case 0n:
      s
    case 1n+p:
      wrapn(Wrap<A>, p, Wrap{x}, (s * 5 + 2 : U32))

def step(+i: U32, +acc: U32) -> U32:
  +v : V3 = V3{i, (i + 1 : U32), (i * 2 : U32)}
  +w : V3 = V3{(i * 5 : U32), 4, i}
  +a : U32 = sum3(Bool.pick(V3, U32.is_lt(U32.and(i, 3), 2), v, w))
  +b : U32 = sum3(first(V3, Two{w, v}))
  +c : U32 = sum3(swap(V3, U32.to_nat(U32.and(i, 7)), v, w))
  +d : U32 = (sum3(v) + sum3(w) : U32)
  +l : Nat = List.length(&1, V3, [v, w, v])
  +t : U32 = tsum(swap(Tagged, U32.to_nat(U32.and(i, 3)), Tagged{i, UC{1, UC{2, UC{i, UN{}}}}}, Tagged{7, UC{i, UN{}}}))
  +g : U32 = deep(V3, U32.to_nat(U32.and(i, 3)), v, i)
  +u : U32 = Bool.pick(U32, U32.is_lt(i, 50), i, 9)
  +r : U32 = wrapn(V3, U32.to_nat(U32.and(i, 3)), v, i)
  (acc * 31 + a + b * 2 + c * 3 + d + U32.from_nat(l) + t + g + u + r : U32)

def run(+n: Nat, +i: U32, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      run(p, (i + 1 : U32), step(i, acc))

def half(+k: Nat, +i: U32) -> U32:
  match k:
    case 0n:
      run(64n, i, 0)
    case 1n+e:
      a b = half(e, (i * 2 : U32)) half(e, (i * 2 + 1 : U32))
      U32.xor(a, (b * 3 : U32))

def main() -> U32:
  (run(100n, 0, 1) + half(3n, 1) : U32)

#|796985964
