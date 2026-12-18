# A constant past 2^64 - 1 is no 64-bit word: a quotient or difference of a
# word and 2^64 is left to the Nat checks (it stopped C from building: the
# constant was a C literal past u64). The operand is scaled by the command
# line's length (1 in the harness), which no compiler sees.
import Base

def two64() -> Nat:
  Nat.add(Nat.mul(4294967295n, Nat.add(4294967295n, 2n)), 1n)

def low(+one: Nat) -> U32:
  U32.from_nat(Nat.add(Nat.div(Nat.mul(4000000000n, one), two64()), Nat.sub(one, two64())))

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    IO.print(U32.show(low(List.length(&1, String, xs))))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
