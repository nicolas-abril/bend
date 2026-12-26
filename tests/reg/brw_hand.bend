# hand: same walks two lists through a lambda arm of br, so its tail call
# goes to br's copy for that lambda, which calls same again (fact hand: a
# part of same's borrowed list goes on to another def in a tail call). go
# lets its list go at its call of same; lend reads its lists after. An
# owned copy of same at go's site would give br's copy an owned tail, and
# the own fact br's copy took there would make same itself own its lists
# everywhere: every walk taking cells apart, every lent site keeping. So
# same borrows: it peeks its lists and takes none apart.
import Base

def build(n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+k:
      i <> build(k, (i + 1 : U32))

def br(-A: Type, c: Bool, a: Unit -> A, b: Unit -> A) -> A:
  match c:
    case True{}:
      a(Unit{})
    case False{}:
      b(Unit{})

def same(xs: List<&2, U32>, ys: List<&2, U32>) -> Bool:
  match xs ys:
    case Nil{} Nil{}:
      True{}
    case Con{+x, xt} Con{+y, yt}:
      br(Bool, U32.is_eq(x, y), u => same(xt, yt), u => False{})
    case _ _:
      False{}

def score(a: Bool, +b: U32) -> U32:
  match a:
    case True{}:
      (b + 1 : U32)
    case False{}:
      b

def go(n: Nat, +ys: List<&2, U32>) -> U32:
  xs = build(n, 0)
  score(same(xs, ys), 10)

def lend(+xs: List<&2, U32>, +ys: List<&2, U32>) -> U32:
  score(same(xs, ys), score(same(ys, xs), 20))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +n : Nat = List.length(&1, String, args)
    Unit <- IO.print(U32.show(go(Nat.add(20n, n), build(Nat.add(20n, n), 0))))
    IO.print(U32.show(lend(build(Nat.add(10n, n), 0), build(Nat.add(10n, n), 0))))

#c+ term_peek(e.mem, _xs_0)
#c- ctr_take(e, _xs_0
#|11
#|22
