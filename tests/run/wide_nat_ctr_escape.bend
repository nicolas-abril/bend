# A product of words that a constructor holds is a Nat, checked against
# 2^48 - 1, even when its low word is also read: a field is no wide place
# (counted as one, the 64-bit word went into the Maybe unchecked). The
# operands are scaled by the command line's length (1 in the harness).
import Base

def wrap() -> Nat:
  Nat.mul(65536n, 65536n)

def show(w: U32, m: Maybe<&2, Nat>) -> String:
  match m:
    case Some{v}:
      String.append(U32.show(w), U32.show(U32.from_nat(Nat.div(v, wrap()))))
    case None{}:
      "none"

def keep(+one: Nat) -> String:
  +p = Nat.mul(U32.to_nat(4000000000), Nat.mul(U32.to_nat(4000000000), one))
  show(U32.from_nat(p), Some{p})

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    IO.print(keep(List.length(&1, String, xs)))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
