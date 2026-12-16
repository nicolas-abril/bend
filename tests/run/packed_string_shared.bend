# A String shared and read at two paces, its tail shared after a match,
# borrowed by a comparison and a Map key, prepended to while shared,
# reversed and printed: packed, it is a slice when shared and a view when
# borrowed.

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

# reads k chars, then drops the rest
def skim(k: Nat, s: String, acc: U32) -> U32:
  match k s:
    case 0n _:
      acc
    case 1n+p SNil{}:
      acc
    case 1n+p SCon{Chr{+c}, t}:
      skim(p, t, U32.add(acc, c))

# a packed string read twice, at different paces
def both(+s: String) -> U32:
  U32.add(skim(3n, s, 0), codes(s, 0))

# the tail of a packed string, shared after destructuring
def tails(s: String) -> U32:
  match s:
    case SNil{}:
      0
    case SCon{Chr{+c}, +t}:
      U32.add(U32.add(codes(t, c), skim(2n, t, 0)), codes(SCon{Chr{c}, t}, 0))

def mix(+k: U32) -> String:
  String.reverse(build(3n, 97, build(1n, 233, build(1n, 128578,
    build(1n, 4294967295, build(U32.to_nat(k), 122, ""))))))

def look.got(r: Map<&2, U32> & U32) -> U32:
  (m, v) = r
  v

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +s : String = mix(k)
    IO.print(U32.show(both(s)))
    IO.print(U32.show(tails(s)))
    IO.print(Bool.show(String.eq(s, mix(k))))
    IO.print(U32.show(look.got(Map.get(U32, 0, Map.set(&2, U32, Map.new(&2, U32), s, 5), mix(k)))))
    IO.print(String.reverse(s))
    IO.print("<" ++ s ++ ">")
    IO.print(U32.show(codes(SCon{Chr{66}, s}, 0)))
    IO.print(s)

#|3660170000
#|3025243883
#|True
#|5
#|aaaé🙂�z
#|<z�🙂éaaa>
#|2721406419
#|z�🙂éaaa
