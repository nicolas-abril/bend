# A node rebuilt in the cell of an owned node it matched writes only the
# words that change (ctr_build's keep): each kept word is the local read
# from that same cell, at the same place. cross takes two cells apart and
# builds two nodes (a word from the other cell is written, even where it
# sits at the same place); swap moves fields between places (both
# written); bumps runs on a shared list (twice keeps it: its cells are not
# reused, every word goes to a fresh node, and the list reads as before);
# wide has three Nat words, no packing.
import Base

type P is Data:
  P{a: U32, b: U32, c: U32}

type L is Data:
  LNil{}
  LCon{p: P, t: L}

type R is Data:
  RNil{}
  RCon{x: Nat, y: Nat, z: Nat, t: R}

def cross(xs: L, acc: L) -> L:
  match xs:
    case LCon{P{a, b, c}, LCon{P{x, y, z}, t}}:
      cross(t, LCon{P{a, y, U32.add(c, 3)}, LCon{P{x, U32.add(b, 1), z}, acc}})
    case r:
      acc

def swap(xs: L) -> L:
  match xs:
    case LNil{}:
      LNil{}
    case LCon{P{a, b, c}, t}:
      LCon{P{b, a, c}, swap(t)}

def bumps(xs: L) -> L:
  match xs:
    case LNil{}:
      LNil{}
    case LCon{P{a, b, c}, t}:
      LCon{P{a, U32.add(b, 1), c}, bumps(t)}

def lsum(xs: L, +h: U32) -> U32:
  match xs:
    case LNil{}:
      h
    case LCon{P{a, b, c}, t}:
      lsum(t, U32.add(U32.mul(h, 31), U32.add(U32.mul(a, 7), U32.add(U32.mul(b, 3), c))))

def twice(+xs: L) -> U32:
  U32.add(lsum(bumps(xs), 0), lsum(xs, 0))

def make(n: Nat, +i: U32, acc: L) -> L:
  match n:
    case 0n:
      acc
    case 1n+k:
      make(k, U32.add(i, 1), LCon{P{i, U32.mul(i, 3), U32.add(i, 5)}, acc})

# fusion (a consumer run on its producer's results) does not see through
# built, so cross and swap each take cells apart
def built(xs: L) -> L:
  xs

def turn(n: Nat, xs: L, +h: U32) -> U32:
  match n:
    case 0n:
      U32.add(h, lsum(xs, 0))
    case 1n+k:
      +ys = cross(built(swap(xs)), LNil{})
      turn(k, ys, U32.add(U32.mul(h, 31), twice(ys)))

def wide(r: R) -> R:
  match r:
    case RNil{}:
      RNil{}
    case RCon{+x, y, z, t}:
      RCon{x, Nat.add(y, x), z, wide(t)}

def rmake(+n: Nat, acc: R) -> R:
  match n:
    case 0n:
      acc
    case 1n+k:
      rmake(k, RCon{k, Nat.mul(k, 2n), 9n, acc})

def wides(n: Nat, r: R) -> R:
  match n:
    case 0n:
      r
    case 1n+k:
      wides(k, wide(r))

def rsum(r: R, +h: Nat) -> Nat:
  match r:
    case RNil{}:
      h
    case RCon{x, y, z, t}:
      rsum(t, Nat.mod(Nat.add(Nat.mul(h, 3n), Nat.add(x, Nat.add(y, z))), 1000003n))

def main() -> IO(Unit):
  t = turn(60n, make(300n, 1, LNil{}), 0)
  w = rsum(wides(40n, rmake(50n, RNil{})), 0n)
  IO.print(U32.show(t) ++ " " ++ Nat.show(w))

#|853236698 706370
