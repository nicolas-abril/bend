# guards the join of two share cells: it must wait until their values are
# found equal. A conversion looks at one pair twice, first with every def
# rigid; cells joined too early, or after a "no", would make the second look
# answer yes, and this file would prove 1n == 2n
import Base

def up(n: Nat) -> Nat:
  1n+n

def P(-n: Nat) -> Type:
  -a = up(n)
  -b = up(a)
  {a == b : Nat}

def p() -> P(0n):
  {==}

#|SOME PROOFS FAIL
#|Error:
#|- expected : 1n
#|- observed : 2n
#|Location: p
#|15 | def p() -> P(0n):
#|16>|   {==}
#|   |   ^^^^
#|17 | 
#|Note: the left side of the equality is the expected, the right side is the observed.
#|exit 1
