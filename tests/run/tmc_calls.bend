# A call whose result goes where another def passes it through (C lane):
# that def returns it, or nodes of one constructor ending in it, or calls a
# def passing it on. That def's native twin takes a hole in its place,
# fills it and gives the hole its nodes end in, where the call's result
# then goes. A line expanded from a template through two defs
# (a piece may be empty), Base's String.append and List.concat, a shared
# (counted) list, defs that fork around a filled hole, and a forked Array
# (a native's boxed parameters then carry their blocks). Every size comes
# from the command line's length (1 in the harness).
import Base

def word(n: Nat, +c: U32, rest: String) -> String:
  match n:
    case 0n:
      rest
    case 1n+p:
      SCon{Chr{c}, word(p, (c + 1 : U32), rest)}

# no letters when c is a multiple of 4: the chunk is the hole itself
def piece(+c: U32, rest: String) -> String:
  word(U32.to_nat((c % 4 : U32)), (97 + c % 20 : U32), rest)

def line(s: String, +k: U32) -> String:
  match s:
    case SNil{}:
      SNil{}
    case SCon{Chr{c}, t}:
      piece((c + k : U32), line(t, (k + 1 : U32)))

def nums(n: Nat, +k: U32) -> String:
  match n:
    case 0n:
      "."
    case 1n+p:
      U32.show(k) ++ nums(p, (k + 1 : U32))

def codes(s: String, +a: U32) -> U32:
  match s:
    case SNil{}:
      a
    case SCon{Chr{+c}, t}:
      codes(t, (a * 31 + c : U32))

def mkl(n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      Nil{}
    case 1n+p:
      i <> mkl(p, (i + 1 : U32))

def rows(n: Nat, +i: U32) -> List<&2, List<&2, U32>>:
  match n:
    case 0n:
      Nil{}
    case 1n+p:
      mkl(U32.to_nat((i % 7 : U32)), i) <> rows(p, (i + 1 : U32))

def lsum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{+h, t}:
      lsum(t, (a * 31 + h : U32))

# a shared list: concatenated twice, then read again whole
def twice(+xss: List<&2, List<&2, U32>>) -> U32:
  U32.xor(lsum(List.concat(&2, U32, xss), 1),
    U32.add(lsum(List.concat(&2, U32, xss), 2),
      U32.from_nat(List.length(&2, List<&2, U32>, xss))))

# lines in forked halves
def lines(+d: Nat, +k: U32) -> U32:
  match d:
    case 0n:
      codes(line("abcdefgh", k), 0)
    case 1n+p:
      a b = lines(p, (k * 2 : U32)) lines(p, (k * 2 + 1 : U32))
      (a * 31 + b : U32)

# a def that forks, then fills a hole with its halves
def tag(+d: Nat, +k: U32) -> String:
  match d:
    case 0n:
      word(3n, (97 + k % 20 : U32), "")
    case 1n+p:
      a b = tag(p, (k * 2 : U32)) tag(p, (k * 2 + 1 : U32))
      piece((k + 3 : U32), a ++ b)

# a forked (shared) Array in the program: a native's boxed parameters ride
# with their blocks, the hole's too
def cell.at(r: Array<U32> & U32) -> U32:
  (a, x) = r
  x

def cell.two(r: Array<U32> & Array<U32>) -> U32:
  (a, b) = r
  U32.add(cell.at(Array.get(U32, a, 2)), cell.at(Array.get(U32, b, 1)))

def cell(+k: U32) -> U32:
  cell.two(Array.fork(U32, Array.new(U32, 3n, (k + 5 : U32))))

# a hole filled after a forking call returns
def banner(+k: U32) -> String:
  piece((k + 5 : U32), line("xyz", lines(2n, k)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(line("abcdefgh", k))
    IO.print(line("", k))
    IO.print(line("dddd", (k + 2 : U32)))
    IO.print(nums(U32.to_nat((k + 11 : U32)), 0))
    IO.print(U32.show(codes(nums(U32.to_nat((k * 3000 : U32)), 0), 0)))
    IO.print(U32.show(codes(line(nums(U32.to_nat((k * 1500 : U32)), 7), k), 0)))
    IO.print(U32.show(twice(rows(U32.to_nat((k * 30 : U32)), 0))))
    IO.print(U32.show(lsum(List.concat(&2, U32, rows(U32.to_nat((k * 3000 : U32)), 3)), 0)))
    IO.print(U32.show(lines(8n, cell(k))))
    IO.print(U32.show(codes(tag(9n, k), 0)))
    IO.print(banner(k))

#| stcdghkl
#|
#| deffgh
#| 01234567891011.
#| 4211500996
#| 3248354169
#| 1172391749
#| 2184879006
#| 3983813020
#| 1183777217
#| ghop
