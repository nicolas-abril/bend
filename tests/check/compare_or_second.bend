# only the second half of a meet fits, and only in part of a longer type: what
# the failed first half had left to compare is dropped with it
import Base

law f:
  for -a: Quant
  for -b: Quant
  for h: @-A: Kind(a <&> b) -> Nat
  @-A: Kind(b) -> Nat

def f(a, b, h):
  h

law g:
  for -r: Nat & Nat -> Quant
  for h: @-A: Kind(r((1n, 2n)) <&> r((3n, 4n))) -> Nat
  @-A: Kind(r((3n, 4n))) -> Nat

def g(r, h):
  h

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
