# A product of two words is below 2^64, but one that is kept as a Nat (here
# summed with its own quotient and printed) is still checked against 2^48 - 1:
# only a value that a word's low bits, a quotient, a remainder or a
# comparison alone reads may pass it. The operands are scaled by the command
# line's length (1 in the harness), which no compiler sees.
import Base

def wrap() -> Nat:
  Nat.mul(65536n, 65536n)

def kept(+one: Nat) -> Nat:
  +a = U32.from_nat(Nat.mul(4000000000n, one))
  +p = Nat.mul(U32.to_nat(a), U32.to_nat(a))
  Nat.add(Nat.div(p, wrap()), Nat.add(Nat.mod(p, 7n), p))

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    IO.print(Nat.show(kept(List.length(&1, String, xs))))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
