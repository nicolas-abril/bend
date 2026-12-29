# A literal match whose default passes lambdas to a def: each level of the
# match's bit tree holds its own copy of the default, so the specializer
# copies the def once per level (br~c31, br~c30, ...), and mat_lits must
# still see one default, opening the copies, or every level gets its own
# test and its own copy of the default in C (31 rungs, `(x & 2147483647)
# == 0` and down). Covered: a multi-scrutinee match on a list and a U32
# (`case _ 0`), a match with two literals and a bound default, and a
# literal inside a constructor pattern. Inputs come from the argument
# count; the values cross every bit, the top one too.
import Base

def br(-A: Type, c: Bool, a: Unit -> A, b: Unit -> A) -> A:
  match c:
    case True{}:
      a(Unit{})
    case False{}:
      b(Unit{})

def mk(n: Nat, +k: U32) -> List<&2, U32>:
  match n:
    case 0n:
      Nil{}
    case 1n+p:
      Con{k, mk(p, (k * 3 + 1 : U32))}

# sums the even heads among the first left ones
def choose(first: List<&2, U32>, +acc: U32, +left: U32) -> U32:
  match first left:
    case _ 0:
      acc
    case Nil{} _:
      acc
    case Con{+x, +xs} +n:
      +ok = U32.is_eq((x % 2 : U32), 0)
      br(U32, ok,
        u => choose(xs, (acc + x : U32), (n - 1 : U32)),
        u => choose(xs, acc, n))

def lits(+n: U32) -> U32:
  match n:
    case 0:
      7
    case 1:
      9
    case +k:
      br(U32, U32.is_lt(k, 100), u => (k * 2 : U32), u => (k * 5 + 255 : U32))

def heads(xs: List<&2, U32>, +acc: U32) -> U32:
  match xs:
    case Nil{}:
      acc
    case Con{43, rest}:
      heads(rest, (acc + 1000 : U32))
    case Con{+h, +rest}:
      br(U32, U32.is_lt(h, 50), u => heads(rest, (acc + h : U32)),
        u => heads(rest, (acc * 3 + h : U32)))

def mix(xs: List<&2, U32>, +acc: U32) -> U32:
  match xs:
    case Nil{}:
      acc
    case Con{+v, +rest}:
      mix(rest, (acc * 31 + lits(v) : U32))

def vals(+k: U32) -> List<&2, U32>:
  [k, (k + 1 : U32), (k + 43 : U32), (k + 99 : U32), (k + 100 : U32),
    (k + 2147483648 : U32), (k + 4294967295 : U32), (k + 4294967294 : U32)]

def run(+n: Nat) -> String:
  +k = U32.from_nat(n)
  U32.show(choose(mk(Nat.add(n, 30n), k), k, (k + 7 : U32))) ++ " "
    ++ U32.show(choose(mk(Nat.add(n, 5n), (k + 2 : U32)), k, (k + 2147483648 : U32))) ++ " "
    ++ U32.show(choose(mk(Nat.add(n, 9n), (k + 4 : U32)), k, k)) ++ " "
    ++ U32.show(mix(vals(k), 0)) ++ " "
    ++ U32.show(heads(vals(k), k)) ++ " " ++ U32.show(heads(mk(Nat.add(n, 12n), (k + 14 : U32)), 0))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    IO.print(run(List.length(&1, String, args)))
#| 24213777 955 17 3147470037 2147491147 101372371
