# Strings read by cursor, each function on Strings made in every way: read as
# a literal, built, one char consed on, cut from another (all shared by the
# calls), of 1 to 70 chars, of 1 to 4 bytes a char, and empty. A match on
# literals reads several chars; a loop starts over when a turn hands on
# something else than the rests, keeps a rest, or drops one at any char.
#c+ _pk_q1
#c+ _pk_q0 -= utf8_size(
#c+ pk_cons_in(e
#c+ return spin_zip_far(e, o
#c+ return spin_word_far(e, o
#c+ pk_char(e.mem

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

# owned and borrowed: a match on literals, no loop
def word(s: String) -> U32:
  match s:
    case "": 1
    case "a": 2
    case "ab": 3
    case "aé": 4
    case "a€": 5
    case "a😀": 6
    case SCon{'x', SCon{'y', r}}: hash(r, 7)
    case _: 8

def keep(+s: String, +o: String) -> String:
  match s:
    case SCon{'a', SCon{'b', r}}: r
    case SCon{'x', SCon{Chr{+c}, r}}: SCon{Chr{c}, SCon{Chr{c}, r}}
    case SCon{h, SCon{i, SCon{j, r}}}: SCon{i, o}
    case r: o

# the first char alone, its rest dropped
def first(s: String) -> U32:
  match s:
    case SNil{}: 0
    case SCon{Chr{c}, r}: c

# owned both, a turn that starts over, a consed rest
def zip(n: Nat, s: String, t: String, +a: U32) -> U32:
  match n s t:
    case 0n s t: hash(t, a)
    case 1n+m SCon{'a', r} SCon{Chr{+c}, u}: zip(m, r, u, (a * 3 + c : U32))
    case 1n+m SCon{'b', r} SCon{Chr{+c}, u}: zip(m, SCon{Chr{c}, r}, u, (a * 5 + 1 : U32))
    case 1n+m SCon{'x', r} u: zip(m, u, r, (a * 7 + 2 : U32))
    case 1n+m SCon{Chr{+c}, r} u: zip(m, r, SCon{Chr{c}, u}, (a * 11 + c : U32))
    case 1n+m SNil{} u: hash(u, (a + 3 : U32))

# a turn that reads the last char of its String and goes on, a cons between
def steps(n: Nat, s: String, t: String, +a: U32) -> U32:
  match n s t:
    case 0n s t: hash(t, hash(s, a))
    case 1n+m SCon{'a', SCon{'b', r}} t: steps(m, t, r, (a * 3 + 1 : U32))
    case 1n+m SCon{Chr{+c}, r} t: steps(m, r, SCon{Chr{c}, t}, (a * 5 + c : U32))
    case 1n+m SNil{} t: steps(m, SCon{'a', t}, "x", (a * 7 + 1 : U32))

# borrowed both: the rest of one handed on for the two
def twice(n: Nat, +s: String, +t: String, +a: U32) -> U32:
  match n s t:
    case 0n _ _: a
    case 1n+m SNil{} +t: twice(m, t, t, (a * 5 + 1 : U32))
    case 1n+m SCon{Chr{+c}, +r} t: twice(m, r, r, (a * 7 + c : U32))

# one borrowed, one owned: stops at the first mismatch, or keeps both rests
def both(+s: String, t: String, +a: U32) -> U32:
  match s t:
    case SNil{} t: hash(t, a)
    case SCon{h, r} SNil{}: hash(r, (a + 1 : U32))
    case SCon{'a', r} SCon{'a', u}: both(r, u, (a * 3 + 1 : U32))
    case SCon{'x', r} SCon{'x', u}: both(r, u, (a * 5 + 1 : U32))
    case SCon{h, r} SCon{'b', u}: hash(u, hash(r, a))
    case SCon{h, r} SCon{i, u}: hash(r, (a + 2 : U32))

# a char put back on a shared rest, and that String shared
def back(s: String, +t: String) -> U32:
  match s:
    case SNil{}: 1
    case SCon{Chr{+c}, r}:
      +q : String = SCon{Chr{(c + 1 : U32)}, r}
      (hash(q, 1) + hash(q, 2) + Bool.to_u32(String.eq(q, t)) : U32)

def bits(+s: String, +t: String) -> U32:
  (Bool.to_u32(String.eq(s, t)) + 2 * Bool.to_u32(String.is_lt(s, t)) +
    4 * Bool.to_u32(String.starts_with(s, t)) + 8 * Bool.to_u32(String.contains(s, t)) +
    16 * Bool.to_u32(String.eq(s, "ab")) + 32 * Bool.to_u32(String.eq("a€", t)) : U32)

def pair(+s: String, +t: String, +a: U32) -> U32:
  +b : U32 = (a * 33 + bits(s, t) + word(s) * 3 + first(t) + back(s, t) : U32)
  +c : U32 = hash(keep(s, t), steps(50n, s, t, zip(90n, s, t, twice(99n, s, t, b))))
  both(s, t, both(t, s, c))

def row(+s: String, ts: List<&2, String>, +a: U32) -> U32:
  match ts:
    case Nil{}: a
    case +t <> r: row(s, r, pair(s, t, a))

