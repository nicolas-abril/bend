# A loop whose turns walk, by turns, a tree others hold and one the turn owns
# runs two million of them in a constant stack, however the turn came to own
# it: a node it made, a call's answer, a let, a field of a node the loop owns,
# a box an array gave back through a def that calls the loop, one a closure
# made. Then two defs that call each other, and a loop that makes a box for
# the tree it does not walk.
import Base

type T is Data:
  L{k: U32}
  N{l: T, x: U32, r: T}

def mk(n: Nat, +j: U32) -> T:
  match n:
    case 0n: L{j}
    case 1n+(+p): N{mk(p, (j * 2 : U32)), j, mk(p, (j * 2 + 1 : U32))}

def sum(t: T) -> U32:
  match t:
    case L{k}: k
    case N{l, x, r}: (sum(l) * 31 + x * 7 + sum(r) : U32)

def tag(t: T) -> U32:
  match t:
    case L{k}: k
    case N{l, x, r}: x

def node(t: T, +j: U32) -> T:
  match t:
    case L{+k}: N{L{k}, j, L{(j + k : U32)}}
    case N{l, x, r}: N{L{x}, j, L{(j * 2 : U32)}}

def made(n: Nat, t: T, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, y, r2}, x, r}:
      made(p, N{L{(a + y : U32)}, a, L{x}}, u, (a * 3 + 1 : U32))
    case 1n+p N{L{k}, x, r}: made(p, u, u, (a * 5 + k + x : U32))
    case _ t0: a

def call(n: Nat, t: T, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, y, r2}, x, r}:
      call(p, node(r, (a + y : U32)), u, (a * 3 + x : U32))
    case 1n+p N{L{k}, x, r}: call(p, u, u, (a * 5 + k + x : U32))
    case _ t0: a

# a let binds the box, and some turns hand on a part
def bound(n: Nat, t: T, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, y, r2}, +x, r}:
      b : T = N{L{(a + y : U32)}, x, N{L{a}, x, L{x}}}
      bound(p, b, u, (a * 3 + 1 : U32))
    case 1n+p N{L{k}, x, r}: bound(p, r, u, (a * 7 + k : U32))
    case 1n+p L{k}: bound(p, u, u, (a * 5 + k : U32))
    case _ t0: a

# the field is of the other tree, which the loop owns
def field(n: Nat, t: T, q: T, +u: T, +a: U32) -> U32:
  match n t q:
    case 1n+p N{N{l, x, r2}, z, r} N{ql, +y, qr}:
      field(p, ql, N{N{L{(a + x : U32)}, y, L{z}}, y, qr}, u, (a * 3 + y : U32))
    case 1n+p N{L{k}, x, r} q0: field(p, u, q0, u, (a * 5 + k + x : U32))
    case _ t0 q0: (a + tag(t0) + tag(q0) : U32)

@unsafe
def cell(n: Nat, t: T, c: Array<T>, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, y, r2}, x, r}:
      cell.go(p, Array.swap(T, c, 0, N{L{(a + y : U32)}, a, L{x}}), u,
        (a * 3 + 1 : U32))
    case 1n+p N{L{k}, x, r}: cell(p, u, c, u, (a * 5 + k + x : U32))
    case _ t0: a

@unsafe
def cell.go(n: Nat, r: Array<T> & T, +u: T, +a: U32) -> U32:
  (c, t) = r
  cell(n, t, c, u, a)

def Clo.run(f: U32 -> T, x: U32) -> T:
  f(x)

def clos(n: Nat, t: T, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, +y, r2}, x, r}:
      clos(p, Clo.run(q => N{L{(q + y : U32)}, y, L{x}}, a), u,
        (a * 3 + 1 : U32))
    case 1n+p N{L{k}, x, r}: clos(p, u, u, (a * 5 + k + x : U32))
    case _ t0: a

@unsafe
def ping(n: Nat, t: T, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, y, r2}, x, r}:
      pong(p, N{L{(a + y : U32)}, a, L{x}}, u, (a * 3 + 1 : U32))
    case 1n+p N{L{k}, 5, r}: pong(p, u, u, (a * 5 + k : U32))
    case 1n+p N{L{k}, x, r}: ping(p, u, u, (a * 5 + k + x : U32))
    case _ t0: a

@unsafe
def pong(n: Nat, t: T, +u: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{N{l, y, r2}, x, r}:
      ping(p, N{L{(a + y : U32)}, a, L{x}}, u, (a * 7 + 1 : U32))
    case 1n+p N{L{k}, x, r}: ping(p, u, u, (a * 9 + k + x : U32))
    case _ t0: a

# t only shrinks, and starts again; the turns make a box for the other tree
def pair(n: Nat, t: T, +u: T, +v: T, +a: U32) -> U32:
  match n t:
    case 1n+p N{l, x, r}:
      pair(p, r, N{L{x}, a, L{1}}, v, (a * 3 + tag(u) : U32))
    case 1n+p L{k}: pair(p, v, u, v, (a * 5 + k : U32))
    case _ t0: (a + tag(u) : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : Nat = List.length(&1, String, args)
    +u : T = mk(Nat.add(2n, k), 9)
    +n : Nat = Nat.add(2000000n, k)
    IO.print(U32.show(made(n, u, u, 1)))
    IO.print(U32.show(call(n, u, u, 1)))
    IO.print(U32.show(bound(n, u, u, 1)))
    IO.print(U32.show(field(n, u, mk(3n, 5), u, 1)))
    IO.print(U32.show(cell(n, u, {ALeaf{N{L{4}, 5, L{6}}} : Array<T>}, u, 1)))
    IO.print(U32.show(clos(n, u, u, 1)))
    IO.print(U32.show(ping(n, u, u, 1)))
    IO.print(U32.show(pair(n, u, u, u, 1)))
    IO.print(U32.show(sum(u)))

#|3932441924
#|1717986911
#|2134583044
#|4112259487
#|976974243
#|858993452
#|195777988
#|573120749
#|2629286
