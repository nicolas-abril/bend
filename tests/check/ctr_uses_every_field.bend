# a linear variable used in the first and the last field, not in the one
# between: the uses of every field are summed
import Base

type P3 is Type:
  P3{a: U32, b: U32, c: U32}

law f:
  for g: U32 -> U32
  P3

def f(g):
  P3{g(1), 1, g(2)}

#|SOME PROOFS FAIL
#|Error:
#|- expected : g
#|- observed : g (consumed more than once)
#|Location: f
#|11 | 
#|12>| def f(g):
#|   |       ^
#|13 |   P3{g(1), 1, g(2)}
#|exit 1
