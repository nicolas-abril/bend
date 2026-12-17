# A tail-call cycle whose defs match a U32 on literals. A literal match is a
# match per bit as a term, so a call in its default arm is there 32 times;
# after one literal the default is one row, one call, and the cycle is one
# loop (lit.a is its head). After two literals the default is several rows
# (bit prefixes), each a call: two.a and two.b call each other from
# several rows, the cycle has no head and stays as it was. Three million
# turns, entered at each def; IO.now keeps the counts out of constant
# folding.
import Base

# lit.b is called once (the default arm), so lit.a is a head
@unsafe
def lit.a(+n: U32, acc: U32) -> U32:
  match n:
    case 0:
      acc
    case _:
      lit.b((n - 1 : U32), U32.add(acc, n))

@unsafe
def lit.b(+n: U32, acc: U32) -> U32:
  match n:
    case 0:
      U32.add(acc, 1000000)
    case 3:
      lit.a((n - 1 : U32), U32.mul(acc, 3))
    case _:
      lit.a((n - 1 : U32), U32.xor(acc, n))

# each calls the other from two rows: no head
@unsafe
def two.a(+n: U32, acc: U32) -> U32:
  match n:
    case 0:
      acc
    case 5:
      two.b((n - 1 : U32), U32.add(acc, 5))
    case _:
      two.b((n - 1 : U32), U32.add(acc, 1))

@unsafe
def two.b(+n: U32, acc: U32) -> U32:
  match n:
    case 0:
      U32.add(acc, 1000)
    case 4:
      two.a((n - 1 : U32), U32.mul(acc, 2))
    case _:
      two.a((n - 1 : U32), U32.xor(acc, n))

def main() -> IO(Unit):
  do IO<Unit>:
    t : Nat <- IO.now()
    +z : U32 = U32.from_nat(Nat.mod(t, 1n))
    IO.print(U32.show(lit.a((12 + z : U32), 0)))
    IO.print(U32.show(lit.b((12 + z : U32), 0)))
    IO.print(U32.show(lit.a((3000000 + z : U32), 0)))
    IO.print(U32.show(lit.b((3000001 + z : U32), 0)))
    IO.print(U32.show(two.a((3000001 + z : U32), 0)))
    IO.print(U32.show(two.b((3000000 + z : U32), 0)))

#|135
#|1000062
#|2065610167
#|1356097528
#|6001018
#|15506020
