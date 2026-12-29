# 12000 levels, each the left of a tree in a middle field
import Base

type T is Data:
  L{}
  B{l: T, k: T}
  M{u: U32, m: T, w: U32}

def a(n: Nat) -> T:
  match n:
    case 0n:
      L{}
    case 1n+p:
      M{0, B{a(p), L{}}, 1}

def b(n: Nat) -> T:
  match n:
    case 0n:
      L{}
    case 1n+p:
      M{0, B{b(p), L{}}, 1}

def c() -> {a(12000n) == b(12000n) : T}:
  {==}

#|ALL PROOFS CHECK
#|Use --verdict for mathematical validity.
