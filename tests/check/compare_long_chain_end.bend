# two chains that differ only under their last constructor are not equal
import Base

def up(n: Nat, x: Nat) -> Nat:
  match n:
    case 0n: x
    case 1n+p: 1n+up(p, x)

def du(n: Nat, x: Nat) -> Nat:
  match n:
    case 0n: x
    case 1n+p: 1n+du(p, x)

def f(+x: Nat, +y: Nat) -> {up(500n, x) == du(500n, y) : Nat}:
  {==}

#|SOME PROOFS FAIL
#|Error:
#|- expected : 500n+x
#|- observed : 500n+y
#|Context:
#|- x : Nat
#|- y : Nat
#|Location: f
#|14 | def f(+x: Nat, +y: Nat) -> {up(500n, x) == du(500n, y) : Nat}:
#|15>|   {==}
#|   |   ^^^^
#|16 | 
#|Note: the left side of the equality is the expected, the right side is the observed.
#|exit 1
