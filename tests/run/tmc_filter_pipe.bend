# Two calls that keep their frames under tail recursion modulo context
# (C lane): a call through a def that may give its hole back untouched (a
# filter's step, here through a second def too), and a constructor hole
# whose call takes what another call of the same step gave, a call that may
# drop nodes (a pipeline, `n <> again(filter(r))`). Frames build their nodes
# once the chain unwinds; the results, run a few times over fresh lists, are
# unchanged. Beside them a step that always writes a node, a twin that loops
# (its end gives the hole back) and a pipeline through a map (it drops no
# node) still fill holes.
import Base

def interval(c: Nat, +i: U32) -> List<&2, U32>:
  match c:
    case 0n:
      Nil{}
    case 1n+p:
      i <> interval(p, (i + 1 : U32))

def keep.if(+h: U32, t: List<&2, U32>, keep: Bool) -> List<&2, U32>:
  match keep:
    case True{}:
      h <> t
    case False{}:
      t

# a step through a second def: it gives the hole back when keep.if does
def keep.via(+h: U32, t: List<&2, U32>, keep: Bool) -> List<&2, U32>:
  keep.if(h, t, keep)

def filter(+n: U32, l: List<&2, U32>) -> List<&2, U32>:
  match l:
    case Nil{}:
      Nil{}
    case Con{+a, r}:
      keep.if(a, filter(n, r), U32.is_ne((a % n : U32), 0))

def filter2(+n: U32, l: List<&2, U32>) -> List<&2, U32>:
  match l:
    case Nil{}:
      Nil{}
    case Con{+a, r}:
      keep.via(a, filter2(n, r), U32.is_ne((a % n : U32), 0))

@unsafe def again.if(+max: U32, +n: U32, r: List<&2, U32>, done: Bool) -> List<&2, U32>:
  match done:
    case True{}:
      n <> r
    case False{}:
      n <> again(max, filter(n, r))

def again(+max: U32, l: List<&2, U32>) -> List<&2, U32>:
  match l:
    case Nil{}:
      Nil{}
    case Con{+n, r}:
      again.if(max, n, r, (n * n > max : U32))

# a step that always writes a node: its twin still fills the hole
def twice(+h: U32, t: List<&2, U32>) -> List<&2, U32>:
  h <> (h * 2 : U32) <> t

def dbl(l: List<&2, U32>) -> List<&2, U32>:
  match l:
    case Nil{}:
      Nil{}
    case Con{+a, r}:
      twice(a, dbl(r))

# a twin that loops: its end gives the hole back
def pad(n: Nat, +c: U32, rest: List<&2, U32>) -> List<&2, U32>:
  match n:
    case 0n:
      rest
    case 1n+p:
      c <> pad(p, (c + 1 : U32), rest)

def pads(l: List<&2, U32>) -> List<&2, U32>:
  match l:
    case Nil{}:
      Nil{}
    case Con{+a, r}:
      pad(U32.to_nat((a % 3 : U32)), a, pads(r))

# a pipeline through a map: it drops no node, so its hole is filled
def bumps(l: List<&2, U32>) -> List<&2, U32>:
  match l:
    case Nil{}:
      Nil{}
    case Con{+a, r}:
      (a + 1 : U32) <> bumps(r)

def walk(n: Nat, l: List<&2, U32>) -> List<&2, U32>:
  match n:
    case 0n:
      l
    case 1n+p:
      match l:
        case Nil{}:
          Nil{}
        case Con{+a, r}:
          a <> walk(p, bumps(r))

def sum(l: List<&2, U32>, +k: U32, +s: U32) -> String:
  match l:
    case Nil{}:
      U32.show(k) ++ " " ++ U32.show(s)
    case Con{+h, t}:
      sum(t, (k + 1 : U32), (s * 31 + h : U32))

def count(l: List<&2, U32>, +k: U32) -> U32:
  match l:
    case Nil{}:
      k
    case Con{h, t}:
      count(t, (k + 1 : U32))

def sieve(+max: U32) -> List<&2, U32>:
  again(max, interval(U32.to_nat((max - 1 : U32)), 2))

def runs(c: Nat, +k: U32, +total: U32) -> U32:
  match c:
    case 0n:
      total
    case 1n+p:
      runs(p, (k + 1 : U32), (total * 7 + count(sieve((300 + k : U32)), 0) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(sum(sieve(100), 0, 0))
    IO.print(U32.show(runs(30n, 0, 0)))
    IO.print(sum(filter2(3, interval(20n, 1)), 0, 0))
    IO.print(sum(filter(7, filter2(2, interval(50n, 1))), 0, 0))
    IO.print(sum(dbl(interval(6n, 1)), 0, 0))
    IO.print(sum(pads(interval(7n, 1)), 0, 0))
    IO.print(sum(filter(1, interval(5n, 1)), 0, 0))
    IO.print(sum(walk(6n, interval(6n, 1)), 0, 0))

#|25 2791437748
#|3209113732
#|14 2180224903
#|21 101731797
#|12 3882819061
#|7 947656708
#|0 0
#|6 31555686
