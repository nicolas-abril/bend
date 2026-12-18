# A Nat past 2^48 - 1 that only a word's low bits, a quotient, a remainder or
# a comparison reads is one 64-bit word: the widening multiply, with two
# addends, and a 64 by 32-bit division. Each result must be exact up to
# 2^64 - 1; a sum that could pass 2^64, and a quotient that is kept, are
# checked as before.
import Base

def wrap() -> Nat:
  Nat.mul(65536n, 65536n)

# through a def's parameter, the divisor a def
def high(p: Nat) -> U32:
  U32.from_nat(Nat.div(p, wrap()))

type Two is Data:
  Two{hi: U32, lo: U32}

# a * b + c + d
def muladd(a: U32, b: U32, c: U32, d: U32) -> Two:
  +p = (U32.to_nat(a) * U32.to_nat(b) + U32.to_nat(c) + U32.to_nat(d) : Nat)
  Two{high(p), U32.from_nat(p)}

# hi * 2^32 + lo over d, hi < d: the quotient and the remainder
def divrem(hi: U32, lo: U32, +d: U32) -> Two:
  +n = Nat.add(Nat.mul(U32.to_nat(hi), wrap()), U32.to_nat(lo))
  Two{U32.from_nat(Nat.div(n, U32.to_nat(d))), U32.from_nat(Nat.mod(n, U32.to_nat(d)))}

# a * b mod m, the remainder a plain Nat
def mulmod(a: U32, b: U32, +m: U32) -> Nat:
  Nat.mod(Nat.mul(U32.to_nat(a), U32.to_nat(b)), U32.to_nat((m .|. 1 : U32)))

def ord(c: Cmp) -> U32:
  match c:
    case LT{}:
      0
    case EQ{}:
      1
    case GT{}:
      2

# a * b against c * d
def against(a: U32, b: U32, c: U32, d: U32) -> U32:
  ord(Nat.cmp(Nat.mul(U32.to_nat(a), U32.to_nat(b)), Nat.mul(U32.to_nat(c), U32.to_nat(d))))

def same(a: U32, b: U32, c: U32, d: U32) -> Bool:
  Nat.is_eq(Nat.mul(U32.to_nat(a), U32.to_nat(b)), Nat.mul(U32.to_nat(c), U32.to_nat(d)))

# a * b - c * d, 0 if below, its high word
def less(a: U32, b: U32, c: U32, d: U32) -> U32:
  +p = Nat.mul(U32.to_nat(a), U32.to_nat(b))
  +q = Nat.mul(U32.to_nat(c), U32.to_nat(d))
  high(Nat.sub(p, q))

# a wide let that a wide let reads
def square(+a: U32) -> U32:
  +p = Nat.mul(U32.to_nat(a), U32.to_nat(a))
  +h = Nat.div(p, wrap())
  +q = Nat.add(Nat.mul(h, 3n), Nat.mod(p, wrap()))
  (U32.from_nat(q) .^. high(q) : U32)

# past 2^64: the product is checked, and here under 2^48
def three(a: U32, b: U32, c: U32) -> U32:
  U32.from_nat(Nat.mul(Nat.mul(U32.to_nat(a), U32.to_nat(b)), U32.to_nat(c)))

def say(+s: String, t: Two) -> IO(Unit):
  Two{hi, lo} = t
  IO.print(s ++ " " ++ U32.show(hi) ++ " " ++ U32.show(lo))

def num(b: Bool) -> U32:
  Bool.pick(U32, b, 1, 0)

# a running sum over 1,000 pseudo-random calls of each
def mix(+x: U32) -> U32:
  +y = (x .^. (x << 13n) : U32)
  +z = (y .^. (y >> 17n) : U32)
  (z .^. (z << 5n) : U32)

def fold(h: U32, t: Two) -> U32:
  Two{hi, lo} = t
  ((h * 31 + hi) .^. lo : U32)

def many(n: Nat, +x: U32, h: U32) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      +a = mix(x)
      +b = mix(a)
      +c = mix(b)
      +d = mix(c)
      +h1 = fold(h, muladd(a, b, c, d))
      +h2 = fold(h1, divrem(U32.mod(a, (d .|. 1 : U32)), b, (d .|. 1 : U32)))
      +h3 = fold(h2, Two{U32.from_nat(mulmod(a, b, c)), against(a, b, c, d)})
      many(p, d, fold(h3, Two{less(a, b, c, d), square(a)}))

def top() -> U32:
  4294967295

def main() -> IO(Unit):
  +t = top()
  do IO<Unit>:
    _ : Unit <- say("muladd max", muladd(t, t, t, t))
    _ : Unit <- say("muladd 1", muladd(t, t, 0, 1))
    _ : Unit <- say("muladd 48", muladd(65536, t, 65535, 1))
    _ : Unit <- say("muladd small", muladd(3, 5, 7, 11))
    _ : Unit <- say("divrem max", divrem((t - 1 : U32), t, t))
    _ : Unit <- say("divrem 0", divrem(0, 7, 0))
    _ : Unit <- say("divrem", divrem(305419896, 2596069104, 4026531841))
    _ : Unit <- IO.print("mulmod " ++ Nat.show(mulmod(t, t, 1000000006)))
    _ : Unit <- IO.print("cmp " ++ U32.show(against(t, t, t, (t - 1 : U32))) ++ U32.show(against(t, 65536, 65536, t)) ++ U32.show(against(2, 3, t, t)))
    _ : Unit <- IO.print("eq " ++ U32.show(num(same(t, 65536, 65536, t))) ++ U32.show(num(same(t, t, t, (t - 1 : U32)))))
    _ : Unit <- IO.print("sub " ++ U32.show(less(t, t, t, 1)) ++ " " ++ U32.show(less(1, 1, t, t)))
    _ : Unit <- IO.print("three " ++ U32.show(three(65535, 65535, 65535)))
    IO.print("many " ++ U32.show(many(1000n, 2463534242, 0)))
#|muladd max 4294967295 4294967295
#|muladd 1 4294967294 2
#|muladd 48 65536 0
#|muladd small 0 33
#|divrem max 4294967295 4294967294
#|divrem 0 0 7
#|divrem 325781222 3880900618
#|mulmod 992409480
#|cmp 210
#|eq 10
#|sub 4294967293 0
#|three 196607
#|many 119457711
