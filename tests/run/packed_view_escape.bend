# A packed String's tail kept while its caller still holds the whole text,
# at every step: the tail shares the text (a count or a slice), it is no
# copy of it. A copy a step would move 8 GB in each of these loops.
import Base

type R is Data:
  R{s: String, n: U32}

def long(n: Nat, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      long(p, "abcdefghij" ++ acc)

def next(r: R) -> R:
  match r:
    case R{s, n}:
      match s:
        case SNil{}: R{"", 0}
        case SCon{h, t}: R{t, (n * 3 + Char.to_u32(h) : U32)}

def R.n(r: R) -> U32:
  match r:
    case R{s, n}: n

def tail(s: String) -> String:
  match s:
    case SNil{}: ""
    case SCon{h, t}: t

def head(s: String) -> U32:
  match s:
    case SNil{}: 7
    case SCon{h, t}: Char.to_u32(h)

# the text a field of a record
def go(k: Nat, +r: R, acc: U32) -> U32:
  match k:
    case 0n: acc
    case 1n+p:
      +q = next(r)
      go(p, q, (acc * 5 + R.n(q) + R.n(r) : U32))

# the text alone
def walk(k: Nat, +s: String, acc: U32) -> U32:
  match k:
    case 0n: acc
    case 1n+p:
      +t = tail(s)
      a = head(t)
      walk(p, t, (acc * 3 + a + head(s) : U32))

# the text a field of a list's node
def pop(xs: List<&2, String>) -> String:
  match xs:
    case Nil{}: ""
    case Con{s, t}:
      match s:
        case SNil{}: "none"
        case SCon{h, r}: r

def list(k: Nat, +xs: List<&2, String>, acc: U32) -> U32:
  match k:
    case 0n: acc
    case 1n+p:
      a = head(pop(xs))
      list(p, xs, (acc * 7 + a : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    +s : String = long(13200n, "")
    IO.print(U32.show(go(120000n, R{s, 1}, 0)))
    IO.print(U32.show(walk(120000n, s, 0)))
    IO.print(U32.show(list(120000n, [s, s], 0)))

#|298068384
#|3200909952
#|407057920
