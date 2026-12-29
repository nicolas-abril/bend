# Two holders of one String on two threads: the first copies what is left of
# it and lets go, and the second, alone by then, puts chars in front in place.
# Its writes must come after the first's reads, which are of the same words:
# seeing a count of 1 is not enough. Only ThreadSanitizer sees the race: the
# answer is right without the order too, so this passing is no gate of it.
import Base

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def hash(s: String, +h: U32) -> U32:
  match s:
    case SNil{}: h
    case SCon{Chr{c}, t}: hash(t, (h * 31 + c : U32))

def work(n: Nat, +x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: work(p, (x * 1664525 + 1013904223 : U32))

# as it comes: a counted owner
def front(+w: U32, s: String) -> U32:
  hash(SCon{'€', SCon{Chr{(97 + w % 26 : U32)}, s}}, w)

# after a head was taken from it: a slice, or an owner whose block is sliced
def after(n: Nat, +w: U32, s: String) -> U32:
  match s:
    case SNil{}: w
    case SCon{Chr{c}, t}: front((work(n, w) + c : U32), t)

def pair(+k: U32, +s: String) -> U32:
  a b = front(work(10n, k), s) front(work(40000n, k), s)
  c d = after(400n, work(10n, k), s) after(40000n, work(4000n, k), s)
  (a * 3 + b * 5 + c * 7 + d : U32)

def all(n: Nat, +k: U32, +h: U32) -> U32:
  match n:
    case 0n: h
    case 1n+p:
      all(p, (k + 1 : U32),
        (h * 31 + pair(k, rep(20n, (97 + k % 26 : U32), "é")) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(all(40n, k, 7)))

#|769290515
