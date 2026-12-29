# A packed String of 66000 chars with every suffix alive at once: 66001
# references to its block, past 16 bits. Dropping them leaves the String
# whole (a 16-bit count freed the block at the 65536th drop).
#c+ & 0xFFFFFF) > 0xFF0000

import Base

# n copies of "abcdefghij" in front of acc
def long(n: Nat, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      long(p, "abcdefghij" ++ acc)

# every suffix of s, the shortest first, in front of acc
def sufs(s: String, acc: List<&2, String>) -> List<&2, String>:
  match s:
    case SNil{}:
      acc
    case SCon{h, t}:
      +t = t
      sufs(t, SCon{h, t} <> acc)

def count(xs: List<&2, String>, acc: U32) -> U32:
  match xs:
    case Nil{}:
      acc
    case Con{x, t}:
      count(t, U32.add(acc, 1))

def main() -> IO(Unit):
  do IO<Unit>:
    +s : String = long(6600n, "")
    IO.print(U32.show(count(sufs(s, []), 0)))
    IO.print(Nat.show(String.length(long(6600n, "zz"))))
    IO.print(Bool.show(String.eq(s, long(6600n, ""))))

#|66000
#|66002
#|True
