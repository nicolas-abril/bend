# 0 * 2^48 is 0, but the run computes 2^48 and stops. Nat.mul's zero arm
# never names b, its other arm does: an argument a match's arms take is
# read in full, not taken as a value nobody reads.
import Base

def c(+n: Nat) -> String:
  Nat.show(Nat.mul(Nat.sub(n, 48n), Nat.mul(16777216n, 16777216n)))

def main() -> IO(Unit):
  IO.print(c(40n))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
