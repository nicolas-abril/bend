# What a loop leaves of a String no one else holds: under 1/8 of its block it
# is copied and the block freed. Rests of 0 and 1 bytes, of the most that is
# copied and one more, of blocks of three sizes, chars of 1 to 4
# bytes; each kept, consed on, read on and dropped, alone, shared, and in
# forks. A String another holder keeps is left as it is.
#c+ pk_trim(

import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def cut(n: Nat, s: String) -> String:
  match n s:
    case 1n+p SCon{h, r}: cut(p, r)
    case _ r: r

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def all(ss: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case s <> r: all(r, hash(s, a))

# stops at a 'b', which it puts back, or two chars past an 'a'
def skip(s: String) -> String:
  match s:
    case SCon{'b', r}: SCon{'b', r}
    case SCon{'c', SCon{Chr{+d}, r}}: SCon{'<', SCon{Chr{d}, r}}
    case SCon{h, r}: skip(r)
    case SNil{}: "end"

# a turn that lends its rest, then hands on what a def leaves of it
def look(s: String) -> U32:
  match s:
    case SCon{Chr{+c}, SCon{_, SCon{Chr{+d}, _}}}: (c * 3 + d : U32)
    case SCon{Chr{c}, _}: c
    case SNil{}: 5

def next(s: String) -> String:
  match s:
    case SCon{'a', r}: r
    case SCon{Chr{c}, SCon{d, r}}: SCon{d, r}
    case r: r

def peek(n: Nat, s: String, +a: U32) -> U32:
  match n s:
    case 0n s0: hash(s0, a)
    case 1n+m SNil{}: a
    case 1n+m SCon{Chr{+c}, +r}:
      +x : U32 = look(r)
      peek(m, next(r), (a * 7 + x * 3 + c : U32))

# n chars of c, all but k read: the rest used in every way
def uses(+n: Nat, +k: Nat, +c: U32) -> U32:
  +t : String = cut(n, rep(Nat.add(n, k), c, ""))
  +u : String = cut(n, SCon{'a', rep(Nat.add(n, k), c, "z")})
  (hash(cut(n, rep(Nat.add(n, k), c, "")), 1) + hash(SCon{'x', cut(n, rep(Nat.add(n, k), c, ""))}, 2) +
    all([t, SCon{'a', t}, cut(1n, t), u, cut(2n, u), t], 3) +
    peek(n, rep(Nat.add(n, k), c, "ab"), 6) + peek(3n, t, 8) + peek(Nat.sub(n, 9n), rep(n, c, ""), 7) +
    hash(cut(1n, cut(1n, cut(n, rep(Nat.add(n, k), c, "é")))), 5) : U32)

# the same of a String kept
def kept(+s: String, +n: Nat) -> U32:
  +t : String = cut(n, s)
  (all([t, cut(1n, t), cut(n, s), SCon{'q', cut(n, s)}], 1) * 3 + hash(s, 2) : U32)

def rests(ks: List<&2, Nat>, +n: Nat, +c: U32, +a: U32) -> U32:
  match ks:
    case Nil{}: a
    case +k <> r:
      +m : Nat = Nat.sub(n, k)
      rests(r, n, c, (a * 31 + uses(m, k, c) * 7 + kept(rep(n, c, "y"), m) : U32))

def fork(+d: Nat, +i: U32, +s: String) -> U32:
  match d:
    case 0n:
      +n : Nat = U32.to_nat((336 + i % 5 : U32))
      (uses(n, 60n, (97 + i % 3 : U32)) + kept(s, n) + hash(cut(n, s), i) : U32)
    case 1n+p:
      a b = fork(p, (i * 2 : U32), s) fork(p, (i * 2 + 1 : U32), s)
      (a * 31 + b : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(rests([0n, 1n, 2n, 62n, 63n, 64n, 65n], 400n, (97 + k : U32), 1)))
    IO.print(U32.show(rests([0n, 1n, 126n, 127n, 128n, 129n], 900n, (97 + k : U32), 1)))
    IO.print(U32.show(rests([0n, 1n, 128n, 254n, 255n, 256n], 2000n, (97 + k : U32), 1)))
    IO.print(U32.show(rests([1n, 31n, 32n, 63n, 64n], 500n, (233 + k : U32), 1)))
    IO.print(U32.show(rests([1n, 20n, 21n, 22n, 42n], 300n, (8364 + k : U32), 1)))
    IO.print(U32.show(rests([1n, 15n, 16n, 31n, 32n], 250n, (128512 + k : U32), 1)))
    IO.print(U32.show(fork(5n, 1, rep(400n, (97 + k : U32), "é"))))
    IO.print(U32.show(all([skip(rep(400n, (97 + k : U32), "bac")), skip(rep(400n, (97 + k : U32), "bzzb")),
      skip(rep(400n, (100 + k : U32), "cé€")), skip(rep(400n, (100 + k : U32), "c")), skip(rep(400n, (100 + k : U32), ""))], 1)))

#|2131217424
#|3657505790
#|1582173218
#|1551962521
#|3509393245
#|2358890164
#|2778766927
#|1386419452
