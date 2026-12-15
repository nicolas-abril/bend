# A spin with one call site, in a def that HOT calls copy, is HOT too: make
# is called from runs' loop (HOT, as it calls steps' loop) and from main,
# so its copies hold steps, and steps' one call to step (then step's to
# step.of) would no longer be clang's to inline for being its only call.
# The C lane marks them HOT; the result is the same on every lane.
import Base

type St is Type:
  St{a: U32, b: U32, c: U32, d: U32, e: U32, f: U32, n: U32}

def mix(+x: U32, +y: U32) -> U32:
  (x * 2654435761 + U32.xor(y, U32.shrn(x, 13n)) : U32)

# three sites (step.go's arms): clang may call it
def inner(st: St, +k: U32) -> St:
  St{+a, +b, +c, +d, +e, +f, +n} = st
  St{mix(a, k), mix(b, a), mix(c, b), (d + c : U32), U32.xor(e, d), (f + e * 3 : U32), n}

def step.go(st: St, +m: U32, +s: U32, z: Bool) -> St:
  match z:
    case True{}:
      inner(st, m)
    case False{}:
      inner(inner(st, (m + 1 : U32)), s)

def step.of(st: St, +m: U32) -> St:
  St{+a, +b, +c, +d, +e, +f, +n} = st
  step.go(St{a, b, c, d, e, f, n}, m, U32.and(m, 3), U32.is_zero(U32.and(m, 3)))

# step and step.of have one call site each
def step(st: St) -> St:
  St{+a, +b, +c, +d, +e, +f, +n} = st
  step.of(St{a, b, c, d, e, f, (n + 1 : U32)}, mix(U32.xor(a, f), (b + n : U32)))

def steps(c: Nat, st: St) -> St:
  match c:
    case 0n:
      st
    case 1n+p:
      steps(p, step(st))

def make(c: Nat, +k: U32) -> St:
  steps(c, St{k, 1, 2, 3, 4, 5, 0})

def fold(st: St) -> U32:
  St{+a, +b, +c, +d, +e, +f, +n} = st
  U32.xor(U32.xor(U32.xor(a, b), U32.xor(c, d)), U32.xor(U32.xor(e, f), n))

def runs(c: Nat, +k: U32, +t: U32) -> U32:
  match c:
    case 0n:
      t
    case 1n+p:
      runs(p, (k + 1 : U32), (t * 31 + fold(make(200n, k)) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(runs(50n, 7, 0)))
    IO.print(U32.show(fold(make(333n, 99))))

#|3070582901
#|711187952
