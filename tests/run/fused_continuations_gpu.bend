# the device keeps a case for each copy of a continuation the host fused, and
# nothing enters it. cost's arms A and B continue alike (two frames each, so
# they fuse in two rounds), C's adds another constant and D's multiplies.
# tally is the same shape and runs on the host and on the device. every
# result depends on which arm ran, so a return to the wrong copy, or to a
# case the device does not hold, prints another number or stops. early only
# runs on the host and its last continuation is cost's, the copy kept: it has
# to become the device's too.
import Base

type Ex is Data:
  Leaf{v: U32}
  A{l: Ex, r: Ex}
  B{l: Ex, r: Ex}
  C{l: Ex, r: Ex}
  D{l: Ex, r: Ex}

def early(t: Ex) -> U32:
  match t:
    case Leaf{v}:
      U32.mul(v, 3)
    case A{l, r}:
      U32.add(1, U32.add(early(l), early(r)))
    case B{l, r}:
      U32.add(1, U32.add(early(l), early(r)))
    case C{l, r}:
      U32.add(2, U32.add(early(l), early(r)))
    case D{l, r}:
      U32.add(1, U32.mul(early(l), early(r)))

def cost(t: Ex) -> U32:
  match t:
    case Leaf{v}:
      v
    case A{l, r}:
      U32.add(1, U32.add(cost(l), cost(r)))
    case B{l, r}:
      U32.add(1, U32.add(cost(l), cost(r)))
    case C{l, r}:
      U32.add(2, U32.add(cost(l), cost(r)))
    case D{l, r}:
      U32.add(1, U32.mul(cost(l), cost(r)))

def tally(t: Ex) -> U32:
  match t:
    case Leaf{v}:
      U32.add(v, 1)
    case A{l, r}:
      U32.xor(5, U32.add(tally(l), tally(r)))
    case B{l, r}:
      U32.xor(5, U32.add(tally(l), tally(r)))
    case C{l, r}:
      U32.xor(9, U32.add(tally(l), tally(r)))
    case D{l, r}:
      U32.xor(5, U32.sub(tally(l), tally(r)))

def pick(o: Nat, a: Ex, b: Ex) -> Ex:
  match o:
    case 0n:
      A{a, b}
    case 1n:
      B{a, b}
    case 2n:
      C{a, b}
    case 3n+p:
      D{a, b}

def grow(+d: Nat, +h: U32) -> Ex:
  match d:
    case 0n:
      Leaf{U32.and(h, 7)}
    case 1n+p:
      a = grow(p, U32.add(U32.mul(h, 1664525), 1013904223))
      b = grow(p, U32.xor(h, U32.shrn(h, 3n)))
      pick(U32.to_nat(U32.mod(U32.shrn(h, 5n), 4)), a, b)

def lanes(+n: Nat, +h: U32) -> U32:
  match n:
    case 0n:
      U32.add(cost(grow(6n, h)), tally(grow(5n, h)))
    case 1n+p:
      a b = lanes(p, U32.add(U32.mul(h, 3), 1)) lanes(p, U32.add(U32.mul(h, 5), 7))
      U32.add(U32.mul(a, 31), b)

def far(+n: Nat, t: Ex) -> U32:
  U32.add(early(t), U32.from_nat(n))

def host(+n: Nat, t: Ex) -> U32:
  U32.mul(far(n, t), 3)

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(tally(grow(9n, 42))))
    Unit <- IO.print(U32.show(lanes(6n, 42)))
    Unit <- IO.print(U32.show(lanes!(6n, 42)))
    Unit <- IO.print(U32.show(lanes!(9n, 7)))
    IO.print(U32.show(host(1n, grow(9n, 42))))

#|355
#|997751052
#|997751052
#|3903978453
#|596983684
