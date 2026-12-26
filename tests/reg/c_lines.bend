# c lines: the gate emits this test's C and checks its #c lines (a line
# that starts #c+ names text the C holds, #c- text it does not). walk is a
# tail loop that allocates nothing, so it runs as a native spin; build is
# no tail loop, so it does not. main walks one list twice, so no call of
# walk fuses with build's.
import Base

def build(n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+k:
      i <> build(k, (i + 1 : U32))

def walk(xs: List<&2, U32>, +acc: U32) -> U32:
  match xs:
    case []:
      acc
    case x <> rest:
      walk(rest, (acc + x : U32))

def twice(+xs: List<&2, U32>) -> U32:
  (walk(xs, 0) + walk(xs, 100) : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +n : Nat = List.length(&1, String, args)
    IO.print(U32.show(twice(build(Nat.add(10n, n), 1))))

#c+ INLINE Term spin_walk(Env e
#c- INLINE Term spin_build(Env e
#|232
