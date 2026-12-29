import Base

type C is Data:
  E{}
  K{v: U32, t: C}

def csum(c: C, +s: U32) -> U32:
  match c:
    case E{}:
      s
    case K{v, t}:
      csum(t, U32.xor(s, v))

# csum folds f's result, so f is compiled with an accumulator, and the match on
# c then has one argument more than its type binds
def f(+d: Nat, +x: U32, +c: Bool) -> C:
  match d:
    case 0n:
      E{}
    case 1n+(+p):
      match c:
        case True{}:
          E{}
        case False{}:
          t = f(p, (x * 5 : U32), U32.is_eq(x, 3))
          +y = csum(t, x)
          K{y, E{}}

def main() -> IO(Unit):
  IO.print(U32.show(csum(f(5n, 9, False{}), 1)))

#|4440
