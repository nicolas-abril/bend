# literal matches with no arm shared by both values of a bit: every side of
# the split holds its own default, all the same def of the same word
import Base

def slow(+n: U32, x: U32) -> U32:
  U32.add(U32.mul(n, 31), x)

def two(+n: U32, x: U32) -> U32:
  match n:
    case 48: U32.add(x, 1)
    case 49: U32.add(x, 2)
    case 50: U32.add(x, 4)
    case 51: U32.add(x, 8)
    case +m: slow(m, x)

# the literals split at the top bit only
def top(+n: U32, x: U32) -> U32:
  match n:
    case 5: U32.add(x, 3)
    case 2147483653: U32.add(x, 5)
    case +m: slow(U32.add(m, 1), x)

# two defaults: a word matched twice, the second over the first's rest
def nest(+n: U32, +k: U32, x: U32) -> U32:
  match n:
    case 2: x
    case 7: U32.add(x, 9)
    case +m:
      match k:
        case 1: slow(m, x)
        case 6: slow(U32.add(m, k), x)
        case +j: slow(U32.xor(m, j), U32.add(x, 1))

def digit(c: Char) -> U32:
  match c:
    case '0': 0
    case '1': 1
    case '2': 2
    case '3': 3
    case '7': 7
    case '8': 8
    case +d: U32.add(100, Char.to_u32(d))

def text(s: String, x: U32) -> U32:
  match s:
    case SCon{'(', t}: text(t, U32.add(x, 1))
    case SCon{')', t}: text(t, U32.mul(x, 3))
    case SCon{+c, t}: text(t, slow(digit(c), x))
    case SNil{}: x

type Ex is Data:
  Num{n: U32}
  Mul{f: Ex, g: Ex}

# the default holds a match, whose binders are named afresh at every copy
@unsafe def mul(a: Ex, b: Ex) -> Ex:
  match a b:
    case Num{+n} Num{+m}: Num{U32.add(U32.mul(n, m), U32.xor(n, m))}
    case Num{0} _: Num{0}
    case _ Num{0}: Num{0}
    case Num{1} f: f
    case f Num{1}: f
    case f Num{n}: mul(Num{n}, f)
    case Num{n} Mul{Num{m}, f}: mul(Num{U32.mul(n, m)}, f)
    case f Mul{Num{n}, g}: mul(Num{n}, mul(f, g))
    case Mul{f, g} h: mul(f, mul(g, h))
    case f g: Mul{f, g}

def size(e: Ex) -> U32:
  match e:
    case Num{n}: n
    case Mul{f, g}: U32.add(U32.mul(size(f), 5), U32.add(size(g), 3))

def muls(n: Nat, +i: U32, x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: muls(p, U32.add(i, 1), U32.add(U32.mul(x, 7), size(
      mul(Mul{Num{U32.and(i, 3)}, Num{2}}, Mul{Num{U32.shrn(i, 2n)}, Num{5}}))))

def all(n: Nat, +i: U32, x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: all(p, U32.add(i, 1), nest(U32.and(i, 7), U32.shrn(i, 3n), top(i, top(U32.or(i, 2147483648), two(i, x)))))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(all(200n, 0, 7)))
    IO.print(U32.show(text("(12)78(0a)9~3", 5)))
    IO.print(U32.show(muls(40n, 0, 1)))

#|2149398012
#|32576
#|1910176431
