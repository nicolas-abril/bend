# min(0, 2^48) is 0, but the run computes 2^48 and stops: Nat.min's arm
# for 0 never reads b, so the fold must read it in full.
import Base

def c(+n: Nat) -> String:
  Nat.show(Nat.min(Nat.sub(n, 48n), Nat.mul(16777216n, 16777216n)))

def main() -> IO(Unit):
  IO.print(c(40n))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
