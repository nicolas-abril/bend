# a loop whose turns each take the dot product of a row of x and a column of
# y, arrays they only read: the next turns' products run side by side, their
# reads unmasked when every turn stays in both arrays, and one by one when not
import Base

def zero(r: Array<U32> & U32) -> U32:
  (a, x) = r
  x

# k, unknown to the compiler
def v(+k: U32) -> U32:
  (k + zero(Array.get(U32, [0 : U32*1n], 0)) : U32)

def nat(+k: U32) -> Nat:
  U32.to_nat(v(k))

def fold(n: Nat, +j: U32, acc: U32, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      (a, x) = r
      (acc * 31 + x : U32)
    case 1n+p:
      (a, x) = r
      +q = (j + 1 : U32)
      fold(p, q, (acc * 31 + x : U32), a[q])

def hash(+m: U32, a: Array<U32>) -> U32:
  fold(U32.to_nat((m - 1 : U32)), 0, 0, a[0])

# a[i] = i * k + 3 for n cells from i
def fill(+n: Nat, +k: U32, +i: U32, a: Array<U32>) -> Array<U32>:
  match n:
    case 0n:
      a
    case 1n+p:
      fill(p, k, (i + 1 : U32), a[i] <- (i * k + 3 : U32))

type XY is Type:
  XY{x: Array<U32>, y: Array<U32>}

def dot.y(+u: U32, x: Array<U32>, acc: U32, r: Array<U32> & U32) -> XY & U32:
  (y, +w) = r
  (XY{x, y}, (acc * 3 + u * w : U32))

def dot.x(+q: U32, y: Array<U32>, acc: U32, r: Array<U32> & U32) -> XY & U32:
  (x, +u) = r
  dot.y(u, x, acc, Array.get(U32, y, q))

# acc = acc * 3 + x[p + k] * y[q + k * sy] for k < c
def dot(+c: Nat, +p: U32, +q: U32, +sy: U32, s: XY & U32) -> XY & U32:
  match c:
    case 0n:
      s
    case 1n+r:
      (xy, acc) = s
      XY{x, y} = xy
      dot(r, (p + 1 : U32), (q + sy : U32), sy, dot.x(q, y, acc, Array.get(U32, x, p)))

type St is Type:
  St{x: Array<U32>, y: Array<U32>, o: Array<U32>}

def put(+at: U32, o: Array<U32>, s: XY & U32) -> St:
  (xy, +r) = s
  XY{x, y} = xy
  St{x, y, o[at] <- r}

# o[q] = the product of row p of x and column q of y, n long, for c columns
def cols(+c: Nat, +p: U32, +q: U32, +n: U32, +sy: U32, st: St) -> St:
  match c:
    case 0n:
      st
    case 1n+k:
      St{x, y, o} = st
      cols(k, p, (q + 1 : U32), n, sy,
        put(q, o, dot(U32.to_nat(n), p, q, sy, (XY{x, y}, 1))))

def out(+m: U32, st: St) -> U32:
  St{x, y, o} = st
  ((hash(m, x) * 7 + hash(m, y)) * 7 + hash(m, o) : U32)

def run(+c: U32, +p: U32, +n: U32, +sy: U32, +lx: Nat, +ly: Nat) -> U32:
  out(1024, cols(nat(c), v(p), v(0), v(n), v(sy),
    St{fill(nat(1024), 7, v(0), Array.new(U32, lx, 0)),
      fill(nat(1024), 5, v(1), Array.new(U32, ly, 0)), Array.new(U32, 10n, 0)}))

def main() -> IO(Unit):
  do IO<Unit>:
    # 40 columns, 24 deep (past 16, and no multiple of 16): all in both arrays
    IO.print(U32.show(run(40, 48, 24, 40, 10n, 10n)))
    # fewer than 16 columns
    IO.print(U32.show(run(9, 48, 24, 40, 10n, 10n)))
    # columns that leave y after a few lanes: those turns wrap
    IO.print(U32.show(run(40, 48, 24, 40, 10n, 8n)))
    # a row that leaves x: every lane wraps
    IO.print(U32.show(run(40, 250, 24, 9, 8n, 10n)))
    # the column read over and over (no step)
    IO.print(U32.show(run(40, 48, 24, 0, 10n, 10n)))
    # two rounds of columns in y, then a round whose later columns leave it
    IO.print(U32.show(run(56, 48, 24, 43, 10n, 10n)))

#|3915949072
#|2363073827
#|2559100688
#|1063540368
#|545957904
#|2101202352
