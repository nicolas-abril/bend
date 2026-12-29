# a word whose bits a match has all decided is its literal again, a U32, a
# Char's or an F32: the same value in a proof, in a type, as a ~ argument and
# in a call that must shrink; a word partly decided stays a word
import Base

def u(+x: U32) -> U32:
  match x:
    case 5: x
    case 4294967295: U32.inc(x)
    case U32{WCon{True{}, +w}}: U32{WCon{False{}, w}}
    case +o: o

def f(+x: F32) -> F32:
  match x:
    case 1.5: F32.add(x, x)
    case F32{WCon{True{}, +w}}: F32{WCon{False{}, w}}
    case +o: o

def Ty(+x: U32, +c: Char) -> Type:
  match x c:
    case 3 'a': {x == 3 : U32}
    case U32{WCon{True{}, +w}} Chr{+n}: {U32{WCon{True{}, w}} == x : U32} & {c == Chr{n} : Char}
    case U32{+w} _: {x == U32{w} : U32}

def tys() -> Ty(3, 'a') & (Ty(5, 'b') & Ty(4, 'a')):
  ({==}, (({==}, {==}), {==}))

type Box<n: U32> is Data:
  Box{v: Holds(n)}

def Holds(n: U32) -> Data:
  match n:
    case 5: Bool
    case _: Nat

def five(b: Box<5>) -> Bool:
  match b:
    case Box{v}: v

def open(+n: U32, b: Box<n>) -> Bool:
  match n:
    case 5: five(b)
    case _: False{}

def add(~k: U32, x: U32) -> U32:
  U32.add(k, x)

def inst(+x: U32) -> U32:
  match x:
    case 7: U32.add(add(~x, 1), add(~7, 2))
    case _: 0

def shrink(+s: String) -> U32:
  match s:
    case "ab": U32.inc(shrink("b"))
    case SCon{'b', SCon{+c, +t}}: shrink(SCon{c, t})
    case SCon{+c, +t}: shrink(t)
    case _: 40

def laws() -> {u(5) == 5 : U32} & ({u(4294967295) == 0 : U32} & {u(7) == 6 : U32}):
  ({==}, ({==}, {==}))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(U32.add(u(5), U32.add(u(4294967295), u(8)))))
    IO.print(F32.show(F32.add(f(1.5), f(0.25))))
    IO.print(Bool.show(open(5, Box{True{}})))
    IO.print(U32.show(U32.add(inst(7), shrink("bbab"))))

#|13
#|3.25
#|True
#|58
