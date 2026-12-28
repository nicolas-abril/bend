# A datatype that enters itself only through a constructor no reached def
# builds (Box's BoxRec) is laid out as a plain record. Its values are read
# and replaced along a loop, shared (passed twice, kept in a list, both sides
# of a fork), matched with the dead arm still written, and kept beside a
# type whose recursive constructor is built (Chain), which stays a node.
import Base

type Box<-T: Data> is Data:
  Box{v: T}
  BoxRec{b: Box<T>}

def Box.get(-T: Data, b: Box<T>) -> T:
  match b:
    case Box{v}:
      v
    case BoxRec{c}:
      Box.get(T, c)

type P is Data:
  P{a: U32, b: U32, c: U32}

type Chain is Data:
  Link{x: U32, next: Chain}
  End{}

type St is Data:
  St{n: U32, p: Box<P>, q: Box<P>, ch: Chain}

def chain_sum(c: Chain) -> U32:
  match c:
    case Link{x, next}:
      (x + chain_sum(next) : U32)
    case End{}:
      0

def P.mix(+p: P) -> U32:
  P{+a, +b, +c} = p
  (a * 3 + b + c * 5 : U32)

def St.p(+s: St) -> P:
  St{+n, +p, +q, +ch} = s
  Box.get(P, p)

def St.set_p(s: St, v: P) -> St:
  St{n, p, q, ch} = s
  St{n, Box{v}, q, ch}

def P.next(p: P) -> P:
  P{+a, +b, +c} = p
  P{(a + 1 : U32), (b * 3 + a : U32), (c + 2 : U32)}

def St.bump(+s: St) -> St:
  +p : P = St.p(s)
  St.set_p(s, P.next(p))

def St.rest(+s: St) -> U32:
  St{+n, +p, +q, +ch} = s
  (n + P.mix(Box.get(P, q)) + chain_sum(ch) : U32)

def St.swap(s: St) -> St:
  St{+n, p, q, ch} = s
  St{(n + 1 : U32), q, p, Link{n, ch}}

def ls_sum(xs: List<P>) -> U32:
  match xs:
    case []:
      0
    case x <> rest:
      (P.mix(x) + ls_sum(rest) : U32)

def go(+k: Nat, +s: St, +acc: U32) -> U32:
  match k:
    case 0n:
      (acc + P.mix(St.p(s)) + St.rest(s) : U32)
    case 1n+r:
      +t : St = St.bump(s)
      +u : St = Bool.pick(St, U32.is_lt(U32.and(acc, 3), 2), St.swap(t), t)
      kept : List<P> = [St.p(s), St.p(u), St.p(t)]
      go(r, u, (acc * 7 + ls_sum(kept) : U32))

def fan(+d: Nat, +s: St) -> U32:
  match d:
    case 0n:
      go(6n, s, 1)
    case 1n+e:
      a b = fan(e, St.bump(s)) fan(e, St.swap(s))
      (a * 5 + b : U32)

def main() -> U32:
  +s : St = St{0, Box{P{1, 2, 4}}, Box{P{7, 1, 3}}, End{}}
  (fan(2n, s) + go(9n, s, 0) : U32)

#|900089725
