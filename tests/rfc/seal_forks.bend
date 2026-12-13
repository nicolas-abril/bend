# seal at first share: parallel forks of a container shared after it was
# built. One tree, built unsealed, is copied into both paths of a fork at
# every level, each path taking it apart and rebuilding a spine; then a list
# of trees is shared between the forks. The share seals the tree in the
# parent, before the fork, so the tasks only take counted nodes.
import Base

type T is Data:
  L{}
  N{l: T, k: U32, r: T}

def gen(+d: Nat, +i: U32) -> T:
  match d:
    case 0n:
      L{}
    case 1n+e:
      N{gen(e, (i * 2 : U32)), i, gen(e, (i * 2 + 1 : U32))}

def sum(t: T, +a: U32) -> U32:
  match t:
    case L{}:
      a
    case N{l, k, r}:
      sum(r, (sum(l, (a * 31 : U32)) + k : U32))

def bump(t: T, +d: U32) -> T:
  match t:
    case L{}:
      L{}
    case N{l, k, r}:
      N{bump(l, d), (k + d : U32), r}

def two(+n: Nat, +t: T) -> U32:
  match n:
    case 0n:
      sum(t, 1)
    case 1n+p:
      a b = two(p, bump(t, 1)) two(p, t)
      (a + b : U32)

def lst(+n: Nat, +t: T) -> List<&2, T>:
  match n:
    case 0n:
      []
    case 1n+p:
      t <> lst(p, bump(t, 3))

def tot(xs: List<&2, T>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{t, r}:
      tot(r, sum(t, a))

def main.out() -> U32:
  +t = gen(12n, 1)
  +xs = lst(6n, t)
  a b = tot(xs, 0) two(6n, t)
  c d = tot(xs, 5) tot(lst(3n, t), 9)
  (a + b + c + d : U32)

def main() -> IO(Unit):
  IO.print(U32.show(main.out()))

#|2456974512
