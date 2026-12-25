# a three-constructor enum parameter and a Bool answer: the table keys
# constructors by their word and holds the Bool's word
import Base

type Col is Data:
  Red{}
  Green{}
  Blue{}

def next(c: Col) -> Col:
  match c:
    case Red{}:
      Green{}
    case Green{}:
      Blue{}
    case Blue{}:
      Red{}

def b0(c: Col) -> Bool:
  match c:
    case Red{}:
      True{}
    case Green{}:
      False{}
    case Blue{}:
      True{}

def b1(c: Col) -> Bool:
  match c:
    case Red{}:
      False{}
    case Green{}:
      True{}
    case Blue{}:
      False{}

def odd(+n: Nat, +c: Col) -> Bool:
  match n:
    case 0n:
      b0(c)
    case 1n+p:
      match p:
        case 0n:
          b1(c)
        case 1n+pp:
          Bool.xor(odd(p, next(c)), odd(pp, c))

def count(+n: Nat, +c: Col, acc: Nat) -> Nat:
  match n:
    case 0n:
      acc
    case 1n+p:
      count(p, next(c), Nat.add(Nat.mul(acc, 2n), Bool.pick(Nat, odd(Nat.add(p, 2n), c), 1n, 0n)))

def main() -> IO(Unit):
  IO.print(Nat.show(count(18n, Red{}, 1n)))

#|302273
