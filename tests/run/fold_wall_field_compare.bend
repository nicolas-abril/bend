# A field past 2^48-1 read only by a comparison stops the closed call, as
# the run does: a field read in part is read in full.
import Base

def bshow(b: Bool) -> String:
  match b:
    case True{}:
      "T"
    case False{}:
      "F"

def pr(+n: Nat) -> Nat & Nat:
  (Nat.mul(16777216n, 16777216n), n)

def fge(p: Nat & Nat, n: Nat) -> Bool:
  (a, b) = p
  Nat.is_ge(a, n)

def main() -> IO(Unit):
  IO.print(bshow(fge(pr(2n), 3n)))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
