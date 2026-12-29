# Strings read by cursor on the GPU, as packed_string_cursor does on the
# host: each leaf builds two Strings of 1- to 4-byte chars, 0 to 40 long, one
# char put on a shared rest, and compares, matches and walks them,
# by loops that end, stop early, or start over.

import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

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

def zip(n: Nat, s: String, t: String, +a: U32) -> U32:
  match n s t:
    case 0n s t: hash(t, a)
    case 1n+m SCon{'a', r} SCon{Chr{+c}, u}: zip(m, r, u, (a * 3 + c : U32))
    case 1n+m SCon{'b', r} SCon{Chr{+c}, u}: zip(m, SCon{Chr{c}, r}, u, (a * 5 + 1 : U32))
    case 1n+m SCon{'x', r} u: zip(m, u, r, (a * 7 + 2 : U32))
    case 1n+m SCon{Chr{+c}, r} u: zip(m, r, SCon{Chr{c}, u}, (a * 11 + c : U32))
    case 1n+m SNil{} u: hash(u, (a + 3 : U32))

def steps(n: Nat, s: String, t: String, +a: U32) -> U32:
  match n s t:
    case 0n s t: hash(t, hash(s, a))
    case 1n+m SCon{'a', SCon{'b', r}} t: steps(m, t, r, (a * 3 + 1 : U32))
    case 1n+m SCon{Chr{+c}, r} t: steps(m, r, SCon{Chr{c}, t}, (a * 5 + c : U32))
    case 1n+m SNil{} t: steps(m, SCon{'a', t}, "x", (a * 7 + 1 : U32))

def code.go(a: Bool, b: Bool, c: Bool) -> U32:
  match a b c:
    case True{} _ _: 97
    case _ True{} _: 1103
    case _ _ True{}: 8364
    case _ _ _: 128512

def code(+k: U32) -> U32:
  code.go(U32.is_eq(k, 0), U32.is_eq(k, 1), U32.is_eq(k, 2))

def leaf(+i: U32) -> U32:
  +c = code(U32.and(i, 3))
  +n = U32.to_nat((i * 7 % 41 : U32))
  +s = rep(n, c, "ab")
  +t : String = SCon{'x', s}
  +a : U32 = (word(s) * 3 + word(t) : U32)
  steps(30n, SCon{'a', s}, t, zip(60n, s, rep(n, c, ""), a))

def grid(+d: Nat, +i: U32) -> U32:
  match d:
    case 0n: leaf(i)
    case 1n+p:
      a b = grid(p, i) grid(p, (i + U32.shln(1, p) : U32))
      (a * 31 + b : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(grid!(4n, 0)))
    IO.print(U32.show(grid!(9n, 0)))

#|1897806705
#|1120384279
