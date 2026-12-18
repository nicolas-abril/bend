# x + 1 is built and never read, x = 2^48-1: the run builds it and stops,
# so the fold's strict reads must take a successor of a cell in range.
import Base

def second(x: Nat, y: Nat) -> Nat:
  y

def f(x: Nat) -> Nat:
  second((1n + x : Nat), 1n)

def main() -> IO(Unit):
  IO.print(Nat.show(f(Nat.sub(Nat.mul(16777216n, 16777216n), 1n))))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
