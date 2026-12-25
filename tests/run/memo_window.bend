# a def that calls itself twice on a Nat no bound reaches (it comes from a
# U32): memo keeps a window of small n; every call in it answers from the
# table after the first, each call outside the window runs as before.
import Base

def sfib(+n: Nat) -> U32:
  match n:
    case 0n:
      0
    case 1n+p:
      match p:
        case 0n:
          1
        case 1n+pp:
          (sfib(p) + sfib(pp) : U32)

def go(+i: Nat, +k: U32, acc: U32) -> U32:
  match i:
    case 0n:
      acc
    case 1n+p:
      go(p, (k + 7 : U32), (acc * 31 + sfib(U32.to_nat((k % 23 : U32))) : U32))

def main() -> IO(Unit):
  IO.print(U32.show(go(60n, 5, 1)))

#|4145352279
