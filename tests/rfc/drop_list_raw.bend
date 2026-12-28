# drop of lists whose nodes end in raw words: five or six U32s share words
# two by two, after the tail, so a node has fewer terms than words, and its
# block is freed by its words. R5 has a word before its tail, R6 none, and
# RB holds a list in front of its tail in every third node. Each round frees
# fresh lists and builds others from the same blocks: one freed by its terms
# would leave memory that is not used again, one freed twice a wrong sum.
import Base

type R5 is Data:
  N5{}
  C5{a: U32, b: U32, c: U32, d: U32, e: U32, t: R5}

type R6 is Data:
  N6{}
  C6{a: U32, b: U32, c: U32, d: U32, e: U32, f: U32, t: R6}

type RB is Data:
  NB{}
  CB{a: U32, b: U32, c: U32, d: U32, item: R5, e: U32, t: RB}

def r5(n: Nat, +x: U32, acc: R5) -> R5:
  match n:
    case 0n:
      acc
    case 1n+p:
      r5(p, U32.inc(x), C5{x, U32.add(x, 1), U32.add(x, 2), 4294967295, U32.mul(x, x), acc})

def r6(n: Nat, +x: U32, acc: R6) -> R6:
  match n:
    case 0n:
      acc
    case 1n+p:
      r6(p, U32.inc(x), C6{x, 4294967295, U32.add(x, 2), 0, U32.mul(x, x), U32.sub(0, x), acc})

def item(k: Bool, +x: U32) -> R5:
  match k:
    case True{}:
      r5(3n, x, N5{})
    case False{}:
      N5{}

def rb(n: Nat, +x: U32, acc: RB) -> RB:
  match n:
    case 0n:
      acc
    case 1n+p:
      rb(p, U32.inc(x), CB{x, 1, U32.add(x, 2), 4294967295, item(U32.is_eq(U32.mod(x, 3), 0), x), 9, acc})

def h(+s: U32, x: U32) -> U32:
  U32.add(U32.mul(s, 31), x)

def sum5(l: R5, +s: U32) -> U32:
  match l:
    case N5{}:
      s
    case C5{a, b, c, d, e, t}:
      sum5(t, h(h(h(h(h(s, a), b), c), d), e))

def sum6(l: R6, +s: U32) -> U32:
  match l:
    case N6{}:
      s
    case C6{a, b, c, d, e, f, t}:
      sum6(t, h(h(h(h(h(h(s, a), b), c), d), e), f))

def sumb(l: RB, +s: U32) -> U32:
  match l:
    case NB{}:
      s
    case CB{a, b, c, d, item, e, t}:
      sumb(t, sum5(item, h(h(h(h(h(s, a), b), c), d), e)))

# the first field of each, its tail dropped whole
def top5(l: R5) -> U32:
  match l:
    case N5{}:
      0
    case C5{a, b, c, d, e, t}:
      a

def top6(l: R6) -> U32:
  match l:
    case N6{}:
      0
    case C6{a, b, c, d, e, f, t}:
      f

def topb(l: RB) -> U32:
  match l:
    case NB{}:
      0
    case CB{a, b, c, d, item, e, t}:
      a

# each list has two holders: one sums it, the other drops the rest of it
def once(+x: U32) -> U32:
  +p = r5(400n, x, N5{})
  +q = r6(400n, x, N6{})
  +r = rb(400n, x, NB{})
  +u = U32.add(top5(r5(300n, x, N5{})), U32.add(top6(r6(300n, x, N6{})), topb(rb(300n, x, NB{}))))
  +v = U32.xor(sum5(p, u), U32.xor(sum6(q, u), sumb(r, u)))
  U32.add(v, U32.add(top5(p), U32.add(top6(q), topb(r))))

def rounds(n: Nat, +x: U32, +s: U32) -> U32:
  match n:
    case 0n:
      s
    case 1n+p:
      rounds(p, U32.inc(x), h(s, once(x)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +one : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(rounds(50n, one, 0)))

#|156433778
