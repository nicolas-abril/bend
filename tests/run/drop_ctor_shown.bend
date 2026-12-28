# drop: a default constructor that acts as the other at zero fields at the
# program's own matches stays where something else tells them apart: main's
# printer, which matches on both and shows their names.
import Base

type Acc is Data:
  Acc0{}
  Acc{n: U32, s: U32}

def add(a: Acc, x: U32) -> Acc:
  match a:
    case Acc0{}:
      Acc{1, x}
    case Acc{n, s}:
      Acc{U32.inc(n), U32.add(s, x)}

def walk(n: Nat, +x: U32, a: Acc) -> Acc:
  match n:
    case 0n:
      a
    case 1n+p:
      walk(p, U32.inc(x), add(a, x))

def main() -> List<Acc>:
  [Acc0{}, walk(3n, 5, Acc0{}), walk(0n, 1, Acc0{})]

#|[Acc0{}, Acc{3, 18}, Acc0{}]
