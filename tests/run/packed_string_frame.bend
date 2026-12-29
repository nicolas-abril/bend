# A loop over a String in a def that forks: a turn writes what is left in each
# arm of its call (a frame, a task) and once more past them. The first write
# may copy a short rest and free its block, so the cursor goes on in the
# rest's own block: past a call, past a second read, at the end, and in front
# of a char put back.

import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def abc(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: abc(p, (c + 1 : U32), SCon{Chr{(97 + c % 26 : U32)}, acc})

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

# forks, and fills blocks of the size a loop's String had
def fork(n: Nat, +a: U32) -> U32:
  match n:
    case 0n: hash(rep(480n, (35 + a % 9 : U32), ""), a)
    case 1n+p:
      +m = p
      x y = fork(m, (a + 1 : U32)) fork(m, (a + 2 : U32))
      (x * 3 + y : U32)

# lends s, and forks
def lend(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{+c}, r}: fork(1n, (a + c : U32))

# hands the rest on
def on(n: Nat, s: String, +a: U32) -> U32:
  match n s:
    case 1n+m SCon{_, SCon{Chr{+c}, +r}}:
      +x : U32 = lend(r, a)
      on(m, r, (x * 31 + c : U32))
    case _ r: hash(r, a)

def first(s: String) -> U32:
  match s:
    case SNil{}: 5
    case SCon{Chr{c}, r}: c

def rest(s: String) -> String:
  match s:
    case SNil{}: ""
    case SCon{c, r}: r

# reads on in it past the call
def more(n: Nat, s: String, +a: U32) -> U32:
  match n s:
    case 1n+m SCon{Chr{+c}, +r}:
      +x : U32 = lend(r, a)
      +d : U32 = first(r)
      more(m, rest(r), (x * 31 + c + d * 3 : U32))
    case _ r: hash(r, a)

# puts the char back past the call
def back(n: Nat, s: String, +a: U32) -> U32:
  match n s:
    case 1n+m SCon{Chr{+c}, SCon{Chr{+d}, +r}}:
      +x : U32 = lend(r, a)
      back(m, SCon{Chr{d}, r}, (x * 31 + c : U32))
    case _ r: hash(r, a)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(on(1000n, abc(490n, k, ""), k)))
    IO.print(U32.show(on(200n, abc(490n, k, ""), k)))
    IO.print(U32.show(more(1000n, abc(491n, k, ""), k)))
    IO.print(U32.show(more(1000n, abc(490n, k, "é"), k)))
    IO.print(U32.show(back(1000n, abc(490n, k, ""), k)))
    IO.print(U32.show(back(450n, abc(490n, k, "€"), k)))

#|494094163
#|44122250
#|2555415941
#|2952750732
#|3566735837
#|524826218
