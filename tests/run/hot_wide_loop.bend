# HOT calls (the forced inlining of a spin into a loop that calls it). A
# loop's call to a spin that loops is HOT, but not when that spin takes more
# than 64 words: wloop's 70-word record would go to its step out of line once
# wloop is copied into outer (powerwindow and statemate ran 1.7x and 6x the
# cycles). A narrow one stays HOT, with the spin its copy calls at its only
# site: cols under fdct, and col under cols
import Base

type W is Data:
  W{a0: U32, a1: U32, a2: U32, a3: U32, a4: U32, a5: U32, a6: U32, a7: U32, a8: U32, a9: U32, a10: U32, a11: U32, a12: U32, a13: U32, a14: U32, a15: U32, a16: U32, a17: U32, a18: U32, a19: U32, a20: U32, a21: U32, a22: U32, a23: U32, a24: U32, a25: U32, a26: U32, a27: U32, a28: U32, a29: U32, a30: U32, a31: U32, a32: U32, a33: U32, a34: U32, a35: U32, a36: U32, a37: U32, a38: U32, a39: U32, a40: U32, a41: U32, a42: U32, a43: U32, a44: U32, a45: U32, a46: U32, a47: U32, a48: U32, a49: U32, a50: U32, a51: U32, a52: U32, a53: U32, a54: U32, a55: U32, a56: U32, a57: U32, a58: U32, a59: U32, a60: U32, a61: U32, a62: U32, a63: U32, a64: U32, a65: U32, a66: U32, a67: U32, a68: U32, a69: U32}

def W.step(w: W, +k: U32) -> W:
  match w:
    case W{+a0, +a1, +a2, +a3, +a4, +a5, +a6, +a7, +a8, +a9, +a10, +a11, +a12, +a13, +a14, +a15, +a16, +a17, +a18, +a19, +a20, +a21, +a22, +a23, +a24, +a25, +a26, +a27, +a28, +a29, +a30, +a31, +a32, +a33, +a34, +a35, +a36, +a37, +a38, +a39, +a40, +a41, +a42, +a43, +a44, +a45, +a46, +a47, +a48, +a49, +a50, +a51, +a52, +a53, +a54, +a55, +a56, +a57, +a58, +a59, +a60, +a61, +a62, +a63, +a64, +a65, +a66, +a67, +a68, +a69}:
      W{(a1 + a0 * 3 + k : U32), (a2 + a1 * 3 + k : U32), (a3 + a2 * 3 + k : U32), (a4 + a3 * 3 + k : U32), (a5 + a4 * 3 + k : U32), (a6 + a5 * 3 + k : U32), (a7 + a6 * 3 + k : U32), (a8 + a7 * 3 + k : U32), (a9 + a8 * 3 + k : U32), (a10 + a9 * 3 + k : U32), (a11 + a10 * 3 + k : U32), (a12 + a11 * 3 + k : U32), (a13 + a12 * 3 + k : U32), (a14 + a13 * 3 + k : U32), (a15 + a14 * 3 + k : U32), (a16 + a15 * 3 + k : U32), (a17 + a16 * 3 + k : U32), (a18 + a17 * 3 + k : U32), (a19 + a18 * 3 + k : U32), (a20 + a19 * 3 + k : U32), (a21 + a20 * 3 + k : U32), (a22 + a21 * 3 + k : U32), (a23 + a22 * 3 + k : U32), (a24 + a23 * 3 + k : U32), (a25 + a24 * 3 + k : U32), (a26 + a25 * 3 + k : U32), (a27 + a26 * 3 + k : U32), (a28 + a27 * 3 + k : U32), (a29 + a28 * 3 + k : U32), (a30 + a29 * 3 + k : U32), (a31 + a30 * 3 + k : U32), (a32 + a31 * 3 + k : U32), (a33 + a32 * 3 + k : U32), (a34 + a33 * 3 + k : U32), (a35 + a34 * 3 + k : U32), (a36 + a35 * 3 + k : U32), (a37 + a36 * 3 + k : U32), (a38 + a37 * 3 + k : U32), (a39 + a38 * 3 + k : U32), (a40 + a39 * 3 + k : U32), (a41 + a40 * 3 + k : U32), (a42 + a41 * 3 + k : U32), (a43 + a42 * 3 + k : U32), (a44 + a43 * 3 + k : U32), (a45 + a44 * 3 + k : U32), (a46 + a45 * 3 + k : U32), (a47 + a46 * 3 + k : U32), (a48 + a47 * 3 + k : U32), (a49 + a48 * 3 + k : U32), (a50 + a49 * 3 + k : U32), (a51 + a50 * 3 + k : U32), (a52 + a51 * 3 + k : U32), (a53 + a52 * 3 + k : U32), (a54 + a53 * 3 + k : U32), (a55 + a54 * 3 + k : U32), (a56 + a55 * 3 + k : U32), (a57 + a56 * 3 + k : U32), (a58 + a57 * 3 + k : U32), (a59 + a58 * 3 + k : U32), (a60 + a59 * 3 + k : U32), (a61 + a60 * 3 + k : U32), (a62 + a61 * 3 + k : U32), (a63 + a62 * 3 + k : U32), (a64 + a63 * 3 + k : U32), (a65 + a64 * 3 + k : U32), (a66 + a65 * 3 + k : U32), (a67 + a66 * 3 + k : U32), (a68 + a67 * 3 + k : U32), (a69 + a68 * 3 + k : U32), (a0 + a69 * 3 + k : U32)}

