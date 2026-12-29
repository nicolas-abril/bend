# two lists whose tails are equal and one item is not: every field must hold,
# so the item is found, though all after it in the list is equal
import Base

def as(n: Nat, x: U32, t: List<&2, U32>) -> List<&2, U32>:
  match n:
    case 0n: x <> t
    case 1n+p: 7 <> as(p, x, t)

def bs(n: Nat, x: U32, t: List<&2, U32>) -> List<&2, U32>:
  match n:
    case 0n: x <> t
    case 1n+p: 7 <> bs(p, x, t)

def f(+x: U32, +y: U32, +t: List<&2, U32>) -> {as(3n, x, t) == bs(3n, y, t) : List<&2, U32>}:
  {==}

#|SOME PROOFS FAIL
#|Error:
#|- expected : 7 <> 7 <> 7 <> x <> t
#|- observed : 7 <> 7 <> 7 <> y <> t
#|Context:
#|- x : U32
#|- y : U32
#|- t : List<&2, U32>
#|Location: f
#|15 | def f(+x: U32, +y: U32, +t: List<&2, U32>) -> {as(3n, x, t) == bs(3n, y, t) : List<&2, U32>}:
#|16>|   {==}
#|   |   ^^^^
#|17 | 
#|Note: the left side of the equality is the expected, the right side is the observed.
#|exit 1
