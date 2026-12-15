# A pick on a String's or a List's tag (an arm reads no field): built
# strings (packed on opt/integration), literals (static, frozen there),
# lent and owned (an owned one is dropped once), in a loop and in a tail.
import Base

# lent: a String's tag, 2 arms
def is_empty(s: String) -> U32:
  match s:
    case SNil{}:
      1
    case SCon{h, t}:
      0

# lent: a default arm over a List of lists
def first_empty(xs: List<String>, +d: U32) -> U32:
  match xs:
    case []:
      d
    case h <> _:
      (is_empty(h) + d : U32)

# owned: the string is dropped once by the pick
def own_empty(s: String) -> U32:
  match s:
    case SNil{}:
      7
    case SCon{h, t}:
      3

def word.at(+m: Nat, +i: U32) -> String:
  match m:
    case 0n:
      ""
    case 1n+_:
      U32.show(i)

def word(+i: U32) -> String:
  word.at(Nat.mod(U32.to_nat(i), 3n), i)

def lit.at(+m: Nat, +i: U32) -> String:
  match m:
    case 0n:
      ""
    case 1n+_:
      "frozen"

def lit(+i: U32) -> String:
  lit.at(Nat.mod(U32.to_nat(i), 2n), i)

# a loop: lent and owned picks each step, on built strings and literals
def walk(+n: Nat, +i: U32, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      +w = word(i)
      +l = lit(i)
      +a = (is_empty(w) + (is_empty(w) * 2 : U32) : U32)
      +b = (is_empty(l) * 4 : U32)
      +c = (own_empty(word((i + 1 : U32))) + own_empty(lit((i + 1 : U32))) : U32)
      walk(p, (i + 1 : U32), (acc * 33 + (a + (b + (c + U32.from_nat(String.length(w)) : U32) : U32) : U32) : U32))

def strs(+n: Nat, +i: U32) -> List<String>:
  match n:
    case 0n:
      []
    case 1n+p:
      word(i) <> strs(p, (i + 1 : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(walk(200n, 0, 1)))
    Unit <- IO.print(U32.show(first_empty(strs(4n, 0), 10)) ++ " " ++ U32.show(first_empty(strs(4n, 1), 10)) ++ " " ++ U32.show(first_empty([], 10)))
    IO.print(U32.show(own_empty("")) ++ " " ++ U32.show(own_empty("x")) ++ " " ++ U32.show(own_empty(word(4))))

#|187451817
#|11 10 10
#|7 3 3
