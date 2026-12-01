# a leaf reached through a loop over a list that both halves of the fork
# and the caller share: each walk drops a share, and the caller walks it
# again after the fork, once it has filled a new list. The grow defers
# before the loop, so each leaf drops its share once and the caller's
# walk reads the list as in sequence.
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

def lsum(xs: List<&2, Nat>, acc: Nat) -> Nat:
  match xs:
    case []:
      acc
    case h <> t:
      lsum(t, Nat.add(acc, h))

def psum(+k: Nat, +xs: List<&2, Nat>, +n: Nat, +i: Nat) -> Nat:
  match k:
    case 0n:
      go(n, Nat.add(i, lsum(xs, 0n)), 0n)
    case 1n+kp:
      a b = psum(kp, xs, n, i)  psum(kp, xs, n, Nat.add(i, 977n))
      Nat.add(a, b)

def fill(+n: Nat, +v: Nat, acc: List<&2, Nat>) -> List<&2, Nat>:
  match n:
    case 0n:
      acc
    case 1n+p:
      fill(p, v, Nat.add(v, n) <> acc)

def tot(+xs: List<&2, Nat>) -> Nat:
  r = psum(4n, xs, 30000n, 1n)
  ys = fill(64n, r, [])
  Nat.add(lsum(ys, 0n), lsum(xs, 0n))

def run() -> Nat:
  tot([5n, 6n, 7n, 8n])

def main() -> IO(Unit):
  IO.print(Nat.show(run()))

#|91071930
