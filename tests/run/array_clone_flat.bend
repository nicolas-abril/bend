# Array.clone of flat arrays of words (U32, F32) at classes from one cell
# to 2^14: every cell of the copy holds the original's, and writes to either
# after the clone leave the other alone (the first, a middle and the last
# cell of each); each array is hashed whole, h = h * 31 + bits
import Base

def fill(c: Nat, +i: U32, a: Array<U32>) -> Array<U32>:
  match c:
    case 0n:
      a
    case 1n+k:
      fill(k, (i + 1 : U32), Array.set(U32, a, i, (i * 2654435761 + 12345 : U32)))

def ffill(c: Nat, +i: U32, a: Array<F32>) -> Array<F32>:
  match c:
    case 0n:
      a
    case 1n+k:
      ffill(k, (i + 1 : U32), Array.set(F32, a, i, (U32.to_f32(i) * 0.75 - 3.5 : F32)))

def hash.go(c: Nat, +i: U32, +h: U32, r: Array<U32> & U32) -> U32:
  match c:
    case 0n:
      (a, +x) = r
      (h * 31 + x : U32)
    case 1n+k:
      (a, +x) = r
      hash.go(k, (i + 1 : U32), (h * 31 + x : U32), Array.get(U32, a, (i + 1 : U32)))

def hash(c: Nat, a: Array<U32>) -> U32:
  hash.go(c, 0, 0, Array.get(U32, a, 0))

def fhash.go(c: Nat, +i: U32, +h: U32, r: Array<F32> & F32) -> U32:
  match c:
    case 0n:
      (a, +x) = r
      (h * 31 + F32.bits(x) : U32)
    case 1n+k:
      (a, +x) = r
      fhash.go(k, (i + 1 : U32), (h * 31 + F32.bits(x) : U32), Array.get(F32, a, (i + 1 : U32)))

def fhash(c: Nat, a: Array<F32>) -> U32:
  fhash.go(c, 0, 0, Array.get(F32, a, 0))

def poke(+n: U32, +v: U32, a: Array<U32>) -> Array<U32>:
  Array.set(U32, Array.set(U32, Array.set(U32, a, 0, v), (n / 2 : U32), v), (n - 1 : U32), v)

def fpoke(+n: U32, +v: F32, a: Array<F32>) -> Array<F32>:
  Array.set(F32, Array.set(F32, Array.set(F32, a, 0, v), (n / 2 : U32), v), (n - 1 : U32), v)

def both(+n: U32, p: Array<U32> & Array<U32>) -> String:
  (a, b) = p
  +c = U32.to_nat((n - 1 : U32))
  U32.show(hash(c, poke(n, 7, a))) ++ " " ++ U32.show(hash(c, poke((n - 1 : U32), 9, b)))

def fboth(+n: U32, p: Array<F32> & Array<F32>) -> String:
  (a, b) = p
  +c = U32.to_nat((n - 1 : U32))
  U32.show(fhash(c, fpoke(n, 0.5, a))) ++ " " ++ U32.show(fhash(c, fpoke((n - 1 : U32), F32.neg(0.0), b)))

def one(+d: Nat) -> String:
  +n = U32.from_nat(Nat.pow(2n, d))
  both(n, Array.clone(U32, fill(Nat.pow(2n, d), 0, Array.new(U32, d, 0))))
    ++ " " ++ fboth(n, Array.clone(F32, ffill(Nat.pow(2n, d), 0, Array.new(F32, d, 0.0))))

def main() -> IO(Unit):
  IO.print(one(0n) ++ "\n" ++ one(1n) ++ "\n" ++ one(6n) ++ "\n" ++ one(10n) ++ "\n" ++ one(14n))

#|7 9 1056964608 2147483648
#|224 2654448385 3758096384 1076887552
#|2055493219 3883575039 3216179200 3184263168
#|3306178147 3584304831 2221682688 1942863872
#|331826787 2244223679 1873265408 3323845632
