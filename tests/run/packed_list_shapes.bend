# List-shaped types: a List<U32> built, shared, borrowed, reversed, appended
# and sorted; List<String> and List<Maybe<U32>> (boxed heads stay nodes); a
# user type with two word fields. Packed only with BEND_PACK=all, nodes
# otherwise: the same answers either way.

import Base

type Path is Data:
  Stop{}
  Step{dx: U32, dy: U32, rest: Path}

def walk(n: Nat, +i: U32, p: Path) -> Path:
  match n:
    case 0n:
      p
    case 1n+q:
      walk(q, U32.inc(i), Step{i, U32.mul(i, 3), p})

def dist(p: Path, acc: U32) -> U32:
  match p:
    case Stop{}:
      acc
    case Step{+dx, +dy, r}:
      dist(r, U32.add(U32.mul(acc, 31), U32.add(dx, dy)))

def nums(n: Nat, +i: U32, acc: List<&2, U32>) -> List<&2, U32>:
  match n:
    case 0n:
      acc
    case 1n+p:
      nums(p, U32.inc(i), U32.mul(i, 2654435761) <> acc)

def sum(xs: List<&2, U32>, acc: U32) -> U32:
  match xs:
    case Nil{}:
      acc
    case Con{+x, t}:
      sum(t, U32.add(U32.mul(acc, 31), x))

def twice(+xs: List<&2, U32>) -> U32:
  U32.add(sum(xs, 0), sum(xs, 7))

def even(x: U32) -> Bool:
  U32.is_zero(U32.mod(x, 2))

def mixed(n: Nat, +i: U32, acc: List<&2, Maybe<&2, U32>>) ->
  List<&2, Maybe<&2, U32>>:
  match n:
    case 0n:
      acc
    case 1n+p:
      +m = Bool.pick(Maybe<&2, U32>, even(i), Some{i}, None{})
      mixed(p, U32.inc(i), m <> acc)

def msum(xs: List<&2, Maybe<&2, U32>>, acc: U32) -> U32:
  match xs:
    case Nil{}:
      acc
    case Con{m, t}:
      msum(t, U32.add(U32.mul(acc, 7), Maybe.default(&2, U32, m, 1)))

def le(a: U32, b: U32) -> Bool:
  U32.is_le(a, b)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +xs : List<&2, U32> = nums(U32.to_nat(U32.mul(k, 300)), 1, [])
    IO.print(U32.show(sum(xs, 0)))
    IO.print(U32.show(twice(xs)))
    IO.print(U32.show(U32.from_nat(List.length(&2, U32, xs))))
    IO.print(U32.show(sum(List.reverse(&2, U32, xs), 3)))
    IO.print(U32.show(sum(List.append(&2, U32, xs, nums(5n, 9, [])), 1)))
    IO.print(U32.show(sum(List.sort(U32, le, xs), 2)))
    IO.print(U32.show(dist(walk(U32.to_nat(U32.mul(k, 200)), 1, Stop{}), 0)))
    IO.print(U32.show(msum(mixed(U32.to_nat(U32.mul(k, 100)), 0, []), 0)))
    +ws : List<&2, String> = ["c", U32.show(k), "a"]
    IO.print(String.join(List.reverse(&2, String, ws), "-"))

#|336420682
#|817967131
#|300
#|1931513849
#|4158605360
#|38056550
#|2944118384
#|1109025312
#|a-1-c
