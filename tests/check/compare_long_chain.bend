# two chains of 60000 constructors compare: what is left of a comparison is not
# on the stack
import Base

def up(n: Nat, x: Nat) -> Nat:
  match n:
    case 0n: x
    case 1n+p: 1n+up(p, x)

def du(n: Nat, x: Nat) -> Nat:
  match n:
    case 0n: x
    case 1n+p: 1n+du(p, x)

def f(+x: Nat) -> {up(60000n, x) == du(60000n, x) : Nat}:
  {==}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
