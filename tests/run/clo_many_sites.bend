# A combinator of the program's own (St.bind, St.tick: a state and a word
# to a function) called from 84 places with a new lambda each, more than
# the 64 copies the closure specializer made per def; and St.tick, four
# lines that match a U32 on 0, which as a term is 32 matches (one per bit)
# and was too large to copy. Each call is a copy of the combinator with its
# lambda in place. 200,000 steps; IO.now keeps the count out of constant
# folding.
import Base

type St is Data:
  St{a: U32, b: U32, c: U32, d: U32}

def St.get_a(s: St) -> St & U32:
  match s:
    case St{+a, +b, +c, +d}:
      (St{a, b, c, d}, a)

def St.set_a(s: St, +v: U32) -> St:
  match s:
    case St{+a, +b, +c, +d}:
      St{v, b, c, d}

def St.get_b(s: St) -> St & U32:
  match s:
    case St{+a, +b, +c, +d}:
      (St{a, b, c, d}, b)

def St.set_b(s: St, +v: U32) -> St:
  match s:
    case St{+a, +b, +c, +d}:
      St{a, v, c, d}

def St.get_c(s: St) -> St & U32:
  match s:
    case St{+a, +b, +c, +d}:
      (St{a, b, c, d}, c)

def St.set_c(s: St, +v: U32) -> St:
  match s:
    case St{+a, +b, +c, +d}:
      St{a, b, v, d}

def St.get_d(s: St) -> St & U32:
  match s:
    case St{+a, +b, +c, +d}:
      (St{a, b, c, d}, d)

def St.set_d(s: St, +v: U32) -> St:
  match s:
    case St{+a, +b, +c, +d}:
      St{a, b, c, v}

# the fields hashed, h * 31 + x
def St.h(s: St) -> U32:
  match s:
    case St{+a, +b, +c, +d}:
      ((((((a * 31 : U32) + b : U32) * 31 : U32) + c : U32) * 31 : U32) + d : U32)

@unsafe def St.bind(r: St & U32, k: St -> U32 -> St) -> St:
  match r:
    case (s, x):
      k(s, x)

# a count down that restarts at full
@unsafe def St.tick(r: St & U32, +full: U32, set: St -> U32 -> St) -> St:
  match r:
    case (s, 0):
      set(s, full)
    case (s, +c):
      set(s, (c - 1 : U32))

@unsafe def step(s: St) -> St:
  s = St.tick(St.get_b(s), 2, s => +x => St.set_a(s, x))
  s = St.bind(St.get_a(s), s => +x => St.set_c(s, (x .^. 885 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_c(s, (x * 5 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_b(s, (x + 215 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_d(s, (x * 493 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_c(s, (x + 627 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_a(s, (x .^. 127 : U32)))
  s = St.tick(St.get_b(s), 2, s => +x => St.set_b(s, x))
  s = St.bind(St.get_c(s), s => +x => St.set_b(s, (x .^. 255 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_d(s, (x * 735 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_c(s, (x + 707 : U32)))
  s = St.tick(St.get_d(s), 3, s => +x => St.set_c(s, x))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x .^. 719 : U32)))
  s = St.tick(St.get_d(s), 6, s => +x => St.set_b(s, x))
  s = St.bind(St.get_b(s), s => +x => St.set_a(s, (x * 853 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x + 629 : U32)))
  s = St.tick(St.get_b(s), 3, s => +x => St.set_a(s, x))
  s = St.bind(St.get_b(s), s => +x => St.set_c(s, (x + 561 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_c(s, (x .^. 273 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_b(s, (x * 759 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_c(s, (x .^. 837 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_b(s, (x .^. 831 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_d(s, (x .^. 359 : U32)))
  s = St.tick(St.get_d(s), 2, s => +x => St.set_b(s, x))
  s = St.bind(St.get_c(s), s => +x => St.set_a(s, (x + 105 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_c(s, (x .^. 359 : U32)))
  s = St.tick(St.get_a(s), 3, s => +x => St.set_b(s, x))
  s = St.bind(St.get_b(s), s => +x => St.set_a(s, (x .^. 585 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_c(s, (x * 255 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_d(s, (x .^. 819 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x * 429 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_c(s, (x + 965 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_c(s, (x * 149 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_d(s, (x .^. 411 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x + 581 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_d(s, (x * 747 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_d(s, (x * 701 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_d(s, (x .^. 971 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_d(s, (x + 445 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_d(s, (x * 83 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_b(s, (x + 85 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_a(s, (x * 629 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_c(s, (x + 149 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x * 803 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_b(s, (x + 349 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_d(s, (x * 199 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_b(s, (x .^. 25 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_d(s, (x .^. 379 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_c(s, (x + 547 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_b(s, (x .^. 881 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x .^. 587 : U32)))
  s = St.tick(St.get_c(s), 4, s => +x => St.set_b(s, x))
  s = St.bind(St.get_a(s), s => +x => St.set_b(s, (x + 565 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_b(s, (x .^. 259 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x .^. 97 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_b(s, (x + 675 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_d(s, (x + 225 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_b(s, (x * 885 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_a(s, (x .^. 601 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_c(s, (x * 127 : U32)))
  s = St.tick(St.get_b(s), 4, s => +x => St.set_c(s, x))
  s = St.bind(St.get_d(s), s => +x => St.set_c(s, (x .^. 75 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_a(s, (x .^. 211 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_d(s, (x * 563 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_a(s, (x .^. 407 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_d(s, (x * 477 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_a(s, (x + 811 : U32)))
  s = St.tick(St.get_c(s), 7, s => +x => St.set_d(s, x))
  s = St.bind(St.get_b(s), s => +x => St.set_d(s, (x .^. 923 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_d(s, (x * 405 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_a(s, (x + 49 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_b(s, (x + 589 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_b(s, (x .^. 505 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_d(s, (x + 777 : U32)))
  s = St.bind(St.get_d(s), s => +x => St.set_d(s, (x + 861 : U32)))
  s = St.tick(St.get_d(s), 6, s => +x => St.set_b(s, x))
  s = St.bind(St.get_c(s), s => +x => St.set_b(s, (x * 667 : U32)))
  s = St.tick(St.get_a(s), 5, s => +x => St.set_b(s, x))
  s = St.bind(St.get_a(s), s => +x => St.set_c(s, (x * 715 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_c(s, (x .^. 377 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_a(s, (x .^. 221 : U32)))
  s = St.bind(St.get_b(s), s => +x => St.set_d(s, (x + 347 : U32)))
  s = St.bind(St.get_a(s), s => +x => St.set_d(s, (x .^. 353 : U32)))
  s = St.bind(St.get_c(s), s => +x => St.set_b(s, (x * 433 : U32)))
  s

@unsafe def run(s: St, +n: U32) -> St:
  match n:
    case 0:
      s
    case _:
      run(step(s), (n - 1 : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    t : Nat <- IO.now()
    +z : U32 = U32.from_nat(Nat.mod(t, 1n))
    IO.print(U32.show(St.h(run(St{1, 2, 3, 4}, (200000 + z : U32)))))

#|2673699167
