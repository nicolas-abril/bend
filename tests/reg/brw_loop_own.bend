# borrow witness: a loop goes down a tree that others hold by its lent copy
# (~0~kept), until a turn makes a node. It goes on from there in a copy that
# owns that box for good (~own0): the loop itself would ask at every turn
# whether others hold it, and enter the lent copy again, a frame each time.
# two makes a box for each of its trees by turns, so it ends in a copy that owns
# both. deep would need a frame for every second turn. pick has a turn that gets
# its box from a call, and so has no such copies.
import Base

type T is Data:
  L{k: U32}
  N{l: T, x: U32, r: T}

def mk(n: Nat, +j: U32) -> T:
  match n:
    case 0n: L{j}
    case 1n+(+p): N{mk(p, (j * 2 : U32)), j, mk(p, (j * 2 + 1 : U32))}

# s counts down to the turn that makes a node
@unsafe
def walk(t: T, s: Nat, +a: U32) -> U32:
  match t s:
    case L{k} _: (a * 7 + k : U32)
    case N{l, x, r} 0n: walk(N{L{a}, x, r}, 900n, (a * 3 + 1 : U32))
    case N{l, x, r} 1n+q: walk(r, q, (a * 5 + x : U32))

# b says which of the two trees a turn goes down
@unsafe
def two(b: U32, t: T, u: T, s: Nat, +a: U32) -> U32:
  match b t u s:
    case 0 L{k} u0 _: (a * 7 + k : U32)
    case 0 N{l, x, r} u0 0n: two(1, N{L{a}, x, r}, u0, 1n, (a * 3 + 1 : U32))
    case 0 N{l, x, r} u0 1n+q: two(1, r, u0, q, (a * 11 + x : U32))
    case _ t0 L{k} _: (a * 5 + k : U32)
    case _ t0 N{l, x, r} 0n: two(0, t0, N{l, x, L{a}}, 2n, (a * 3 + 2 : U32))
    case _ t0 N{l, x, r} 1n+q: two(0, t0, l, q, (a * 5 + x : U32))

# every second turn makes a node, the others go on from a tree others hold
@unsafe
def deep(t: T, n: Nat, b: U32, +u: T, +a: U32) -> U32:
  match t n b:
    case L{k} _ _: (a * 7 + k : U32)
    case N{l, x, r} 0n _: (a + x : U32)
    case N{l, +x, r} 1n+m 0: deep(N{u, x, L{a}}, m, 1, u, (a * 3 + x : U32))
    case N{l, x, r} 1n+m _: deep(l, m, 0, u, (a * 5 + x : U32))

def down(n: Nat, t: T) -> T:
  match n t:
    case 0n t0: t0
    case 1n+m L{k}: down(m, L{k})
    case 1n+m N{l, x, r}: down(m, r)

@unsafe
def pick(t: T, s: Nat, +a: U32) -> U32:
  match t s:
    case L{k} _: (a * 7 + k : U32)
    case N{l, x, r} 0n: pick(down(1n, l), 9n, (a * 3 + x : U32))
    case N{l, x, r} 1n+q: pick(r, q, (a * 5 + x : U32))

def many(n: Nat, +u: T, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p:
      +s : Nat = U32.to_nat((a % 9 : U32))
      many(p, u, (walk(u, s, a) + two(U32.and(a, 1), u, u, s, a)
        + pick(u, s, a) : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : Nat = List.length(&1, String, args)
    +t : T = mk(6n, U32.from_nat(k))
    _ : Unit <- IO.print(U32.show(many(Nat.add(3000n, k), t, 1)))
    IO.print(U32.show(deep(t, 2000000n, 0, t, 1)))

#c+ spin_walk_own0(
#c+ spin_deep_own0(
#c+ spin_two_own1_own2(
#c- spin_two_own2_own1(
#c- spin_pick_0_kept(
#|1196267793
#|3313231874
