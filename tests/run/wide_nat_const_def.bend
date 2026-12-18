# A def's constant past 2^48 - 1, read by U32.from_nat or a comparison, is
# still checked on every lane: C unfolds the call and JS runs it, so the
# unfolded body is no wide place in C either (C answered where JS stopped).
import Base

def big() -> Nat:
  Nat.mul(4294967295n, 2147483649n)

def over(+one: Nat) -> Bool:
  Nat.is_lt(big(), Nat.mul(U32.to_nat(4000000000), one))

def low() -> U32:
  U32.from_nat(big())

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    IO.print(String.append(U32.show(low()), Bool.show(over(List.length(&1, String, xs)))))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
