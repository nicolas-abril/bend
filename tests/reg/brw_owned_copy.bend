# borrow witness: one walker, lent at one site and let go at another. walk
# reads its list and passes the tail back to itself (fact walk); lend still
# reads xs after its call, so walk borrows. sum_rows lets each row go at
# its call: it calls walk~o0 through sum~o1, owned copies that free each
# cell as they read it, instead of sinking the row after a borrowed walk
# (a second pass). twice hands sum_rows one list twice: the copies take
# shared cells. A copy that frees a cell still lent or shared sums a cell
# the free list overwrote (a wrong sum) or faults on a poisoned heap_free.
# seek returns where it took its list apart (fact stop): its sites keep
# the borrowed def and sink the list after.
import Base

def build(n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+k:
      i <> build(k, (i + 1 : U32))

def rows(n: Nat, +w: Nat, +i: U32) -> List<&2, List<&2, U32>>:
  match n:
    case 0n:
      []
    case 1n+k:
      build(w, i) <> rows(k, w, (i + 1 : U32))

def walk(xs: List<&2, U32>, +acc: U32) -> U32:
  match xs:
    case []:
      acc
    case x <> rest:
      walk(rest, (acc + x : U32))

def sum(+acc: U32, xs: List<&2, U32>) -> U32:
  walk(xs, acc)

def sum_rows(xss: List<&2, List<&2, U32>>, +acc: U32) -> U32:
  match xss:
    case []:
      acc
    case xs <> rest:
      sum_rows(rest, (sum(acc, xs) + 1 : U32))

def lend(+xs: List<&2, U32>) -> U32:
  (sum(0, xs) + walk(xs, 1) : U32)

def twice(+xs: List<&2, U32>) -> U32:
  sum_rows([xs, xs], lend(xs))

def seek(xs: List<&2, U32>, +v: U32, +i: U32, hit: Bool) -> U32:
  match xs hit:
    case _ True{}:
      i
    case [] False{}:
      i
    case x <> rest False{}:
      seek(rest, v, (i + 1 : U32), U32.is_eq(x, v))

def peek(+xs: List<&2, U32>) -> U32:
  (seek(xs, 9, 0, False{}) + seek(xs, 4, 0, False{}) : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +n : Nat = List.length(&1, String, args)
    Unit <- IO.print(U32.show(sum_rows(rows(300n, Nat.add(20n, n), 0), 0)))
    Unit <- IO.print(U32.show(lend(build(Nat.add(50n, n), 7))))
    Unit <- IO.print(U32.show(twice(build(Nat.add(30n, n), 3))))
    IO.print(U32.show((seek(build(Nat.add(40n, n), 0), 7, 0, False{}) + peek(build(Nat.add(20n, n), 0)) : U32)))

#|1005150
#|3265
#|2235
#|23
