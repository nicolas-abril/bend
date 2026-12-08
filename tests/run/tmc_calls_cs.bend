# tmc_calls over a list type that is not packed (on integration a String,
# packed, gets no hole and no twin): the same twins through Cs, a list of
# U32 codes, made from Strings and shown as Strings only at the edges.
import Base

type Cs is Data:
  CNil{}
  CCon{c: U32, t: Cs}

def cs(s: String) -> Cs:
  match s:
    case SNil{}:
      CNil{}
    case SCon{Chr{c}, t}:
      CCon{c, cs(t)}

def str(x: Cs) -> String:
  match x:
    case CNil{}:
      SNil{}
    case CCon{c, t}:
      SCon{Chr{c}, str(t)}

def cat(a: Cs, b: Cs) -> Cs:
  match a:
    case CNil{}:
      b
    case CCon{c, t}:
      CCon{c, cat(t, b)}

def word(n: Nat, +c: U32, rest: Cs) -> Cs:
  match n:
    case 0n:
      rest
    case 1n+p:
      CCon{c, word(p, (c + 1 : U32), rest)}

# no letters when c is a multiple of 4: the chunk is the hole itself
def piece(+c: U32, rest: Cs) -> Cs:
  word(U32.to_nat((c % 4 : U32)), (97 + c % 20 : U32), rest)

def line(s: Cs, +k: U32) -> Cs:
  match s:
    case CNil{}:
      CNil{}
    case CCon{c, t}:
      piece((c + k : U32), line(t, (k + 1 : U32)))

def nums(n: Nat, +k: U32) -> Cs:
  match n:
    case 0n:
      cs(".")
    case 1n+p:
      cat(cs(U32.show(k)), nums(p, (k + 1 : U32)))

def codes(s: Cs, +a: U32) -> U32:
  match s:
    case CNil{}:
      a
    case CCon{+c, t}:
      codes(t, (a * 31 + c : U32))

# lines in forked halves
def lines(+d: Nat, +k: U32) -> U32:
  match d:
    case 0n:
      codes(line(cs("abcdefgh"), k), 0)
    case 1n+p:
      a b = lines(p, (k * 2 : U32)) lines(p, (k * 2 + 1 : U32))
      (a * 31 + b : U32)

# a def that forks, then fills a hole with its halves
def tag(+d: Nat, +k: U32) -> Cs:
  match d:
    case 0n:
      word(3n, (97 + k % 20 : U32), CNil{})
    case 1n+p:
      a b = tag(p, (k * 2 : U32)) tag(p, (k * 2 + 1 : U32))
      piece((k + 3 : U32), cat(a, b))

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
def banner(+k: U32) -> Cs:
  piece((k + 5 : U32), line(cs("xyz"), lines(2n, k)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(str(line(cs("abcdefgh"), k)))
    IO.print(str(line(CNil{}, k)))
    IO.print(str(line(cs("dddd"), (k + 2 : U32))))
    IO.print(str(nums(U32.to_nat((k + 11 : U32)), 0)))
    IO.print(U32.show(codes(nums(U32.to_nat((k * 3000 : U32)), 0), 0)))
    IO.print(U32.show(codes(line(nums(U32.to_nat((k * 1500 : U32)), 7), k), 0)))
    IO.print(U32.show(lines(8n, cell(k))))
    IO.print(U32.show(codes(tag(9n, k), 0)))
    IO.print(str(banner(k)))

#| stcdghkl
#|
#| deffgh
#| 01234567891011.
#| 4211500996
#| 3248354169
#| 3983813020
#| 1183777217
#| ghop
