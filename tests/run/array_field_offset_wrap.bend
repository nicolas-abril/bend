# the cells of a three-word element sit at its index's offsets: sets and
# gets at indices past 2^32 - 8 wrap (masked by the size) before the field
# offset is added, in loops (where the offsets fold into the loads) and once
import Base

type V3 is Data:
  MkV{x: U32, y: U32, z: U32}

def v3(+j: U32) -> V3:
  MkV{j, (j * 10 : U32), (j * 100 : U32)}

def val(v: V3) -> U32:
  match v:
    case MkV{x, y, z}:
      (x + (y * 2 : U32) + (z * 3 : U32) : U32)

def fill(+k: Nat, +j: U32, a: Array<V3>) -> Array<V3>:
  match k:
    case 0n:
      a
    case 1n+p:
      fill(p, (j + 1 : U32), Array.set(V3, a, (j + 4294967293 : U32), v3(j)))

def then(r: Array<V3> & V3, k: Array<V3> -> V3 -> U32) -> U32:
  match r:
    case Tuple{a, v}:
      k(a, v)

def sum(+k: Nat, +i: U32, a: Array<V3>, +acc: U32) -> U32:
  match k:
    case 0n:
      acc
    case 1n+p:
      then(Array.get(V3, a, i), b => v =>
        sum(p, (i + 1 : U32), b, ((acc * 7 : U32) + val(v) : U32)))

def main() -> IO(Unit):
  +s = sum(12n, 4294967294, fill(8n, 0, [MkV{0, 0, 0} : V3*8n]), 1)
  +t = then(Array.get(V3, fill(8n, 0, [MkV{0, 0, 0} : V3*8n]), 2147483653), b => v => val(v))
  IO.print(U32.show((s + (t * 1000003 : U32) : U32)))

#|1587774607
