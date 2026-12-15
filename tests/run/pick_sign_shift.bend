# Picks on a word's sign and range, which clang folds only once inlining
# shows their operands: I32.asr's pick of ~(~a >> n) and a >> n on a's sign
# (one ashr when n is known, as in mult_r), GSM_ADD's saturating add (a pick
# of a pick and a word), and a clamp of three arms; over shifts 0 to 63 and
# words of either sign, in a loop
import Base

type Band is Data:
  Low{}
  Mid{}
  High{}

def I32.is_neg(+a: U32) -> Bool:
  U32.is_ne(U32.and(a, 2147483648), 0)

def I32.flip(+a: U32) -> U32:
  U32.xor(a, 2147483648)

def I32.is_gt(+a: U32, +b: U32) -> Bool:
  U32.is_gt(I32.flip(a), I32.flip(b))

def I32.asr(+a: U32, +n: Nat) -> U32:
  Bool.pick(U32, I32.is_neg(a), U32.not(U32.shrn(U32.not(a), n)), U32.shrn(a, n))

def sat_add(+a: U32, +b: U32) -> U32:
  +l = (a + b : U32)
  Bool.pick(U32, U32.is_gt((l + 32768 : U32), 65535), Bool.pick(U32, I32.is_gt(l, 0), 32767, 4294934528), l)

def mult_r(+a: U32, +b: U32) -> U32:
  I32.asr(((a * b) + 16384 : U32), 15n)

def band(+x: U32) -> Band:
  Bool.pick(Band, U32.is_lt(x, 1000), Low{}, Bool.pick(Band, U32.is_lt(x, 60000), Mid{}, High{}))

def clamp(b: Band, +x: U32) -> U32:
  match b:
    case High{}:
      60000
    case Low{}:
      (x + 1000 : U32)
    case Mid{}:
      x

def go(n: Nat, +x: U32, +h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      +y = (x * 1103515245 + 12345 : U32)
      +a = (y >> 8n : U32)
      +b = (y * 31 : U32)
      +s = sat_add(mult_r(a, b), (b >> 16n : U32))
      +t = I32.asr(b, U32.to_nat((y >> 26n : U32)))
      +c = clamp(band((y >> 15n : U32)), (y >> 15n : U32))
      go(p, y, (h * 31 + s + t + c : U32))

def main() -> IO(Unit):
  IO.print(U32.show(go(200000n, 1, 0)))

#|917932764
