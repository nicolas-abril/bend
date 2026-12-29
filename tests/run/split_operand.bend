# A Bool flag a recursion passes on, split at a call in a tail (a match on
# the flag calling the copy fixed to each constructor) and left whole at a
# call in an operand (there the split's match would be a closure built and
# applied each call); the flag's match does work (mix's arm). The flags
# come from IO.args, so no copy sees them as constants. The search in
# `count` (a Bool picking how a key is read, as calx/logs' method and path
# tables) is called in an operand of `hit`, and its own calls pass the
# flag on in a tail.
import Base

def mix(+x: U32) -> U32:
  +a = (x * 2654435761 : U32)
  +b = (a .^. (a >> 15n) : U32)
  +c = (b * 2246822519 : U32)
  +d = (c .^. (c >> 13n) : U32)
  +f = (d * 3266489917 : U32)
  +g = (f .^. (f >> 16n) : U32)
  +h = (g * 668265263 : U32)
  +i = (h .^. (h >> 15n) : U32)
  +j = (i * 374761393 : U32)
  +k = (j .^. (j >> 13n) : U32)
  +l = (k * 2246822519 : U32)
  (l .^. (l >> 16n) : U32)

def pick(+slow: Bool, +x: U32) -> U32:
  match slow:
    case True{}:
      mix(mix(x))
    case False{}:
      (x + 1 : U32)

def go(+slow: Bool, n: Nat, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      go(slow, p, pick(slow, acc))

type Pr is Type:
  Pr{a: U32, b: U32}

def pr.sum(p: Pr) -> U32:
  Pr{+a, +b} = p
  (a .^. (b * 3) : U32)

# two operand sites and a tail one
def both(+slow: Bool, +n: Nat) -> U32:
  pr.sum(Pr{go(slow, n, 7), (go(slow, n, 9) + 1 : U32)})

def tail(+slow: Bool, n: Nat) -> U32:
  go(slow, n, 3)

# the first slot from i whose key is v (hit: slot i's is), k more slots
# after i, else past them (keys read through pick)
def search(k: Nat, hit: Bool, +slow: Bool, +i: U32, +v: U32) -> U32:
  match k hit:
    case _ True{}:
      i
    case 0n False{}:
      (i + 1 : U32)
    case 1n+q False{}:
      search(q, U32.is_eq(pick(slow, (i + 1 : U32)), v), slow, (i + 1 : U32),
        v)

def hit(+i: U32, +k: U32) -> U32:
  (i * 100 + k : U32)

def count(+slow: Bool, +v: U32) -> U32:
  hit(search(39n, U32.is_eq(pick(slow, 0), v), slow, 0, v), 40)

def main() -> IO(Unit):
  do IO<Unit>:
    xs : List<String> <- IO.args()
    +n : Nat = List.length(&1, String, xs)
    +slow : Bool = Nat.is_eq(n, 1n)
    +fast : Bool = Nat.is_eq(n, 2n)
    Unit <- IO.print(U32.show(both(slow, 30n)))
    Unit <- IO.print(U32.show(both(fast, 30n)))
    Unit <- IO.print(U32.show(tail(slow, 30n)))
    Unit <- IO.print(U32.show(tail(fast, 30n)))
    Unit <- IO.print(U32.show(count(fast, 17)))
    Unit <- IO.print(U32.show(count(slow, mix(mix(5)))))
    IO.print(U32.show(count(slow, 99)))

#|3077507840
#|93
#|4038726320
#|33
#|1640
#|540
#|4040
