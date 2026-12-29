# a linear variable used in two fields and a wrong last field: the field is
# reported, since uses are judged where the variable is bound
import Base

type P3 is Type:
  P3{a: U32, -b: U32, c: U32}

law f:
  for g: U32 -> U32
  P3

def f(g):
  P3{g(1), g(1), 0n}

#|SOME PROOFS FAIL
#|Error:
#|- expected : U32
#|- observed : Nat
#|Context:
#|- g : @_:U32 -> U32
#|Location: f
#|12 | def f(g):
#|13>|   P3{g(1), g(1), 0n}
#|   |                  ^^
#|14 | 
#|exit 1
