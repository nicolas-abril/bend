# A String's tail kept, at every step of a loop, while the loop still holds
# the whole text: the tail is a slice of it, at no cost of its length. Copies
# would move 14 GB in each of these loops.
import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def fst(s: String) -> U32:
  match s:
    case SNil{}: 0
    case SCon{Chr{c}, _}: c

def tl(s: String) -> String:
  match s:
    case SNil{}: ""
    case SCon{_, t}: t

def hd(xs: List<&2, String>) -> U32:
  match xs:
    case Nil{}: 0
    case s <> _: fst(s)

type R is Data:
  R{s: String, n: U32}

def R.f(r: R) -> U32:
  match r:
    case R{s, n}: (fst(s) + n : U32)

def cell(r: Array<String> & String) -> U32:
  match r:
    case (_, s): fst(s)

# the tail returned
def l_ret(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_ret(m, s, (a * 31 + fst(tl(s)) : U32))

# a char in front of the tail
def f_cons(s: String) -> String:
  match s:
    case SNil{}: ""
    case SCon{_, t}: SCon{'x', t}

def l_cons(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_cons(m, s, (a * 31 + fst(f_cons(s)) : U32))

# the tail in a record
def f_field(s: String) -> R:
  match s:
    case SNil{}: R{"", 1}
    case SCon{Chr{c}, t}: R{t, c}

def l_field(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_field(m, s, (a * 31 + R.f(f_field(s)) : U32))

# in a list
def f_list(s: String) -> List<&2, String>:
  match s:
    case SNil{}: Nil{}
    case SCon{_, t}: t <> Nil{}

def l_list(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_list(m, s, (a * 31 + hd(f_list(s)) : U32))

# held twice
def f_two(s: String) -> List<&2, String>:
  match s:
    case SNil{}: Nil{}
    case SCon{_, +t}: t <> t <> Nil{}

def l_two(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_two(m, s, (a * 31 + hd(f_two(s)) : U32))

# set in an array
def f_arr(s: String, a: Array<String>) -> Array<String>:
  match s:
    case SNil{}: a
    case SCon{_, t}: Array.set(String, a, 1, t)

def go_arr(n: Nat, +s: String, r: Array<String>, a: U32) -> U32:
  match n:
    case 0n: (a + cell(Array.get(String, r, 1)) + fst(s) : U32)
    case 1n+m: go_arr(m, s, f_arr(s, r), (a * 31 + 7 : U32))

def l_arr(n: Nat, +s: String, +a: U32) -> U32:
  go_arr(n, s, Array.new(String, 1n, ""), a)

def ap(f: Unit -> String) -> U32:
  fst(f(Unit{}))

# in a closure
def f_clo(s: String) -> U32:
  match s:
    case SNil{}: 0
    case SCon{_, t}: ap(u => t)

def l_clo(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_clo(m, s, (a * 31 + f_clo(s) : U32))

# handed to two calls
def f_fork(+d: Nat, s: String) -> U32:
  match d s:
    case 0n s: fst(s)
    case 1n+p SNil{}: 0
    case 1n+p SCon{_, +t}:
      a b = f_fork(p, t) f_fork(p, t)
      (a + b : U32)

def l_fork(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_fork(m, s, (a * 31 + f_fork(1n, s) : U32))

# an array's cells
def f_new(s: String) -> U32:
  match s:
    case SNil{}: 0
    case SCon{_, t}: cell(Array.get(String, Array.new(String, 1n, t), 1))

def l_new(n: Nat, +s: String, +a: U32) -> U32:
  match n:
    case 0n: (a + fst(s) : U32)
    case 1n+m: l_new(m, s, (a * 31 + f_new(s) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    +s : String = rep(120008n, 97, "")
    IO.print(U32.show(l_ret(120000n, s, 1)))
    IO.print(U32.show(l_cons(120000n, s, 1)))
    IO.print(U32.show(l_field(120000n, s, 1)))
    IO.print(U32.show(l_list(120000n, s, 1)))
    IO.print(U32.show(l_two(120000n, s, 1)))
    IO.print(U32.show(l_arr(120000n, s, 1)))
    IO.print(U32.show(l_clo(120000n, s, 1)))
    IO.print(U32.show(l_fork(120000n, s, 1)))
    IO.print(U32.show(l_new(120000n, s, 1)))

#|260519010
#|747341922
#|3807543394
#|260519010
#|260519010
#|1530100931
#|260519010
#|3807543394
#|260519010
