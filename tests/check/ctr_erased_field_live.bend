# the field after an erased one is live again: an erased variable is refused
import Base

type P3 is Type:
  P3{a: U32, -b: U32, c: U32}

law f:
  for -x: U32
  P3

def f(x):
  P3{1, x, x}

#|SOME PROOFS FAIL
#|Error:
#|- expected : -x
#|- observed : x
#|Location: f
#|10 | 
#|11>| def f(x):
#|   |       ^
#|12 |   P3{1, x, x}
#|exit 1
