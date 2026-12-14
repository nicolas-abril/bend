# Bool.pick at a type of words picks the words (#2375): a record and a
# sum whose arms hold words only (its tag picked as a word), in a loop
# and in tail position; neither side is built as a node.
import Base

type V2 is Data:
  V2{x: U32, y: U32}

type Sh is Data:
  Sq{s: U32}
  Rc{w: U32, h: U32}

def vr(v: V2) -> U32:
  V2{+a, +b} = v
  (a * 10 + b : U32)

def area(s: Sh) -> U32:
  match s:
    case Sq{+a}:
      (a * a : U32)
    case Rc{+w, +h}:
      (w * h : U32)

def shape(+i: U32) -> Sh:
  Bool.pick(Sh, U32.is_lt(U32.and(i, 3), 2), Sq{i}, Rc{i, 3})

def run(+n: Nat, +s: U32, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      +v = vr(Bool.pick(V2, U32.is_lt(U32.and(s, 7), 3), V2{s, 1}, V2{2, s}))
      +a = area(shape(s))
      run(p, U32.add(U32.mul(s, 1664525), 1013904223), U32.add(acc, U32.add(v, a)))

def main() -> IO(Unit):
  IO.print(U32.show(run(1000n, 7, 0)))

#|1121308022
