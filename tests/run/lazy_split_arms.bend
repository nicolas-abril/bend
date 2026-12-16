# lazy splits: a fork whose first call is another def's tree recursion, so
# the first call answers in the fork's own segment (an inlined base arm) and
# the note is dropped there. chain(n) forks fib(n - 1) beside chain(n - 1)
# (fib(n + 1) - 1); flip(n) forks fib(n % 2), answered at once, 20,000 deep
# (the odd n up to it). The result is the same at every thread count.
import Base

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

def chain(+n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      a b = fib(p) chain(p)
      Nat.add(a, b)

def flip(+n: Nat) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      a b = fib(Nat.mod(n, 2n)) flip(p)
      Nat.add(a, b)

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(Nat.show(chain(30n)))
    IO.print(Nat.show(flip(20000n)))

#|1346268
#|10000
