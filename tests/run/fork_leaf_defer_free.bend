# a leaf reached through a loop that frees the segment's list (lsum walks
# and frees its cells): the grow defers before that loop, so the rerun in
# sequence walks the list once; rerunning the loop would free it twice.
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

def lsum(xs: List<Nat>, acc: Nat) -> Nat:
  match xs:
    case []:
      acc
    case h <> t:
      lsum(t, Nat.add(acc, h))

def psum(+k: Nat, xs: List<Nat>, +n: Nat, +i: Nat) -> Nat:
  match k:
    case 0n:
      go(n, Nat.add(i, lsum(xs, 0n)), 0n)
    case 1n+kp:
      a b = psum(kp, [kp, n, i], n, i)  psum(kp, [i, kp], n, Nat.add(i, 977n))
      Nat.add(a, b)

def run() -> Nat:
  psum(4n, [1n, 2n, 3n], 30000n, 1n)

def main() -> IO(Unit):
  IO.print(Nat.show(run()))

#|1422462
