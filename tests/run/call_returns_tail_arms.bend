# A tail call into a def that calls itself twice on one path runs that
# def's answering arms where the call is. With several such arms they run
# only from a continuation that is a segment of its own, entered by a
# return: fib's and g2's (two arms, a miss jumps to the callee, which tests
# again), tri's (three nested arms, the last decided by a constant
# argument), walk's (an arm that splits on another argument, both sides
# returning), g2 from a fork's join (a task at 8 threads) and from a def's
# entry (pf into g2, binom into its accumulator). Not copied: binom's
# continuation, which an answering arm also jumps to, and the copies of
# the continuations inside their callee. Every arm returns a value that
# reads a different argument, so an arm run for the wrong test, or on a
# miss, changes a line. Sizes come from the argument list, so nothing is
# folded. Every line is the same at any thread count.
import Base

type Tree is Data:
  Leaf{a: U32}
  Node{l: Tree, r: Tree}

type Acc is Data:
  Nada{}
  Cell{v: U32}

def len(xs: List<String>, acc: Nat) -> Nat:
  match xs:
    case Nil{}:
      acc
    case Con{h, t}:
      len(t, 1n+acc)

# two answering arms (acc and acc + 1 once it takes an accumulator)
def fib(+n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      match p:
        case 0n:
          1n
        case 1n+pp:
          Nat.add(fib(p), fib(pp))

# a def's entry tail-calls fib
def fibs(+k: Nat, +n: Nat) -> Nat:
  match k:
    case 0n:
      fib(n)
    case 1n+j:
      fib(Nat.add(n, j))

# two arms reading different arguments, the second call fed by the first
def g2(+n: Nat, +x: U32) -> U32:
  match n:
    case 0n:
      U32.add(x, 1)
    case 1n+p:
      match p:
        case 0n:
          U32.add(U32.mul(x, 3), 2)
        case 1n+q:
          g2(q, U32.xor(g2(p, x), 5))

# three nested arms; the second call passes a constant for the last test
def tri(+a: Nat, +b: Nat, f: Bool) -> U32:
  match a:
    case 0n:
      U32.add(U32.from_nat(b), 1)
    case 1n+ap:
      match b:
        case 0n:
          U32.add(U32.from_nat(a), 100)
        case 1n+bp:
          match f:
            case True{}:
              U32.add(U32.from_nat(b), 7)
            case False{}:
              U32.add(tri(ap, b, Nat.is_eq(a, Nat.mul(b, 3n))),
                tri(a, bp, False{}))

# uneven: a node's right child is one level shallower
def grow(+d: Nat, +i: U32) -> Tree:
  match d:
    case 0n:
      Leaf{U32.xor(i, 2654435761)}
    case 1n+p:
      match p:
        case 0n:
          Node{Leaf{i}, Leaf{U32.add(i, 9)}}
        case 1n+q:
          Node{grow(p, U32.add(U32.mul(i, 3), 1)),
            grow(q, U32.add(U32.mul(i, 5), 2))}

# a leaf's arm splits on the accumulator; both sides return
def walk(t: Tree, ret: Acc, +s: U32) -> Acc:
  match t:
    case Leaf{a}:
      match ret:
        case Nada{}:
          Cell{U32.add(a, s)}
        case Cell{v}:
          Cell{U32.add(U32.mul(v, 31), U32.xor(a, s))}
    case Node{l, r}:
      walk(r, walk(l, ret, U32.add(s, 1)), U32.mul(s, 3))

def got(r: Acc) -> U32:
  match r:
    case Nada{}:
      0
    case Cell{v}:
      v

# respelled pascal's shape: an answering arm jumps to the continuation
def binom(+n: Nat, +k: Nat, edge: Bool) -> Nat:
  match n:
    case 0n:
      1n
    case 1n+p:
      match edge:
        case True{}:
          1n
        case False{}:
          Nat.add(binom(p, Nat.sub(k, 1n), Nat.is_eq(k, 1n)),
            binom(p, k, Nat.is_eq(k, p)))

# forks, then its join tail-calls g2
def pf(+d: Nat, +i: U32) -> U32:
  match d:
    case 0n:
      g2(U32.to_nat(U32.and(i, 7)), i)
    case 1n+e:
      x y = pf(e, U32.mul(i, 3)) pf(e, U32.add(i, 7))
      g2(U32.to_nat(U32.and(i, 3)), U32.xor(x, y))

def go(+z: Nat) -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(Nat.show(fib(Nat.add(z, 27n))))
    Unit <- IO.print(Nat.show(fib(z)))
    Unit <- IO.print(Nat.show(fibs(Nat.add(z, 3n), 20n)))
    Unit <- IO.print(U32.show(g2(Nat.add(z, 24n), 9)))
    Unit <- IO.print(U32.show(g2(Nat.add(z, 1n), 9)))
    Unit <- IO.print(U32.show(tri(Nat.add(z, 30n), Nat.add(z, 6n), False{})))
    Unit <- IO.print(U32.show(tri(Nat.add(z, 3n), z, False{})))
    Unit <- IO.print(U32.show(got(walk(grow(Nat.add(z, 24n), 1), Nada{}, 1))))
    Unit <- IO.print(U32.show(got(walk(Leaf{U32.from_nat(z)}, Cell{4}, 2))))
    Unit <- IO.print(Nat.show(binom(Nat.add(z, 22n), 11n, False{})))
    Unit <- IO.print(U32.show(pf(Nat.add(z, 12n), 1)))
    IO.print(U32.show(pf(Nat.add(z, 3n), 2)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    go(len(args, 0n))

#|317811
#|1
#|28657
#|130372205
#|25
#|471284157
#|215
#|2412299054
#|127
#|1352078
#|4258802376
#|696108045
