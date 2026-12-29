# the types of the last two fields name the first and the second: crossed,
# the third is the one reported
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
  D4{1n, 2n, c, b}

#|SOME PROOFS FAIL
#|Error:
#|- expected : Box<1n>
#|- observed : Box<2n>
#|Context:
#|- b : Box<1n>
#|- c : Box<2n>
#|Location: f
#|16 | def f(b, c):
#|17>|   D4{1n, 2n, c, b}
#|   |              ^
#|18 | 
#|exit 1
