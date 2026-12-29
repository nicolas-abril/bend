# the same with an argument that grows at every turn
import Base

type S is Type:
  Cell{h: U32, t: U32 -> S}

@unsafe
def a(n: U32) -> S:
  Cell{n, u => a((u + 1 : U32))}

@unsafe
def b(n: U32) -> S:
  Cell{n, u => b((u + 1 : U32))}

def same() -> {a(0) == b(0) : S}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
