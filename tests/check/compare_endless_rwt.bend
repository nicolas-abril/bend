# the same through a stuck rewrite in the last field
import Base

type S is Type:
  Cell{h: U32, t: S}

@unsafe
def a(+x: Nat, +e: {x == 0n : Nat}) -> S:
  Cell{1, %e : S; a(x, e)}

@unsafe
def b(+x: Nat, +e: {x == 0n : Nat}) -> S:
  Cell{1, %e : S; b(x, e)}

law same:
  for x: Nat
  for e: {x == 0n : Nat}
  {a(x, e) == b(x, e) : S}

def same(x, e):
  {==}

#|SOME PROOFS FAIL
#|Error: the machine stack overflowed (a deep recursion, or a literal too large to expand)
#|exit 1
