# reflected CRC bit steps: n = 8, 16 or 32 of them are one CRC instruction
# in C (a slicing table off ARM), and 32 steps of a word xored into 32
# steps of another one over both words; the interpreter runs the steps, so
# every lane must agree on pseudo-random registers
import Base

# IEEE, as gralha-crc32 writes it: a match on the low bit, through two defs
def bit_odd(+c: U32, odd: Bool) -> U32:
  match odd:
    case True{}:
      ((c >> 1n) .^. 3988292384 : U32)
    case False{}:
      (c >> 1n : U32)

def bit(+c: U32) -> U32:
  bit_odd(c, U32.is_eq((c .&. 1 : U32), 1))

def bits(n: Nat, +c: U32) -> U32:
  match n:
    case 0n:
      c
    case 1n+p:
      bits(p, bit(c))

# Castagnoli, the step inline as a mask
def cs(n: Nat, +r: U32) -> U32:
  match n:
    case 0n:
      r
    case 1n+p:
      cs(p, ((r >> 1n) .^. ((0 - (r .&. 1)) .&. 2197175160) : U32))

# not a CRC step (the mask reads two bits): stays a loop
def other(n: Nat, +r: U32) -> U32:
  match n:
    case 0n:
      r
    case 1n+p:
      other(p, ((r >> 1n) .^. ((0 - (r .&. 3)) .&. 3988292384) : U32))

def mix(+x: U32) -> U32:
  ((x * 1664525) + 1013904223 : U32)

def row(+x: U32, +y: U32) -> List<U32>:
  [bits(8n, x), bits(16n, x), bits(32n, x),
   bits(32n, (bits(32n, x) .^. y : U32)),
   bits(32n, (y .^. bits(32n, x) : U32)),
   cs(8n, x), cs(16n, x), cs(32n, x), cs(32n, (cs(32n, x) .^. y : U32)),
   bits(32n, (cs(32n, x) .^. y : U32)), other(32n, x), bits(31n, x)]

def fold(xs: List<U32>, +h: U32) -> U32:
  match xs:
    case []:
      h
    case x <> t:
      fold(t, ((h * 16777619) .^. x : U32))

# 40 registers, each row folded into one hash
def sweep(n: Nat, +x: U32, +h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      +y = mix(x)
      sweep(p, mix(y), fold(row(x, y), h))

def main() -> List<List<U32>>:
  [row(4294967295, 1), row(0, 943142453), [sweep(40n, 123456789, 2166136261)]]

#|[[771559538, 3190222080, 3736805603, 576800755, 576800755, 2911022254, 245270573, 3080238136, 2928863181, 2750007258, 3067158855, 1711753095], [0, 0, 0, 1595312411, 1595312411, 0, 0, 0, 1483244748, 1595312411, 0, 0], [1837791340]]
