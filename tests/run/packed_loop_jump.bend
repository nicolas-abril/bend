# a def that walks a String by cursor goes on in another def from inside the
# walk: on the GPU a jump leaves the segment's switch with a break, which in
# the walk's own loop ends that loop alone (PK_OUT leaves the switch too).
# Each def keeps a frame a turn, so none is a native loop.
import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, (97 + (c * 3 + 1) % 5 : U32), SCon{Chr{c}, acc})

def over(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{+c}, r}: U32.xor((over(r, (a * 7 + c : U32)) * 17 : U32), c)

# jumps at its count's end, at the String's, and past a 'c'
def down(n: Nat, s: String, +a: U32) -> U32:
  match n s:
    case 0n s0: over(s0, a)
    case 1n+p SNil{}: over("ab", a)
    case 1n+p SCon{'c', r}: over(r, (a + 5 : U32))
    case 1n+p SCon{Chr{+c}, r}: U32.xor((down(p, r, (a + c : U32)) * 31 : U32), c)

# the same with a String lent, read again after
def lent(n: Nat, +s: String, +a: U32) -> U32:
  match n s:
    case 0n +s0: (over(s0, a) + down(3n, s0, a) : U32)
    case 1n+p SNil{}: down(p, "acb", a)
    case 1n+p SCon{Chr{+c}, +r}: U32.xor((lent(p, r, (a + c : U32)) * 13 : U32), c)

def par(+d: Nat, +i: U32, +s: String, +t: String) -> U32:
  match d:
    case 0n: (down(U32.to_nat((i % 9 : U32)), s, i) + 3 * lent(U32.to_nat((i % 7 : U32)), t, i) : U32)
    case 1n+p:
      a b = par(p, (i * 2 : U32), s, t) par(p, (i * 2 + 1 : U32), t, s)
      (a * 31 + b : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +s : String = rep(40n, (97 + k : U32), "é€")
    +t : String = rep(6n, 98, "")
    IO.print(U32.show(par!(8n, 3, s, t)))
    IO.print(U32.show(par!(8n, 4, t, "abdabdab")))
    IO.print(U32.show(par!(6n, 5, "", s)))

#|4206713796
#|1830298364
#|3643355055
