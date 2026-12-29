# Two defs that pass each other a new lambda each step, as svg-render's
# ppm.cols and packed.then do: cols hands then a lambda, then applies it,
# and its body calls cols with a lambda around the one cols was given; rows
# hands cols a lambda the same way. The copies stop one copy of cols down,
# as for a def that wraps its own lambda. A copy of cols made inside a copy
# of then made inside a copy of cols, or a copy of a copy of rows (whose
# captures are lambdas too), would wrap one more lambda each copy up to
# CLO_GROW, each copy's body as deep as its count: emitting them all took
# svg-render's tests from 2 s to 110 s, and this file from 0.4 s to 74 s
# (the second loop, dots and lines over pick, is there so that an emitter
# with this bug spends more than the test gate's 30 s). As in svg-render,
# the loops are @unsafe: the checker cannot see a1 is no larger than a.
import Base

def then(-R: Type, got: U32 & U32, next: U32 -> U32 -> R) -> R:
  (a, v) = got
  next(a)(v)

def cell(+c: U32) -> String:
  U32.show((c / 65536 % 256 : U32)) ++ " " ++ U32.show((c / 256 % 256 : U32))
    ++ " " ++ U32.show((c % 256 : U32)) ++ "\n"

@unsafe
def cols(+a: U32, n: Nat, +j: U32, next: U32 -> String -> String) -> String:
  match n:
    case 0n:
      next(a)("")
    case 1n+d:
      then(String, ((a * 3 + 1 : U32), (a * 65793 + j : U32)), a1 => v => cols(a1, d, (j + 1 : U32), a2 => rest => next(a2)(cell(v) ++ rest)))

@unsafe
def rows(a: U32, n: Nat, +y: U32, +w: U32, next: U32 -> String -> String) -> String:
  match n:
    case 0n:
      next(a)("")
    case 1n+d:
      cols(a, U32.to_nat(w), (y * w : U32), a1 => row => rows(a1, d, (y + 1 : U32), w, a2 => rest => next(a2)(row ++ rest)))

def grid(+w: U32, +h: U32, seed: U32) -> String:
  rows(seed, U32.to_nat(h), 0, w, a => text => U32.show(a) ++ "\n" ++ text)

def pick(-R: Type, got: U32 & U32, next: U32 -> U32 -> R) -> R:
  (a, v) = got
  next(v)(a)

def dot(+c: U32) -> String:
  U32.show((c % 1000 : U32)) ++ ","

@unsafe
def dots(+a: U32, n: Nat, +j: U32, next: U32 -> String -> String) -> String:
  match n:
    case 0n:
      next(a)("")
    case 1n+d:
      pick(String, ((a * 7 + j : U32), (a + 2 : U32)), v => a1 => dots(a1, d, (j + 1 : U32), a2 => rest => next(a2)(dot(v) ++ rest)))

@unsafe
def lines(a: U32, n: Nat, +w: U32, next: U32 -> String -> String) -> String:
  match n:
    case 0n:
      next(a)("")
    case 1n+d:
      dots(a, U32.to_nat(w), 0, a1 => row => lines(a1, d, w, a2 => rest => next(a2)(row ++ "\n" ++ rest)))

def sheet(+w: U32, +h: U32, seed: U32) -> String:
  lines(seed, U32.to_nat(h), w, a => text => text ++ U32.show(a) ++ "\n")

def len(xs: +List<U32>) -> U32:
  match xs:
    case []:
      0
    case h <> t:
      (1 + len(t) : U32)

def main() -> IO(Unit):
  +xs : +List<U32> = [2, 3, 7]
  IO.print(grid(len(xs), 2, 5) ++ sheet(len(xs), 2, 9))

#|4009
#|5 5 5
#|16 16 17
#|49 49 51
#|148 148 151
#|190 190 193
#|61 61 61
#|11,65,444,
#|98,674,707,
#|1061937
