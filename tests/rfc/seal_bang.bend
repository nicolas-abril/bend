# seal at first share on the device: jobs run with `!` build a tree, a
# list of trees and an array of trees unsealed and share them (a keep, a
# fork of the array, a set into the shared array), then take them apart.
# The device's seal walk is the host's (no stack): without it, a take of
# a shared node there fails stop on its raw fields.
import Base

type T is Data:
  L{}
  N{l: T, k: U32, r: T}

def gen(+d: Nat, +i: U32) -> T:
  match d:
    case 0n:
      L{}
    case 1n+e:
      N{gen(e, (i * 2 : U32)), i, gen(e, (i * 2 + 1 : U32))}

def sum(t: T, +a: U32) -> U32:
  match t:
    case L{}:
      a
    case N{l, k, r}:
      sum(r, (sum(l, (a * 31 : U32)) + k : U32))

def bump(t: T, +d: U32) -> T:
  match t:
    case L{}:
      L{}
    case N{l, k, r}:
      N{bump(l, d), (k + d : U32), r}

def lst(+n: Nat, +t: T) -> List<&2, T>:
  match n:
    case 0n:
      []
    case 1n+p:
      t <> lst(p, bump(t, 3))

def tot(xs: List<&2, T>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{t, r}:
      tot(r, sum(t, a))

# cells n down to 0, each read (kept) out of the array
def asum(+n: Nat, g: Array<T> & T, +acc: U32) -> U32:
  match n:
    case 0n:
      (b, t) = g
      sum(t, acc)
    case 1n+p:
      (b, t) = g
      asum(p, Array.get(T, b, U32.from_nat(p)), sum(t, (acc * 7 : U32)))

def arr.go(+i: U32, h: Array<T> & Array<T>) -> U32:
  (p, q) = h
  p2 = Array.set(T, p, 1, gen(4n, (i + 5 : U32)))
  y = asum(3n, Array.get(T, q, 3), 1)
  (asum(3n, Array.get(T, p2, 3), 2) + y : U32)

def arr(+i: U32) -> U32:
  arr.go(i, Array.fork(T, Array.new(T, 2n, gen(3n, i))))

def job(+d: Nat, +i: U32) -> U32:
  +t = gen(d, i)
  +xs = lst(3n, bump(t, 2))
  a = sum(t, 1)
  b = sum(bump(t, 1), 2)
  c = tot(xs, 3)
  (a + b + c + tot(xs, 4) + arr(i) : U32)

def fan(+n: Nat, +d: Nat) -> U32:
  match n:
    case 0n:
      0
    case 1n+p:
      x y = job!(d, U32.from_nat(n)) fan(p, d)
      (x + y : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(job(5n, 1)))
    Unit <- IO.print(U32.show(job!(5n, 1)))
    IO.print(U32.show(fan(32n, 5n)))

#|1294142896
#|1294142896
#|3457035520
