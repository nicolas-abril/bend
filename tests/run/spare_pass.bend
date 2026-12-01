# A native call is handed the cell of a node its caller matched and would
# free (spare_cand): put builds the LCon walk took apart, in that cell, and
# keeps the words bump passed through unchanged (its result words 0 and 2
# are its parameter words: pts). pick returns a parameter word on one path
# and another word on the other, so its results are not taken for its
# arguments. fill loops and builds a node per turn: it is never handed a
# cell, though walk4 holds one as it calls it. shift builds one node only
# on one path and frees the cell on the other. twice takes two nodes apart
# and builds two.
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

def pick(p: P, f: Bool) -> P:
  match p:
    case P{a, b, c}:
      match f:
        case True{}:
          P{a, b, c}
        case False{}:
          P{c, U32.add(b, 1), a}

def put(acc: L, p: P) -> L:
  LCon{p, acc}

def step(p: P, acc: L) -> L:
  put(acc, bump(p))

def flip(p: P, acc: L, f: Bool) -> L:
  put(acc, pick(p, f))

def shift.at(a: U32, b: U32, c: U32, acc: L, lt: Bool) -> L:
  match lt:
    case True{}:
      LCon{P{a, U32.add(b, 7), c}, acc}
    case False{}:
      acc

def shift(p: P, acc: L) -> L:
  match p:
    case P{a, +b, c}:
      shift.at(a, b, c, acc, U32.is_lt(b, 1000))

def walk(xs: L, acc: L) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk(t, step(p, acc))

def walk2(xs: L, acc: L, +f: Bool) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk2(t, flip(p, acc, f), Bool.not(f))

def walk3(xs: L, acc: L) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk3(t, shift(p, acc))

def fill(n: Nat, acc: L, +p: P) -> L:
  match n:
    case 0n:
      acc
    case 1n+k:
      fill(k, LCon{p, acc}, p)

def walk4(xs: L, acc: L, +n: Nat) -> L:
  match xs:
    case LNil{}:
      acc
    case LCon{p, t}:
      walk4(t, fill(n, acc, p), n)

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
      again(k, walk2(walk(xs, LNil{}), LNil{}, True{}))

def twice(xs: L) -> L:
  match xs:
    case LCon{p, LCon{q, t}}:
      LCon{q, LCon{bump(p), twice(t)}}
    case r:
      r

def drain(n: Nat, xs: L) -> L:
  match n:
    case 0n:
      xs
    case 1n+k:
      drain(k, twice(xs))

def main() -> IO(Unit):
  xs = again(50n, make(400n, 1, LNil{}))
  ys = walk3(make(1200n, 1, LNil{}), LNil{})
  zs = fill(300n, LNil{}, P{1, 2, 3})
  ws = drain(9n, make(301n, 2, LNil{}))
  vs = walk4(make(50n, 3, LNil{}), LNil{}, 2n)
  IO.print(U32.show(lsum(xs, 0)) ++ " " ++ U32.show(lsum(ys, 0)) ++ " "
    ++ U32.show(lsum(zs, 0)) ++ " " ++ U32.show(lsum(ws, 0)) ++ " "
    ++ U32.show(lsum(vs, 0)))

#|2669000800 962487217 3487935488 2851199671 377178400
