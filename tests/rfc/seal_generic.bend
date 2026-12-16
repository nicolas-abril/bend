# seal at first share, facts by field only: a generic def keeps its
# argument (so the instance passed to it is shared), a pair type is used
# both shared (through the generic keep) and unshared (Map.set's result
# tuples), and generic code takes values out of the shared container. The
# list type is shared by name; its Sigma elements are not, unless a list
# of them is (no fact by binding or by construction).
import Base

def dup(-A: Data, +x: A) -> A & A:
  (x, x)

def firsts(-A: Data, -B: Data, xs: List<&2, Sigma<&2, &2, A, _ => B>>) -> List<&2, A>:
  match xs:
    case Nil{}:
      []
    case Con{(a, b), t}:
      a <> firsts(A, B, t)

def len(-A: Data, xs: List<&2, A>, +n: U32) -> U32:
  match xs:
    case Nil{}:
      n
    case Con{x, t}:
      len(A, t, (n + 1 : U32))

def ms(n: Nat, +i: U32, m: Map<&2, U32>) -> Map<&2, U32>:
  match n:
    case 0n:
      m
    case 1n+p:
      ms(p, (i * 13 : U32), Map.set(&2, U32, m, U32.show((i % 50 : U32)), i))

def sumv(xs: List<&2, Sigma<&2, &2, String, _ => U32>>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{(k, v), t}:
      sumv(t, (a + v : U32))

def go1(r: List<&2, Sigma<&2, &2, String, _ => U32>> & List<&2, Sigma<&2, &2, String, _ => U32>>) -> U32:
  (p, q) = r
  sumv(q, len(String, firsts(String, U32, p), 0))

def go2(r: Map<&2, U32> & Map<&2, U32>) -> U32:
  (u, w) = r
  sumv(Map.to_list(&2, U32, Map.set(&2, U32, u, "x", 1)), sumv(Map.to_list(&2, U32, w), 0))

def main.out() -> U32:
  U32.add(go1(dup(List<&2, Sigma<&2, &2, String, _ => U32>>, Map.to_list(&2, U32, ms(200n, 3, Map.new(&2, U32))))), go2(dup(Map<&2, U32>, ms(50n, 7, Map.new(&2, U32)))))

def main() -> IO(Unit):
  IO.print(U32.show(main.out()))

#|2466615229
