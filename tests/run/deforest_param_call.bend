# A consumer that matches a second list after the fused one: where that
# second list is no constructor the fused arm calls the consumer on the
# producer's constructor, which needs its type (a List has parameters).

import Base

def bump(xs: List<&2, U32>) -> List<&2, U32>:
  match xs:
    case Nil{}:
      Nil{}
    case x <> rest:
      U32.add(x, 1) <> bump(rest)

def zip(xs: List<&2, U32>, ys: List<&2, U32>, +tail: List<&2, U32>) -> List<&2, U32>:
  match xs:
    case Nil{}:
      tail
    case x <> xr:
      match ys:
        case Nil{}:
          tail
        case y <> yr:
          U32.mul(x, y) <> zip(xr, yr, tail)

def total(xs: List<&2, U32>) -> U32:
  match xs:
    case Nil{}:
      0
    case x <> rest:
      U32.add(x, total(rest))

def main() -> U32:
  total(zip(bump([1, 2, 3]), [4, 5, 6], [100]))

#|147
