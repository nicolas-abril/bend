# endless in both fields of a node: the comparison goes down the first and stops
# where a path is too long
import Base

type T is Data:
  Leaf{}
  Node{l: T, r: T}

@unsafe
def a(+n: U32) -> T:
  Node{a((n + 1 : U32)), a((n + 2 : U32))}

@unsafe
def b(+n: U32) -> T:
  Node{b((n + 3 : U32)), b((n + 4 : U32))}

def same() -> {a(0) == b(0) : T}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
