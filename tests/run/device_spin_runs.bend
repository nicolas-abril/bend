import Base

# A native spin on the device polls between runs of 4096 turns: a spin of
# exactly a run, one turn either side, and several runs takes every turn,
# also as the inner loop of another spin.

def mix(+n: Nat, +x: U32) -> U32:
  match n:
    case 0n:
      x
    case 1n+p:
      mix(p, U32.xor((x * 2654435761 + 7 : U32), U32.shrn(x, 5n)))

def rows(+n: Nat, +x: U32) -> U32:
  match n:
    case 0n:
      x
    case 1n+p:
      rows(p, mix(4096n, (x + 1 : U32)))

def all(+k: U32) -> U32:
  +a = mix(4095n, k)
  +b = mix(4096n, a)
  +c = mix(4097n, b)
  +d = mix(8192n, c)
  +e = mix(20000n, d)
  (e + rows(5n, e) : U32)

def tree(+d: Nat, +i: U32) -> U32:
  match d:
    case 0n:
      all(i)
    case 1n+p:
      l r = tree(p, (i * 2 : U32)) tree(p, (i * 2 + 1 : U32))
      U32.xor((l * 31 : U32), r)

def main() -> IO(Unit):
  IO.print(U32.show(tree!(3n, 1)))

#|993742208
