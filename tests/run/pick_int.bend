# An int's a >> n on a U32: a pick on a's top bit of ~(~a >> n) or a >> n,
# spelled through Bool.pick, a user's def with its arms in either order, the
# sign tested by a mask, a compare or a let, and a constant or a variable n,
# past 31 too; and picks one step off it, which are no such shift: the arms
# swapped, two amounts, two words, another bit, the ones filled in for both
# signs. Then C's (int)x of an F32: a pick on x < 0 of 0 - F32.to_u32(-x) or
# F32.to_u32(x), at NaNs, infinities, both zeros and the ends of the range;
# and picks one step off it (no minus outside, none inside, x < -1, 1 - it,
# another word inside).
import Base

def is_neg(+a: U32) -> Bool:
  U32.is_ne(U32.and(a, 2147483648), 0)

def asr(+a: U32, +n: Nat) -> U32:
  Bool.pick(U32, is_neg(a), U32.not(U32.shrn(U32.not(a), n)), U32.shrn(a, n))

def pos_first(neg: Bool, +a: U32, +n: Nat) -> U32:
  match neg:
    case False{}:
      U32.shrn(a, n)
    case True{}:
      U32.not(U32.shrn(U32.not(a), n))

def neg_first(neg: Bool, +a: U32, +n: Nat) -> U32:
  match neg:
    case True{}:
      U32.not(U32.shrn(U32.not(a), n))
    case False{}:
      U32.shrn(a, n)

def by_let(+a: U32, +n: Nat) -> U32:
  +g = U32.is_ge(a, 2147483648)
  neg_first(g, a, n)

def by_three(+a: U32) -> U32:
  pos_first(is_neg(a), a, 3n)

# none of these is one
def swapped(+a: U32, +n: Nat) -> U32:
  Bool.pick(U32, is_neg(a), U32.shrn(a, n), U32.not(U32.shrn(U32.not(a), n)))

def two_ns(+a: U32, +n: Nat) -> U32:
  Bool.pick(U32, is_neg(a), U32.not(U32.shrn(U32.not(a), n)), U32.shrn(a, 1n+n))

def two_as(+a: U32, +b: U32, +n: Nat) -> U32:
  Bool.pick(U32, is_neg(b), U32.not(U32.shrn(U32.not(a), n)), U32.shrn(a, n))

def bit_30(+a: U32, +n: Nat) -> U32:
  Bool.pick(U32, U32.is_ne(U32.and(a, 1073741824), 0),
    U32.not(U32.shrn(U32.not(a), n)), U32.shrn(a, n))

def past(+a: U32, +n: Nat) -> U32:
  neg_first(U32.is_gt(a, 2147483648), a, n)

def h(+x: U32, +y: U32) -> U32:
  (x * 31 + y : U32)

def ns(c: Nat, +a: U32, +s: U32) -> U32:
  match c:
    case 0n:
      s
    case 1n++n:
      ns(n, a, h(h(h(h(h(h(h(h(h(h(s, asr(a, n)), pos_first(is_neg(a), a, n)),
        neg_first(is_neg(a), a, n)), by_let(a, n)), by_three(a)),
        swapped(a, n)), two_ns(a, n)), two_as(a, (a * 3 : U32), n)),
        bit_30(a, n)), past(a, n)))

def each(xs: List<U32>) -> String:
  match xs:
    case []:
      ""
    case +x <> r:
      U32.show(asr(x, 0n)) ++ " " ++ U32.show(asr(x, 5n)) ++ " "
        ++ U32.show(asr(x, 31n)) ++ " " ++ U32.show(asr(x, 32n)) ++ " "
        ++ U32.show(ns(40n, x, 0)) ++ "\n" ++ each(r)

def to_int(+x: F32) -> U32:
  Bool.pick(U32, F32.is_lt(x, 0.0), (0 - F32.to_u32(F32.neg(x)) : U32), F32.to_u32(x))

def low(+x: F32) -> Bool:
  F32.is_lt(x, 0.0)

def by_def(neg: Bool, +x: F32) -> U32:
  match neg:
    case True{}:
      (0 - F32.to_u32(F32.neg(x)) : U32)
    case False{}:
      F32.to_u32(x)

def no_outer(+x: F32) -> U32:
  Bool.pick(U32, low(x), F32.to_u32(F32.neg(x)), F32.to_u32(x))

def no_inner(+x: F32) -> U32:
  Bool.pick(U32, low(x), (0 - F32.to_u32(x) : U32), F32.to_u32(x))

def at_one(+x: F32) -> U32:
  Bool.pick(U32, F32.is_lt(x, F32.neg(1.0)), (0 - F32.to_u32(F32.neg(x)) : U32), F32.to_u32(x))

def from_one(+x: F32) -> U32:
  Bool.pick(U32, low(x), (1 - F32.to_u32(F32.neg(x)) : U32), F32.to_u32(x))

def of_bits(u: U32) -> F32:
  U32{w} = u
  F32{w}

def two_xs(+x: F32, +y: F32) -> U32:
  Bool.pick(U32, low(x), (0 - F32.to_u32(F32.neg(y)) : U32), F32.to_u32(x))

def ints(xs: List<U32>) -> String:
  match xs:
    case []:
      ""
    case +b <> r:
      +x = of_bits(b)
      U32.show(to_int(x)) ++ " " ++ U32.show(by_def(low(x), x)) ++ " "
        ++ U32.show(h(h(h(h(no_outer(x), no_inner(x)), at_one(x)), from_one(x)), two_xs(x, F32.add(x, x))))
        ++ "\n" ++ ints(r)

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(ints([0, 3212836864, 2147483648, 1056964608, 3204448256, 1069547520, 3217031168,
      1325400064, 3472883712, 1333788671, 3481272319, 1333788672, 3481272320,
      2139095040, 4286578688, 2143289344, 4290772992, 1, 2147483649]))
    IO.print(each([0, 1, 1073741824, 2147483647, 2147483648, 2147483649,
      3221225472, 4294967264, 4294967295]))

#|0 0 0
#|4294967295 4294967295 923519
#|0 0 0
#|0 0 0
#|0 0 30
#|1 1 954305
#|4294967295 4294967295 922557
#|2147483648 2147483648 2147483648
#|2147483648 2147483648 2147483679
#|4294967040 4294967040 4050665216
#|256 256 4058799903
#|0 0 0
#|0 0 31
#|0 0 0
#|0 0 31
#|0 0 0
#|0 0 0
#|0 0 0
#|0 0 31
#|
#|0 0 0 0 3373046650
#|1 0 0 0 4000317212
#|1073741824 33554432 0 0 3621624185
#|2147483647 67108863 0 0 201437158
#|2147483648 4227858432 4294967295 4294967295 1203714815
#|2147483649 4227858432 4294967295 4294967295 1114405754
#|3221225472 4261412864 4294967295 4294967295 2997508164
#|4294967264 4294967295 4294967295 4294967295 3257620549
#|4294967295 4294967295 4294967295 4294967295 1720920966
