# aa and ab have the same code, so ab is fused into aa and the device keeps
# ab's case under a new name; aa_ is another def whose name must stay its own
import Base

def aa(+n: Nat, +h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      a b = aa(p, U32.mul(h, 3)) aa(p, U32.add(h, 7))
      U32.add(U32.mul(a, 31), b)

def ab(+n: Nat, +h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      a b = ab(p, U32.mul(h, 3)) ab(p, U32.add(h, 7))
      U32.add(U32.mul(a, 31), b)

def aa_(+n: Nat, +h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      a b = aa_(p, U32.mul(h, 5)) aa_(p, U32.add(h, 9))
      U32.xor(U32.mul(a, 17), b)

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(aa!(6n, 1)))
    Unit <- IO.print(U32.show(ab!(6n, 1)))
    IO.print(U32.show(aa_!(6n, 1)))

#|3132897120
#|3132897120
#|1637806776
