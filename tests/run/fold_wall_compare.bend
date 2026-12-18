# A closed call that only compares a Nat past 2^48-1 stops, as the run
# does on every lane: the fold reads the product in full, so it does not
# answer T at compile time (the C lane did, from a lazy run).
import Base

def bshow(b: Bool) -> String:
  match b:
    case True{}:
      "T"
    case False{}:
      "F"

def big(+n: Nat) -> Bool:
  Nat.is_ge(Nat.mul(16777216n, 16777216n), n)

def main() -> IO(Unit):
  IO.print(bshow(big(2n)))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
