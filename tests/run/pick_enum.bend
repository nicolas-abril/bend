# Picks: a match on an enumeration (Bool or a datatype whose constructors
# hold nothing) whose arms are values. Each shape on each outcome: Bool and
# user enums of 2, 3 and 6 constructors (arms out of order, a default arm),
# inline in a def's body, through a user's pick def (generic and not), and
# Bool.pick; U32, F32 (-0.0, a NaN's bits), Char, Nat, a one-word wrapper,
# a record of a U32 and an F32, an enum, and boxed values (List, String)
# that stay calls; nested picks; picks in a tail and in a loop's carried
# values; constant arms read from a table; a pick on the device
import Base

type Color is Data:
  Red{}
  Green{}
  Blue{}

type Dir is Data:
  North{}
  East{}
  South{}
  West{}
  Up{}
  Down{}

type Rec is Data:
  Rec{a: U32, b: F32}

type Wrap is Data:
  Wrap{w: U32}

type Flag is Data:
  Flag{on: Bool, v: F32}

# inline: arms written out of the constructors' order, with cheap ops
def c3(c: Color, +x: U32) -> U32:
  match c:
    case Blue{}:
      (x * 3 : U32)
    case Red{}:
      (x + 1 : U32)
    case Green{}:
      7

def c3f(c: Color, +x: F32) -> F32:
  match c:
    case Green{}:
      F32.neg(x)
    case Blue{}:
      (x * 2.0 : F32)
    case Red{}:
      x

# constants on six constructors: a table per outcome
def d6(d: Dir) -> U32:
  match d:
    case North{}: 10
    case East{}: 20
    case South{}: 30
    case West{}: 40
    case Up{}: 50
    case Down{}: 60

def d6f(d: Dir) -> F32:
  match d:
    case Up{}: 2.5
    case North{}: F32.neg(0.0)
    case West{}: 0.0
    case East{}: F32.div(0.0, 0.0)
    case Down{}: F32.neg(1.5)
    case South{}: 1.0e30

def d6c(d: Dir) -> Char:
  match d:
    case North{}: 'n'
    case East{}: 'e'
    case South{}: 's'
    case West{}: 'w'
    case Up{}: 'u'
    case Down{}: 'd'

def d6n(d: Dir) -> Nat:
  match d:
    case North{}: 1n
    case East{}: 1000000n
    case South{}: 3n
    case West{}: 4n
    case Up{}: 5n
    case Down{}: 0n

def d6e(d: Dir) -> Color:
  match d:
    case North{}: Blue{}
    case East{}: Red{}
    case South{}: Green{}
    case West{}: Blue{}
    case Up{}: Green{}
    case Down{}: Red{}

# a default arm
def d6d(d: Dir) -> U32:
  match d:
    case Up{}: 1
    case Down{}: 2
    case _: 9

# a user's pick def, generic and not
def pick3(-A: Type, c: Color, a: A, b: A, d: A) -> A:
  match c:
    case Red{}: a
    case Green{}: b
    case Blue{}: d

def pick_rec(c: Bool, +x: Rec, +y: Rec) -> Rec:
  match c:
    case True{}: x
    case False{}: y

def pick_wrap(c: Color, +x: Wrap, +y: Wrap) -> Wrap:
  match c:
    case Red{}: x
    case Green{}: y
    case Blue{}: Wrap{99}

# nested: an if chain on two Bools, and a Color under a Bool
def sel3(a: Bool, b: Bool, +x: F32, +y: F32, +z: F32) -> F32:
  match a:
    case True{}: x
    case False{}:
      match b:
        case True{}: y
        case False{}: z

def sel_c(a: Bool, c: Color, +x: U32) -> U32:
  match a:
    case False{}: 0
    case True{}:
      match c:
        case Red{}: x
        case Green{}: (x + 100 : U32)
        case Blue{}: (x .^. 255 : U32)

# a scrutinee taken out of a record, in a tail
def flag(r: Flag) -> F32:
  Flag{on, +v} = r
  match on:
    case True{}: v
    case False{}: F32.neg(v)

def tail_pick(c: Bool, +x: F32) -> F32:
  Bool.pick(F32, c, F32.neg(x), x)

# arms that read a boxed value stay behind their test (a list's head, an
# array's slot): no select
def head_or(xs: List<U32>, +d: U32) -> U32:
  match xs:
    case []:
      d
    case x <> _:
      x

def first_or(ok: Bool, xs: List<U32>, +d: U32) -> U32:
  match ok:
    case True{}:
      head_or(xs, d)
    case False{}:
      d

def snd(r: Array<U32> & U32) -> U32:
  (b, +v) = r
  v

def slot(a: Array<U32>, +i: U32) -> U32:
  snd(Array.get(U32, a, i))

def slot_or(ok: Bool, a: Array<U32>, +i: U32) -> U32:
  match ok:
    case True{}:
      slot(a, i)
    case False{}:
      (i + 1000 : U32)

def col(i: U32) -> Color:
  match i:
    case 0: Red{}
    case 1: Green{}
    case _: Blue{}

def dir(i: U32) -> Dir:
  match i:
    case 0: North{}
    case 1: East{}
    case 2: South{}
    case 3: West{}
    case 4: Up{}
    case _: Down{}

