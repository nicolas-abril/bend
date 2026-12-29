# Packed Strings built on the GPU. A String's first cons makes a block and
# writes its char beside the block's end mark; an Apple GPU kept only one of
# two byte stores close together into one word, so every String built on
# the device lost its last char (lexer PAR-GPU). Here the device builds
# Strings of 1- to 4-byte chars, 1, 2 and 100 long (a block that grows, the
# ASCII run crossing into 2-byte chars), and sums their codes; one of them
# comes back whole.

import Base

def build(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      build(p, U32.add(c, 1), SCon{Chr{c}, acc})

def codes(s: String, acc: U32) -> U32:
  match s:
    case SNil{}:
      acc
    case SCon{Chr{+c}, t}:
      codes(t, U32.add(U32.mul(acc, 31), c))

def first.go(a: Bool, b: Bool, c: Bool) -> U32:
  match a b c:
    case True{} _ _:
      59
    case _ True{} _:
      233
    case _ _ True{}:
      8364
    case _ _ _:
      128512

# the first char of leaf i: 1, 2, 3 or 4 bytes by i's two low bits
def first(+k: U32) -> U32:
  first.go(U32.is_eq(k, 0), U32.is_eq(k, 1), U32.is_eq(k, 2))

def leaf(+i: U32) -> U32:
  +c = first(U32.and(i, 3))
  +a = codes(build(1n, c, SNil{}), 0)
  +b = codes(build(2n, c, SNil{}), 0)
  +l = codes(build(100n, c, SNil{}), 0)
  U32.add(U32.add(a, U32.mul(b, 3)), U32.mul(l, 7))

def grid(+d: Nat, +i: U32) -> U32:
  match d:
    case 0n:
      leaf(i)
    case 1n+p:
      a b = grid(p, i) grid(p, U32.add(i, U32.shln(1, p)))
      U32.add(a, b)

def word(+d: Nat) -> String:
  build(5n, 59, SNil{})

def main() -> IO(Unit):
  IO.print(String.append(U32.show(grid!(4n, 0)), word!(0n)))

#|240495408?>=<;
