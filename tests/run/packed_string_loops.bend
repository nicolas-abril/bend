# Loops walking packed Strings by cursor: owned and borrowed, one String
# and two, literals and built ones and shared ones, non-ASCII chars in the
# middle and at the ends, loops that leave with the rest put back, and a
# loop sharing its tail.

import Base

def build(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      build(p, c, SCon{Chr{c}, acc})

# owned, an accumulator
def codes(s: String, acc: U32) -> U32:
  match s:
    case SNil{}:
      acc
    case SCon{Chr{+c}, t}:
      codes(t, U32.add(U32.mul(acc, 31), c))

# owned, leaves with the rest: a non-space char put back on its tail
def skip(s: String) -> String:
  match s:
    case SCon{' ', t}:
      skip(t)
    case SCon{'\t', t}:
      skip(t)
    case s:
      s

# owned, leaves with the tail as it is
def after(s: String) -> String:
  match s:
    case SNil{}:
      SNil{}
    case SCon{'=', t}:
      t
    case SCon{c, t}:
      after(t)

# non-tail, its tail shared (kept): an owner turned slice keeps its cursor
def ltrim.at(h: Char, t: String, r: String, +e: Bool) -> String:
  match e:
    case True{}:
      r
    case False{}:
      SCon{h, t}

def ltrim(s: String) -> String:
  match s:
    case SNil{}:
      SNil{}
    case SCon{Chr{+c}, t0}:
      +t = {t0 : String}
      ltrim.at(Chr{c}, t, ltrim(t), U32.is_eq(c, 32))

def show2(+a: String, +b: String) -> String:
  a ++ "|" ++ b

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +n : Nat = U32.to_nat(U32.add(k, 40))
    +long : String = build(n, 97, "")
    IO.print(U32.show(codes(long, 7)))
    IO.print(U32.show(codes("héllo wörld, a long literal to walk", 0)))
    IO.print(U32.show(codes("", 3)))
    IO.print(U32.show(codes(build(n, 98, build(1n, 233, build(n, 99, ""))), 1)))
    IO.print(skip("     x  y"))
    IO.print(skip("   é y"))
    IO.print(skip("\t \t z"))
    IO.print(skip("      "))
    IO.print(skip(build(n, 32, "end")))
    IO.print(skip(build(n, 32, build(1n, 128578, "!"))))
    IO.print(ltrim(build(n, 32, "x y  z")))
    IO.print(ltrim("ab  c"))
    IO.print(after("key=value"))
    IO.print(after(build(n, 97, "=tail")))
    IO.print(after("no equals sign"))
    # a shared String: walked, then used again whole
    IO.print(show2(skip(build(3n, 32, "ab")), after(build(2n, 98, "=x"))))
    IO.print(U32.show(U32.add(U32.from_nat(String.length(long)), codes(long, 0))))
    # two borrowed Strings at once
    IO.print(Bool.show(String.eq(long, build(n, 97, ""))))
    IO.print(Bool.show(String.eq(long, build(n, 97, "b"))))
    IO.print(Bool.show(String.eq(build(n, 97, "x"), build(n, 97, "y"))))
    IO.print(Bool.show(String.eq("aé", build(1n, 97, build(1n, 233, "")))))
    IO.print(Bool.show(String.eq("abcdé", "abcdè")))
    IO.print(Bool.show(String.eq("", "")))
    IO.print(Bool.show(String.eq("a", "")))
    IO.print(U32.show(U32.from_nat(String.length(build(n, 233, "xyz")))))


#|3130835386
#|2509367013
#|3
#|2866786651
#|x  y
#|é y
#|z
#|
#|end
#|🙂!
#|x y  z
#|ab  c
#|value
#|tail
#|
#|ab|x
#|2262322698
#|True
#|False
#|False
#|True
#|False
#|True
#|False
#|44