# a loop carrying picks of every outcome
def walk(+n: Nat, +i: U32, +u: U32, +f: F32, +r: Rec, +m: Nat, +k: Char) -> String:
  match n:
    case 0n:
      Rec{+a, +b} = r
      U32.show(u) ++ " " ++ U32.show(F32.bits(f)) ++ " " ++ U32.show(a)
        ++ " " ++ U32.show(F32.bits(b)) ++ " " ++ Nat.show(m) ++ " "
        ++ U32.show(Char.to_u32(k))
    case 1n+p:
      +c = col((i % 3 : U32))
      +big = (c3(c, i) > 10 : U32)
      +u2 = Bool.pick(U32, big, (u + d6(dir((i % 6 : U32))) : U32), (u .^. i : U32))
      +f2 = F32.min(sel3(big, (i > 5 : U32), c3f(c, f), (f + 1.0 : F32), (f * 0.5 : F32)), 1000.0)
      +r2 = pick_rec(big, Rec{i, f}, r)
      +m2 = pick3(Nat, c, Nat.add(m, 1n), m, Nat.add(m, 2n))
      +k2 = Bool.pick(Char, big, d6c(dir((i % 6 : U32))), k)
      walk(p, (i + 1 : U32), u2, f2, r2, m2, k2)

# picks at the leaves of a fork, run on the device too
def fan(+n: Nat, +i: U32) -> U32:
  match n:
    case 0n:
      +c = col((i % 3 : U32))
      (c3(c, i) + (d6(dir((i % 6 : U32))) + F32.bits(c3f(c, U32.to_f32(i))) : U32) : U32)
    case 1n+p:
      a b = fan(p, (i * 2 : U32)) fan(p, ((i * 2 : U32) + 1 : U32))
      (a + b : U32)

def show_rec(r: Rec) -> String:
  Rec{+a, +f} = r
  U32.show(a) ++ "," ++ U32.show(F32.bits(f))

def unwrap(x: Wrap) -> U32:
  Wrap{w} = x
  w

def len(xs: List<U32>) -> U32:
  match xs:
    case []:
      0
    case _ <> rest:
      (len(rest) + 1 : U32)

def bits(f: F32) -> String:
  U32.show(F32.bits(f))

def each(xs: List<U32>) -> String:
  match xs:
    case []:
      ""
    case +x <> rest:
      +c = col(x)
      +d = dir(x)
      +e = dir((x + 1 : U32))
      U32.show(c3(c, 5)) ++ "," ++ bits(c3f(c, 1.5)) ++ "," ++ U32.show(d6(d))
        ++ "," ++ bits(d6f(d)) ++ "," ++ U32.show(Char.to_u32(d6c(d))) ++ ","
        ++ Nat.show(d6n(d)) ++ "," ++ U32.show(c3(d6e(d), 1)) ++ ","
        ++ U32.show(d6d(e)) ++ "," ++ bits(pick3(F32, c, 1.0, F32.neg(0.0), 3.0))
        ++ "," ++ U32.show(pick3(U32, c, 1, 2, 3)) ++ " " ++ each(rest)

def bools(xs: List<Bool>) -> String:
  match xs:
    case []:
      ""
    case +b <> rest:
      +c = Bool.pick(Bool, b, False{}, True{})
      show_rec(pick_rec(b, Rec{1, 1.5}, Rec{2, F32.neg(0.0)})) ++ ","
        ++ U32.show(unwrap(pick_wrap(col(Bool.to_u32(b)), Wrap{7}, Wrap{8}))) ++ ","
        ++ bits(sel3(b, c, 1.0, 2.0, 3.0)) ++ "," ++ bits(sel3(c, b, 4.0, 5.0, 6.0))
        ++ "," ++ U32.show(sel_c(b, col(2), 1)) ++ "," ++ U32.show(sel_c(c, col(1), 1))
        ++ "," ++ bits(flag(Flag{b, 2.0})) ++ "," ++ bits(tail_pick(b, 0.0))
        ++ "," ++ Bool.pick(String, b, "yes", "no")
        ++ "," ++ U32.show(first_or(b, [3, 4], 9))
        ++ "," ++ U32.show(slot_or(b, Array.new(U32, 2n, 5), 7))
        ++ "," ++ U32.show(len(pick3(List<U32>, col(Bool.to_u32(b)), [1], [1, 2], [])))
        ++ " " ++ bools(rest)

def main.out() -> String:
  +nan = F32.div(0.0, 0.0)
  each([0, 1, 2, 3, 4, 5]) ++ "\n" ++ bools([True{}, False{}]) ++ "\n"
    ++ bits(Bool.pick(F32, (nan > 1.0 : F32), 1.0, nan)) ++ " "
    ++ bits(pick3(F32, col(2), 0.0, 0.0, nan)) ++ " "
    ++ bits(sel3(False{}, False{}, 0.0, 0.0, F32.neg(nan))) ++ "\n"
    ++ walk(40n, 0, 0, 0.5, Rec{0, 0.0}, 0n, 'a') ++ "\n"
    ++ U32.show(fan(6n, 0))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(main.out())
    IO.print(U32.show(fan!(6n, 0)))

#|6,1069547520,10,2147483648,110,1,3,9,1065353216,1 7,3217031168,20,2143289344,101,1000000,2,9,2147483648,2 15,1077936128,30,1900671690,115,3,7,9,1077936128,3 15,1077936128,40,0,119,4,3,1,1077936128,3 15,1077936128,50,1075838976,117,5,7,2,1077936128,3 15,1077936128,60,3217031168,100,0,2,2,1077936128,3
#|1,1069547520,8,1065353216,1084227584,254,0,1073741824,2147483648,yes,3,5,2 2,2147483648,7,1073741824,1082130432,0,101,3221225472,0,no,9,1007,1
#|2143289344 2143289344 4290772992
#|717 1148846080 39 1148846080 40 119
#|3124761558
#|3124761558
