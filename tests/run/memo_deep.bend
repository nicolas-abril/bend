# a deep recursion through a memoized def: each level calls itself twice
# (once more on the same level with deep off, which answers at once), so
# the table's misses nest 25000 deep. m takes 1000 values, so n's window
# is 128 wide: the calls above it run as before, those in it from the table.
# deep is computed (a constant would mark the recursion as linear: no window)
import Base

def f(+n: Nat, +m: Nat, +deep: Bool) -> Nat:
  match n:
    case 0n:
      m
    case 1n+p:
      match deep:
        case False{}:
          Nat.mod(Nat.add(Nat.mul(p, 7n), m), 1000n)
        case True{}:
          Nat.mod(Nat.add(Nat.mul(f(p, m, Nat.is_le(p, 1000000000n)), 3n),
            f(p, m, Nat.is_gt(p, 1000000000n))), 1000003n)

def g(+i: Nat, +n: Nat, acc: Nat) -> Nat:
  match i:
    case 0n:
      acc
    case 1n+p:
      g(p, n, Nat.mod(Nat.add(Nat.mul(acc, 31n), f(n, Nat.mod(Nat.mul(p, 37n), 1000n), True{})), 1000003n))

def main() -> IO(Unit):
  a = f(25000n, 999n, True{})
  b = g(40n, 300n, 1n)
  IO.print(Nat.show(a) ++ " " ++ Nat.show(b))

#|655259 617744