def rows(ss: List<&2, String>, +ts: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case +s <> r: rows(r, ts, row(s, ts, a))

# the same built anew for each call, no other holder
def own(n: Nat, +c: U32, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p:
      +m = p
      +b : U32 = zip(80n, rep(m, c, "x"), rep(3n, c, ""), a)
      +d : U32 = (word(rep(1n, c, "")) + first(rep(1n, c, "")) + first(rep(m, c, "b")) : U32)
      own(m, c, both("aaaa", rep(m, 97, "ab"), (b * 3 + d + word(SCon{'a', rep(1n, c, "")}) : U32)))

# a cons on a shared list copies it, at every length
def grow(n: Nat, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p:
      +m = p
      +s : String = rep(m, 99, "é")
      grow(m, hash(SCon{'a', s}, hash(SCon{'€', s}, hash(s, a))))

# an end tested once the rest is a term: the block of an empty one is gone
def swap(n: Nat, s: String, t: String, +a: U32) -> String:
  match n s t:
    case 0n s0 t0: t0
    case 1n+m SNil{} SNil{}: swap(m, SCon{'é', SCon{'😀', SCon{'€', "abc"}}}, SCon{'€', SCon{'€', SCon{'b', "éa"}}}, (a * 31 + 11 : U32))
    case 1n+m SCon{'a', r} SCon{Chr{+c}, SCon{'b', u}}: swap(m, r, u, (a * 7 + 8 : U32))
    case 1n+m s0 t0: swap(m, t0, s0, (a * 7 + 87 * 31 + 23 : U32))

# chars read and put back: the String goes on as it came
def skip(s: String) -> String:
  match s:
    case SCon{'a', t}: skip(t)
    case SCon{'é', t}: skip(t)
    case s0: s0

def tag(n: Nat, s: String, +a: U32) -> U32:
  match n s:
    case 1n+m SCon{'a', SCon{'b', SCon{Chr{+c}, t}}}: tag(m, t, (a * 31 + c : U32))
    case 1n+m SCon{'a', SCon{'€', t}}: tag(m, SCon{'a', skip(t)}, (a * 7 + 1 : U32))
    case 1n+m SCon{'a', t}: tag(m, skip(SCon{'b', t}), (a * 7 + 2 : U32))
    case _ s0: hash(s0, a)

# calls that are not the last: a def that ends at its first turn, or after some
def inc(s: String, +k: U32) -> String:
  match s:
    case SNil{}: ""
    case SCon{Chr{+c}, t}: SCon{Chr{(c + k : U32)}, inc(t, k)}

def put(+s: String, +k: U32) -> U32:
  +t : String = String.take(s, 5n)
  (hash(skip(s), k) + 3 * tag(9n, s, k) + 5 * hash(inc(s, k), 1) + 7 * hash(t, 1) + 11 * hash(String.append(t, inc(t, 0)), 1) : U32)

def puts(ss: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case Con{+s, r}: puts(r, (a * 31 + put(s, 1) : U32))

# a list of nodes, as IO gives it
def node(args: List<String>) -> Bool:
  match args:
    case Nil{}: False{}
    case Con{+s, _}:
      Bool.and(String.eq(skip(SCon{'a', s}), skip(s)), String.eq(inc(inc(s, 1), 0), inc(s, 1)))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +l : String = rep(40n, (97 + k : U32), "b")
    +ss : List<&2, String> = ["", "a", "ab", "aé", "a€", "a😀", "xyab", "aaax", l,
      rep(1n, (97 + k : U32), ""), rep(1n, (98 + k : U32), "a"), rep(2n, (233 + k : U32), "b"),
      SCon{'x', l}, SCon{'x', SCon{'y', rep(3n, (8364 + k : U32), "")}}, cut(38n, l), cut(41n, l),
      rep(70n, (97 + k : U32), "é"), rep(2n, (128512 + k : U32), "")]
    IO.print(U32.show(hash(swap(16n, rep(2n, (97 + k : U32), ""), "a", k), 1)))
    IO.print(U32.show(hash(swap(17n, rep(2n, (98 + k : U32), ""), "a", k), 1)))
    IO.print(U32.show(hash(swap(17n, rep(1n, (97 + k : U32), ""), "a", k), 1)))
    IO.print(U32.show(hash(swap(18n, rep(3n, (97 + k : U32), ""), "a", k), 1)))
    args : List<String> <- IO.args()
    IO.print(Bool.show(node(args)))
    IO.print(U32.show(puts(ss, 1)))
    IO.print(U32.show(rows(ss, ss, 1)))
    IO.print(U32.show(own(20n, (97 + k : U32), 1)))
    IO.print(U32.show(own(20n, (233 + k : U32), 1)))
    IO.print(U32.show(own(20n, (1103 + k : U32), 1)))
    IO.print(U32.show(own(20n, (8364 + k : U32), 1)))
    IO.print(U32.show(own(20n, (128512 + k : U32), 1)))
    IO.print(U32.show(grow(80n, 1)))

#|2143927502
#|4353
#|136
#|136
#|True
#|530728428
#|476613290
#|4264406904
#|890827194
#|1351737744
#|2606695989
#|2574974889
#|3404910337
