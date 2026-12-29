# the same through a function given by cases: its default arm is the next turn
import Base

type S is Type:
  Cell{h: U32, t: Bool -> S}

@unsafe
def a(n: U32) -> S:
  Cell{1, \{True: a(2); (u => a(3))}}

@unsafe
def b(n: U32) -> S:
  Cell{1, \{True: a(2); (u => b(3))}}

def same() -> {a(0) == b(0) : S}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
