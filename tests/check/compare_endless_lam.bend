# an endless chain whose last field is a function: each turn opens a lambda, and
# the count goes on through it, so the comparison ends
import Base

type S is Type:
  Cell{h: U32, t: U32 -> S}

@unsafe
def a(n: U32) -> S:
  Cell{1, u => a(u)}

@unsafe
def b(n: U32) -> S:
  Cell{1, u => b(u)}

def same() -> {a(0) == b(0) : S}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
