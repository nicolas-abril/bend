# A flat call among a call's arguments, or a constructor's fields, is cut
# ahead of its statement, so a value it only reads is still theirs: lent to it,
# not copied for it. Each case reads a string with a loop (same, len) while a
# sibling takes the same string into a node: a chain of keys bumped and
# found (k2 read by same, then moved into CCons), a pair of a key and its
# length, a sum of two lengths of one key, and a key read by a call in the
# middle of three fields. The keys are built at run time (IO.now) and every
# chain is walked and dropped, so a node freed early or copied twice shows.
# A flat call in a partial application is not cut: boom(k, 3n) would stop the
# program, and the function that holds it is never applied.
import Base

type Chain is Data:
  CNil{}
  CCons{key: String, n: U32, t: Chain}

type KL is Data:
  KL{key: String, n: U32}

type Tri is Data:
  Tri{a: String, n: U32, b: String}

@unsafe
def same(a: String, b: String) -> Bool:
  match a b:
    case SNil{} SNil{}:
      True{}
    case SNil{} SCon{h, t}:
      False{}
    case SCon{h, t} SNil{}:
      False{}
    case SCon{h1, t1} SCon{h2, t2}:
      same.go(t1, t2, Char.is_eq(h1, h2))

@unsafe
def same.go(a: String, b: String, eq: Bool) -> Bool:
  match eq:
    case False{}:
      False{}
    case True{}:
      same(a, b)

def len(s: String, +n: U32) -> U32:
  match s:
    case SNil{}:
      n
    case SCon{h, t}:
      len(t, U32.inc(n))

def bump(c: Chain, eq: Bool, +key: String) -> Chain:
  match c eq:
    case CNil{} _:
      CCons{key, 1, CNil{}}
    case CCons{k, n, t} True{}:
      CCons{k, U32.inc(n), t}
    case CCons{k, n, CNil{}} False{}:
      CCons{k, n, CCons{key, 1, CNil{}}}
    case CCons{k, n, CCons{+k2, n2, t2}} False{}:
      CCons{k, n, bump(CCons{k2, n2, t2}, same(k2, key), key)}

def bump.start(c: Chain, +key: String) -> Chain:
  match c:
    case CNil{}:
      CCons{key, 1, CNil{}}
    case CCons{+k, n, t}:
      bump(CCons{k, n, t}, same(k, key), key)

def find(c: Chain, eq: Bool, +key: String) -> U32:
  match c eq:
    case CNil{} _:
      0
    case CCons{k, n, t} True{}:
      n
    case CCons{k, n, CNil{}} False{}:
      0
    case CCons{k, n, CCons{+k2, n2, t2}} False{}:
      find(CCons{k2, n2, t2}, same(k2, key), key)

def find.start(+key: String, c: Chain) -> U32:
  match c:
    case CNil{}:
      0
    case CCons{+k, n, t}:
      find(CCons{k, n, t}, same(k, key), key)

def total(c: Chain, +acc: U32) -> U32:
  match c:
    case CNil{}:
      acc
    case CCons{k, n, t}:
      total(t, U32.add(acc, U32.mul(n, len(k, 0))))

# the key for i: "k" then the digits of i mod m
def key(+i: U32, +m: U32) -> String:
  "k" ++ U32.show(U32.mod(i, m))

def fill(k: Nat, +i: U32, +m: U32, c: Chain) -> Chain:
  match k:
    case 0n:
      c
    case 1n+p:
      fill(p, U32.inc(i), m, bump.start(c, key(i, m)))

def kl(+s: String) -> KL:
  KL{s, len(s, 0)}

def kl.sum(x: KL) -> U32:
  match x:
    case KL{k, n}:
      U32.add(len(k, 0), n)

def tri(+s: String) -> Tri:
  Tri{s, len(s, 0), s}

def tri.sum(x: Tri) -> U32:
  match x:
    case Tri{a, n, b}:
      U32.add(U32.add(len(a, 0), n), len(b, 0))

def two(+s: String) -> U32:
  U32.add(len(s, 0), len(s, 0))

def boom(+n: Nat, acc: Nat) -> Nat:
  match n:
    case 0n:
      acc
    case 1n+p:
      boom(p, Nat.mul(Nat.mul(acc, 65536n), Nat.mul(65536n, 65536n)))

def tri.nat(+n: Nat, acc: Nat) -> Nat:
  match n:
    case 0n:
      acc
    case 1n+p:
      tri.nat(p, Nat.add(acc, n))

def add3(a: Nat, b: Nat, c: Nat) -> Nat:
  Nat.add(a, Nat.add(b, c))

def use(f: Nat -> Nat, +on: Bool, x: Nat) -> Nat:
  match on:
    case True{}:
      f(x)
    case False{}:
      x

def main() -> IO(Unit):
  do IO<Unit>:
    t : Nat <- IO.now()
    +o : Nat = Nat.mod(t, 1n)
    +z : U32 = U32.from_nat(o)
    +m : U32 = U32.add(37, z)
    +c : Chain = fill(3000n, z, m, CNil{})
    IO.print(U32.show(total(c, 0)))
    IO.print(U32.show(find.start(key(5, m), c)))
    IO.print(U32.show(find.start(key(36, m), c)))
    IO.print(U32.show(find.start("x1", c)))
    IO.print(U32.show(kl.sum(kl(key(123456, U32.add(1000000, z))))))
    IO.print(U32.show(tri.sum(tri(key(77, U32.add(100, z))))))
    IO.print(U32.show(two(key(4242, U32.add(10000, z)))))
    +k : Nat = Nat.add(o, 1n)
    IO.print(Nat.show(use(add3(boom(k, 3n), 1n), Nat.is_lt(k, 1n), 5n)))
    IO.print(Nat.show(use(add3(tri.nat(k, 0n), 1n), Nat.is_lt(0n, k), 5n)))

#|8187
#|81
#|81
#|0
#|14
#|9
#|10
#|5
#|7
