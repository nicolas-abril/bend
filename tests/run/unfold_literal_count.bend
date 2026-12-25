# run (unfold_literal_count): a statement's call unfolds on its constant
# arguments, and a recursion on a literal count carries them to its end:
# ms(40n, i) unfolded all 40 steps, each binding mk(i), a record of trees,
# before the next, so every frame after a step held the steps before it,
# and mkr's widest went past the arity limit ("an arity over 247"). A
# statement now unfolds only in a frame of under 64 live words: the rest of
# the count stays a call.
import Base

type T is Data:
  L{}
  N{l: T, k: U32, r: T}

type E8 is Data:
  E8{a: T, b: T, c: T, d: T, e: T, f: T, g: T, h: T}

type M is Data:
  M{x: U32, e: E8, xs: List<&2, U32>}

def tr(+d: Nat, +i: U32) -> T:
  match d:
    case 0n:
      L{}
    case 1n+p:
      N{tr(p, (i * 2 : U32)), i, tr(p, (i * 2 + 1 : U32))}

def row(+n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+p:
      i <> row(p, (i + 1 : U32))

def mk(+i: U32) -> M:
  M{i, E8{tr(2n, i), tr(1n, (i + 1 : U32)), tr(3n, (i + 2 : U32)), tr(0n, i), tr(2n, (i + 4 : U32)), tr(1n, (i + 5 : U32)), tr(2n, (i + 6 : U32)), tr(3n, (i + 7 : U32))}, row(4n, i)}

def ms(+n: Nat, +i: U32) -> List<&2, M>:
  match n:
    case 0n:
      []
    case 1n+p:
      mk(i) <> ms(p, (i + 3 : U32))

def sum(t: T, +a: U32) -> U32:
  match t:
    case L{}:
      a
    case N{l, k, r}:
      sum(r, (sum(l, (a * 31 : U32)) + k : U32))

def lsum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{x, t}:
      lsum(t, (a * 7 + x : U32))

def e8(e: E8, +s: U32) -> U32:
  match e:
    case E8{a, b, c, d, f, g, h, k}:
      sum(k, sum(h, sum(g, sum(f, sum(d, sum(c, sum(b, sum(a, s))))))))

def all(xs: List<&2, M>, +s: U32) -> U32:
  match xs:
    case Nil{}:
      s
    case Con{m, t}:
      match m:
        case M{x, e, ys}:
          all(t, lsum(ys, e8(e, (s * 5 + x : U32))))

def mkr(+i: U32) -> List<&2, M>:
  ms(40n, i)

def main() -> IO(Unit):
  IO.print(U32.show(all(mkr(1), 0)))

#|942006376
