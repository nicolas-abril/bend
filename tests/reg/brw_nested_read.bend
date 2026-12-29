# borrow witness: a getter of a getter, Two.xs(Mid.l(m)), is a place in m. A
# def that borrows its list is lent it there, with no copy of the records
# between. Each case has a walker of its own, sumN: rd reads two places of a
# record that is read again, and last lets its record go after the read; late
# gives the record away in the argument after the place; hop's loop would
# take a place in a record that ends with the turn; pick's getter has two
# constructors, so it is no place; boxd's record has two fields that are
# alike and an erased one, and pair's reads the same backwards.
import Base

type Two is Data:
  Two{xs: List<&2, U32>, ys: List<&2, U32>, w: U32}

type Mid is Data:
  Mid{l: Two, k: U32, r: Two, tag: String}

type Bx<-A: Data> is Data:
  Bx{o: Two, m: Two, -t: A, v: A}

type Duo is Data:
  Duo{p: List<&2, U32>, q: List<&2, U32>}

type Way is Data:
  Lft{m: Two}
  Rgt{o: Two, m: Two}

def Two.xs(i: Two) -> List<&2, U32>:
  match i:
    case Two{xs, ys, w}: xs

def Two.ys(i: Two) -> List<&2, U32>:
  match i:
    case Two{xs, ys, w}: ys

def Mid.l(m: Mid) -> Two:
  match m:
    case Mid{l, k, r, tag}: l

def Mid.r(m: Mid) -> Two:
  match m:
    case Mid{l, k, r, tag}: r

def Bx.m(-A: Data, b: Bx<A>) -> Two:
  match b:
    case Bx{o, m, t, v}: m

def Duo.q(p: Duo) -> List<&2, U32>:
  match p:
    case Duo{p, q}: q

def Way.m(w: Way) -> Two:
  match w:
    case Lft{m}: m
    case Rgt{o, m}: m

def sum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case Con{x, t}: sum(t, (a * 3 + x : U32))

def sum2(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case Con{x, t}: sum2(t, (a * 5 + x : U32))

def sum3(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case Con{x, t}: sum3(t, (a * 7 + x : U32))

def sum4(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case Con{x, t}: sum4(t, (a * 9 + x : U32))

def sum5(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case Con{x, t}: sum5(t, (a * 11 + x : U32))

def sum6(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case Con{x, t}: sum6(t, (a * 13 + x : U32))

def two(+k: U32) -> Two:
  Two{[k, 1, 2], [k, (k * 3 : U32)], k}

def mid(+k: U32) -> Mid:
  Mid{two(k), k, two((k + 1 : U32)), U32.show(k)}

def rd(+m: Mid, +a: U32) -> U32:
  (sum(Two.xs(Mid.l(m)), a) + sum(Two.ys(Mid.r(m)), 1) : U32)

def last(m: Mid, +a: U32) -> U32:
  (sum(Two.ys(Mid.l(m)), a) * 7 : U32)

def eat(m: Mid) -> U32:
  match m:
    case Mid{Two{xs, ys, w}, k, r, tag}:
      U32.from_nat(List.length(&2, U32, List.append(&2, U32, xs, [k])))

def late(+m: Mid) -> U32:
  sum2(Two.xs(Mid.l(m)), eat(m))

def hop(n: Nat, xs: List<&2, U32>, +a: U32) -> U32:
  match n:
    case 0n: sum3(xs, a)
    case 1n+(+p):
      +f : Mid = mid(a)
      hop(p, Two.xs(Mid.r(f)), rd(f, a))

def pick(n: Nat, +w: Way, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p: pick(p, w, (sum4(Two.xs(Way.m(w)), a)
      + sum4(Two.ys(Way.m(w)), 2) : U32))

def boxd(+b: Bx<U32>, +a: U32) -> U32:
  (sum5(Two.ys(Bx.m(U32, b)), a) + sum5(Two.xs(Bx.m(U32, b)), 3) : U32)

def pair(+p: Duo, +a: U32) -> U32:
  (sum6(Duo.q(p), a) + sum6(Duo.q(p), 4) : U32)

def way(b: Bool, +a: U32) -> Way:
  match b:
    case True{}: Rgt{two(a), two(7)}
    case False{}: Lft{two(a)}

def turn(n: Nat, +m: Mid, +a: U32) -> U32:
  match n:
    case 0n: (rd(m, a) + last(m, 5) : U32)
    case 1n+(+p):
      turn(p, m, (rd(m, a) + last(mid(a), a) + late(mid(a)) + hop(2n, [a], a)
        + pick(3n, way(U32.is_lt(a, 9), a), a) + pick(2n, way(True{}, a), 4)
        + boxd(Bx{two(a), two(9), 0, a}, a) + pair(Duo{[a], [5, a]}, a)
        : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : Nat = List.length(&1, String, args)
    +m : Mid = mid(U32.from_nat(k))
    IO.print(U32.show(turn(Nat.add(2000n, k), m, 1)))
    IO.print(U32.show(rd(m, 1)))

#c- spin_Duo_q(
#c- spin_Bx_m
#c+ spin_Way_m(
#|4199285093
#|62