def W.sum(w: W) -> U32:
  match w:
    case W{+a0, +a1, +a2, +a3, +a4, +a5, +a6, +a7, +a8, +a9, +a10, +a11, +a12, +a13, +a14, +a15, +a16, +a17, +a18, +a19, +a20, +a21, +a22, +a23, +a24, +a25, +a26, +a27, +a28, +a29, +a30, +a31, +a32, +a33, +a34, +a35, +a36, +a37, +a38, +a39, +a40, +a41, +a42, +a43, +a44, +a45, +a46, +a47, +a48, +a49, +a50, +a51, +a52, +a53, +a54, +a55, +a56, +a57, +a58, +a59, +a60, +a61, +a62, +a63, +a64, +a65, +a66, +a67, +a68, +a69}:
      (a0 * 1 + a1 * 2 + a2 * 3 + a3 * 4 + a4 * 5 + a5 * 6 + a6 * 7 + a7 * 8 + a8 * 9 + a9 * 10 + a10 * 11 + a11 * 12 + a12 * 13 + a13 * 14 + a14 * 15 + a15 * 16 + a16 * 17 + a17 * 18 + a18 * 19 + a19 * 20 + a20 * 21 + a21 * 22 + a22 * 23 + a23 * 24 + a24 * 25 + a25 * 26 + a26 * 27 + a27 * 28 + a28 * 29 + a29 * 30 + a30 * 31 + a31 * 32 + a32 * 33 + a33 * 34 + a34 * 35 + a35 * 36 + a36 * 37 + a37 * 38 + a38 * 39 + a39 * 40 + a40 * 41 + a41 * 42 + a42 * 43 + a43 * 44 + a44 * 45 + a45 * 46 + a46 * 47 + a47 * 48 + a48 * 49 + a49 * 50 + a50 * 51 + a51 * 52 + a52 * 53 + a53 * 54 + a54 * 55 + a55 * 56 + a56 * 57 + a57 * 58 + a58 * 59 + a59 * 60 + a60 * 61 + a61 * 62 + a62 * 63 + a63 * 64 + a64 * 65 + a65 * 66 + a66 * 67 + a67 * 68 + a68 * 69 + a69 * 70 : U32)

def wloop(n: Nat, +k: U32, w: W) -> W:
  match n:
    case 0n:
      w
    case 1n+p:
      wloop(p, (k + 1 : U32), W.step(w, k))

def outer(n: Nat, +m: Nat, +h: U32, w: W) -> U32:
  match n:
    case 0n:
      h
    case 1n+p:
      +v = wloop(m, 3, w)
      outer(p, m, (h * 31 + W.sum(v) : U32), v)

type B4 is Data:
  B4{x0: U32, x1: U32, x2: U32, x3: U32}

def col(+p: U32, b: B4) -> B4:
  match b:
    case B4{+x0, +x1, +x2, +x3}:
      +s = (x0 + x3 : U32)
      +d = (x1 - x2 : U32)
      B4{(s * 2217 + d + p : U32), ((s - d) >> 3n : U32), (d * 5793 .^. s : U32), (x3 * 4433 - x0 : U32)}

def cols(c: Nat, +p: U32, b: B4) -> B4:
  match c:
    case 0n:
      b
    case 1n+r:
      cols(r, (p + 1 : U32), col(p, b))

def fdct(+p: U32, b: B4) -> B4:
  cols(8n, p, b)

@unsafe def runs.at(n: Nat, +i: U32, +h: U32, b: B4) -> U32:
  match b:
    case B4{+y0, +y1, +y2, +y3}:
      runs(n, (i + 1 : U32), (h * 31 + y0 + y1 * 3 + y2 * 5 + y3 * 7 : U32), B4{y1, y2, y3, (y0 >> 1n : U32)})

@unsafe def runs(n: Nat, +i: U32, +h: U32, b: B4) -> U32:
  match n:
    case 0n:
      h
    case 1n+r:
      runs.at(r, i, h, fdct(i, b))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(U32.show(outer(300n, 9n, 0, W{0, 7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77, 84, 91, 98, 105, 112, 119, 126, 133, 140, 147, 154, 161, 168, 175, 182, 189, 196, 203, 210, 217, 224, 231, 238, 245, 252, 259, 266, 273, 280, 287, 294, 301, 308, 315, 322, 329, 336, 343, 350, 357, 364, 371, 378, 385, 392, 399, 406, 413, 420, 427, 434, 441, 448, 455, 462, 469, 476, 483})))
    IO.print(U32.show(runs(20000n, 0, 0, B4{1, 2, 3, 4})))

#|378604028
#|334655517
