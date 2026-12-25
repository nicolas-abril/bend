# A closed call folded in a def's body (two(8)) while that def also calls a
# polymorphic def: the arguments' annotations are List.append's parameter
# types, a and A, bound by substitution in the source. cf_book used to
# lower the raised body back, which drops those bindings, so unfolding
# List.append on the constant list met a U32 typed A and the emit crashed
# (null adt). A field of a datatype with no parameters now takes its own.
import Base

def two(c: U32) -> List<U32>:
  [7, c]

def frame(+t: U32) -> List<U32>:
  List.append(&1, U32, two(8), List.append(&1, U32, two(9), [t]))

def total(xs: List<U32>) -> U32:
  match xs:
    case []:
      0
    case h <> r:
      (h + total(r) : U32)

def loop(+n: Nat, +t: U32, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+k:
      loop(k, (t + 1 : U32), (acc + total(frame(t)) : U32))

def run(+n: Nat, +t: U32) -> IO(Unit):
  match n:
    case 0n:
      IO.pure(Unit, Unit{})
    case 1n+k:
      do IO<Unit>:
        IO.print(U32.show(total(frame(t))))
        run(k, (t + 4 : U32))

def main() -> IO(Unit):
  run(3n, 0)
#|31
#|35
#|39
