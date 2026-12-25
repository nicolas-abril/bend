# forks whose tasks take ten words and hand back four, beside a closure of
# seven captures: a task's words, a join's and a closure's each have their
# own widest
import Base

type Q is Data:
  Q4{a: U32, b: U32, c: U32, d: U32}

def mix(+x: Q, +y: Q) -> Q:
  match x:
    case Q4{a, b, c, d}:
      match y:
        case Q4{e, f, g, h}:
          Q4{U32.add(a, f), U32.add(U32.mul(b, 3), g), U32.add(c, h), U32.add(U32.mul(d, 5), e)}

def go(+n: Nat, +a: U32, +b: U32, +c: U32, +d: U32, +e: U32, +f: U32, +g: U32, +h: U32, +i: U32) -> Q:
  match n:
    case 0n:
      Q4{U32.add(a, U32.mul(b, 2)), U32.add(c, U32.mul(d, 3)), U32.add(e, U32.mul(f, 5)), U32.add(g, U32.add(U32.mul(h, 7), i))}
    case 1n+p:
      x y = go(p, b, c, d, e, f, g, h, i, U32.add(a, 1)) go(p, i, h, g, f, e, d, c, b, U32.mul(a, 3))
      mix(x, y)

def seven(+a: U32, +b: U32, +c: U32, +d: U32, +e: U32, +f: U32, +g: U32) -> (U32 -> U32):
  x => U32.add(x, U32.add(a, U32.add(U32.mul(b, 2), U32.add(U32.mul(c, 3), U32.add(U32.mul(d, 4), U32.add(U32.mul(e, 5), U32.add(U32.mul(f, 6), U32.mul(g, 7))))))))

def fold(fs: List<(U32 -> U32)>, x: U32) -> U32:
  match fs:
    case Nil{}:
      x
    case Con{f, r}:
      fold(r, f(x))

def show(+q: Q) -> String:
  match q:
    case Q4{+a, +b, +c, +d}:
      U32.show(a) ++ " " ++ U32.show(b) ++ " " ++ U32.show(c) ++ " " ++ U32.show(d) ++ " " ++ U32.show(fold([seven(a, b, c, d, a, b, c), seven(d, c, b, a, d, c, b)], 1))

def main() -> IO(Unit):
  IO.print(show(go(9n, 1, 2, 3, 4, 5, 6, 7, 8, 9)))

#|5787052 19688814 26435882 182276232 2710877369
