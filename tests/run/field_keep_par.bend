# Nodes rebuilt in their own cells around forks: upd forks on both kids
# and rebuilds the node after the join (its key word passes through); its
# ! twin runs the same on the device. down walks one path in place, each
# node kept but for its value, while every other node stays as it was.
import Base

type T is Data:
  Tip{}
  Bin{l: T, k: U32, v: U32, r: T}

def make(+d: Nat, +i: U32) -> T:
  match d:
    case 0n:
      Tip{}
    case 1n+p:
      l r = make(p, U32.mul(i, 2)) make(p, U32.add(U32.mul(i, 2), 1))
      Bin{l, i, U32.mul(i, 3), r}

def upd(t: T) -> T:
  match t:
    case Tip{}:
      Tip{}
    case Bin{l, +k, v, r}:
      a b = upd(l) upd(r)
      Bin{a, k, U32.add(v, k), b}

def updg(t: T) -> T:
  match t:
    case Tip{}:
      Tip{}
    case Bin{l, +k, v, r}:
      a b = updg!(l) updg!(r)
      Bin{a, k, U32.add(v, U32.mul(k, 2)), b}

def bit0(+s: U32) -> Bool:
  U32.is_eq(U32.and(s, 1), 0)

def down(t: T, +s: U32, even: Bool) -> T:
  match t:
    case Tip{}:
      Tip{}
    case Bin{l, k, v, r}:
      match even:
        case True{}:
          Bin{down(l, U32.shr(s), bit0(U32.shr(s))), k, U32.add(v, 1000), r}
        case False{}:
          Bin{l, k, U32.add(v, 1000), down(r, U32.shr(s), bit0(U32.shr(s)))}

def tot(t: T) -> U32:
  match t:
    case Tip{}:
      0
    case Bin{l, k, v, r}:
      a b = tot(l) tot(r)
      U32.add(U32.mul(U32.add(a, U32.mul(k, 5)), 7), U32.add(v, U32.mul(b, 3)))

def downs(n: Nat, t: T, +s: U32) -> T:
  match n:
    case 0n:
      t
    case 1n+p:
      downs(p, down(t, s, bit0(s)), U32.add(U32.mul(s, 1103515245), 12345))

def main() -> IO(Unit):
  t = downs(300n, updg!(upd(upd(make(14n, 1)))), 7)
  IO.print(U32.show(tot(t)))

#|1499049612
