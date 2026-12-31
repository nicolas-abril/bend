# A Nat built one past 2^48-1 and read only by a comparison stops the
# closed call that builds it, at compile time as at run time.
import Base

def bshow(b: Bool) -> String:
  match b:
    case True{}:
      "T"
    case False{}:
      "F"

def w48m() -> Nat:
  Nat.sub(Nat.mul(16777216n, 16777216n), 1n)

def big(+n: Nat) -> Bool:
  Nat.is_ge(Nat.add(1n, w48m()), n)

def main() -> IO(Unit):
  IO.print(bshow(big(2n)))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
