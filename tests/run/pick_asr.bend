# An int's a >> n on a U32: a pick on a's top bit of ~(~a >> n) or a >> n,
# spelled through Bool.pick, a user's def with its arms in either order, the
# sign tested by a mask, a compare or a let, and a constant or a variable n,
# past 31 too; and picks one step off it, which are no such shift: the arms
# swapped, two amounts, two words, another bit, the ones filled in for both
# signs.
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

def main() -> IO(Unit):
  IO.print(each([0, 1, 1073741824, 2147483647, 2147483648, 2147483649,
    3221225472, 4294967264, 4294967295]))

#|0 0 0 0 3373046650
#|1 0 0 0 4000317212
#|1073741824 33554432 0 0 3621624185
#|2147483647 67108863 0 0 201437158
#|2147483648 4227858432 4294967295 4294967295 1203714815
#|2147483649 4227858432 4294967295 4294967295 1114405754
#|3221225472 4261412864 4294967295 4294967295 2997508164
#|4294967264 4294967295 4294967295 4294967295 3257620549
#|4294967295 4294967295 4294967295 4294967295 1720920966
