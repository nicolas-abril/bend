import Base

# String.cmp's core with its strings shared and used after, its handed-back
# strings dropped unused, and as a sort's comparison: the same answers, and
# every cell freed (the memory lane counts the live words at exit).

def code(c: Cmp) -> U32:
  match c:
    case LT{}:
      0
    case EQ{}:
      1
    case GT{}:
      2

# the strings come back and are dropped unused
def only(r: (String & String) & Cmp) -> U32:
  ((a, b), c) = r
  code(c)

# s is shared: compared twice, then used again
def twice(+s: String, +t: String) -> U32:
  U32.add(U32.add(only(String.cmp(s, t)), only(String.cmp(t, s))),
    U32.from_nat(String.length(s)))

def keys(n: Nat, +i: U32, acc: List<&2, String>) -> List<&2, String>:
  match n:
    case 0n:
      acc
    case 1n+p:
      keys(p, U32.inc(i),
        (String.repeat("q", U32.to_nat(U32.mod(i, 7))) ++ U32.show(i)) <> acc)

def sum(n: Nat, +i: U32, acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      sum(p, U32.inc(i),
        U32.add(acc, twice(U32.show(i), U32.show(U32.add(i, 3)))))

def le(a: String, b: String) -> Bool:
  Bool.not(Cmp.is_gt(Pair.snd(String & String, Cmp, String.cmp(a, b))))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(sum(20000n, 0, 0)))
    xs : List<&2, String> = List.sort(String, le, keys(3000n, 0, []))
    IO.print(String.join(List.take(&2, String, xs, 5n), ","))

#|128890
#|0,1001,1008,1015,1022
