# a def that walks a String by cursor and is no tail call returns, or goes on
# in another def, from inside the walk: on the GPU that leaves the loop's
# switch with a break, which in a loop of its own would end that loop alone,
# and the match after it would return once more, through a frame not there.
import Base

def hs(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hs(r, (a * 31 + c + 7 : U32))

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, (97 + (c * 3 + 1) % 5 : U32), SCon{Chr{c}, acc})

# returns inside the walk of a String it owns
def dbl(n: Nat, s: String) -> String:
  match n s:
    case 0n s0: "."
    case 1n+p SNil{}: "!"
    case 1n+p SCon{Chr{+c}, r}: SCon{Chr{c}, SCon{Chr{(c + 1 : U32)}, dbl(p, r)}}

# goes on in another def from inside the walk
def rest(n: Nat, s: String) -> String:
  match n s:
    case 0n s0: s0
    case 1n+p SNil{}: "?"
    case 1n+p SCon{Chr{+c}, r}: SCon{Chr{(c + 3 : U32)}, rest(p, r)}

def upto(n: Nat, s: String) -> String:
  match n s:
    case 0n s0: rest(2n, s0)
    case 1n+p SNil{}: rest(1n, "ab")
    case 1n+p SCon{'c', r}: rest(p, r)
    case 1n+p SCon{h, r}: SCon{h, upto(p, r)}

# two Strings at once, one of them read again after
def zip(n: Nat, s: String, +t: String) -> String:
  match n s t:
    case 0n s0 +t0: t0
    case 1n+p SCon{Chr{+a}, r} SCon{Chr{+b}, +q}: SCon{Chr{(a + b % 7 : U32)}, zip(p, r, q)}
    case 1n+p s0 +t0: s0

def leaf(+i: U32, +s: String, +t: String) -> U32:
  +n = U32.to_nat((i % 9 : U32))
  +a = hs(String.take(s, n), 1)
  +b = hs(dbl(n, t), 1)
  +c = hs(upto(n, s), 1)
  +d = hs(zip(n, s, t), 1)
  (a + 3 * b + 5 * c + 7 * d : U32)

def par(+d: Nat, +i: U32, +s: String, +t: String) -> U32:
  match d:
    case 0n: leaf(i, s, t)
    case 1n+p:
      a b = par(p, (i * 2 : U32), s, t) par(p, (i * 2 + 1 : U32), t, s)
      (a * 31 + b : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +s : String = rep(40n, 97, "é")
    +t : String = rep(6n, 98, "")
    IO.print(U32.show(par!(8n, 3, s, t)))
    IO.print(U32.show(par!(8n, 4, t, "abcabcab")))
    IO.print(U32.show(par!(6n, 5, "", s)))

#|3644782685
#|2704981210
#|1593955355
