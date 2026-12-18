# A parameter every use of which is a wide place is wide in the def's own
# code whether or not a call passes a computed value: C took it as wide only
# after a call with a computed argument, JS at every call, so with only
# variables passed C stopped where JS answered (a match stands between the
# call that computes m and the one that passes it). w * (w & (2^20 - 1)) is
# past 2^48 and below 2^52, so only m's bounds make the difference wide; it
# minus 2^32 is read by a comparison. w is 2^32 - 1 from the command line's
# length (1 in the harness), which no compiler sees.
import Base

def cmp(+m: Nat, +w: U32) -> Bool:
  +x = Nat.sub(Nat.mul(U32.to_nat(w), U32.to_nat(U32.and(w, 1048575))), m)
  Nat.is_ge(1n, x)

def go(k: Nat, +m: Nat, +w: U32) -> Bool:
  match k:
    case 0n:
      cmp(m, w)
    case 1n+p:
      False{}

def run(+n: Nat) -> String:
  Bool.show(go(Nat.sub(n, 1n), Nat.mul(U32.to_nat(65536), U32.to_nat(65536)), U32.sub(0, U32.from_nat(n))))

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    IO.print(run(List.length(&1, String, xs)))

#|False
