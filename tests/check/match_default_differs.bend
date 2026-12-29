# two functions given by cases that differ only in the default arm are not equal
import Base

type W<f: Nat -> Nat> is Type:
  W{}

def c(h: W<\{Zero: 0n; (p => 1n)}>) -> W<\{Zero: 0n; (p => 2n)}>:
  h

#|SOME PROOFS FAIL
#|Error:
#|- expected : W<\{Zero: 0n; (p => 2n)}>
#|- observed : W<\{Zero: 0n; (p => 1n)}>
#|Context:
#|- h : W<\{Zero: 0n; (p => 1n)}>
#|Location: c
#|7 | def c(h: W<\{Zero: 0n; (p => 1n)}>) -> W<\{Zero: 0n; (p => 2n)}>:
#|8>|   h
#|  |   ^
#|9 | 
#|exit 1
