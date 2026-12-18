# Nat overflow is ONE law on every lane: the C helpers post error 7
# (the Nat wall's own text) past NAT_IMM = 2^48-1 and the JS lanes
# throw a line naming the value from nat_chk at add/mul/double/Succ,
# so no lane answers where another fail-stops. 2^24 * 2^24 = 2^48 is
# the first value past the wall. The product is kept in a Maybe: a Nat
# that only U32.from_nat, a quotient, a remainder or a comparison reads
# (Nat.show's are) is a 64-bit word on every lane and passes the wall
# (wide_nat).
import Base

law main.out:
  Maybe<Nat>

def main.out():
  Some{Nat.mul(U32.to_nat(16777216), U32.to_nat(16777216))}

def main.show(m: Maybe<Nat>) -> String:
  match m:
    case Some{n}:
      Nat.show(n)
    case None{}:
      "none"

law main:
  IO(Unit)

def main():
  IO.print(main.show(main.out()))

#|bend: a Nat past the largest immediate 2^48-1
#|exit 1
