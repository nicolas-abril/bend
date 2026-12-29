# Bool.pick at F32 picks the float itself, bit for bit: -0.0 against 0.0,
# a NaN's bits, F32.min and F32.max (x < y ? x : y, not fmin), a Bool
# that comes boxed out of a list or a record, folded constants, and a
# running pick carried round a loop with its index (a pivot search)
import Base

type Best is Type:
  Best{at: U32, v: F32}

def probe(+i: U32, b: Best, +x: F32) -> Best:
  Best{+at, +v} = b
  +ab = F32.abs(x)
  +gt = (ab > v : F32)
  Best{Bool.pick(U32, gt, i, at), Bool.pick(F32, gt, ab, v)}

def scan(xs: List<F32>, +i: U32, b: Best) -> Best:
  match xs:
    case []:
      b
    case x <> rest:
      scan(rest, (i + 1 : U32), probe(i, b, x))

def flags(cs: List<Bool>, +a: F32, +b: F32) -> List<U32>:
  match cs:
    case []:
      []
    case c <> rest:
      F32.bits(Bool.pick(F32, c, a, b)) <> flags(rest, a, b)

type Fl is Type:
  Fl{on: Bool, x: F32}

def pick_rec(r: Fl, +y: F32) -> F32:
  Fl{on, +x} = r
  Bool.pick(F32, on, x, y)

def best(b: Best) -> String:
  Best{+at, +v} = b
  U32.show(at) ++ " " ++ F32.show(v) ++ " " ++ U32.show(F32.bits(v))

def bits(xs: List<U32>) -> String:
  match xs:
    case []:
      ""
    case x <> rest:
      U32.show(x) ++ " " ++ bits(rest)

def main.out() -> String:
  +nz = F32.neg(0.0)
  +nan = F32.div(0.0, 0.0)
  +p0 = F32.bits(Bool.pick(F32, True{}, nz, 0.0))
  +p1 = F32.bits(Bool.pick(F32, False{}, 0.0, nz))
  +p2 = F32.bits(Bool.pick(F32, (nan > 1.0 : F32), 1.0, nan))
  +p3 = F32.bits(F32.min(nz, 0.0))
  +p4 = F32.bits(F32.max(nz, 0.0))
  +p5 = F32.bits(F32.min(nan, 2.0))
  +p6 = F32.bits(F32.max(2.0, nan))
  +r = F32.bits(pick_rec(Fl{True{}, nz}, 1.0))
  +s = F32.bits(pick_rec(Fl{False{}, 1.0}, nz))
  U32.show(p0) ++ " " ++ U32.show(p1) ++ " " ++ U32.show(p2) ++ " "
    ++ U32.show(p3) ++ " " ++ U32.show(p4) ++ " " ++ U32.show(p5) ++ " "
    ++ U32.show(p6) ++ "\n"
    ++ best(scan([3.0, F32.neg(7.5), nan, 7.5, F32.neg(8.0), 2.0, nz], 0, Best{0, 0.0}))
    ++ "\n"
    ++ bits(flags([True{}, False{}, True{}], nz, 0.0)) ++ "\n"
    ++ U32.show(r) ++ " " ++ U32.show(s)

def main() -> IO(Unit):
  IO.print(main.out())

#|2147483648 2147483648 2143289344 0 2147483648 1073741824 1073741824
#|4 8 1090519040
#|2147483648 0 2147483648
#|2147483648 2147483648
