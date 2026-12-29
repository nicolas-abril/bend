# The device's parts: helpers of a random depth, one calling the other, leave
# their caller's switch; one of the same depth in every lane stays in it, with
# eight words kept over the call.
import Base

def prng(+x: U32) -> U32:
  +b = U32.xor(x, U32.shln(x, 13n))
  +d = U32.xor(b, U32.shrn(b, 17n))
  U32.xor(d, U32.shln(d, 5n))

# as deep as the lane's data says
def walk(n: Nat, t: U32) -> U32:
  match n:
    case 0n:
      t
    case 1n+p:
      +u = prng(t)
      U32.xor(u, (walk(p, u) * 16777619 : U32))

def outer(n: Nat, t: U32) -> U32:
  match n:
    case 0n:
      t
    case 1n+p:
      +u = prng(t)
      U32.xor(walk(U32.to_nat((1 + U32.and(u, 3) : U32)), u),
        (outer(p, prng(u)) * 16777619 : U32))

# as deep in every lane
def even(n: Nat, t: U32) -> U32:
  match n:
    case 0n:
      t
    case 1n+p:
      +u = prng(t)
      (even(p, (u + 7 : U32)) * 40503 + u : U32)

def leaf(n: Nat, +k: Nat, +a: U32, +b: U32, +c: U32, +d: U32, +e: U32,
  +f: U32, +g: U32, +h: U32) -> U32:
  match n:
    case 0n:
      U32.xor(U32.xor(U32.xor(a, b), U32.xor(c, d)),
        U32.xor(U32.xor(e, f), U32.xor(g, h)))
    case 1n+p:
      +x = outer(U32.to_nat((1 + U32.and(a, 7) : U32)), a)
      +y = even(k, U32.xor(b, x))
      leaf(p, k, (b + x : U32), U32.xor(c, y), (d + a : U32), U32.xor(e, x),
        (f + y : U32), U32.xor(g, b), (h + x : U32), U32.xor(a, y))

def batch(d: Nat, +k: Nat, +i: U32) -> U32:
  match d:
    case 0n:
      leaf(U32.to_nat((3 + U32.and(i, 1) : U32)), k,
        prng(((i + 1) * 2654435761 : U32)), 1, 2, 3, 4, 5, 6, 7)
    case 1n++p:
      a b = batch(p, k, (i * 2 : U32)) batch(p, k, (i * 2 + 1 : U32))
      (a + b : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(batch!(9n, 5n, 0)))
    IO.print(U32.show(batch!(4n, 0n, 9)))

#|700988932
#|2506287580
