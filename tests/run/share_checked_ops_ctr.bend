# share: an arm whose shared checked operation is bound above a constructor
# that only the arm's type names (a List cons around a recursive call, a
# pair, a user type): the bound arm keeps its type, so the constructor
# still finds its datatype. Big numbers in 16-bit limbs (lmul, a carry
# shared between a limb and the next call), targets k * n / 10 (tgt), a
# pair of a shared sum and its square (pair) and a user node (node).

import Base

type Node is Data:
  Leaf{}
  Node{v: Nat, w: Nat, next: Node}

def lmul(xs: List<Nat>, +c: Nat, +carry: Nat) -> List<Nat>:
  match xs:
    case Nil{}:
      [(carry % 65536n : Nat), (carry / 65536n : Nat)]
    case +x <> t:
      (Nat.add(Nat.mul(x, c), carry) % 65536n : Nat)
        <> lmul(t, c, (Nat.add(Nat.mul(x, c), carry) / 65536n : Nat))

def tgt(m: Nat, +k: Nat, +n: Nat) -> List<Nat>:
  match m:
    case 0n:
      Nil{}
    case 1n+p:
      Nat.div(Nat.mul(k, n), 10n) <> tgt(p, Nat.add(k, Nat.div(Nat.mul(k, n), 10n)), n)

def pair(+a: Nat, +b: Nat) -> Nat & Nat:
  (Nat.mul(Nat.add(a, b), 3n), Nat.add(Nat.mul(Nat.add(a, b), 3n), 1n))

def node(m: Nat, +x: Nat) -> Node:
  match m:
    case 0n:
      Leaf{}
    case 1n+p:
      Node{Nat.mul(Nat.add(x, 7n), 5n), Nat.div(Nat.mul(Nat.add(x, 7n), 5n), 3n),
        node(p, Nat.add(x, 1n))}

def nsum(xs: Node, acc: Nat) -> Nat:
  match xs:
    case Leaf{}:
      acc
    case Node{v, w, t}:
      nsum(t, Nat.add(Nat.add(acc, v), w))

def pshow(p: Nat & Nat) -> String:
  (a, b) = p
  Nat.show(a) ++ " " ++ Nat.show(b)

def show(xs: List<Nat>) -> String:
  match xs:
    case Nil{}:
      ""
    case x <> t:
      Nat.show(x) ++ "," ++ show(t)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : Nat = List.length(&1, String, args)
    IO.print(show(lmul([65535n, 40000n, Nat.add(k, 9n)], 1000000n, 0n)))
    IO.print(show(tgt(6n, Nat.add(k, 1n), 37n)))
    IO.print(pshow(pair(Nat.add(k, 4n), 5n)))
    IO.print(Nat.show(nsum(node(5n, k), 0n)))

#|48576,53808,59070,161,0,
#|7,33,155,728,3422,16083,
#|30 31
#|332
