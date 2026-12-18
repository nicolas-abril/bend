# A parameter every use of which is a wide place is wide in the def's own
# code whether or not a call passes a computed value: C took it as wide only
# after a call with a computed argument, JS at every call, so with only
# variables passed, C stopped where JS answered (a match stands between
# the call that computes m and the one that passes it). 2^48 - 2^32 is below
# 2^48 and read by a comparison.
import Base

def big() -> Nat:
  Nat.mul(16777216n, 16777216n)

def cmp(+m: Nat) -> Bool:
  +x = Nat.sub(big(), m)
  Nat.is_ge(1n, x)

def go(k: Nat, +m: Nat) -> Bool:
  match k:
    case 0n:
      cmp(m)
    case 1n+p:
      False{}

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    IO.print(Bool.show(go(Nat.sub(List.length(&1, String, xs), 1n), Nat.mul(U32.to_nat(65536), U32.to_nat(65536)))))

#|False
