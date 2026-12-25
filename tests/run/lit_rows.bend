# a match on word literals is a row per literal and one default (lits_rows):
# the literals at the ends of the range, a default that reads the word, one
# word matched again in the default, defaults that differ (a pattern that
# binds bits), under a lambda, in a closed call, in a proof and in a type
import Base

def mix(+a: U32, +b: U32) -> U32:
  U32.add(U32.mul(a, 1000003), U32.xor(b, U32.shrn(a, 7n)))

def ends(+n: U32, +x: U32) -> U32:
  match n:
    case 0: mix(x, 1)
    case 2147483648: mix(x, 2)
    case 4294967295: mix(x, 3)
    case 2147483647: mix(x, 4)
    case +m: mix(m, x)

# the second match's literals are read in the default of the first, one of
# them a literal the first already took
def again.b(+n: U32, +x: U32) -> U32:
  match n:
    case 3: mix(x, 5)
    case 9: mix(x, 6)
    case +m: mix(m, U32.inc(x))

def again(+n: U32, +k: U32, +x: U32) -> U32:
  match n k:
    case 3 _: mix(x, k)
    case +m 3: mix(m, x)
    case 5 5: 77
    case +m 6: again.b(m, x)
    case +m +j: mix(again.b(j, m), n)

# the odd words take a default of their own, the even ones another
def bits(+n: U32) -> U32:
  match n:
    case 4: 1
    case 5: 2
    case 7: 3
    case U32{WCon{True{}, +r}}: mix(U32{WCon{False{}, r}}, 11)
    case +m: mix(m, 12)

# the even words' default reads the word, the odd ones' is a constant
def side(+n: U32) -> U32:
  match n:
    case 5: 1
    case 4: 2
    case U32{WCon{True{}, _}}: 14
    case +m: mix(m, 13)

# one default reads the word, the other a word that differs from it in a bit
def flip(+n: U32) -> U32:
  match n:
    case 8: 1
    case 9: 2
    case U32{WCon{True{}, +r}}: mix(U32{WCon{False{}, r}}, 1)
    case U32{WCon{False{}, +r}}: mix(U32{WCon{False{}, r}}, 1)

def lams(+y: U32) -> U32 -> U32:
  x => ends(x, y)

def apply(f: U32 -> U32, x: U32) -> U32:
  f(x)

def pick(+y: U32) -> U32:
  apply(({x => again.b(x, y) : U32 -> U32}), y)

type Tok is Data:
  Word{s: String}
  Sign{c: Char, n: U32}

def tok(t: Tok) -> U32:
  match t:
    case Word{"if"}: 1
    case Word{"in"}: 2
    case Word{"i"}: 3
    case Word{""}: 4
    case Word{+s}: U32.add(100, U32.from_nat(String.length(s)))
    case Sign{'+', 0}: 5
    case Sign{'+', +n}: mix(n, 6)
    case Sign{+c, 4294967295}: Char.to_u32(c)
    case Sign{+c, +n}: mix(Char.to_u32(c), n)

# a match on literals in a type: the answer's type hangs on the word
def Ty(n: U32) -> Data:
  match n:
    case 2: Bool
    case 6: String
    case _: U32

def val(n: U32, x: Ty(n)) -> Ty(n):
  match n:
    case 2: Bool.not(x)
    case 6: String.append(x, "six")
    case _: x

# the default's copies say the same at other types: after 2, an odd word is
# neither 8 nor 2, so there x is a U32, while an even one may be 8
def Tx(n: U32) -> Data:
  match n:
    case 2: Bool
    case 8: String
    case _: U32

def size(n: U32, x: Tx(n)) -> U32:
  match n:
    case 2: Bool.to_u32(x)
    case 8: U32.from_nat(String.length(x))
    case _: 5

def held(+n: U32, x: Tx(n)) -> U32:
  match n:
    case 2: 3
    case +m:
      y = x
      size(m, y)

def vals() -> U32:
  U32.add(Bool.to_u32(val(2, False{})), U32.add(U32.from_nat(String.length(val(6, "a"))), val(7, 40)))

def helds() -> U32:
  mix(held(2, True{}), mix(held(8, "eight and more"), held(9, 4)))

# and in a proof: the runs of a closed match
law ends.top:
  {bits(5) == 2 : U32}

def ends.top():
  {==}

law tok.if:
  {tok(Word{"if"}) == 1 : U32}

def tok.if():
  {==}

def all(n: Nat, +i: U32, +x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p:
      all(p, U32.inc(i), mix(x, mix(again(U32.and(i, 7), U32.shrn(i, 3n), x),
        mix(bits(i), mix(side(i), mix(flip(i), mix(pick(i), lams(x)(i))))))))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(all(120n, 0, 9)))
    IO.print(U32.show(mix(ends(0, 3), mix(ends(2147483648, 3), mix(ends(4294967295, 3), mix(ends(2147483647, 3), ends(1, 3)))))))
    IO.print(U32.show(mix(all(3n, 4294967294, 9), all(3n, 2147483646, 9))))
    IO.print(U32.show(mix(tok(Word{"if"}), mix(tok(Word{"in"}), mix(tok(Word{"i"}), mix(tok(Word{""}), tok(Word{"iff"})))))))
    IO.print(U32.show(mix(tok(Sign{'+', 0}), mix(tok(Sign{'+', 9}), mix(tok(Sign{'*', 4294967295}), tok(Sign{'*', 7}))))))
    IO.print(U32.show(vals()))
    IO.print(U32.show(helds()))
    IO.print(U32.show(mix(bits(8), mix(side(8), side(9)))))

#|3026586413
#|4239277408
#|1447199124
#|10000133
#|2192445277
#|45
#|17000056
#|1367921001
