# Loops walking packed Strings by cursor whose arms match deeper than the
# head (SCon{'"', SCon{'"', t}}): the nested take moves past the cursor, so
# such a turn leaves the cursor loop. A CSV field's "" unquoting on Strings
# from list literals, literals and built ones, appended to (owned, the
# String a block with its cursor) or shared (borrowed); an arm that rebuilds
# the second char's cons; two Strings at once.

import Base

type Mode is Data:
  Start{}
  Plain{}
  Quoted{}

# a CSV line's fields, "" in a quoted one read as ", fields joined by |
def parse(s: String, m: Mode, buf: String) -> String:
  match s m:
    case SNil{} _:
      String.reverse(buf)
    case SCon{'"', SCon{'"', t}} Quoted{}:
      parse(t, Quoted{}, SCon{'"', buf})
    case SCon{'"', t} Quoted{}:
      parse(t, Plain{}, buf)
    case SCon{c, t} Quoted{}:
      parse(t, Quoted{}, SCon{c, buf})
    case SCon{'"', t} Start{}:
      parse(t, Quoted{}, buf)
    case SCon{',', t} _:
      parse(t, Start{}, SCon{'|', buf})
    case SCon{c, t} _:
      parse(t, Plain{}, SCon{c, buf})

def field() -> String:
  "\"gizmo \"\"pro\"\"\""

def nth(xs: List<String>, n: Nat) -> String:
  match xs n:
    case Nil{} _:
      ""
    case Con{h, t} 0n:
      h
    case Con{h, t} 1n+q:
      nth(t, q)

# "" becomes A, any other char stays: the tail of a pair goes on
def pairs(s: String) -> String:
  match s:
    case SNil{}:
      ""
    case SCon{'"', SCon{'"', t}}:
      SCon{'A', pairs(t)}
    case SCon{c, t}:
      SCon{c, pairs(t)}

# counts "" pairs; a " before another char goes on from that char
def count(s: String, acc: U32) -> U32:
  match s:
    case SNil{}:
      acc
    case SCon{'"', SCon{'"', t}}:
      count(t, U32.inc(acc))
    case SCon{c, t}:
      count(t, acc)

# drops "x pairs, any x: an arm that rebuilds nothing and skips two
def drop2(s: String, acc: String) -> String:
  match s:
    case SNil{}:
      String.reverse(acc)
    case SCon{'"', SCon{c, t}}:
      drop2(t, acc)
    case SCon{c, t}:
      drop2(t, SCon{c, acc})

# two Strings: a "" pair in a against one char of b
def zip(a: String, b: String, acc: U32) -> U32:
  match a b:
    case SCon{'"', SCon{'"', t}} SCon{Chr{+c}, u}:
      zip(t, u, U32.add(U32.mul(acc, 31), c))
    case SCon{Chr{+c}, t} SCon{Chr{+d}, u}:
      zip(t, u, U32.add(U32.mul(acc, 7), U32.add(c, d)))
    case _ _:
      acc

def build(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      build(p, c, SCon{Chr{c}, acc})

def show2(+a: String, +b: U32) -> String:
  a ++ " " ++ U32.show(b)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : Nat = List.length(&1, String, args)
    IO.print(parse("a," ++ nth(["x", field()], 1n) ++ ",24", Start{}, SNil{}))
    IO.print(parse(nth(["x", field()], 1n) ++ ",24", Start{}, SNil{}))
    IO.print(parse(nth([field()], 0n) ++ ",", Start{}, SNil{}))
    IO.print(parse(nth(["x", "\"q\"\"\""], 1n) ++ ",", Start{}, SNil{}))
    IO.print(parse(build(k, 34, "\"\"\"") ++ ",z", Start{}, SNil{}))
    IO.print(pairs(nth(["q\"\""], 0n) ++ ","))
    IO.print(pairs(nth(["q\"\"\"\"\""], 0n) ++ ","))
    IO.print(pairs(build(4n, 34, "") ++ "-" ++ build(3n, 34, "x")))
    IO.print(U32.show(count(nth(["a\"\"b\"\"\"c"], 0n) ++ "\"\"", 0)))
    IO.print(U32.show(count(build(9n, 34, "") ++ ".", 0)))
    IO.print(drop2(nth(["ab\"cd\"\"ef\""], 0n) ++ "gh", ""))
    IO.print(drop2(build(5n, 34, "xyz") ++ "\"", ""))
    IO.print(U32.show(zip(nth(["\"\"a\"\"b"], 0n) ++ "\"\"", "pqrstu", 0)))
    IO.print(U32.show(zip(build(6n, 34, "") ++ "!", build(4n, 97, ""), 1)))
    # shared: walked borrowed, then used again whole
    +s : String = nth(["x", "\"\"ab\"\"\"\"c"], 1n) ++ "\"\""
    IO.print(show2(s, count(s, 0)))
    +w : String = build(k, 34, "") ++ "\"\"z"
    IO.print(show2(pairs(w), count(w, 10)))

#|a|gizmo "pro"|24
#|gizmo "pro"|24
#|gizmo "pro"|
#|q"|
#|"|z
#|qA,
#|qAA",
#|AA-A"x
#|3
#|4
#|abdefh
#|yz"
#|6718095
#|882914
#|""ab""""c"" 4
#|A"z 11
