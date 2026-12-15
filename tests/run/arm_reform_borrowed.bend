# A borrowed node whose arm re-forms it is rebuilt, not handed on whole:
# handed on, its parameter would have to be owned, and every caller keep
# what it lent. A packed constructor (TVar{n}) and a boxed one (PrT) are
# re-formed from a borrowed term and passed to defs that keep or return
# them; the terms are read again after, so they stay lent; and an owned
# node still keeps its own re-form.
import Base

type Tm is Data:
  TVar{n: U32}
  TApp{f: U32, args: List<&2, Tm>}

type PrT is Data:
  PrT{a: Tm, b: U32}

# returns t when there is no binding: t is owned here
def pick(+t: Tm, m: Maybe<&2, Tm>) -> Tm:
  match m:
    case Some{x}:
      x
    case None{}:
      t

@unsafe def look(+n: U32, s: List<&2, U32>) -> Maybe<&2, Tm>:
  match s:
    case Nil{}:
      None{}
    case Con{+k, r}:
      look.at(n, k, r, U32.is_eq(n, k))

def look.at(+n: U32, +k: U32, r: List<&2, U32>, hit: Bool) -> Maybe<&2, Tm>:
  match hit:
    case True{}:
      Some{TApp{(k * 7 : U32), [TVar{n}]}}
    case False{}:
      look(n, r)

# t is only read here (lent), but its Var arm re-forms it
@unsafe def subst(+s: List<&2, U32>, t: Tm) -> Tm:
  match t:
    case TApp{+f, xs}:
      TApp{f, subst.list(s, xs)}
    case TVar{+n}:
      pick(TVar{n}, look(n, s))

def subst.list(+s: List<&2, U32>, l: List<&2, Tm>) -> List<&2, Tm>:
  match l:
    case Nil{}:
      []
    case Con{t, r}:
      subst(s, t) <> subst.list(s, r)

@unsafe def size(t: Tm) -> U32:
  match t:
    case TVar{+n}:
      (n + 1 : U32)
    case TApp{+f, xs}:
      (f + size.list(xs) : U32)

def size.list(l: List<&2, Tm>) -> U32:
  match l:
    case Nil{}:
      0
    case Con{t, r}:
      (size(t) * 3 + size.list(r) : U32)

# a boxed node re-formed from a borrowed pair, then kept in a list
def keep(+p: PrT, acc: List<&2, PrT>) -> List<&2, PrT>:
  p <> acc

def swap(+p: PrT, acc: List<&2, PrT>) -> List<&2, PrT>:
  match p:
    case PrT{+a, +b}:
      keep(PrT{a, b}, acc)

def sum(l: List<&2, PrT>) -> U32:
  match l:
    case Nil{}:
      0
    case Con{PrT{+a, +b}, r}:
      (size(a) + b * 5 + sum(r) : U32)

# an owned node: its arm hands it on whole
def bump(t: Tm) -> Tm:
  match t:
    case TVar{+n}:
      TVar{n}
    case TApp{+f, xs}:
      TApp{(f + 1 : U32), xs}

def term(+n: Nat, +k: U32) -> Tm:
  match n:
    case 0n:
      TVar{(k % 5 : U32)}
    case 1n+p:
      TApp{k, [term(p, (k + 1 : U32)), TVar{(k % 3 : U32)}, term(p, (k * 2 : U32))]}

def rounds(n: Nat, +s: List<&2, U32>, +t: Tm, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      rounds(p, s, t, (acc * 17 + size(subst(s, t)) + size(t) : U32))

def out.go(+t: Tm, +s: List<&2, U32>, +p: PrT) -> String:
  U32.show(size(subst(s, t))) ++ "\n" ++ U32.show(size(t)) ++ "\n"
    ++ U32.show(rounds(20n, s, t, 0)) ++ "\n"
    ++ U32.show(sum(swap(p, swap(p, [])))) ++ "\n" ++ U32.show(sum([p])) ++ "\n"
    ++ U32.show(size(bump(subst(s, TVar{2})))) ++ "\n" ++ U32.show(size(bump(TVar{3})))

def out(+t: Tm, +s: List<&2, U32>) -> String:
  out.go(t, s, PrT{t, 9})

def main() -> IO(Unit):
  IO.print(out(term(6n, 1), [0, 2, 4]))

#|1124407
#|324955
#|761937192
#|650000
#|325000
#|24
#|4
