# device code is left alone: fib is reached from a `!` call, so it keeps
# its plain calls (on the CPU too), while binom, reached from the CPU
# only, goes through a table
import Base

def fib(+n: Nat) -> U32:
  match n:
    case 0n:
      0
    case 1n+p:
      match p:
        case 0n:
          1
        case 1n+pp:
          (fib(p) + fib(pp) : U32)

def kern(+n: Nat) -> U32:
  (fib(n) * 3 : U32)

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

def main() -> IO(Unit):
  x = kern!(18n)
  y = fib(17n)
  z = binom(16n, 7n)
  IO.print(U32.show(x) ++ " " ++ U32.show(y) ++ " " ++ Nat.show(z))

#|7752 1597 11440
