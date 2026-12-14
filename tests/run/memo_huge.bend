# arguments far past a table: h's window covers n below 2^18 but every
# call passes n near 10^6 (each runs as before, none reads or writes the
# table); t's three Nat parameters span 2 * 400^3 values, past any table,
# so it keeps its plain calls
import Base

def h(+n: Nat, +b: Bool) -> Nat:
  match n:
    case 0n:
      0n
    case 1n+p:
      match p:
        case 0n:
          1n
        case 1n+pp:
          match b:
            case False{}:
              Nat.mod(pp, 7n)
            case True{}:
              Nat.add(h(p, Nat.is_gt(p, 999980n)), h(pp, Nat.is_gt(pp, 999980n)))

@unsafe
def tak(+c: Bool, +x: Nat, +y: Nat, +z: Nat) -> Nat:
  match c:
    case False{}:
      z
    case True{}:
      +t1 = tak(Nat.is_gt(Nat.sub(x,1n), y), Nat.sub(x,1n), y, z)
      +t2 = tak(Nat.is_gt(Nat.sub(y,1n), z), Nat.sub(y,1n), z, x)
      +t3 = tak(Nat.is_gt(Nat.sub(z,1n), x), Nat.sub(z,1n), x, y)
      tak(Nat.is_gt(t1,t2), t1, t2, t3)

def main() -> IO(Unit):
  a = h(1000000n, True{})
  b = tak(Nat.is_gt(400n, 390n), 400n, 390n, 380n)
  IO.print(Nat.show(a) ++ " " ++ Nat.show(b))

#|40590 381
