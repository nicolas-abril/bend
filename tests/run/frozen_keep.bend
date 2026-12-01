# A frozen list's cells hold their fields uncounted, so a read that keeps a
# field must thaw the type: rest answers the tail of a list it only borrows
# (a kept lent word), at answers a borrowed part (a def whose result is its
# parameter's), and both lists are dropped before the parts are read. Had
# the cells stayed frozen, the parts would point into freed cells.
import Base

type CL is Data:
  CNil{}
  CCons{k: U32, t: CL}

type DL is Data:
  DNil{}
  DCons{k: U32, t: DL}

def cl(n: Nat, +j: U32, t: CL) -> CL:
  match n:
    case 0n:
      t
    case 1n+p:
      cl(p, U32.inc(j), CCons{j, t})

def dl(n: Nat, +j: U32, t: DL) -> DL:
  match n:
    case 0n:
      t
    case 1n+p:
      dl(p, U32.inc(j), DCons{j, t})

def sum(+xs: CL, +acc: U32) -> U32:
  match xs:
    case CNil{}:
      acc
    case CCons{+k, +t}:
      sum(t, U32.add(acc, k))

def dsum(+xs: DL, +acc: U32) -> U32:
  match xs:
    case DNil{}:
      acc
    case DCons{+k, +t}:
      dsum(t, U32.add(acc, k))

@unsafe
def rest(+xs: CL) -> CL:
  match xs:
    case CNil{}:
      CNil{}
    case CCons{_, +t}:
      t

def at(xs: DL) -> DL:
  match xs:
    case DNil{}:
      DNil{}
    case DCons{_, t}:
      t

def gone(xs: CL) -> U32:
  0

def dgone(xs: DL) -> U32:
  0

def pair(+xs: CL) -> CL & CL:
  (xs, xs)

def dpair(+xs: DL) -> DL & DL:
  (xs, xs)

def keep1(p: CL & CL) -> U32:
  (+a, b) = p
  +r = rest(a)
  +z = gone(a)
  +y = gone(b)
  U32.add(sum(r, z), y)

def keep2(p: DL & DL) -> U32:
  (+a, b) = p
  +r = at(a)
  +y = dgone(b)
  U32.add(dsum(r, 0), y)

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(keep1(pair(cl(1000n, 1, CNil{})))))
    IO.print(U32.show(keep2(dpair(dl(1000n, 1, DNil{})))))

#|499500
#|499500
