# A loop's body that calls the same loop in many arms: scan (few words) from
# pick's nine, wide (ten words) from far's six, and pick from three spins of
# one loop. The C lane leaves out of line the copies that cost clang more
# than a call (hot_same); the result is the same on every lane.
import Base

def mix(+x: U32, +y: U32) -> U32:
  (x * 2654435761 + U32.xor(y, U32.shrn(x, 13n)) : U32)

# matches on every turn, so that a copy is worth many lines
def turn.of(w: U32, +k: U32, +x: U32) -> U32:
  match w:
    case 0: mix(x, k)
    case 1: mix(k, x)
    case 2: (mix(x, 5) + k : U32)
    case 3: U32.xor(mix(k, 9), x)
    case 4: (x * 31 + k : U32)
    case 5: U32.xor(x, (k * 17 : U32))
    case +m: mix(mix(x, m), mix(k, m))

def turn(+k: U32, +x: U32) -> U32:
  turn.of(U32.and(x, 7), k, x)

def scan(n: Nat, +k: U32, +x: U32, +i: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: scan(p, (k + i : U32), turn(k, turn(i, x)), (i + 1 : U32))

def wide(n: Nat, +x: U32, +i: U32, +a: U32, +b: U32, +c: U32, +d: U32, +e: U32, +f: U32, +g: U32) -> U32:
  match n:
    case 0n: U32.xor(U32.xor(U32.xor(a, b), U32.xor(c, d)), U32.xor(U32.xor(e, f), U32.xor(g, x)))
    case 1n+p: wide(p, turn(a, x), (i + 1 : U32), b, c, d, e, f, g, mix(x, i))

def pick.of(w: U32, +x: U32, +i: U32) -> U32:
  match w:
    case 0: scan(200n, 3, x, i)
    case 1: scan(200n, 10, x, i)
    case 2: scan(200n, 17, x, i)
    case 3: scan(200n, 24, x, i)
    case 4: scan(200n, 31, x, i)
    case 5: scan(200n, 38, x, i)
    case 6: scan(200n, 45, x, i)
    case 7: scan(200n, 52, x, i)
    case 8: scan(200n, 59, x, i)
    case _: x

def pick(+c: U32, +x: U32, +i: U32) -> U32:
  pick.of(U32.mod(c, 9), x, i)

def far.of(w: U32, +x: U32, +i: U32) -> U32:
  match w:
    case 0: wide(40n, x, i, 0, 1, 2, 3, 4, 5, 6)
    case 1: wide(40n, x, i, 1, 2, 3, 4, 5, 6, 7)
    case 2: wide(40n, x, i, 2, 3, 4, 5, 6, 7, 8)
    case 3: wide(40n, x, i, 3, 4, 5, 6, 7, 8, 9)
    case 4: wide(40n, x, i, 4, 5, 6, 7, 8, 9, 10)
    case 5: wide(40n, x, i, 5, 6, 7, 8, 9, 10, 11)
    case _: x

def far(+c: U32, +x: U32, +i: U32) -> U32:
  far.of(U32.mod(c, 6), x, i)

def once(+x: U32, +i: U32) -> U32:
  pick(U32.shrn(x, 9n), x, i)

def runs(n: Nat, +i: U32, +x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: runs(p, (i + 1 : U32), far(i, once(pick(i, x, i), i), i))

def back(n: Nat, +i: U32, +x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: back(p, (i + 5 : U32), once(pick(x, far(x, x, i), i), x))

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(runs(300n, 1, 7)))
    IO.print(U32.show(back(300n, 1, 9)))

#|2960206818
#|3373409513
