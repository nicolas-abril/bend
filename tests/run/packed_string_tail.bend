# Tails of a String kept while it and other tails live on: in lists, consed
# on, taken again from tails, shared by forks. Onto a long shared rest goes a
# node; one that a match takes and conses again is sealed as a new one is, or
# its tail, then shared, is freed twice. A rest used twice is read on as well.

import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def cyc(n: Nat, +k: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: cyc(p, (k * 5 + 3 : U32), SCon{Chr{(97 + k % 3 : U32)}, acc})

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def tl(s: String) -> String:
  match s:
    case SNil{}: ""
    case SCon{_, t}: t

def tl3(s: String) -> String:
  match s:
    case SCon{_, SCon{_, SCon{_, t}}}: t
    case r: r

def tails(n: Nat, +s: String) -> List<&2, String>:
  match n:
    case 0n: s <> Nil{}
    case 1n+m: tl(s) <> SCon{'<', tl3(s)} <> tails(m, tl(s))

def all(ss: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case s <> r: all(r, hash(s, a))

def fork(+d: Nat, +i: U32, +s: String) -> U32:
  match d:
    case 0n: (hash(SCon{Chr{(98 + i % 7 : U32)}, tl(s)}, i) + hash(tl3(s), i) : U32)
    case 1n+p:
      a b = fork(p, (i * 2 : U32), s) fork(p, (i * 2 + 1 : U32), SCon{'>', tl(s)})
      (a * 31 + b : U32)

def on(+s: String) -> U32:
  +t : String = tl(s)
  +u : String = SCon{'a', SCon{'é', t}}
  (all(tails(9n, s), 1) + hash(u, 3) * 5 + hash(t, 7) + hash(tl3(u), 11) * 3 +
    fork(5n, 1, s) + hash(s, 13) : U32)

# nodes on a long shared rest: a loop takes some and conses the last again
def bump(n: Nat, s: String, +a: U32) -> String:
  match n s:
    case 1n+m SCon{'a', r}: bump(m, r, (a * 3 + 1 : U32))
    case 1n+m SCon{Chr{+c}, r}: bump(m, SCon{Chr{(c + 1 : U32)}, r}, (a + 1 : U32))
    case 0n SCon{Chr{c}, r}: SCon{Chr{(98 + (a + c) % 20 : U32)}, r}
    case _ SNil{}: "z"

# a node taken for its 'c' put back with it, in a parameter then shared
def turn(n: Nat, s: String, +t: String, +a: U32) -> U32:
  match n s t:
    case 0n s0 +t0: (hash(t0, a) + hash(s0, 3) + hash(t0, 5) : U32)
    case 1n+m SCon{'c', r} +t0: turn(m, t, SCon{'c', r}, (a * 7 + 1 : U32))
    case 1n+m SNil{} +t0: turn(m, SCon{'c', t}, t0, (a * 31 + 2 : U32))
    case 1n+m SCon{Chr{+c}, r} +t0: turn(m, r, SCon{'d', t0}, (a * 3 + c : U32))

def nodes(+s: String, +c: U32) -> U32:
  +t : String = bump(2n, rep(6n, c, s), 1)
  +u : String = bump(3n, tl(t), 2)
  +v : String = rep(6n, 99, s)
  +w : String = rep(6n, (c + 1 : U32), s)
  (on(t) + on(u) * 3 + hash(t, 9) + hash(s, 5) + turn(9n, v, t, 1) * 5 + turn(20n, w, v, 1) * 7 +
    turn(5n, rep(6n, 99, s), rep(4n, 99, s), 1) * 11 : U32)

# a rest kept for two uses, its String read on by a later line
def again(n: Nat, +s: String, t: String, +a: U32) -> String:
  match n s t:
    case 0n +s0 +t0: SCon{Chr{(97 + a % 26 : U32)}, t0}
    case 1n+m SCon{'é', +r} SCon{Chr{+c}, u}: String.append(again(m, r, s, (a * 3 + c : U32)), "")
    case 1n+m +r u: String.take(again(m, s, SCon{'é', s}, (a * 31 + 86 : U32)), 9n)

def dup(n: Nat, +s: String, t: String, +a: U32) -> String:
  match n s t:
    case 0n +s0 t0: s0
    case 1n+m SCon{Chr{+c}, +r} SCon{'b', u}: dup(m, SCon{Chr{c}, u}, r, (a * 3 + c : U32))
    case 1n+m SCon{Chr{+c}, +r} u: String.take(dup(m, r, r, (a * 7 + c : U32)), 9n)
    case 1n+m +s0 t0: t0

def reads(+s: String, +t: String) -> U32:
  (hash(again(5n, s, t, 1), 1) + hash(again(4n, t, s, 1), 1) * 3 + hash(dup(4n, s, t, 1), 1) * 5 +
    hash(dup(3n, t, s, 1), 1) * 7 : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(on(cyc(300n, k, "€"))))
    IO.print(U32.show(on(rep(90n, (8364 + k : U32), "a"))))
    IO.print(U32.show(on(cyc(20n, k, ""))))
    IO.print(U32.show(on(rep(2n, (233 + k : U32), ""))))
    IO.print(U32.show(on(cyc(1n, k, ""))))
    IO.print(U32.show(on(rep(1000n, (128512 + k : U32), cyc(300n, k, "")))))
    IO.print(U32.show(on("abcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabcabc")))
    IO.print(U32.show(nodes(cyc(300n, k, "€"), (97 + k : U32))))
    IO.print(U32.show(nodes(cyc(300n, k, ""), (98 + k : U32))))
    IO.print(U32.show(reads(rep(3n, (233 + k : U32), "b"), cyc(70n, k, "é"))))
    IO.print(U32.show(reads(SCon{'é', SCon{'é', rep(9n, (97 + k : U32), "")}}, "éb")))
    IO.print(U32.show(reads(SCon{'é', ""}, rep(2n, (98 + k : U32), "x"))))

#|3835778408
#|4191778333
#|768026818
#|4108595485
#|1815260317
#|3599956643
#|3780188852
#|3685410885
#|776232828
#|2028227383
#|3067179015
#|398567106
