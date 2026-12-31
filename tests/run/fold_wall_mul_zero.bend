# 0 * 3^32 is 0, but the run computes 3^32, past 2^48-1, and stops. On
# integration the closure pass turns Nat.pow(3n, 32n) into a copy,
# Nat.pow~c0(32n), which the fold cannot run: an argument it cannot run is
# not taken as one that cannot stop.
import Base

def c() -> String:
  Nat.show(Nat.mul(Nat.sub(40n, 48n), Nat.pow(3n, 32n)))

def main() -> IO(Unit):
  IO.print(c())

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
