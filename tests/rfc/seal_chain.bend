# seal at first share: a value shared across a containment chain. A list
# of records each holding a Map and a list is built unsealed, then copied;
# both copies are taken apart down to the map's leaves and the inner lists
# (every take of a shared node checks its fields are counted), and a record
# from inside is copied again and rebuilt. The map's Sigma pairs and the
# inner lists are reached only through fields: a compiler that drops the
# field facts opens them raw.
import Base

type P is Data:
  P{m: Map<&2, U32>, l: List<&2, U32>}

def fill(n: Nat, +i: U32, m: Map<&2, U32>) -> Map<&2, U32>:
  match n:
    case 0n:
      m
    case 1n+p:
      fill(p, (i * 7919 : U32), Map.set(&2, U32, m, U32.show((i % 97 : U32)), i))

def mk(n: Nat, +i: U32) -> List<&2, P>:
  match n:
    case 0n:
      []
    case 1n+p:
      P{fill(30n, i, Map.new(&2, U32)), [i, (i + 1 : U32), (i + 2 : U32)]} <> mk(p, (i + 3 : U32))

def lsum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{x, t}:
      lsum(t, (a + x : U32))

def msum(xs: List<&2, Sigma<&2, &2, String, _ => U32>>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{(k, v), t}:
      msum(t, (a + v : U32))

def walk(xs: List<&2, P>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{P{m, l}, t}:
      walk(t, (msum(Map.to_list(&2, U32, m), a) + lsum(l, 0) : U32))

def re(m: Map<&2, U32>, +l: List<&2, U32>) -> U32:
  walk([P{Map.set(&2, U32, m, "zz", 5), l}, P{Map.new(&2, U32), l}], 0)

def again(xs: List<&2, P>) -> U32:
  match xs:
    case Nil{}:
      0
    case Con{P{m, l}, t}:
      U32.add(re(m, l), walk(t, 1))

def main.out() -> U32:
  +xs = mk(40n, 1)
  U32.add(walk(xs, 0), U32.add(again(xs), walk(xs, 7)))

def main() -> IO(Unit):
  IO.print(U32.show(main.out()))

#|4285857872
