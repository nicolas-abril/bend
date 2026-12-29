# A text inside a record is lent where it is, through a getter or a getter of
# a getter: a loop that reads it keeps a cursor in the record's own block, so
# the record's text must be whole after it. rd reads two texts of a record
# that is read again; own conses onto the text after it was lent; keep holds
# the lent text's rest in a list; hop goes on with a text of a record that
# ends with the turn; late gives the record away in the argument after the
# place. lent, lent2 and same are only ever lent a text; hash also takes its
# own. The texts are a loop's block, a cut of a shared one, a literal, one
# of two-byte chars, and nodes.
import Base

type In is Data:
  In{a: String, b: String, w: U32}

type Out is Data:
  Out{l: In, k: U32, r: In}

def In.a(i: In) -> String:
  match i:
    case In{a, b, w}: a

def In.b(i: In) -> String:
  match i:
    case In{a, b, w}: b

def Out.l(o: Out) -> In:
  match o:
    case Out{l, k, r}: l

def Out.r(o: Out) -> In:
  match o:
    case Out{l, k, r}: r

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def hash(s: String, +h: U32) -> U32:
  match s:
    case SNil{}: h
    case SCon{Chr{c}, t}: hash(t, (h * 31 + c : U32))

def lent(s: String, +h: U32) -> U32:
  match s:
    case SNil{}: h
    case SCon{Chr{c}, t}: lent(t, (h * 31 + c : U32))

def lent2(s: String, +h: U32) -> U32:
  match s:
    case SNil{}: h
    case SCon{Chr{c}, t}: lent2(t, (h * 37 + c : U32))

def same(a: String, b: String, +h: U32) -> U32:
  match a b:
    case SCon{Chr{c}, s} SCon{Chr{d}, t}: same(s, t, (h * 3 + c * d : U32))
    case SNil{} SNil{}: (h + 1 : U32)
    case _ _: h

def cut(n: Nat, s: String) -> String:
  match n s:
    case 1n+p SCon{c, t}: cut(p, t)
    case _ s: s

def rests(s: String, acc: List<&2, String>) -> List<&2, String>:
  match s:
    case SNil{}: acc
    case SCon{c, +t}: rests(t, Con{t, acc})

def all(xs: List<&2, String>, +h: U32) -> U32:
  match xs:
    case Nil{}: h
    case Con{x, t}: all(t, hash(x, h))

def rd(+o: Out, +h: U32) -> U32:
  (lent(In.a(Out.l(o)), h) * 3 + lent(In.b(Out.r(o)), 1)
    + same(In.a(Out.l(o)), In.b(Out.r(o)), h) : U32)

def own(+o: Out, +h: U32) -> U32:
  +x : U32 = lent2(In.b(Out.l(o)), h)
  +y : U32 = hash(SCon{Chr{90}, SCon{Chr{233}, In.b(Out.l(o))}}, x)
  (y + rd(o, x) : U32)

def keep(+o: Out, +h: U32) -> U32:
  +xs : List<&2, String> = rests(In.a(Out.r(o)), [])
  (all(xs, h) + rd(o, 5) + all(xs, 7) : U32)

def eat(o: Out) -> U32:
  match o:
    case Out{In{a, b, w}, k, r}:
      hash(rep(3n, 66, a), hash(SCon{Chr{67}, b}, (w + k : U32)))

def late(+o: Out) -> U32:
  lent2(In.a(Out.l(o)), eat(o))

def text(m: U32, +k: U32, +sh: String) -> String:
  match m:
    case 0: rep(3n, (97 + k : U32), "")
    case 1: rep(70n, (98 + k : U32), "end")
    case 2: cut(5n, sh)
    case 3: "a literal"
    case 4: rep(9n, (233 + k : U32), "\u{4e2d}z")
    case 5: SCon{Chr{(120 + k : U32)}, sh}
    case _: ""

def out(+m: U32, +k: U32, +sh: String) -> Out:
  Out{In{text(U32.mod(m, 7), k, sh), text(U32.mod((m + 3 : U32), 7), k, sh), m}, k,
    In{text(U32.mod((m + 5 : U32), 7), k, sh), text(U32.mod((m + 1 : U32), 7), k, sh), k}}

def hop(n: Nat, s: String, +k: U32, +sh: String, +h: U32) -> U32:
  match n:
    case 0n: hash(s, h)
    case 1n+(+p):
      +f : Out = out((h + U32.from_nat(p) : U32), k, sh)
      hop(p, In.b(Out.r(f)), k, sh, (rd(f, h) + hash(s, 3) : U32))

def turn(n: Nat, +k: U32, +sh: String, +h: U32) -> U32:
  match n:
    case 0n: (h + hash(sh, 1) : U32)
    case 1n+(+p):
      +o : Out = out((U32.from_nat(p) + k : U32), k, sh)
      turn(p, k, sh, (rd(o, h) + own(o, h) * 3 + keep(o, h) * 5 + late(o) * 7
        + hop(4n, In.a(Out.l(o)), k, sh, h) * 11 + rd(o, 9) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +sh : String = rep(90n, (99 + k : U32), "shared")
    IO.print(U32.show(turn(700n, k, sh, 1)))
    IO.print(U32.show(rd(out(2, k, sh), 1)))

#|191810483
#|1888232954
