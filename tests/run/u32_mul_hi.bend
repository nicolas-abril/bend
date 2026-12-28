# The high word of a 32x32 product from 16-bit halves, in its two
# spellings, is one 64-bit multiply in C; near misses (a wrong mask, a
# wrong shift, a dropped carry) keep their own meaning.
import Base

# the middle word apart
def mh(+a: U32, +b: U32) -> U32:
  +a0 = (a .&. 65535 : U32)
  +a1 = (a >> 16n : U32)
  +b0 = (b .&. 65535 : U32)
  +b1 = (b >> 16n : U32)
  +p01 = (a0 * b1 : U32)
  +p10 = (a1 * b0 : U32)
  +m = (((a0 * b0 : U32) >> 16n : U32) + (p01 .&. 65535 : U32) + (p10 .&. 65535 : U32) : U32)
  ((a1 * b1 : U32) + (p01 >> 16n : U32) + (p10 >> 16n : U32) + (m >> 16n : U32) : U32)

# Hacker's Delight's mulhu: the middle word chained through one product
def hd(+u: U32, +v: U32) -> U32:
  +u0 = (u .&. 65535 : U32)
  +u1 = (u >> 16n : U32)
  +v0 = (v .&. 65535 : U32)
  +v1 = (v >> 16n : U32)
  +t = ((u1 * v0 : U32) + ((u0 * v0 : U32) >> 16n : U32) : U32)
  +w1 = ((u0 * v1 : U32) + (t .&. 65535 : U32) : U32)
  ((u1 * v1 : U32) + (t >> 16n : U32) + (w1 >> 16n : U32) : U32)

def bad_mask(+a: U32, +b: U32) -> U32:
  +a0 = (a .&. 65534 : U32)
  +a1 = (a >> 16n : U32)
  +b0 = (b .&. 65534 : U32)
  +b1 = (b >> 16n : U32)
  +p01 = (a0 * b1 : U32)
  +p10 = (a1 * b0 : U32)
  +m = (((a0 * b0 : U32) >> 16n : U32) + (p01 .&. 65534 : U32) + (p10 .&. 65534 : U32) : U32)
  ((a1 * b1 : U32) + (p01 >> 16n : U32) + (p10 >> 16n : U32) + (m >> 16n : U32) : U32)

def bad_shift(+a: U32, +b: U32) -> U32:
  +a0 = (a .&. 65535 : U32)
  +a1 = (a >> 15n : U32)
  +b0 = (b .&. 65535 : U32)
  +b1 = (b >> 15n : U32)
  +p01 = (a0 * b1 : U32)
  +p10 = (a1 * b0 : U32)
  +m = (((a0 * b0 : U32) >> 15n : U32) + (p01 .&. 65535 : U32) + (p10 .&. 65535 : U32) : U32)
  ((a1 * b1 : U32) + (p01 >> 15n : U32) + (p10 >> 15n : U32) + (m >> 15n : U32) : U32)

def no_carry(+a: U32, +b: U32) -> U32:
  +a0 = (a .&. 65535 : U32)
  +a1 = (a >> 16n : U32)
  +b0 = (b .&. 65535 : U32)
  +b1 = (b >> 16n : U32)
  +p01 = (a0 * b1 : U32)
  +p10 = (a1 * b0 : U32)
  ((a1 * b1 : U32) + (p01 >> 16n : U32) + (p10 >> 16n : U32) : U32)

def apply2(f: U32 -> U32 -> U32, a: U32, b: U32) -> U32:
  f(a, b)

def row(+a: U32, +b: U32) -> String:
  U32.show(mh(a, b)) ++ " " ++ U32.show(hd(a, b)) ++ " " ++ U32.show(apply2(x => y => hd(x, y), b, a))
  ++ " " ++ U32.show(bad_mask(a, b)) ++ " " ++ U32.show(bad_shift(a, b))
  ++ " " ++ U32.show(no_carry(a, b)) ++ " " ++ U32.show(apply2(x => y => mh(x, y), a, b))

def next(+x: U32) -> U32:
  +a = (x .^. (x << 13n) : U32)
  +b = (a .^. (a >> 17n) : U32)
  (b .^. (b << 5n) : U32)

def sum(n: Nat, +x: U32, +s: U32) -> U32:
  match n:
    case 0n:
      s
    case 1n+p:
      +y = next(x)
      +z = (y * 2654435761 : U32)
      sum(p, y, (s + mh(y, z) + hd(z, y) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(row(0, 0))
    IO.print(row(4294967295, 4294967295))
    IO.print(row(4294967295, 1))
    IO.print(row(1, 4294967295))
    IO.print(row(65536, 65536))
    IO.print(row(2147483648, 2))
    IO.print(row(3735928559, 3405691582))
    IO.print(row(123456789, 987654321))
    IO.print(row(65535, 65535))
    IO.print(row(65537, 4294901760))
    IO.print(U32.show(sum(2000n, 1, 0)))
#|0 0 0 0 0 0 0
#|4294967294 4294967294 4294967294 4294967292 4294967288 4294967293 4294967294
#|0 0 0 0 5 0 0
#|0 0 0 0 5 0 0
#|1 1 1 1 4 1 1
#|1 1 1 1 4 1 1
#|2962402171 2962402171 2962402171 2962402170 3259629898 2962402170 2962402171
#|28389652 28389652 28389652 28389652 113588753 28389652 28389652
#|0 0 0 0 10 0 0
#|65535 65535 65535 65535 262144 65535 65535
#|3334432702
