# two endless @unsafe numbers: the comparison stops, as a stack does
import Base

@unsafe
def inf(+n: Nat) -> Nat:
  1n+inf(1n+n)

@unsafe
def big(+n: Nat) -> Nat:
  1n+big(n)

def same() -> {inf(0n) == big(0n) : Nat}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
