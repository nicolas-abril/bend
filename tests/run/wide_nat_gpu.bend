# a bang runs word products as wide Nats on the GPU: each leaf takes a
# product of two words modulo a prime below 2^32, and the high word of a
# square, and the GPU, C and JS agree (#88)
import Base

def mm(+a: U32, +b: U32) -> U32:
  U32.from_nat(Nat.mod((U32.to_nat(a) * U32.to_nat(b) : Nat), 4294967291n))

def wrap() -> Nat:
  Nat.mul(65536n, 65536n)

def hi(+a: U32) -> U32:
  U32.from_nat(Nat.div((U32.to_nat(a) * U32.to_nat(a) : Nat), wrap()))

law tree:
  for +d: Nat
  for +x: U32
  U32

def tree(d, x):
  match d:
    case 0n:
      U32.add(mm(x, U32.xor(x, 3735928559)), hi(x))
    case 1n+p:
      a b = tree(p, x) tree(p, (x * 2654435761 + 1 : U32))
      U32.add(a, b)

law main:
  IO(Unit)

def main():
  IO.print(U32.show(tree!(10n, 123456789)))

#|4041258790
