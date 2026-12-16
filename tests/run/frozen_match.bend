# A frozen tree read in unusual ways: a nested pattern two levels deep, a
# match on two trees at once, catch-all arms, and subtrees shared within one
# tree and across a fork. Every read borrows (the readers are @unsafe, so
# their callers lend), so the tree's nodes are frozen: no count cell per
# field. Each sum is checked against the interpreter, and every node is
# freed exactly once (0 live words under BEND_POISON, 1 and 8 threads).
import Base

type T is Data:
  TLeaf{k: U32}
  TNode{l: T, x: U32, r: T}

def mk(+d: Nat, +j: U32) -> T:
  match d:
    case 0n:
      TLeaf{j}
    case 1n+p:
      +q = p
      +s = mk(q, U32.mul(j, 2))
      TNode{s, j, TNode{s, U32.add(j, 1), mk(q, U32.add(j, 3))}}

@unsafe
def deep(+t: T) -> U32:
  match t:
    case TNode{TNode{+ll, +a, _}, +x, +r}:
      U32.xor(U32.mul(deep(ll), a), U32.add(x, U32.mul(deep(r), 3)))
    case TNode{TLeaf{+k}, +x, +r}:
      U32.xor(k, U32.add(x, U32.mul(deep(r), 5)))
    case _:
      1

@unsafe
def two(+t: T, +u: T) -> U32:
  match t u:
    case TLeaf{+a} TLeaf{+b}:
      U32.add(a, b)
    case TNode{+l, +x, _} TNode{_, +y, +r}:
      U32.xor(U32.mul(two(l, r), 7), U32.mul(x, y))
    case _ _:
      7

@unsafe
def par(+t: T) -> U32:
  a b = deep(t) two(t, t)
  U32.add(a, b)

@unsafe
def all(+t: T) -> U32:
  U32.add(U32.mul(par(t), 3), two(t, mk(11n, 2)))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(par(mk(12n, 1))))
    IO.print(U32.show(all(mk(12n, 1))))

#|1260845281
#|4190664922
