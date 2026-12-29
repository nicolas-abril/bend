# a leaf reached through a loop that writes the segment's array in place
# (bump adds 1 to cells 0..7): the grow defers before that loop, so the
# rerun in sequence bumps each cell once; rerunning the loop would bump
# them twice and change the sum.
import Base

@unsafe
def gcd(+a: Nat, +b: Nat) -> Nat:
  match b:
    case 0n:
      a
    case 1n+bp:
      gcd(b, Nat.mod(a, b))

def go(+n: Nat, +i: Nat, acc: Nat) -> Nat:
  match n:
    case 0n:
      acc
    case 1n+p:
      go(p, Nat.add(i, 1n), Nat.add(acc, gcd(i, 1234567n)))

@unsafe
def bump.at(+n: Nat, r: Array<U32> & U32) -> Array<U32>:
  (b, x) = r
  bump(n, Array.set(U32, b, U32.from_nat(n), U32.add(x, 1)))

@unsafe
def bump(+n: Nat, a: Array<U32>) -> Array<U32>:
  match n:
    case 0n:
      a
    case 1n+p:
      bump.at(p, Array.get(U32, a, U32.from_nat(p)))

@unsafe
def total.at(+n: Nat, +s: Nat, r: Array<U32> & U32) -> Nat:
  (b, x) = r
  total(b, n, Nat.add(s, U32.to_nat(x)))

@unsafe
def total(b: Array<U32>, +n: Nat, +s: Nat) -> Nat:
  match n:
    case 0n:
      s
    case 1n+p:
      total.at(p, s, Array.get(U32, b, U32.from_nat(p)))

def psum(+k: Nat, ar: Array<U32>, +n: Nat, +i: Nat) -> Nat:
  match k:
    case 0n:
      go(n, Nat.add(i, total(bump(8n, ar), 8n, 0n)), 0n)
    case 1n+kp:
      a b = psum(kp, Array.new(U32, 3n, 2), n, i)  psum(kp, Array.new(U32, 3n, 5), n, Nat.add(i, 977n))
      Nat.add(a, b)

def run() -> Nat:
  psum(4n, Array.new(U32, 3n, 1), 30000n, 1n)

def main() -> IO(Unit):
  IO.print(Nat.show(run()))

#|1422714
