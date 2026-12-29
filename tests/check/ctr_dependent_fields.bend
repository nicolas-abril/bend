# the types of the last two fields name the first and the second
import Base

type Box<-n: Nat> is Data:
  Box{v: U32}

type D4 is Type:
  D4{n: Nat, m: Nat, c: Box<n>, d: Box<m>}

law f:
  for b: Box<1n>
  for c: Box<2n>
  D4

def f(b, c):
  D4{1n, 2n, b, c}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
