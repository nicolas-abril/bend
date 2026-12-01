# A node rebuilt in the cell of an owned node it matched writes only the
# words that change (ctr_build's keep): each kept word is the local read
# from that same cell, at the same place. cross builds from two matched
# nodes at once (a word from the other node is written, even if it sits at
# the same place); swap moves fields between places (both written); bump
# runs on a shared node (go keeps p: its cell is not reused, every word is
# written to a fresh node, and p reads as before); wide has three Nat
# words, no packing.
import Base

type P is Data:
  P{a: U32, b: U32, c: U32}

type S is Data:
  S{p: P, q: P}

type R is Data:
  R{x: Nat, y: Nat, z: Nat}

def cross(p: P, q: P) -> S:
  match p:
    case P{a, b, c}:
      match q:
        case P{x, y, z}:
          S{P{x, U32.add(b, 1), z}, P{a, y, U32.add(c, 3)}}

def swap(p: P) -> P:
  match p:
    case P{a, b, c}:
      P{b, a, c}

def bump(p: P) -> P:
  match p:
    case P{a, b, c}:
      P{a, U32.add(b, 1), c}

def sum(p: P) -> U32:
  match p:
    case P{a, b, c}:
      U32.add(U32.mul(a, 7), U32.add(U32.mul(b, 3), c))

def go(+p: P) -> U32:
  U32.add(sum(bump(p)), sum(p))

def turn(n: Nat, s: S, +h: U32) -> U32:
  match n:
    case 0n:
      S{p, q} = s
      U32.add(h, U32.add(sum(p), U32.mul(sum(q), 5)))
    case 1n+k:
      S{+p, q} = s
      +g = go(p)
      turn(k, cross(swap(p), q), U32.add(U32.mul(h, 31), g))

def wide(n: Nat, r: R) -> R:
  match n:
    case 0n:
      r
    case 1n+k:
      match r:
        case R{+x, y, z}:
          wide(k, R{x, Nat.add(y, x), z})

def rsum(r: R) -> Nat:
  match r:
    case R{x, y, z}:
      Nat.add(x, Nat.add(y, z))

def main() -> IO(Unit):
  t = turn(20000n, S{P{1, 2, 3}, P{4, 5, 6}}, 0)
  w = rsum(wide(30000n, R{3n, 1n, 9n}))
  IO.print(U32.show(t) ++ " " ++ Nat.show(w))

#|1035104095 90013
