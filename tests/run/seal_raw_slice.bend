# run (seal_raw_slice): a String shared, then walked past its head, gives a
# slice of its own (raw: held once); a node over that slice, shared, seals it.
# The seal took the slice for an owner and made a slice of the slice, whose
# block was the first slice's cell: a read of it ran through heap words (tar
# wrote a 207 MB archive). A raw slice is sealed as it is.
import Base

def build(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n:
      acc
    case 1n+p:
      build(p, (c + 1 : U32), SCon{Chr{c}, acc})

def drop(n: Nat, s: String) -> String:
  match n, s:
    case 0n, rest:
      rest
    case 1n+p, SNil{}:
      SNil{}
    case 1n+p, SCon{h, t}:
      drop(p, t)

def codes(s: String, +acc: U32) -> U32:
  match s:
    case SNil{}:
      acc
    case SCon{Chr{c}, t}:
      codes(t, (acc * 31 + c : U32))

def size(s: String, +acc: U32) -> U32:
  match s:
    case SNil{}:
      acc
    case SCon{Chr{c}, t}:
      size(t, (acc + 1 : U32))

def both(p: String & String) -> U32:
  (a, b) = p
  (codes(a, 0) + size(b, 0) : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +h : String = build(Nat.add(U32.to_nat(k), 40n), 48, "")
    +n : String = SCon{Chr{66}, drop(5n, h)}
    IO.print(U32.show(both((n, n))))
    IO.print(U32.show(codes(h, 0)))
    IO.print(n)

#|3134424597
#|3852278212
#|BSRQPONMLKJIHGFEDCBA@?>=<;:9876543210
