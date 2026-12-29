# two chains of 32700 constructors compare: what is left of a comparison is not
# on the stack, which held 31874 at most, and a path may have 32768 parts
import Base

def up(n: Nat, x: Nat) -> Nat:
  match n:
    case 0n: x
    case 1n+p: 1n+up(p, x)

def du(n: Nat, x: Nat) -> Nat:
  match n:
    case 0n: x
    case 1n+p: 1n+du(p, x)

def f(+x: Nat) -> {up(32700n, x) == du(32700n, x) : Nat}:
  {==}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
