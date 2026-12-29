# the same with a bare def for the last field
import Base

type S is Type:
  Cell{h: U32, t: U32 -> S}

@unsafe
def a(n: U32) -> S:
  Cell{1, a}

@unsafe
def b(n: U32) -> S:
  Cell{1, b}

def same() -> {a(0) == b(0) : S}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
