# parameters no self call raises, told from more than a predecessor: ways
# subtracts an amount a call answers, and bin passes 0n once d runs out.
# Both get windows, and calls outside them (ways' amounts from 256 on, bin's
# k past 63) run as before.
import Base

def coin(+k: Nat) -> Nat:
  match k:
    case 0n:
      1n
    case 1n+p:
      Nat.add(2n, Nat.mul(3n, p))

@unsafe
def ways(neg: Bool, +amount: Nat, +kinds: Nat) -> Nat:
  match neg:
    case True{}:
      0n
    case False{}:
      match amount:
        case 0n:
          1n
        case 1n+ap:
          match kinds:
            case 0n:
              0n
            case 1n+kp:
              a = ways(Nat.is_lt(amount, coin(kinds)), Nat.sub(amount, coin(kinds)), kinds)
              Nat.add(a, ways(False{}, amount, kp))

def bin(+n: Nat, +k: Nat, +d: Nat) -> Nat:
  match n:
    case 0n:
      Bool.pick(Nat, Nat.is_eq(k, 0n), 1n, 0n)
    case 1n+p:
      match k:
        case 0n:
          1n
        case 1n+kp:
          match d:
            case 0n:
              Nat.add(bin(p, k, 0n), bin(p, kp, 0n))
            case 1n+dp:
              a b = bin(p, k, dp)  bin(p, kp, dp)
              Nat.add(a, b)

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(Nat.show(ways(False{}, 100n, 4n)))
    Unit <- IO.print(Nat.show(ways(False{}, 300n, 3n)))
    Unit <- IO.print(Nat.show(bin(18n, 9n, 5n)))
    Unit <- IO.print(Nat.show(bin(12n, 70n, 0n)))
    IO.print(Nat.show(bin(18n, 5n, 0n)))

#|274
#|601
#|48620
#|0
#|8568
