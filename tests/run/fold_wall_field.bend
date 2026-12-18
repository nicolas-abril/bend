# A closed call stops on a field past 2^48-1 that nothing reads: the
# run builds the pair, so the fold reads every field in full.
import Base

def pr(+n: Nat) -> Nat & Nat:
  (Nat.mul(16777216n, 16777216n), n)

def snd(p: Nat & Nat) -> Nat:
  (a, b) = p
  b

def main() -> IO(Unit):
  IO.print(Nat.show(snd(pr(2n))))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
