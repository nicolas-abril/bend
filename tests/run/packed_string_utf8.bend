# Packed Strings at the edges of UTF-8: 1- to 4-byte Chars, a Char past
# U+10FFFF, short and long strings compared with literals, Map keys, joins
# and reversals.

import Base

def build(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      build(p, c, SCon{Chr{c}, acc})

def codes(s: String, acc: U32) -> U32:
  match s:
    case SNil{}:
      acc
    case SCon{Chr{+c}, t}:
      codes(t, U32.add(U32.mul(acc, 31), c))

def look.got(r: Map<&2, U32> & U32) -> U32:
  (m, v) = r
  v

# s used many times: an inline String is shared for free
def many(n: Nat, +s: String, acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      many(p, s, U32.add(acc, codes(s ++ s, 0)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    # 1..7 ASCII chars: 5 fit inline, 6 and 7 spill
    IO.print(U32.show(codes(build(U32.to_nat(U32.add(k, 4)), 97, ""), 0)))
    IO.print(U32.show(codes(build(U32.to_nat(U32.add(k, 5)), 97, ""), 0)))
    IO.print(build(U32.to_nat(U32.add(k, 6)), 98, ""))
    # 2-, 3- and 4-byte chars at the edge
    IO.print(build(2n, 233, build(U32.to_nat(k), 120, "")))
    IO.print(build(1n, 8364, build(U32.to_nat(U32.add(k, 1)), 120, "")))
    IO.print(build(1n, 128578, build(U32.to_nat(k), 120, "")))
    IO.print(build(1n, 128578, build(U32.to_nat(U32.add(k, 1)), 120, "")))
    IO.print(U32.show(codes(build(1n, 4294967295, build(U32.to_nat(k), 120, "")), 0)))
    # inline against block forms of the same text
    IO.print(Bool.show(String.eq(build(U32.to_nat(U32.add(k, 2)), 99, ""), "ccc")))
    IO.print(Bool.show(String.eq(String.reverse("cba"), build(1n, 99, build(1n, 98, build(U32.to_nat(k), 97, ""))))))
    IO.print(U32.show(look.got(Map.get(U32, 0, Map.set(&2, U32, Map.set(&2, U32, Map.new(&2, U32), "ab", 4), build(U32.to_nat(U32.add(k, 2)), 122, ""), 9), build(U32.to_nat(U32.add(k, 2)), 122, "")))))
    IO.print(String.reverse(build(2n, 233, build(U32.to_nat(U32.add(k, 1)), 120, ""))))
    IO.print(String.join(["a", U32.show(k), "bc", U32.show(U32.add(k, 41))], ","))
    IO.print(U32.show(many(1000n, U32.show(U32.add(k, 12)), 0)))
    IO.print(U32.show(k) ++ "x" ++ U32.show(U32.mul(k, 99999)) ++ "yz")

#|92567585
#|2869595232
#|bbbbbbb
#|ééx
#|€xx
#|🙂x
#|🙂xx
#|89
#|True
#|False
#|9
#|xxéé
#|a,1,bc,42
#|1510340000
#|1x99999yz
