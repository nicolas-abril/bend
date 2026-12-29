# two endless @unsafe lists: the comparison of their tails stops, as a stack does
import Base

@unsafe
def ones(+n: U32) -> List<&1, U32>:
  Con{1, ones((n + 1 : U32))}

@unsafe
def uno(+n: U32) -> List<&1, U32>:
  Con{1, uno((n + 2 : U32))}

def same() -> {ones(0) == uno(0) : List<&1, U32>}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
