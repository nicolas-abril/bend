# lazy splits: a fork whose leaf arm calls an F32 loop (through a def that is
# not a loop itself), inlined in the fork's own segment beside the note.
# 4096 leaves of 64 items each sum a hash of their items (with an F32 square
# root); the result is the same at every thread count.
import Base

def hash(+i: U32) -> U32:
  +r = (F32.sqrt(U32.to_f32(i)) * 1000.0 : F32)
  U32.xor((i * 2654435761 : U32), F32.to_u32(r))

def sum.loop(+k: Nat, +i: U32, +acc: U32) -> U32:
  match k:
    case 0n:
      acc
    case 1n+p:
      sum.loop(p, (i + 1 : U32), (acc + hash(i) : U32))

def sum(+lo: U32, +n: U32) -> U32:
  sum.loop(U32.to_nat(n), lo, 0)

@unsafe
def go(+lo: U32, +n: U32) -> U32:
  go.at(U32.is_le(n, 64), lo, n)

@unsafe
def go.at(small: Bool, +lo: U32, +n: U32) -> U32:
  match small:
    case True{}:
      sum(lo, n)
    case False{}:
      +h = U32.shr(n)
      a b = go(lo, h) go((lo + h : U32), (n - h : U32))
      (a + b : U32)

def main() -> IO(Unit):
  IO.print(U32.show(go(0, 262144)))

#|209616774
