# borrow witness: a walker's own copy (k~oi) owns the cells nobody else holds
# and reads the rest. sum borrows its list, as twice still reads it after the
# call; go lets its list go there, so it calls sum~o0, which frees the cells
# it reads and, at a cell that others hold, leaves the rest to a borrowed walk
# and drops its own hold when that returns. The list has 300,000 cells, so a
# frame for each would run out of stack. text's String is packed: one free
# drops all of it, so it gets no such copy, whose cursor would move a char at
# a time to save nothing.
import Base

def mk(n: Nat, +k: U32, acc: List<&2, U32>) -> List<&2, U32>:
  match n:
    case 0n: acc
    case 1n+p: mk(p, (k * 5 + 3 : U32), Con{k, acc})

def sum(xs: List<&2, U32>, acc: U32) -> U32:
  match xs:
    case Nil{}: acc
    case Con{x, r}: sum(r, (acc * 3 + x : U32))

def go(l: List<&2, U32>, +a: U32) -> U32:
  (sum(l, a) + 1 : U32)

def twice(+l: List<&2, U32>, +a: U32) -> U32:
  (sum(l, a) + sum(l, 5) : U32)

def tail(l: List<&2, U32>, +a: U32) -> U32:
  match l:
    case Nil{}: a
    case Con{x, r}: go(r, x)

# the first cell is shared at go, all below it are not
def head(+l: List<&2, U32>, +a: U32) -> U32:
  (go(l, a) + tail(l, a) : U32)

def text(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: text(r, (a * 31 + c : U32))

def texts(+s: String, t: String, +a: U32) -> U32:
  (text(s, a) + text(s, 7) + text(t, a) : U32)

# all shared from the first cell, own for two cells, and all own
def many(n: Nat, +l: List<&2, U32>, +s: String, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p:
      many(p, l, s, (go(l, a) + go(Con{a, Con{2, l}}, a) + twice(l, a)
        + head(mk(20n, a, Nil{}), a) + go(mk(20n, a, Nil{}), a)
        + texts(s, SCon{'x', s}, a) : U32))

# each turn's go must drop its hold of l, as a node may have 2^24-1 of them
def often(n: Nat, +l: List<&2, U32>, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p: often(p, l, go(Con{a, l}, a))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : Nat = List.length(&1, String, args)
    +l : List<&2, U32> = mk(Nat.add(300000n, k), 1, Nil{})
    +s : String = String.append(U32.show(U32.from_nat(k)), "abcabcabc")
    IO.print(U32.show(many(Nat.add(5n, k), l, s, 1)))
    +m : List<&2, U32> = mk(Nat.add(2n, k), 1, Nil{})
    IO.print(U32.show(often(Nat.add(17000000n, k), m, 1)))
    IO.print(U32.show(sum(m, 1)))

#c+ Term spin_sum_o0(
#c- Term spin_text_o0(
#|2100342302
#|1164056553
#|439
