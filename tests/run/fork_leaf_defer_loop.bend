# A grow defers a forking def's leaf when the leaf runs a loop, its own
# (tree) or a callee's (node, whose leaf has none itself): before, only a
# loop over a loop was, and one thread's turn ran the rest. tree's join
# also takes a leaf's word next to a subtree's, and skew's leaves lie at
# different depths, so a grow defers some and runs others. A fork follows
# pre's loop, which is no leaf: deferred, all of pre would run in sequence.
import Base

def spin(+n: Nat, +s: U32) -> U32:
  match n:
    case 0n:
      s
    case 1n+p:
      spin(p, U32.add(U32.mul(s, 1664525), 1013904223))

def walk(+n: Nat, +s: U32) -> U32:
  match n:
    case 0n:
      s
    case 1n+p:
      U32.add(walk(p, s), 1)

def leaf(+n: Nat, +s: U32) -> U32:
  +y = walk(4n, s)
  spin(n, y)

def tree(+d: Nat, +n: Nat, +s: U32) -> U32:
  match d:
    case 0n:
      spin(n, s)
    case 1n+p:
      a b = tree(p, n, U32.add(s, 1)) tree(p, n, U32.add(s, 2))
      U32.xor(U32.mul(a, 3), b)

def node(+d: Nat, +n: Nat, +s: U32) -> U32:
  match d:
    case 0n:
      leaf(n, s)
    case 1n+p:
      +t = spin(9n, s)
      a b = node(p, n, U32.add(t, 1)) node(p, n, U32.add(t, 2))
      U32.xor(U32.mul(a, 5), b)

def skew(+d: Nat, +n: Nat, +s: U32) -> U32:
  match d:
    case 0n:
      spin(n, s)
    case 1n+p:
      a b = tree(1n, n, U32.add(s, 1)) skew(p, n, U32.mul(s, 7))
      U32.sub(U32.mul(a, 9), b)

def pre(+d: Nat, +n: Nat, +s: U32) -> U32:
  match d:
    case 0n:
      s
    case 1n+p:
      +t = leaf(n, s)
      a b = pre(p, n, U32.add(t, 1)) pre(p, n, U32.mul(t, 3))
      U32.add(U32.mul(a, 5), b)

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(tree(6n, 3000n, 7)))
    Unit <- IO.print(U32.show(node(6n, 3000n, 7)))
    Unit <- IO.print(U32.show(skew(60n, 3000n, 7)))
    IO.print(U32.show(pre(8n, 3000n, 7)))

#|645733064
#|923162736
#|1476816503
#|3067624832
