# Bool.pick as a branch: scans that pick their next index on the byte they
# just read (bytes packed four a word, little-endian), from unaligned
# starts, across word boundaries, to the array's end and onto delimiters in
# a word's padding bytes; picks of boxed values (the arm not taken is
# dropped), of one variable twice, and nested picks; merges, whose picks
# compare two loaded or loop-carried keys and stay selects
import Base

def wb_of(r: Array<U32> & U32, +sh: U32) -> Array<U32> & U32:
  (a, +w) = r
  (a, (U32.shrn(w, U32.to_nat(sh)) .&. 255 : U32))

def byte_at(a: Array<U32>, +j: U32) -> Array<U32> & U32:
  wb_of(Array.get(U32, a, (j >> 2n : U32)), ((j .&. 3) << 3n : U32))

# where ch is among the bytes from p, at most fl of them, else p + fl (hit:
# the byte at p is ch, and p stays)
def find(fl: Nat, hit: Bool, +p: U32, +ch: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl hit:
    case 1n+k False{}:
      (a, +c) = r
      +h = U32.is_eq(c, ch)
      +p2 = Bool.pick(U32, h, p, (p + 1 : U32))
      find(k, h, p2, ch, byte_at(a, p2))
    case _ _:
      (a, c) = r
      (a, p)

# past the bytes in lo..hi from p: the index advances only on a hit
def span(fl: Nat, go: Bool, +p: U32, +lo: U32, +hi: U32,
         r: Array<U32> & U32) -> Array<U32> & U32:
  match fl go:
    case 1n+k True{}:
      (a, +c) = r
      +in = (c >= lo : U32) && (c <= hi : U32)
      +p2 = Bool.pick(U32, in, (p + 1 : U32), p)
      span(k, in, p2, lo, hi, byte_at(a, p2))
    case _ _:
      (a, c) = r
      (a, p)

# fields split at ',' (n counts the bytes kept; a nested pick moves p)
def field(fl: Nat, go: Bool, +p: U32, +e: U32, +n: U32,
          r: Array<U32> & U32) -> Array<U32> & U32:
  match fl go:
    case 1n+k True{}:
      (a, +c) = r
      +comma = U32.is_eq(c, 44)
      +end = comma || Bool.not((p < e : U32))
      +p2 = Bool.pick(U32, end, Bool.pick(U32, comma, (p + 1 : U32), p),
        (p + 1 : U32))
      field(k, Bool.not(end), p2, e, Bool.pick(U32, end, n, (n + 1 : U32)),
        byte_at(a, p2))
    case _ _:
      (a, c) = r
      (a, (p * 100 + n : U32))

def put.w(r: Array<U32> & U32, +i: U32, +b: U32) -> Array<U32>:
  (a, +w) = r
  Array.set(U32, a, (i >> 2n : U32),
    (w .|. U32.shln(b, U32.to_nat(((i .&. 3) << 3n : U32))) : U32))

def put(bs: List<U32>, a: Array<U32>, +i: U32) -> Array<U32>:
  match bs:
    case Nil{}:
      a
    case Con{+b, t}:
      put(t, put.w(Array.get(U32, a, (i >> 2n : U32)), i, b), (i + 1 : U32))

def text(bs: List<U32>) -> Array<U32>:
  put(bs, Array.new(U32, 3n, 0), 0)

# "ab,cdefg,,hij" then a 0 in the padding byte at 13
def bs() -> List<U32>:
  [97, 98, 44, 99, 100, 101, 102, 103, 44, 44, 104, 105, 106]

def show(r: Array<U32> & U32) -> String:
  (a, +x) = r
  U32.show(x)

def find_at(+p: U32, +n: U32, +ch: U32) -> String:
  a = text(bs())
  show(find(U32.to_nat(n), False{}, p, ch, byte_at(a, p)))

def span_at(+p: U32, +n: U32, +lo: U32, +hi: U32) -> String:
  a = text(bs())
  show(span(U32.to_nat(n), True{}, p, lo, hi, byte_at(a, p)))

def field_at(+p: U32) -> String:
  a = text(bs())
  show(field(64n, True{}, p, 13, 0, byte_at(a, p)))

# merges stay selects: the next index is picked on a compare of two loaded
# bytes (mg), or of two keys carried in the loop (mk); h hashes the merge
type KK is Type:
  KK{a: Array<U32>, x: U32, y: U32}

def kk.b(+x: U32, r: Array<U32> & U32) -> KK:
  (a, +y) = r
  KK{a, x, y}

def kk.a(+j: U32, r: Array<U32> & U32) -> KK:
  (a, +x) = r
  kk.b(x, byte_at(a, j))

def rd(a: Array<U32>, +i: U32, +j: U32) -> KK:
  kk.a(j, byte_at(a, i))

def mg(fl: Nat, +i: U32, +m: U32, +j: U32, +e: U32, +h: U32, r: KK) ->
  Array<U32> & U32:
  match fl:
    case 0n:
      KK{a, x, y} = r
      (a, h)
    case 1n+k:
      KK{a, +x, +y} = r
      +le = Bool.not((j < e : U32)) || ((i < m : U32) && (x <= y : U32))
      +i2 = Bool.pick(U32, le, (i + 1 : U32), i)
      +j2 = Bool.pick(U32, le, j, (j + 1 : U32))
      mg(k, i2, m, j2, e, (h * 31 + Bool.pick(U32, le, x, y) : U32),
        rd(a, i2, j2))

def mk(fl: Nat, +x: U32, +y: U32, +i: U32, +j: U32, +h: U32) -> U32:
  match fl:
    case 0n:
      h
    case 1n+k:
      +le = (x <= y : U32)
      +i2 = Bool.pick(U32, le, (i + 1 : U32), i)
      +j2 = Bool.pick(U32, le, j, (j + 1 : U32))
      mk(k, Bool.pick(U32, le, (x * 7 % 23 : U32), x),
        Bool.pick(U32, le, y, (y * 5 % 19 : U32)), i2, j2,
        (h * 31 + i2 * 3 + j2 : U32))

# "ab,cde" and "fgh" merged: [3, 6) and [10, 13) after "ab,"
def merged() -> String:
  a = text(bs())
  show(mg(6n, 3, 6, 10, 13, 0, rd(a, 3, 10))) ++ " " ++ U32.show(mk(9n, 4, 6, 0, 0, 0))

# boxed picks: the list not taken is dropped, the same list twice
def two(+k: U32) -> List<&2, U32>:
  [k, (k + 1 : U32)]

def nines() -> List<&2, U32>:
  [9, 9, 9]

def sum(xs: List<&2, U32>) -> U32:
  match xs:
    case Nil{}:
      0
    case Con{+x, t}:
      (x + sum(t) : U32)

def boxed(+k: U32) -> String:
  +xs = two(k)
  +ys = Bool.pick(List<&2, U32>, (k < 5 : U32), xs, nines())
  +zs = Bool.pick(List<&2, U32>, (k < 3 : U32), ys, ys)
  U32.show(sum(zs)) ++ " "
    ++ Bool.pick(String, (k > 2 : U32), "big", "small")

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(find_at(0, 13, 44) ++ " " ++ find_at(3, 10, 44)
      ++ " " ++ find_at(9, 4, 44) ++ " " ++ find_at(10, 3, 106)
      ++ " " ++ find_at(10, 6, 0) ++ " " ++ find_at(1, 12, 120))
    Unit <- IO.print(span_at(0, 20, 97, 122) ++ " " ++ span_at(3, 20, 97, 122)
      ++ " " ++ span_at(10, 20, 97, 122) ++ " " ++ span_at(11, 2, 97, 122)
      ++ " " ++ span_at(12, 20, 0, 255))
    Unit <- IO.print(field_at(0) ++ " " ++ field_at(3) ++ " " ++ field_at(9)
      ++ " " ++ field_at(10))
    Unit <- IO.print(merged())
    Unit <- IO.print(boxed(1) ++ ", " ++ boxed(4) ++ ", " ++ boxed(7))
    IO.print("ok")

#|2 8 9 12 13 13
#|2 8 13 13 32
#|302 905 1000 1303
#|2929750245 2896715723
#|3 small, 9 big, 27 big
#|ok
