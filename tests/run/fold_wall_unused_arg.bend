# A closed call stops on an argument past 2^48-1 that its body never
# reads: the run computes the argument, so the fold must too.
import Base

def second(x: Nat, y: Nat) -> Nat:
  y

def main() -> IO(Unit):
  IO.print(Nat.show(second(Nat.mul(16777216n, 16777216n), 1n)))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
