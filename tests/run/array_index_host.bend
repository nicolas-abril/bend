# a loop step that inlines 12 loops 8 times each (HOT calls): past 8192 lines
# of C, its loops run masked, in range and past the end
import Base

# a count the compiler cannot read: no loop here is unrolled
def zero(r: Array<U32> & U32) -> U32:
  (a, x) = r
  x

def nat(+k: U32) -> Nat:
  U32.to_nat((k + zero(Array.get(U32, [0 : U32*1n], 0)) : U32))

# n cells from i get a mix of i, the cell before and 3
def w0(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 3 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 1 + (v >> 7n) : U32)
      w0(p, j, b[j])

# n cells from i get a mix of i, the cell before and 5
def w1(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 5 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 8 + (v >> 7n) : U32)
      w1(p, j, b[j])

# n cells from i get a mix of i, the cell before and 7
def w2(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 7 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 15 + (v >> 7n) : U32)
      w2(p, j, b[j])

# n cells from i get a mix of i, the cell before and 9
def w3(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 9 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 22 + (v >> 7n) : U32)
      w3(p, j, b[j])

# n cells from i get a mix of i, the cell before and 11
def w4(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 11 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 29 + (v >> 7n) : U32)
      w4(p, j, b[j])

# n cells from i get a mix of i, the cell before and 13
def w5(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 13 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 36 + (v >> 7n) : U32)
      w5(p, j, b[j])

# n cells from i get a mix of i, the cell before and 15
def w6(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 15 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 43 + (v >> 7n) : U32)
      w6(p, j, b[j])

# n cells from i get a mix of i, the cell before and 17
def w7(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 17 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 50 + (v >> 7n) : U32)
      w7(p, j, b[j])

# n cells from i get a mix of i, the cell before and 19
def w8(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 19 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 57 + (v >> 7n) : U32)
      w8(p, j, b[j])

# n cells from i get a mix of i, the cell before and 21
def w9(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 21 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 64 + (v >> 7n) : U32)
      w9(p, j, b[j])

# n cells from i get a mix of i, the cell before and 23
def w10(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 23 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 71 + (v >> 7n) : U32)
      w10(p, j, b[j])

# n cells from i get a mix of i, the cell before and 25
def w11(n: Nat, +i: U32, r: Array<U32> & U32) -> Array<U32>:
  match n:
    case 0n:
      (a, x) = r
      a
    case 1n+p:
      (a, x0) = r
      +x = x0
      +v = (U32.xor((i * 25 + x : U32), (x >> 3n : U32)) : U32)
      +j = (i + 1 : U32)
      b = a[i] <- (v * 78 + (v >> 7n) : U32)
      w11(p, j, b[j])

