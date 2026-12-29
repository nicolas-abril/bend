# the first half of a meet fits (a under a <&> a), and the codomains differ:
# trying the halves must leave what is still to compare after them alone, so
# the codomains are compared, and refused, whichever half fits
import Base

law f:
  for -a: Quant
  for h: @-A: Kind(a <&> a) -> Nat
  @-A: Kind(a) -> U32

def f(a, h):
  h

#|SOME PROOFS FAIL
#|Error:
#|- expected : @-A:Kind(a) -> U32
#|- observed : @-A:Kind(a <&> a) -> Nat
#|Context:
#|- a : Quant
#|- h : @-A:Kind(a <&> a) -> Nat
#|Location: f
#|11 | def f(a, h):
#|12>|   h
#|   |   ^
#|13 | 
#|exit 1
