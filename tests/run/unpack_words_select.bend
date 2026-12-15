# A small sum of words read out of an array slot or a list node and matched:
# Maybe<U32> (the slot lent, then moved out by a swap), Maybe of a record of
# two U32s, Maybe of an enumeration and a three-constructor sum with one or two
# U32 fields. Where the unpack into words only reads names it is a select per
# word, not a branch (clang sank the slot's load into the branch's arm, which
# then stayed a mispredicted branch on operf-micro's nullable_array); every
# arm's words must come out right, the unused ones zero, for an owned walk
# (the list consumed, the array drained) and a lent one (the array kept and
# read again, the list walked twice).
import Base

type Color is Data:
  Red{}
  Green{}
  Blue{}

type P is Data:
  P{x: U32, y: U32}

type Cell is Data:
  Empty{}
  One{a: U32}
  Two{a: U32, b: U32}

def lcg(+s: U32) -> U32:
  (s * 1664525 + 1013904223 : U32)

def opt(+s: U32) -> Maybe<&2, U32>:
  Bool.pick(Maybe<&2, U32>, U32.is_zero((U32.shrn(s, 13n) % 3 : U32)), None{}, Some{U32.shrn(s, 7n)})

def optp(+s: U32) -> Maybe<&2, P>:
  Bool.pick(Maybe<&2, P>, U32.is_zero((U32.shrn(s, 11n) % 2 : U32)), None{},
    Some{P{(s * 2654435761 : U32), U32.shrn(s, 3n)}})

def color.at(+k: U32) -> Maybe<&2, Color>:
  Bool.pick(Maybe<&2, Color>, U32.is_eq(k, 0), None{}, Bool.pick(Maybe<&2, Color>, U32.is_eq(k, 1),
    Some{Red{}}, Bool.pick(Maybe<&2, Color>, U32.is_eq(k, 2), Some{Green{}}, Some{Blue{}})))

def color(+s: U32) -> Maybe<&2, Color>:
  color.at((U32.shrn(s, 9n) % 4 : U32))

def cell.at(+k: U32, +s: U32) -> Cell:
  Bool.pick(Cell, U32.is_eq(k, 0), Empty{}, Bool.pick(Cell, U32.is_eq(k, 1), One{U32.shrn(s, 5n)},
    Two{U32.shrn(s, 3n), U32.shrn(s, 19n)}))

def cell(+s: U32) -> Cell:
  cell.at((U32.shrn(s, 17n) % 3 : U32), s)

def add(m: Maybe<&2, U32>, +acc: U32) -> U32:
  match m:
    case None{}:
      acc
    case Some{v}:
      (v + acc : U32)

def addp(m: Maybe<&2, P>, +acc: U32) -> U32:
  match m:
    case None{}:
      (acc * 3 : U32)
    case Some{v}:
      P{+x, +y} = v
      (x * y + acc : U32)

def hue(m: Maybe<&2, Color>, +acc: U32) -> U32:
  match m:
    case None{}:
      (acc * 5 : U32)
    case Some{c}:
      match c:
        case Red{}:
          (acc + 1 : U32)
        case Green{}:
          (acc * 7 : U32)
        case Blue{}:
          (acc * 9 + 255 : U32)

def weigh(c: Cell, +acc: U32) -> U32:
  match c:
    case Empty{}:
      (acc + 3 : U32)
    case One{a}:
      (acc * 3 + a : U32)
    case Two{a, b}:
      (acc * 5 + a - b : U32)

# the arrays: filled from the LCG, then summed (the array read again after)
def fill(c: Nat, +i: U32, +s: U32, a: Array<Maybe<&2, U32>>) -> Array<Maybe<&2, U32>>:
  match c:
    case 0n:
      a
    case 1n+p:
      fill(p, (i + 1 : U32), lcg(s), Array.set(Maybe<&2, U32>, a, i, opt(s)))

@unsafe def sum.at(c: Nat, +i: U32, +acc: U32, r: Array<Maybe<&2, U32>> & Maybe<&2, U32>) ->
  Array<Maybe<&2, U32>> & U32:
  (a, m) = r
  sum(c, (i + 1 : U32), add(m, acc), a)

@unsafe def sum(c: Nat, +i: U32, +acc: U32, a: Array<Maybe<&2, U32>>) -> Array<Maybe<&2, U32>> & U32:
  match c:
    case 0n:
      (a, acc)
    case 1n+p:
      sum.at(p, i, acc, Array.get(Maybe<&2, U32>, a, i))

# the array drained: each value moved out by a swap with None
@unsafe def drain.at(c: Nat, +i: U32, +acc: U32, r: Array<Maybe<&2, U32>> & Maybe<&2, U32>) -> U32:
  (a, m) = r
  drain(c, (i + 1 : U32), add(m, (acc * 3 : U32)), a)

@unsafe def drain(c: Nat, +i: U32, +acc: U32, a: Array<Maybe<&2, U32>>) -> U32:
  match c:
    case 0n:
      acc
    case 1n+p:
      drain.at(p, i, acc, Array.swap(Maybe<&2, U32>, a, i, None{}))

def fillp(c: Nat, +i: U32, +s: U32, a: Array<Maybe<&2, P>>) -> Array<Maybe<&2, P>>:
  match c:
    case 0n:
      a
    case 1n+p:
      fillp(p, (i + 1 : U32), lcg(s), Array.set(Maybe<&2, P>, a, i, optp(s)))

