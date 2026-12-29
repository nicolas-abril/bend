# the type of an equation is compared too: P<Nat> is not P<U32>, though the
# sides look alike
import Base

type P<A: Type> is Type:
  P{}

def c(h: {P{} == P{} : P<Nat>}) -> {P{} == P{} : P<U32>}:
  h

#|SOME PROOFS FAIL
#|Error:
#|- expected : {P{} == P{} : P<U32>}
#|- observed : {P{} == P{} : P<Nat>}
#|Context:
#|- h : {P{} == P{} : P<Nat>}
#|Location: c
#| 8 | def c(h: {P{} == P{} : P<Nat>}) -> {P{} == P{} : P<U32>}:
#| 9>|   h
#|   |   ^
#|10 | 
#|exit 1
