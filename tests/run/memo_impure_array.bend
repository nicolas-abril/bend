# a def that looks pure but reads and writes an array: memo must not change
# what it answers. tab() is a fresh array each call in Bend's semantics;
# bump calls itself twice and bumps a counter in tab() at each leaf.
import Base

def tab() -> Array<U32>:
  Array.new(U32, 2n, 0)

def get0(r: Array<U32> & U32) -> U32:
  (a, +x) = r
  x

@unsafe
def inc(r: Array<U32> & U32) -> U32:
  (b, +x) = r
  get0(Array.get(U32, Array.set(U32, b, 0, (x + 1 : U32)), 0))

@unsafe
def bump(+n: Nat) -> U32:
  match n:
    case 0n:
      inc(Array.get(U32, tab(), 0))
    case 1n+p:
      (bump(p) + bump(p) : U32)

def main() -> IO(Unit):
  IO.print(U32.show(bump(12n)))

#|4096
