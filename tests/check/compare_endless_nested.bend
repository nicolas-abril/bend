# endless in the first field and in the last: the count goes on along the path,
# through items and tails, and stops
import Base

@unsafe
def ones(+n: U32) -> List<&1, U32>:
  Con{1, ones((n + 1 : U32))}

@unsafe
def uno(+n: U32) -> List<&1, U32>:
  Con{1, uno((n + 2 : U32))}

@unsafe
def os(+n: U32) -> List<&1, List<&1, U32>>:
  Con{ones(n), os((n + 1 : U32))}

@unsafe
def us(+n: U32) -> List<&1, List<&1, U32>>:
  Con{uno(n), us((n + 1 : U32))}

def same() -> {os(0) == us(0) : List<&1, List<&1, U32>>}:
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
