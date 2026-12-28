import Base

type T is Data:
  L{k: U32}
  N{l: T, x: U32, r: T}

def sum(t: T) -> U32:
  match t:
    case L{k}: k
    case N{l, x, r}: (sum(l) + x + sum(r) : U32)

def total(s: List<&2, T>) -> U32:
  match s:
    case Nil{}: 0
    case Con{t, r}: (sum(t) * 3 + total(r) : U32)

def bump(n: Nat, t: T, +by: U32) -> T:
  match n t:
    case 0n t0: t0
    case 1n+m L{k}: L{(k + by : U32)}
    case 1n+(+m) N{l, x, r}: N{bump(m, l, by), (x + by : U32), bump(m, r, by)}

def inc(a: U32) -> U32:
  (a + 1 : U32)

# a let of a call and an unused value, then a node with the call's result and
# another call: that call runs in a statement of its own, so the node is not
# built around the first call's hole
def field(n: Nat, +a: U32) -> List<&2, T>:
  match n:
    case 0n: Nil{}
    case 1n+m:
      r b = field(m, (a * 3 + 1 : U32)) a
      Con{bump(3n, N{L{a}, a, L{2}}, a), r}

# the same where a call passes the first one's result through
def over(t: T, r: List<&2, T>, +a: U32) -> List<&2, T>:
  match t:
    case L{k}: Con{L{(k + a : U32)}, r}
    case N{l, x, q}: Con{l, Con{L{x}, Con{q, r}}}

def arg(n: Nat, +a: U32) -> List<&2, T>:
  match n:
    case 0n: Nil{}
    case 1n+m:
      r b = arg(m, (a * 3 + 1 : U32)) a
      over(bump(3n, N{L{a}, a, L{2}}, a), r, a)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(total(field(9n, k))))
    IO.print(U32.show(total(arg(9n, k))))

#|221409
#|221409
