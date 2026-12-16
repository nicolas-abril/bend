# A list built once and only walked through borrowed reads is frozen: its
# cells keep no count cell per field, the root alone is counted. Here the
# list is shared by two walks in a fork, and by a tree of chunks that two
# forks search; every node is dropped once at the end. A field sealed in one
# place and read plain in another, or a cell freed while a walk still reads
# it, prints a wrong sum (or 0 live words fail under BEND_POISON).
import Base

type CL is Data:
  CNil{}
  CCons{k: U32, v: U32, t: CL}

type QT is Data:
  QLeaf{es: CL}
  QNode{l: QT, r: QT, n: U32}

def cl(n: Nat, +j: U32, t: CL) -> CL:
  match n:
    case 0n:
      t
    case 1n+p:
      cl(p, U32.inc(j), CCons{j, U32.mul(j, 3), t})

def cs(+es: CL, +x: U32, +c: U32) -> U32:
  match es:
    case CNil{}:
      c
    case CCons{+k, +v, +t}:
      cs(t, x, U32.add(c, Bool.to_u32(Bool.and(U32.is_ge(x, k), U32.is_lt(x, v)))))

def cmax(+es: CL, +acc: U32) -> U32:
  match es:
    case CNil{}:
      acc
    case CCons{_, +v, +t}:
      cmax(t, U32.max(acc, v))

def tree(+d: Nat, +j: U32) -> QT:
  match d:
    case 0n:
      QLeaf{cl(20n, j, CNil{})}
    case 1n+p:
      +q = p
      +s = tree(q, j)
      QNode{s, QNode{s, tree(q, U32.add(j, 20)), j}, j}

@unsafe
def stab(+t: QT, +x: U32) -> U32:
  match t:
    case QLeaf{+es}:
      cs(es, x, 0)
    case QNode{+l, +r, _}:
      a b = stab(l, x) stab(r, x)
      U32.add(a, b)

@unsafe
def top(+t: QT) -> U32:
  match t:
    case QLeaf{+es}:
      cmax(es, 0)
    case QNode{+l, +r, _}:
      a b = top(l) top(r)
      U32.max(a, b)

@unsafe
def both(+es: CL, +x: U32) -> U32:
  a b = cs(es, x, 0) cmax(es, 0)
  U32.add(U32.mul(a, 1000), b)

@unsafe
def rounds(+n: Nat, +t: QT, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      rounds(p, t, U32.add(acc, U32.add(stab(t, U32.mul(U32.from_nat(n), 7)), top(t))))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(both(cl(1000n, 0, CNil{}), 500)))
    IO.print(U32.show(rounds(30n, tree(6n, 0), 0)))

#|336997
#|202611
