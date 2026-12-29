import Base

# What runs after tsum(t) in last has the code of app's copy for last's
# closure, and no word of its own on the stack. If the two were one segment,
# a fork in tsum would hand on a frame of one word too many.
type T is Data:
  L{v: U32}
  N{l: T, x: U32, r: T}

def mix(+a: U32, +b: U32) -> U32:
  U32.xor((a * 1664525 + b : U32), (b / 7 + 1013904223 : U32))

def tsum(t: T) -> U32:
  match t:
    case L{v}:
      v
    case N{l, x, r}:
      a b = tsum(l) tsum(r)
      mix(mix(a, x), b)

def app(f: U32 -> U32, +x: U32) -> U32:
  mix(f(x), x)

def tree(d: Nat, +x: U32, +c: Bool) -> T:
  match d:
    case 0n:
      N{L{x}, 1, L{(x * 3 : U32)}}
    case 1n+p:
      match c:
        case True{}:
          l = tree(p, x, False{})
          N{l, (x + 1 : U32), L{x}}
        case False{}:
          L{1}

def same(+d: Nat, +x: U32, +c: Bool) -> U32:
  match d:
    case 0n:
      match c:
        case True{}:
          t = tree(3n, (x + 3 : U32), False{})
          tsum(t)
        case False{}:
          1
    case 1n+(+p):
      x

def last(+d: Nat, +x: U32, +c: Bool, +e: Bool) -> U32:
  match d:
    case 0n:
      match e:
        case True{}:
          t = tree(1n, x, U32.is_eq(1, 1))
          +v = tsum(t)
          mix(v, v)
        case False{}:
          1
    case 1n+(+p):
      match c:
        case True{}:
          +w = app(+z => same(1n, z, False{}), x)
          w
        case False{}:
          +y = (x * 3 : U32)
          last(p, y, U32.is_eq(y, 0), U32.is_eq(1, 1))

def main() -> U32:
  last!(11n, 4, False{}, False{})

#|2783881517
