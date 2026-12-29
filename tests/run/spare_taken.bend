# A spare taken from a shared type's node (ctr_take: its cell when the node
# was the last reference, none while it is shared) is passed to a native
# that allocates, through natives that do not: each copy builds in the cell
# when there is one and allocates otherwise. trip returns its list three
# times, so L is a shared type: one takes the same node apart three times,
# twice while it is shared (no cell: the copies allocate) and then as its
# own (its cell). walk, a loop, meets shared nodes in its borrowed copy and
# takes apart its own (a cell each).
import Base

type P is Data:
  P{a: U32, b: U32, c: U32}

type L is Data:
  LNil{}
  LCon{p: P, t: L}

def bump(p: P) -> P:
  match p:
    case P{+a, b, c}:
      P{a, U32.add(b, a), c}

def put(acc: L, p: P) -> L:
  LCon{p, acc}

def d1(p: P, acc: L) -> L:
  put(acc, bump(p))

def d2(p: P, acc: L) -> L:
  match p:
    case P{a, b, +c}:
      d1(P{U32.add(a, c), b, c}, acc)

def walk(xs: L, acc: L) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk(t, d2(p, acc))

def lsum(xs: L, +h: U32) -> U32:
  match xs:
    case LNil{}:
      h
    case LCon{P{a, b, c}, t}:
      lsum(t, U32.add(U32.mul(h, 31), U32.add(U32.mul(a, 7), U32.add(U32.mul(b, 3), c))))

def make(n: Nat, +i: U32, acc: L) -> L:
  match n:
    case 0n:
      acc
    case 1n+k:
      make(k, U32.add(i, 1), LCon{P{i, U32.mul(i, 3), U32.add(i, 5)}, acc})

def again(n: Nat, xs: L) -> L:
  match n:
    case 0n:
      xs
    case 1n+k:
      again(k, walk(walk(xs, LNil{}), LNil{}))

def trip(+xs: L) -> L & L & L:
  (xs, xs, xs)

def one(xs: L, acc: L) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      d2(p, acc)

def three(r: L & L & L) -> U32:
  (a, b, c) = r
  lsum(one(c, one(b, one(a, LNil{}))), 0)

def both(r: L & L) -> U32:
  (a, b) = r
  U32.add(lsum(walk(a, LNil{}), 0), U32.mul(lsum(walk(b, LNil{}), 0), 3))

def pair(+xs: L) -> L & L:
  (xs, xs)

def main() -> IO(Unit):
  do IO<Unit>:
    t : Nat <- IO.now()
    +z : U32 = U32.from_nat(Nat.mod(t, 1n))
    IO.print(U32.show(lsum(again(30n, make(400n, U32.add(z, 1), LNil{})), 0))
      ++ " " ++ U32.show(both(pair(make(900n, U32.add(z, 2), LNil{}))))
      ++ " " ++ U32.show(three(trip(make(5n, U32.add(z, 3), LNil{})))))

#|662394856 2419025392 263145
