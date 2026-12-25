# a program with no fork: closures of one and nine captures, called where the
# def is not known, next to a def of twelve parameters that is no closure (a
# closure's call loads as many registers as the widest closure captures)
import Base

def nine(+a: U32, +b: U32, +c: U32, +d: U32, +e: U32, +f: U32, +g: U32, +h: U32, +i: U32) -> (U32 -> U32):
  x => U32.add(x, U32.add(a, U32.add(U32.mul(b, 2), U32.add(U32.mul(c, 3), U32.add(U32.mul(d, 4), U32.add(U32.mul(e, 5), U32.add(U32.mul(f, 6), U32.add(U32.mul(g, 7), U32.add(U32.mul(h, 8), U32.mul(i, 9))))))))))

def one(+a: U32) -> (U32 -> U32):
  x => U32.mul(x, a)

def twelve(n: Nat, +a: U32, +b: U32, +c: U32, +d: U32, +e: U32, +f: U32, +g: U32, +h: U32, +i: U32, +j: U32, +k: U32) -> List<(U32 -> U32)>:
  match n:
    case 0n:
      [nine(a, b, c, d, e, f, g, h, i), one(j), one(k)]
    case 1n+p:
      Con{nine(b, c, d, e, f, g, h, i, j), twelve(p, U32.add(a, 1), a, b, c, d, e, f, g, h, i, j)}

def apply(fs: List<(U32 -> U32)>, x: U32) -> U32:
  match fs:
    case Nil{}:
      x
    case Con{f, r}:
      apply(r, f(x))

def main() -> IO(Unit):
  IO.print(U32.show(apply(twelve(6n, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11), 5)))

#|30140
