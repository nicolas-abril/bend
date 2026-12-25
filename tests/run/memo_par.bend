# forks that read and fill one table: a fork tree whose leaves each ask a
# memoized binomial (the leaves race on the same entries), and a forked
# fibonacci memoized itself (each fork's branches share its entries)
import Base

def binom(+n: Nat, +k: Nat) -> Nat:
  match n:
    case 0n:
      Bool.pick(Nat, Nat.is_eq(k, 0n), 1n, 0n)
    case 1n+p:
      match k:
        case 0n:
          1n
        case 1n+kp:
          Nat.add(binom(p, k), binom(p, kp))

def tree(+d: Nat, +i: Nat) -> Nat:
  match d:
    case 0n:
      binom(Nat.add(10n, Nat.mod(i, 5n)), Nat.add(3n, Nat.mod(i, 4n)))
    case 1n+p:
      a b = tree(p, Nat.mul(i, 2n)) tree(p, Nat.add(Nat.mul(i, 2n), 1n))
      Nat.add(a, b)

def fib(+n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      match p:
        case 0n:
          1n
        case 1n+pp:
          a b = fib(p) fib(pp)
          Nat.add(a, b)

def main() -> IO(Unit):
  t = tree(7n, 0n)
  f = fib(22n)
  IO.print(Nat.show(t) ++ " " ++ Nat.show(f))

#|95014 17711
