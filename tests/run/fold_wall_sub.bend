# Nat.sub reads its right side only as far as its left one, so a closed
# c(1n) = 1 - 3^48 answered 0 at compile time; the run computes 3^48, past
# 2^48-1, and stops there, so the fold must not answer.
import Base

def c(+n: Nat) -> String:
  Nat.show(Nat.sub(n, Nat.pow(3n, 48n)))

def main() -> IO(Unit):
  IO.print(c(1n))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
