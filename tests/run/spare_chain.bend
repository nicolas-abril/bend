# A spare passed down a chain of natives (spare_cand): walk frees the LCon
# it took apart and calls d4, which allocates only through d3, d2, d1 and
# put, each emitted after its caller. What a native allocates is closed
# over the natives that call it (alc_add), whichever is emitted first, so
# walk hands d4 its cell even though d4's allocation is found four calls
# down: main reaches d1 first, then d2, d3 and d4 through ever longer
# chains of wrappers, and walk last, so walk's code and each native's are
# emitted before the natives they call, in every round. ev and od (unsafe: a forward call) call each other (a cycle of natives): what they allocate
# closes over the cycle, and neither is handed a cell, since both loop.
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

def d3(p: P, acc: L) -> L:
  match p:
    case P{+a, b, c}:
      d2(P{a, U32.xor(b, a), c}, acc)

def d4(p: P, acc: L) -> L:
  match p:
    case P{a, +b, c}:
      d3(P{a, b, U32.add(c, b)}, acc)

def walk(xs: L, acc: L) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk(t, d4(p, acc))

@unsafe
def ev(n: Nat, p: P, acc: L) -> L:
  match n:
    case 0n:
      put(acc, p)
    case 1n+k:
      od(k, bump(p), acc)

@unsafe
def od(n: Nat, +p: P, acc: L) -> L:
  match n:
    case 0n:
      acc
    case 1n+k:
      ev(k, p, LCon{p, acc})

def walk2(xs: L, acc: L, +n: Nat) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk2(t, ev(n, p, acc), n)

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

# wrappers that put each native one level further from main than the one
# it calls (defs are emitted callers first by that distance)
def w2(p: P, acc: L) -> L:
  d2(p, acc)

def w3b(p: P, acc: L) -> L:
  d3(p, acc)

def w3(p: P, acc: L) -> L:
  w3b(p, acc)

def w4c(p: P, acc: L) -> L:
  d4(p, acc)

def w4b(p: P, acc: L) -> L:
  w4c(p, acc)

def w4(p: P, acc: L) -> L:
  w4b(p, acc)

def go3(xs: L) -> L:
  again(40n, xs)

def go2(xs: L) -> L:
  go3(xs)

def go1(xs: L) -> L:
  go2(xs)

def go(xs: L) -> L:
  go1(xs)

def main() -> IO(Unit):
  do IO<Unit>:
    t : Nat <- IO.now()
    +z : U32 = U32.from_nat(Nat.mod(t, 1n))
    IO.print(U32.show(lsum(w4(P{z, 7, 8}, w3(P{z, 5, 6}, w2(P{z, 3, 4},
      d1(P{z, 1, 2}, LNil{})))), 0)) ++ " "
      ++ U32.show(lsum(go(make(500n, U32.add(z, 1), LNil{})), 0)) ++ " "
      ++ U32.show(lsum(walk2(make(60n, U32.add(z, 2), LNil{}), LNil{}, 5n), 0)))

#|5620615 1033191306 772688154
