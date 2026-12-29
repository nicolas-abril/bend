# the sides of an equation compare exactly, also where Data fits a Type: else
# {Data == Nat} would pass for {Type == Nat}
import Base

law f:
  for h: {Data == Nat : Type}
  {Type == Nat : Type}

def f(h):
  h

#|SOME PROOFS FAIL
#|Error:
#|- expected : {Type == Nat : Type}
#|- observed : {Data == Nat : Type}
#|Context:
#|- h : {Data == Nat : Type}
#|Location: f
#| 9 | def f(h):
#|10>|   h
#|   |   ^
#|11 | 
#|exit 1
