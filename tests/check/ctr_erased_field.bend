# an erased field takes an erased variable, and its use of a linear one
# does not count
import Base

type P3 is Type:
  P3{a: U32, -b: U32, c: U32}

law f:
  for g: U32 -> U32
  for -x: U32
  P3

def f(g, x):
  P3{g(1), x, 2}

law h:
  for g: U32 -> U32
  P3

def h(g):
  P3{g(1), g(1), 2}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
