# A constant that a flat def is lent is not sealed: a seal gave it a count of 1
# after a copy of it was made, and the second owner read a freed count.
import Base

type T is Data:
  L{k: U32}
  N{l: T, x: U32, r: T}

type P is Data:
  P{t: T, n: U32}

def fst(p: P) -> T:
  match p:
    case P{t, n}: t

def right(t: T) -> T:
  match t:
    case N{l, x, r}: r
    case t0: t0

# owns its tree and gives every node back to the heap
def sum(n: Nat, t: T, +a: U32) -> U32:
  match n t:
    case 0n t0: a
    case 1n+m L{k}: (a * 31 + k : U32)
    case 1n+(+m) N{l, x, r}: sum(m, r, (sum(m, l, a) * 43 + x : U32))

def turn(n: Nat, +t: T, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+(+m):
      +p : P = P{t, a}
      +r : T = right(t)
      +x = sum(4n, fst(p), a)
      +q : T = N{L{x}, 7, L{a}}
      +y = sum(4n, q, x)
      +z = sum(4n, t, (y + sum(4n, q, 3) : U32))
      turn(m, t, sum(4n, r, z))

def main() -> IO(Unit):
  do IO<Unit>:
    +t : T = N{N{L{1}, 2, L{3}}, 4, N{L{5}, 6, L{8}}}
    IO.print(U32.show(turn(5n, t, 1)))

#|1914388343