def run(+n: U32, +i: U32, a0: Array<U32>) -> Array<U32>:
  a1 = w0(nat(n), i, a0[i])
  a2 = w1(nat(n), i, a1[i])
  a3 = w2(nat(n), i, a2[i])
  a4 = w3(nat(n), i, a3[i])
  a5 = w4(nat(n), i, a4[i])
  a6 = w5(nat(n), i, a5[i])
  a7 = w6(nat(n), i, a6[i])
  a8 = w7(nat(n), i, a7[i])
  a9 = w8(nat(n), i, a8[i])
  a10 = w9(nat(n), i, a9[i])
  a11 = w10(nat(n), i, a10[i])
  a12 = w11(nat(n), i, a11[i])
  a13 = w0(nat(n), i, a12[i])
  a14 = w1(nat(n), i, a13[i])
  a15 = w2(nat(n), i, a14[i])
  a16 = w3(nat(n), i, a15[i])
  a17 = w4(nat(n), i, a16[i])
  a18 = w5(nat(n), i, a17[i])
  a19 = w6(nat(n), i, a18[i])
  a20 = w7(nat(n), i, a19[i])
  a21 = w8(nat(n), i, a20[i])
  a22 = w9(nat(n), i, a21[i])
  a23 = w10(nat(n), i, a22[i])
  a24 = w11(nat(n), i, a23[i])
  a25 = w0(nat(n), i, a24[i])
  a26 = w1(nat(n), i, a25[i])
  a27 = w2(nat(n), i, a26[i])
  a28 = w3(nat(n), i, a27[i])
  a29 = w4(nat(n), i, a28[i])
  a30 = w5(nat(n), i, a29[i])
  a31 = w6(nat(n), i, a30[i])
  a32 = w7(nat(n), i, a31[i])
  a33 = w8(nat(n), i, a32[i])
  a34 = w9(nat(n), i, a33[i])
  a35 = w10(nat(n), i, a34[i])
  a36 = w11(nat(n), i, a35[i])
  a37 = w0(nat(n), i, a36[i])
  a38 = w1(nat(n), i, a37[i])
  a39 = w2(nat(n), i, a38[i])
  a40 = w3(nat(n), i, a39[i])
  a41 = w4(nat(n), i, a40[i])
  a42 = w5(nat(n), i, a41[i])
  a43 = w6(nat(n), i, a42[i])
  a44 = w7(nat(n), i, a43[i])
  a45 = w8(nat(n), i, a44[i])
  a46 = w9(nat(n), i, a45[i])
  a47 = w10(nat(n), i, a46[i])
  a48 = w11(nat(n), i, a47[i])
  a49 = w0(nat(n), i, a48[i])
  a50 = w1(nat(n), i, a49[i])
  a51 = w2(nat(n), i, a50[i])
  a52 = w3(nat(n), i, a51[i])
  a53 = w4(nat(n), i, a52[i])
  a54 = w5(nat(n), i, a53[i])
  a55 = w6(nat(n), i, a54[i])
  a56 = w7(nat(n), i, a55[i])
  a57 = w8(nat(n), i, a56[i])
  a58 = w9(nat(n), i, a57[i])
  a59 = w10(nat(n), i, a58[i])
  a60 = w11(nat(n), i, a59[i])
  a61 = w0(nat(n), i, a60[i])
  a62 = w1(nat(n), i, a61[i])
  a63 = w2(nat(n), i, a62[i])
  a64 = w3(nat(n), i, a63[i])
  a65 = w4(nat(n), i, a64[i])
  a66 = w5(nat(n), i, a65[i])
  a67 = w6(nat(n), i, a66[i])
  a68 = w7(nat(n), i, a67[i])
  a69 = w8(nat(n), i, a68[i])
  a70 = w9(nat(n), i, a69[i])
  a71 = w10(nat(n), i, a70[i])
  a72 = w11(nat(n), i, a71[i])
  a73 = w0(nat(n), i, a72[i])
  a74 = w1(nat(n), i, a73[i])
  a75 = w2(nat(n), i, a74[i])
  a76 = w3(nat(n), i, a75[i])
  a77 = w4(nat(n), i, a76[i])
  a78 = w5(nat(n), i, a77[i])
  a79 = w6(nat(n), i, a78[i])
  a80 = w7(nat(n), i, a79[i])
  a81 = w8(nat(n), i, a80[i])
  a82 = w9(nat(n), i, a81[i])
  a83 = w10(nat(n), i, a82[i])
  a84 = w11(nat(n), i, a83[i])
  a85 = w0(nat(n), i, a84[i])
  a86 = w1(nat(n), i, a85[i])
  a87 = w2(nat(n), i, a86[i])
  a88 = w3(nat(n), i, a87[i])
  a89 = w4(nat(n), i, a88[i])
  a90 = w5(nat(n), i, a89[i])
  a91 = w6(nat(n), i, a90[i])
  a92 = w7(nat(n), i, a91[i])
  a93 = w8(nat(n), i, a92[i])
  a94 = w9(nat(n), i, a93[i])
  a95 = w10(nat(n), i, a94[i])
  a96 = w11(nat(n), i, a95[i])
  a96

# the outer loop: each turn runs every w once per call above
def outer(m: Nat, +n: U32, +i: U32, a: Array<U32>) -> Array<U32>:
  match m:
    case 0n:
      a
    case 1n+p:
      outer(p, n, i, run(n, i, a))

def fold(n: Nat, +j: U32, acc: U32, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      (a, x) = r
      (acc * 31 + x : U32)
    case 1n+p:
      (a, x) = r
      +q = (j + 1 : U32)
      fold(p, q, (acc * 31 + x : U32), a[q])

def sum(a: Array<U32>) -> U32:
  fold(nat(63), 0, 0, a[0])

def main() -> IO(Unit):
  do IO<Unit>:
    # 64 cells: 40 from 3 in range, 40 from 30 past the end (wraps), 17 from 0
    IO.print(U32.show(sum(outer(nat(3), 40, 3, [1 : U32*64n]))))
    IO.print(U32.show(sum(outer(nat(2), 40, 30, [1 : U32*64n]))))
    IO.print(U32.show(sum(outer(nat(1), 17, 0, [1 : U32*64n]))))
#|2371700000
#|1158385635
#|3302311013