@unsafe def sump.at(c: Nat, +i: U32, +acc: U32, r: Array<Maybe<&2, P>> & Maybe<&2, P>) ->
  Array<Maybe<&2, P>> & U32:
  (a, m) = r
  sump(c, (i + 1 : U32), addp(m, acc), a)

@unsafe def sump(c: Nat, +i: U32, +acc: U32, a: Array<Maybe<&2, P>>) -> Array<Maybe<&2, P>> & U32:
  match c:
    case 0n:
      (a, acc)
    case 1n+p:
      sump.at(p, i, acc, Array.get(Maybe<&2, P>, a, i))

def fillc(c: Nat, +i: U32, +s: U32, a: Array<Cell>) -> Array<Cell>:
  match c:
    case 0n:
      a
    case 1n+p:
      fillc(p, (i + 1 : U32), lcg(s), Array.set(Cell, a, i, cell(s)))

@unsafe def sumc.at(c: Nat, +i: U32, +acc: U32, r: Array<Cell> & Cell) -> Array<Cell> & U32:
  (a, m) = r
  sumc(c, (i + 1 : U32), weigh(m, acc), a)

@unsafe def sumc(c: Nat, +i: U32, +acc: U32, a: Array<Cell>) -> Array<Cell> & U32:
  match c:
    case 0n:
      (a, acc)
    case 1n+p:
      sumc.at(p, i, acc, Array.get(Cell, a, i))

# the lists: built from the LCG, walked once (owned) or twice (lent)
def opts(c: Nat, +s: U32) -> List<&2, Maybe<&2, U32>>:
  match c:
    case 0n:
      []
    case 1n+p:
      opt(s) <> opts(p, lcg(s))

def colors(c: Nat, +s: U32) -> List<&2, Maybe<&2, Color>>:
  match c:
    case 0n:
      []
    case 1n+p:
      color(s) <> colors(p, lcg(s))

def cells(c: Nat, +s: U32) -> List<&2, Cell>:
  match c:
    case 0n:
      []
    case 1n+p:
      cell(s) <> cells(p, lcg(s))

def lsum(xs: List<&2, Maybe<&2, U32>>, +acc: U32) -> U32:
  match xs:
    case []:
      acc
    case m <> rest:
      lsum(rest, add(m, acc))

def lhue(xs: List<&2, Maybe<&2, Color>>, +acc: U32) -> U32:
  match xs:
    case []:
      acc
    case m <> rest:
      lhue(rest, hue(m, acc))

def lweigh(xs: List<&2, Cell>, +acc: U32) -> U32:
  match xs:
    case []:
      acc
    case m <> rest:
      lweigh(rest, weigh(m, acc))

def twice(+xs: List<&2, Maybe<&2, U32>>) -> U32:
  (lsum(xs, 1) * 31 + lsum(xs, 2) : U32)

def twice_c(+xs: List<&2, Cell>) -> U32:
  (lweigh(xs, 1) * 7 + lweigh(xs, 9) : U32)

def twice_h(+xs: List<&2, Maybe<&2, Color>>) -> U32:
  (lhue(xs, 1) + lhue(xs, 4) : U32)

def show_arr.k(+x: U32, r: Array<Maybe<&2, U32>> & U32) -> String:
  (_, +y) = r
  U32.show(x) ++ " " ++ U32.show(y)

def show_arr(r: Array<Maybe<&2, U32>> & U32) -> String:
  (a, +x) = r
  show_arr.k(x, sum(1000n, 0, 7, a))

def show_arrp.k(+x: U32, r: Array<Maybe<&2, P>> & U32) -> String:
  (_, +y) = r
  U32.show(x) ++ " " ++ U32.show(y)

def show_arrp(r: Array<Maybe<&2, P>> & U32) -> String:
  (a, +x) = r
  show_arrp.k(x, sump(600n, 0, 7, a))

def show_arrc.k(+x: U32, r: Array<Cell> & U32) -> String:
  (_, +y) = r
  U32.show(x) ++ " " ++ U32.show(y)

def show_arrc(r: Array<Cell> & U32) -> String:
  (a, +x) = r
  show_arrc.k(x, sumc(700n, 0, 7, a))

def main.out() -> String:
  show_arr(sum(1000n, 0, 0, fill(1000n, 0, 12345, Array.new(Maybe<&2, U32>, 10n, None{}))))
    ++ " " ++ U32.show(drain(1000n, 0, 0, fill(1000n, 0, 54321, Array.new(Maybe<&2, U32>, 10n, None{}))))
    ++ "\n" ++ show_arrp(sump(600n, 0, 0, fillp(600n, 0, 777, Array.new(Maybe<&2, P>, 10n, None{}))))
    ++ "\n" ++ show_arrc(sumc(700n, 0, 0, fillc(700n, 0, 4242, Array.new(Cell, 10n, Empty{}))))
    ++ "\n" ++ U32.show(lsum(opts(1000n, 99), 0)) ++ " " ++ U32.show(twice(opts(1000n, 98)))
    ++ "\n" ++ U32.show(lhue(colors(1000n, 5), 0)) ++ " " ++ U32.show(twice_h(colors(1000n, 6)))
    ++ "\n" ++ U32.show(lweigh(cells(1000n, 3), 0)) ++ " " ++ U32.show(twice_c(cells(1000n, 4)))

def main() -> IO(Unit):
  IO.print(main.out())

#|2672911684 2672911691 3047943098
#|2333863569 1210854790
#|1519724511 2967975234
#|2657775031 3391427361
#|3621788071 3801939347
#|1842150727 2018820344
