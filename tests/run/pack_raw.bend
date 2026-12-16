# Two U32 fields share one raw 64-bit word when that drops a node's size
# class (R{a, b, t}: 3 words to 2; T{a, b, c, d, l, r}: 6 to 4; P{x, y}, a
# record boxed in a list: 2 to 1). A raw word is no term: a node's raw words
# come last, and the runtime walks, counts and frees its words but those.
# The values' top bytes are 0x02, a constructor's tag, so a raw word looks
# like a pointer: sealed as a field (each structure is shared), counted on a
# shared take (two owners match it), or walked on a drop (the tree's drop
# swaps its spine field last), it would crash or read back wrong.
import Base

type R is Data:
  RNil{}
  RCons{a: U32, b: U32, t: R}

type T is Data:
  TLeaf{}
  TNode{a: U32, b: U32, c: U32, d: U32, l: T, r: T}

type P is Data:
  P{x: U32, y: U32}

def big(+i: U32) -> U32:
  U32.or(U32.and(U32.mul(i, 2654435761), 16777215), 33554432)

def mk(n: Nat, +i: U32, t: R) -> R:
  match n:
    case 0n:
      t
    case 1n+p:
      mk(p, U32.inc(i), RCons{big(i), big(U32.add(i, 77)), t})

def tree(+n: Nat, +i: U32) -> T:
  match n:
    case 0n:
      TLeaf{}
    case 1n+p:
      +q = p
      TNode{big(i), big(U32.add(i, 1)), big(U32.add(i, 2)), big(U32.add(i, 3)),
        tree(q, U32.mul(i, 3)), tree(q, U32.add(U32.mul(i, 3), 1))}

def ps(n: Nat, +i: U32, t: List<&2, P>) -> List<&2, P>:
  match n:
    case 0n:
      t
    case 1n+p:
      ps(p, U32.inc(i), P{big(i), big(U32.add(i, 9))} <> t)

def sum(+xs: R, +h: U32) -> U32:
  match xs:
    case RNil{}:
      h
    case RCons{+a, +b, +t}:
      sum(t, U32.add(U32.mul(h, 31), U32.xor(a, U32.shr(b))))

def take(xs: R, +h: U32) -> U32:
  match xs:
    case RNil{}:
      h
    case RCons{a, b, t}:
      take(t, U32.add(U32.mul(h, 17), U32.sub(a, b)))

def tsum(t: T) -> U32:
  match t:
    case TLeaf{}:
      1
    case TNode{a, b, c, d, l, r}:
      U32.xor(U32.add(U32.mul(tsum(l), 7), tsum(r)), U32.add(U32.sub(a, b), U32.xor(c, d)))

def psum(+xs: List<&2, P>, +h: U32) -> U32:
  match xs:
    case Nil{}:
      h
    case P{+x, +y} <> t:
      psum(t, U32.add(U32.mul(h, 13), U32.xor(x, y)))

def two(+xs: R) -> R & R:
  (xs, xs)

def both(p: R & R) -> U32:
  (+a, b) = p
  U32.add(U32.add(sum(a, 1), take(a, 2)), take(b, 3))

def ttwo(+t: T) -> T & T:
  (t, t)

def tboth(p: T & T) -> U32:
  (a, b) = p
  U32.add(tsum(a), U32.mul(tsum(b), 3))

def ptwo(+xs: List<&2, P>) -> List<&2, P> & List<&2, P>:
  (xs, xs)

def pboth(p: List<&2, P> & List<&2, P>) -> U32:
  (+a, b) = p
  U32.add(psum(a, 3), psum(b, 5))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(both(two(mk(5000n, 1, RNil{})))))
    Unit <- IO.print(U32.show(tboth(ttwo(tree(12n, 1)))))
    IO.print(U32.show(pboth(ptwo(ps(5000n, 7, [])))))


#|628299918
#|548405168
#|2618215816
