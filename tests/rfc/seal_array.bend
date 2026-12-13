# seal at first share, arrays: a shared array's cells are sealed with it,
# and a value written into a shared array is sealed as it goes in, so two
# readers never seal one cell (blk_keep fails stop on a raw cell of a
# shared array). (a) a record holding an array of lists, all built
# unsealed, forked in a one-cell array and read by both sides of a fork;
# (b) an array forked into two handles, a new list set through one and
# read through both; (c) an array of such records, forked and read by both
# sides of a fork: the walk descends array, record, array, list; (d)
# two-word elements.
import Base

type R is Type:
  R{a: Array<List<&2, U32>>, n: U32}

type E is Data:
  E{k: U32, xs: List<&2, U32>}

def row(+n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+p:
      i <> row(p, (i + 1 : U32))

def lsum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{x, t}:
      lsum(t, (a * 3 + x : U32))

def fill(+n: Nat, a: Array<List<&2, U32>>) -> Array<List<&2, U32>>:
  match n:
    case 0n:
      a
    case 1n+p:
      fill(p, Array.set(List<&2, U32>, a, U32.from_nat(p), row(5n, (U32.from_nat(p) * 10 : U32))))

# cells n down to 0, each read (kept) out of the array
def asum(+n: Nat, g: Array<List<&2, U32>> & List<&2, U32>, +acc: U32) -> U32:
  match n:
    case 0n:
      (b, xs) = g
      lsum(xs, acc)
    case 1n+p:
      (b, xs) = g
      asum(p, Array.get(List<&2, U32>, b, U32.from_nat(p)), lsum(xs, (acc * 7 : U32)))

def all(a: Array<List<&2, U32>>, +acc: U32) -> U32:
  asum(7n, Array.get(List<&2, U32>, a, 7), acc)

def rsum(r: R) -> U32:
  match r:
    case R{a, n}:
      all(a, n)

def rd(a: Array<R>) -> U32:
  match a:
    case ALeaf{r}:
      rsum(r)
    case ANode{l, r}:
      (rd(l) + rd(r) : U32)

def two(h: Array<R> & Array<R>) -> U32:
  (p, q) = h
  x y = rd(p) rd(q)
  (x + y : U32)

def scen_a() -> U32:
  two(Array.fork(R, ALeaf{R{fill(8n, Array.new(List<&2, U32>, 3n, [])), 7}}))

def scen_b.go(h: Array<List<&2, U32>> & Array<List<&2, U32>>) -> U32:
  (p, q) = h
  p2 = Array.set(List<&2, U32>, p, 2, row(4n, 100))
  y = all(q, 1)
  (all(p2, 0) + y : U32)

def scen_b() -> U32:
  scen_b.go(Array.fork(List<&2, U32>, fill(8n, Array.new(List<&2, U32>, 3n, []))))

def rr(+i: U32) -> R:
  R{fill(8n, Array.new(List<&2, U32>, 3n, row(2n, i))), i}

def scen_c() -> U32:
  two(Array.fork(R, Array.set(R, ANode{ANode{ALeaf{rr(0)}, ALeaf{rr(1)}}, ANode{ALeaf{rr(2)}, ALeaf{rr(3)}}}, 2, rr(9))))

def efill(+n: Nat, a: Array<E>) -> Array<E>:
  match n:
    case 0n:
      a
    case 1n+p:
      efill(p, Array.set(E, a, U32.from_nat(p), E{U32.from_nat(p), row(3n, U32.from_nat(p))}))

def esum.el(e: E, +acc: U32) -> U32:
  match e:
    case E{k, xs}:
      lsum(xs, (acc + k : U32))

def esum(+n: Nat, g: Array<E> & E, +acc: U32) -> U32:
  match n:
    case 0n:
      (b, e) = g
      esum.el(e, acc)
    case 1n+p:
      (b, e) = g
      esum(p, Array.get(E, b, U32.from_nat(p)), esum.el(e, (acc * 5 : U32)))

def scen_d.go(h: Array<E> & Array<E>) -> U32:
  (p, q) = h
  x y = esum(7n, Array.get(E, p, 7), 0) esum(7n, Array.get(E, q, 7), 1)
  (x + y : U32)

def scen_d() -> U32:
  scen_d.go(Array.fork(E, efill(8n, Array.new(E, 3n, E{0, []}))))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(scen_a()))
    Unit <- IO.print(U32.show(scen_b()))
    Unit <- IO.print(U32.show(scen_c()))
    IO.print(U32.show(scen_d()))

#|3302069114
#|1453945181
#|3659817654
#|561671317
