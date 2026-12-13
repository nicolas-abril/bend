# seal at first share, deep and wide: a long list of trees, a left-deep
# tree (its descent is not down the spine field) and a record of 72
# fields whose box words lie past word 31 (the walk reads every word),
# each built unsealed, shared, then taken apart twice. The walk reverses
# pointers, so depth costs no stack on any lane.
import Base

type T is Data:
  L{}
  N{l: T, k: U32, r: T}

type Wd is Data:
  Wd{a0: U32, a1: U32, a2: U32, a3: U32, a4: U32, a5: U32, a6: U32, a7: U32, a8: U32, a9: U32, a10: U32, a11: U32, a12: U32, a13: U32, a14: U32, a15: U32, a16: U32, a17: U32, a18: U32, a19: U32, a20: U32, a21: U32, a22: U32, a23: U32, a24: U32, a25: U32, a26: U32, a27: U32, a28: U32, a29: U32, a30: U32, a31: U32, a32: U32, a33: U32, a34: U32, a35: U32, a36: U32, a37: U32, a38: U32, a39: U32, a40: U32, a41: U32, a42: U32, a43: U32, a44: U32, a45: U32, a46: U32, a47: U32, a48: U32, a49: U32, a50: U32, a51: U32, a52: U32, a53: U32, a54: U32, a55: U32, a56: U32, a57: U32, a58: U32, a59: U32, a60: U32, a61: U32, a62: U32, a63: U32, a64: U32, a65: U32, a66: U32, a67: U32, a68: U32, a69: U32, x: List<&2, U32>, y: T}

def leaf(+i: U32) -> T:
  N{L{}, i, N{L{}, (i + 1 : U32), L{}}}

def lst(+n: Nat, +i: U32) -> List<&2, T>:
  match n:
    case 0n:
      []
    case 1n+p:
      leaf(i) <> lst(p, (i + 1 : U32))

def left(+n: Nat, +i: U32) -> T:
  match n:
    case 0n:
      L{}
    case 1n+p:
      N{left(p, (i + 1 : U32)), i, leaf(i)}

def sum(t: T, +a: U32) -> U32:
  match t:
    case L{}:
      a
    case N{l, k, r}:
      sum(r, (sum(l, (a * 31 : U32)) + k : U32))

def tot(xs: List<&2, T>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{t, r}:
      tot(r, sum(t, a))

def lsum(xs: List<&2, U32>, +a: U32) -> U32:
  match xs:
    case Nil{}:
      a
    case Con{x, t}:
      lsum(t, (a * 3 + x : U32))

def row(+n: Nat, +i: U32) -> List<&2, U32>:
  match n:
    case 0n:
      []
    case 1n+p:
      i <> row(p, (i + 1 : U32))

def wd(+i: U32) -> Wd:
  Wd{(i + 0 : U32), (i + 1 : U32), (i + 2 : U32), (i + 3 : U32), (i + 4 : U32), (i + 5 : U32), (i + 6 : U32), (i + 7 : U32), (i + 8 : U32), (i + 9 : U32), (i + 10 : U32), (i + 11 : U32), (i + 12 : U32), (i + 13 : U32), (i + 14 : U32), (i + 15 : U32), (i + 16 : U32), (i + 17 : U32), (i + 18 : U32), (i + 19 : U32), (i + 20 : U32), (i + 21 : U32), (i + 22 : U32), (i + 23 : U32), (i + 24 : U32), (i + 25 : U32), (i + 26 : U32), (i + 27 : U32), (i + 28 : U32), (i + 29 : U32), (i + 30 : U32), (i + 31 : U32), (i + 32 : U32), (i + 33 : U32), (i + 34 : U32), (i + 35 : U32), (i + 36 : U32), (i + 37 : U32), (i + 38 : U32), (i + 39 : U32), (i + 40 : U32), (i + 41 : U32), (i + 42 : U32), (i + 43 : U32), (i + 44 : U32), (i + 45 : U32), (i + 46 : U32), (i + 47 : U32), (i + 48 : U32), (i + 49 : U32), (i + 50 : U32), (i + 51 : U32), (i + 52 : U32), (i + 53 : U32), (i + 54 : U32), (i + 55 : U32), (i + 56 : U32), (i + 57 : U32), (i + 58 : U32), (i + 59 : U32), (i + 60 : U32), (i + 61 : U32), (i + 62 : U32), (i + 63 : U32), (i + 64 : U32), (i + 65 : U32), (i + 66 : U32), (i + 67 : U32), (i + 68 : U32), (i + 69 : U32), row(40n, i), left(30n, i)}

def wsum(w: Wd, +a: U32) -> U32:
  match w:
    case Wd{a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11, a12, a13, a14, a15, a16, a17, a18, a19, a20, a21, a22, a23, a24, a25, a26, a27, a28, a29, a30, a31, a32, a33, a34, a35, a36, a37, a38, a39, a40, a41, a42, a43, a44, a45, a46, a47, a48, a49, a50, a51, a52, a53, a54, a55, a56, a57, a58, a59, a60, a61, a62, a63, a64, a65, a66, a67, a68, a69, x, y}:
      sum(y, lsum(x, (a + a0 + a7 + a14 + a21 + a28 + a35 + a42 + a49 + a56 + a63 : U32)))

def main.out() -> U32:
  +xs = lst(3000n, 1)
  +t = left(1500n, 7)
  +w = wd(5)
  a b = tot(xs, 1) tot(xs, 2)
  c d = sum(t, 3) sum(t, 4)
  e f = wsum(w, 5) wsum(w, 6)
  (a + b + c + d + e + f : U32)

def main() -> IO(Unit):
  IO.print(U32.show(main.out()))

#|3792713
