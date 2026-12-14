# tables over Nat parameters that start past 0: h's b runs from 5000, g's
# m from 0 with a stride of 10000. An index that dropped h's offset would
# write past h's table (into g's, which clang lays out after it), one that
# used the wrong stride would answer for other arguments.
import Base

def h(+d: Nat, +b: Nat) -> Nat:
  match d:
    case 0n:
      b
    case 1n+p:
      match p:
        case 0n:
          Nat.add(b, 7n)
        case 1n+pp:
          Nat.mod(Nat.add(Nat.mul(h(p, b), 3n), h(pp, b)), 1000003n)

def g(+n: Nat, +m: Nat) -> Nat:
  match n:
    case 0n:
      Nat.mod(m, 13n)
    case 1n+p:
      Nat.mod(Nat.add(Nat.mul(g(p, m), 3n),
        g(p, Nat.mod(Nat.add(Nat.mul(m, 7n), 1n), 10000n))), 1000003n)

def gs(+i: Nat, +m: Nat, acc: Nat) -> Nat:
  match i:
    case 0n:
      acc
    case 1n+p:
      gs(p, Nat.add(m, 1n), Nat.mod(Nat.add(Nat.mul(acc, 31n), g(3n, m)), 1000003n))

def main() -> IO(Unit):
  x = gs(300n, 1000n, 1n)
  a = h(24n, 5000n)
  b = h(23n, 5001n)
  c = h(24n, 5003n)
  d = h(22n, 5002n)
  y = gs(400n, 1000n, 1n)
  IO.print(Nat.show(a) ++ " " ++ Nat.show(b) ++ " " ++ Nat.show(c) ++ " " ++ Nat.show(d) ++ " " ++ Nat.show(x) ++ " " ++ Nat.show(y))

#|442110 813999 462325 136661 222355 923430
