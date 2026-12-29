# Short rests kept of long Strings that were shared when a loop stopped in
# them: each is copied, as it is at most 1/8 of what the loop has read, and
# holds no long block. A loop that keeps every rest copies none.

import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def cut(n: Nat, s: String) -> String:
  match n s:
    case 1n+p SCon{h, r}: cut(p, r)
    case _ r: r

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def all(ss: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case s <> r: all(r, hash(s, a))

# keeps the last k of n chars, read by one holder and then by another
def go(n: Nat, +k: Nat, ss: List<&2, String>, +a: U32) -> U32:
  match n:
    case 0n: all(ss, a)
    case 1n+p:
      +s : String = rep(3000n, (97 + a % 20 : U32), "é")
      +t : String = cut(Nat.sub(3001n, k), s)
      go(p, k, t <> cut(5n, t) <> ss, hash(s, a))

def rests(s: String, ss: List<&2, String>) -> List<&2, String>:
  match s:
    case SNil{}: ss
    case SCon{h, +r}: rests(r, r <> ss)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +n : Nat = U32.to_nat(k)
    IO.print(U32.show(go(30n, Nat.add(n, 0n), [], k)))
    IO.print(U32.show(go(30n, Nat.add(n, 1n), [], k)))
    IO.print(U32.show(go(30n, Nat.add(n, 10n), [], k)))
    IO.print(U32.show(go(30n, Nat.add(n, 333n), [], k)))
    IO.print(U32.show(go(30n, Nat.add(n, 334n), [], k)))
    IO.print(U32.show(go(30n, Nat.add(n, 900n), [], k)))
    +s : String = rep(1200n, (97 + k : U32), "é")
    IO.print(U32.show(all(rests(s, []), hash(s, 1))))

#|1915445121
#|3415828929
#|3624575467
#|1178947287
#|2045276907
#|417460331
#|2402673295
