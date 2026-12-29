# 25000 levels in a field that is not the last, by structural recursion
import Base

type T is Data:
  L{}
  D{t: T, v: U32}

def a(n: Nat) -> T:
  match n:
    case 0n:
      L{}
    case 1n+p:
      D{a(p), 0}

def b(n: Nat) -> T:
  match n:
    case 0n:
      L{}
    case 1n+p:
      D{b(p), 0}

def c() -> {a(25000n) == b(25000n) : T}:
  {==}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
