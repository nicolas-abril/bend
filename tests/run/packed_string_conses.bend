# A match on two Strings by nested patterns, each with a turn that puts chars
# in front of what is left: the arms are copied for every way to fall through
# them, 2,600 conses in one C function of the program this comes from, where
# clang took 76 s. Past 128 a function calls them. (On one base the copies
# are shared, so a def with 140 of its own stands for them, and one with 70
# whose callee, of one site, has 70 more.)
#c+ pk_far2(e, CID_SCon

import Base

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def walk(n: Nat, s: String, +t: String, +a: U32) -> U32:
  match n s t:
    case 0n s0 +t0: hash(t0, (a * 7 + 177 : U32))
    case 1n+m SCon{'€', r1} SCon{_, +r2}: walk(m, r1, "ab", (a * 31 + 72 : U32))
    case 1n+m r1 SCon{'a', _}: walk(m, SCon{'€', r1}, SCon{'b', "é"}, (a * 7 + 325 : U32))
    case 1n+m s0 +t0: walk(m, s0, SCon{'b', t0}, (a * 31 + 148 : U32))

def wide(+k: U32, t: String) -> String:
  SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)}, SCon{Chr{(k + 2 : U32)},
  SCon{Chr{(k + 3 : U32)}, SCon{Chr{(k + 4 : U32)}, SCon{Chr{(k + 5 : U32)},
  SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)}, SCon{Chr{(k + 8 : U32)},
  SCon{Chr{(k + 9 : U32)}, SCon{Chr{(k + 10 : U32)},
  SCon{Chr{(k + 11 : U32)}, SCon{Chr{(k + 12 : U32)},
  SCon{Chr{(k + 13 : U32)}, SCon{Chr{(k + 14 : U32)},
  SCon{Chr{(k + 15 : U32)}, SCon{Chr{(k + 16 : U32)},
  SCon{Chr{(k + 17 : U32)}, SCon{Chr{(k + 18 : U32)},
  SCon{Chr{(k + 19 : U32)}, SCon{Chr{(k + 20 : U32)},
  SCon{Chr{(k + 21 : U32)}, SCon{Chr{(k + 22 : U32)},
  SCon{Chr{(k + 23 : U32)}, SCon{Chr{(k + 24 : U32)},
  SCon{Chr{(k + 25 : U32)}, SCon{Chr{(k + 26 : U32)},
  SCon{Chr{(k + 27 : U32)}, SCon{Chr{(k + 28 : U32)},
  SCon{Chr{(k + 29 : U32)}, SCon{Chr{(k + 30 : U32)},
  SCon{Chr{(k + 31 : U32)}, SCon{Chr{(k + 32 : U32)},
  SCon{Chr{(k + 33 : U32)}, SCon{Chr{(k + 34 : U32)},
  SCon{Chr{(k + 35 : U32)}, SCon{Chr{(k + 36 : U32)},
  SCon{Chr{(k + 37 : U32)}, SCon{Chr{(k + 38 : U32)},
  SCon{Chr{(k + 39 : U32)}, SCon{Chr{(k + 40 : U32)},
  SCon{Chr{(k + 41 : U32)}, SCon{Chr{(k + 42 : U32)},
  SCon{Chr{(k + 43 : U32)}, SCon{Chr{(k + 44 : U32)},
  SCon{Chr{(k + 45 : U32)}, SCon{Chr{(k + 46 : U32)},
  SCon{Chr{(k + 47 : U32)}, SCon{Chr{(k + 48 : U32)},
  SCon{Chr{(k + 49 : U32)}, SCon{Chr{(k + 50 : U32)},
  SCon{Chr{(k + 51 : U32)}, SCon{Chr{(k + 52 : U32)},
  SCon{Chr{(k + 53 : U32)}, SCon{Chr{(k + 54 : U32)},
  SCon{Chr{(k + 55 : U32)}, SCon{Chr{(k + 56 : U32)},
  SCon{Chr{(k + 57 : U32)}, SCon{Chr{(k + 58 : U32)},
  SCon{Chr{(k + 59 : U32)}, SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)},
  SCon{Chr{(k + 2 : U32)}, SCon{Chr{(k + 3 : U32)}, SCon{Chr{(k + 4 : U32)},
  SCon{Chr{(k + 5 : U32)}, SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)},
  SCon{Chr{(k + 8 : U32)}, SCon{Chr{(k + 9 : U32)}, SCon{Chr{(k + 10 : U32)},
  SCon{Chr{(k + 11 : U32)}, SCon{Chr{(k + 12 : U32)},
  SCon{Chr{(k + 13 : U32)}, SCon{Chr{(k + 14 : U32)},
  SCon{Chr{(k + 15 : U32)}, SCon{Chr{(k + 16 : U32)},
  SCon{Chr{(k + 17 : U32)}, SCon{Chr{(k + 18 : U32)},
  SCon{Chr{(k + 19 : U32)}, SCon{Chr{(k + 20 : U32)},
  SCon{Chr{(k + 21 : U32)}, SCon{Chr{(k + 22 : U32)},
  SCon{Chr{(k + 23 : U32)}, SCon{Chr{(k + 24 : U32)},
  SCon{Chr{(k + 25 : U32)}, SCon{Chr{(k + 26 : U32)},
  SCon{Chr{(k + 27 : U32)}, SCon{Chr{(k + 28 : U32)},
  SCon{Chr{(k + 29 : U32)}, SCon{Chr{(k + 30 : U32)},
  SCon{Chr{(k + 31 : U32)}, SCon{Chr{(k + 32 : U32)},
  SCon{Chr{(k + 33 : U32)}, SCon{Chr{(k + 34 : U32)},
  SCon{Chr{(k + 35 : U32)}, SCon{Chr{(k + 36 : U32)},
  SCon{Chr{(k + 37 : U32)}, SCon{Chr{(k + 38 : U32)},
  SCon{Chr{(k + 39 : U32)}, SCon{Chr{(k + 40 : U32)},
  SCon{Chr{(k + 41 : U32)}, SCon{Chr{(k + 42 : U32)},
  SCon{Chr{(k + 43 : U32)}, SCon{Chr{(k + 44 : U32)},
  SCon{Chr{(k + 45 : U32)}, SCon{Chr{(k + 46 : U32)},
  SCon{Chr{(k + 47 : U32)}, SCon{Chr{(k + 48 : U32)},
  SCon{Chr{(k + 49 : U32)}, SCon{Chr{(k + 50 : U32)},
  SCon{Chr{(k + 51 : U32)}, SCon{Chr{(k + 52 : U32)},
  SCon{Chr{(k + 53 : U32)}, SCon{Chr{(k + 54 : U32)},
  SCon{Chr{(k + 55 : U32)}, SCon{Chr{(k + 56 : U32)},
  SCon{Chr{(k + 57 : U32)}, SCon{Chr{(k + 58 : U32)},
  SCon{Chr{(k + 59 : U32)}, SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)},
  SCon{Chr{(k + 2 : U32)}, SCon{Chr{(k + 3 : U32)}, SCon{Chr{(k + 4 : U32)},
  SCon{Chr{(k + 5 : U32)}, SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)},
  SCon{Chr{(k + 8 : U32)}, SCon{Chr{(k + 9 : U32)}, SCon{Chr{(k + 10 : U32)},
  SCon{Chr{(k + 11 : U32)}, SCon{Chr{(k + 12 : U32)},
  SCon{Chr{(k + 13 : U32)}, SCon{Chr{(k + 14 : U32)},
  SCon{Chr{(k + 15 : U32)}, SCon{Chr{(k + 16 : U32)},
  SCon{Chr{(k + 17 : U32)}, SCon{Chr{(k + 18 : U32)},
  SCon{Chr{(k + 19 : U32)},
  t}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}

def half(n: Nat, +k: U32, t: String) -> String:
  match n:
    case 0n: t
    case 1n+p:
      half(p, k,
        SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)},
        SCon{Chr{(k + 2 : U32)}, SCon{Chr{(k + 3 : U32)},
        SCon{Chr{(k + 4 : U32)}, SCon{Chr{(k + 5 : U32)},
        SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)},
        SCon{Chr{(k + 8 : U32)}, SCon{Chr{(k + 9 : U32)},
        SCon{Chr{(k + 10 : U32)}, SCon{Chr{(k + 11 : U32)},
        SCon{Chr{(k + 12 : U32)}, SCon{Chr{(k + 13 : U32)},
        SCon{Chr{(k + 14 : U32)}, SCon{Chr{(k + 15 : U32)},
        SCon{Chr{(k + 16 : U32)}, SCon{Chr{(k + 17 : U32)},
        SCon{Chr{(k + 18 : U32)}, SCon{Chr{(k + 19 : U32)},
        SCon{Chr{(k + 20 : U32)}, SCon{Chr{(k + 21 : U32)},
        SCon{Chr{(k + 22 : U32)}, SCon{Chr{(k + 23 : U32)},
        SCon{Chr{(k + 24 : U32)}, SCon{Chr{(k + 25 : U32)},
        SCon{Chr{(k + 26 : U32)}, SCon{Chr{(k + 27 : U32)},
        SCon{Chr{(k + 28 : U32)}, SCon{Chr{(k + 29 : U32)},
        SCon{Chr{(k + 30 : U32)}, SCon{Chr{(k + 31 : U32)},
        SCon{Chr{(k + 32 : U32)}, SCon{Chr{(k + 33 : U32)},
        SCon{Chr{(k + 34 : U32)}, SCon{Chr{(k + 35 : U32)},
        SCon{Chr{(k + 36 : U32)}, SCon{Chr{(k + 37 : U32)},
        SCon{Chr{(k + 38 : U32)}, SCon{Chr{(k + 39 : U32)},
        SCon{Chr{(k + 40 : U32)}, SCon{Chr{(k + 41 : U32)},
        SCon{Chr{(k + 42 : U32)}, SCon{Chr{(k + 43 : U32)},
        SCon{Chr{(k + 44 : U32)}, SCon{Chr{(k + 45 : U32)},
        SCon{Chr{(k + 46 : U32)}, SCon{Chr{(k + 47 : U32)},
        SCon{Chr{(k + 48 : U32)}, SCon{Chr{(k + 49 : U32)},
        SCon{Chr{(k + 50 : U32)}, SCon{Chr{(k + 51 : U32)},
        SCon{Chr{(k + 52 : U32)}, SCon{Chr{(k + 53 : U32)},
        SCon{Chr{(k + 54 : U32)}, SCon{Chr{(k + 55 : U32)},
        SCon{Chr{(k + 56 : U32)}, SCon{Chr{(k + 57 : U32)},
        SCon{Chr{(k + 58 : U32)}, SCon{Chr{(k + 59 : U32)},
        SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)},
        SCon{Chr{(k + 2 : U32)}, SCon{Chr{(k + 3 : U32)},
        SCon{Chr{(k + 4 : U32)}, SCon{Chr{(k + 5 : U32)},
        SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)},
        SCon{Chr{(k + 8 : U32)}, SCon{Chr{(k + 9 : U32)},
        t}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}})

def both(n: Nat, +k: U32, t: String) -> String:
  match n:
    case 0n: t
    case 1n+p:
      both(p, k, half(2n, k,
        SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)},
        SCon{Chr{(k + 2 : U32)}, SCon{Chr{(k + 3 : U32)},
        SCon{Chr{(k + 4 : U32)}, SCon{Chr{(k + 5 : U32)},
        SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)},
        SCon{Chr{(k + 8 : U32)}, SCon{Chr{(k + 9 : U32)},
        SCon{Chr{(k + 10 : U32)}, SCon{Chr{(k + 11 : U32)},
        SCon{Chr{(k + 12 : U32)}, SCon{Chr{(k + 13 : U32)},
        SCon{Chr{(k + 14 : U32)}, SCon{Chr{(k + 15 : U32)},
        SCon{Chr{(k + 16 : U32)}, SCon{Chr{(k + 17 : U32)},
        SCon{Chr{(k + 18 : U32)}, SCon{Chr{(k + 19 : U32)},
        SCon{Chr{(k + 20 : U32)}, SCon{Chr{(k + 21 : U32)},
        SCon{Chr{(k + 22 : U32)}, SCon{Chr{(k + 23 : U32)},
        SCon{Chr{(k + 24 : U32)}, SCon{Chr{(k + 25 : U32)},
        SCon{Chr{(k + 26 : U32)}, SCon{Chr{(k + 27 : U32)},
        SCon{Chr{(k + 28 : U32)}, SCon{Chr{(k + 29 : U32)},
        SCon{Chr{(k + 30 : U32)}, SCon{Chr{(k + 31 : U32)},
        SCon{Chr{(k + 32 : U32)}, SCon{Chr{(k + 33 : U32)},
        SCon{Chr{(k + 34 : U32)}, SCon{Chr{(k + 35 : U32)},
        SCon{Chr{(k + 36 : U32)}, SCon{Chr{(k + 37 : U32)},
        SCon{Chr{(k + 38 : U32)}, SCon{Chr{(k + 39 : U32)},
        SCon{Chr{(k + 40 : U32)}, SCon{Chr{(k + 41 : U32)},
        SCon{Chr{(k + 42 : U32)}, SCon{Chr{(k + 43 : U32)},
        SCon{Chr{(k + 44 : U32)}, SCon{Chr{(k + 45 : U32)},
        SCon{Chr{(k + 46 : U32)}, SCon{Chr{(k + 47 : U32)},
        SCon{Chr{(k + 48 : U32)}, SCon{Chr{(k + 49 : U32)},
        SCon{Chr{(k + 50 : U32)}, SCon{Chr{(k + 51 : U32)},
        SCon{Chr{(k + 52 : U32)}, SCon{Chr{(k + 53 : U32)},
        SCon{Chr{(k + 54 : U32)}, SCon{Chr{(k + 55 : U32)},
        SCon{Chr{(k + 56 : U32)}, SCon{Chr{(k + 57 : U32)},
        SCon{Chr{(k + 58 : U32)}, SCon{Chr{(k + 59 : U32)},
        SCon{Chr{(k + 0 : U32)}, SCon{Chr{(k + 1 : U32)},
        SCon{Chr{(k + 2 : U32)}, SCon{Chr{(k + 3 : U32)},
        SCon{Chr{(k + 4 : U32)}, SCon{Chr{(k + 5 : U32)},
        SCon{Chr{(k + 6 : U32)}, SCon{Chr{(k + 7 : U32)},
        SCon{Chr{(k + 8 : U32)}, SCon{Chr{(k + 9 : U32)},
        t}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(walk(46n, SCon{'€', SCon{'é', "a"}}, "ab", k)))
    IO.print(U32.show(walk(9n, rep(3n, (8364 + k : U32), "é"), "abab", k)))
    IO.print(U32.show(hash(wide((40 + k : U32), ""), 1)))
    IO.print(U32.show(hash(wide((40 + k : U32), "é"), 1)))
    IO.print(U32.show(hash(both(3n, (50 + k : U32), "é"), 1)))

#|592274044
#|3207820808
#|2756329415
#|3841833481
#|1643222196
