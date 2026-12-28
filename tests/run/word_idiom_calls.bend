# a word idiom is recognised through the defs its author split it into: the
# 16-bit halves of a product by helpers, and a CRC bit step by a match on a
# Bool the other way round. Near misses (a helper that shifts by 15, one that
# swaps its arguments, a step with its arms the wrong way, a mask subtracted
# the wrong way round) keep their meaning.
import Base

def lo(x: U32) -> U32:
  (x .&. 65535 : U32)

def hi(x: U32) -> U32:
  (x >> 16n : U32)

def hi15(x: U32) -> U32:
  (x >> 15n : U32)

def add3(a: U32, b: U32, c: U32) -> U32:
  (a + b + c : U32)

def mh(+a: U32, +b: U32) -> U32:
  +p = U32.mul(lo(a), hi(b))
  +q = U32.mul(hi(a), lo(b))
  +m = add3(hi(U32.mul(lo(a), lo(b))), lo(p), lo(q))
  U32.add(U32.mul(hi(a), hi(b)), add3(hi(p), hi(q), hi(m)))

def mh15(+a: U32, +b: U32) -> U32:
  +p = U32.mul(lo(a), hi(b))
  +q = U32.mul(hi(a), lo(b))
  +m = add3(hi15(U32.mul(lo(a), lo(b))), lo(p), lo(q))
  U32.add(U32.mul(hi(a), hi(b)), add3(hi(p), hi(q), hi(m)))

# the second term takes the first one's half
def twice(x: U32, +y: U32) -> U32:
  U32.add(hi(y), hi(y))

def mhtw(+a: U32, +b: U32) -> U32:
  +p = U32.mul(lo(a), hi(b))
  +q = U32.mul(hi(a), lo(b))
  +m = add3(hi(U32.mul(lo(a), lo(b))), lo(p), lo(q))
  U32.add(U32.mul(hi(a), hi(b)), U32.add(twice(p, q), hi(m)))

def even(e: Bool, +c: U32) -> U32:
  match e:
    case True{}:
      (c >> 1n : U32)
    case False{}:
      ((c >> 1n) .^. 3988292384 : U32)

def crc(n: Nat, +c: U32) -> U32:
  match n:
    case 0n:
      c
    case 1n+p:
      crc(p, even(U32.is_ne((c .&. 1 : U32), 1), c))

def crc_not(n: Nat, +c: U32) -> U32:
  match n:
    case 0n:
      c
    case 1n+p:
      crc_not(p, even(U32.is_eq((c .&. 1 : U32), 1), c))

def odd(e: Bool, +c: U32) -> U32:
  match e:
    case True{}:
      ((c >> 1n) .^. 3988292384 : U32)
    case False{}:
      (c >> 1n : U32)

def crc_ne(n: Nat, +c: U32) -> U32:
  match n:
    case 0n:
      c
    case 1n+p:
      crc_ne(p, odd(U32.is_ne((c .&. 1 : U32), 1), c))

def minus(a: U32, b: U32) -> U32:
  U32.sub(a, b)

def crc_sub(n: Nat, +c: U32) -> U32:
  match n:
    case 0n:
      c
    case 1n+p:
      crc_sub(p, U32.xor((c >> 1n : U32), U32.and(minus(0, (c .&. 1 : U32)), 3988292384)))

def crc_bus(n: Nat, +c: U32) -> U32:
  match n:
    case 0n:
      c
    case 1n+p:
      crc_bus(p, U32.xor((c >> 1n : U32), U32.and(minus((c .&. 1 : U32), 0), 3988292384)))

# registers only known at run time (a fold too long to run in the compiler)
def sweep(n: Nat, +x: U32, +h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      +y = U32.add(U32.mul(x, 1664525), 1013904223)
      sweep(p, y, U32.xor(U32.mul(h, 16777619), U32.add(U32.add(crc(32n, y), crc_not(16n, x)),
        U32.add(U32.mul(crc_ne(8n, y), 3), U32.add(crc_sub(8n, x), crc_bus(8n, y))))))

def main() -> List<U32>:
  [sweep(5000n, 1, 7), mh(4294967295, 4294967295), mh(305419896, 2596069104), mh15(4294967295, 305419896),
   mhtw(305419896, 2596069104), crc(32n, 4294967295), crc(8n, 171), crc_not(32n, 4294967295),
   crc_ne(8n, 171), crc_sub(32n, 4294967295), crc_bus(8n, 171)]

#|[2027786764, 4294967294, 184609358, 305419896, 184600037, 3736805603, 1090812512, 0, 1812370925, 3736805603, 0]
