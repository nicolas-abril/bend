# Branch picks by shape: a scan's next index picked through a user's pick
# def (a match in its body, the index moved there), a nested pick on two
# tests (an escape skips two bytes), a match on an enumeration the loop
# passes back unchanged (an invariant mode), and a state machine's next
# state, a pick of constructors on the byte just read; a pick whose test
# compares two loaded keys through the same def stays a select. Bytes are packed four a
# word, little-endian; scans run from unaligned starts to the array's end.
import Base

type Mode is Data:
  One{}
  Two{}
  Stay{}

def wb_of(r: Array<U32> & U32, +sh: U32) -> Array<U32> & U32:
  (a, +w) = r
  (a, (U32.shrn(w, U32.to_nat(sh)) .&. 255 : U32))

def byte_at(a: Array<U32>, +j: U32) -> Array<U32> & U32:
  wb_of(Array.get(U32, a, (j >> 2n : U32)), ((j .&. 3) << 3n : U32))

# the index stays on a hit, else moves on
def next(hit: Bool, +p: U32) -> U32:
  match hit:
    case True{}:
      p
    case False{}:
      (p + 1 : U32)

# a backslash skips the byte after it; a hit stays
def next2(hit: Bool, esc: Bool, +p: U32) -> U32:
  match hit:
    case True{}:
      p
    case False{}:
      match esc:
        case True{}:
          (p + 2 : U32)
        case False{}:
          (1 + p : U32)

def adv(m: Mode, +p: U32) -> U32:
  match m:
    case One{}:
      (p + 1 : U32)
    case Two{}:
      (p + 2 : U32)
    case Stay{}:
      p

def find(fl: Nat, hit: Bool, +p: U32, +ch: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl hit:
    case 1n+k False{}:
      (a, +c) = r
      +h = U32.is_eq(c, ch)
      +p2 = next(h, p)
      find(k, h, p2, ch, byte_at(a, p2))
    case _ _:
      (a, c) = r
      (a, p)

def find2(fl: Nat, hit: Bool, +p: U32, +ch: U32, +e: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl hit:
    case 1n+k False{}:
      (a, +c) = r
      +h = U32.is_eq(c, ch) || Bool.not((p < e : U32))
      +p2 = next2(h, U32.is_eq(c, 92), p)
      find2(k, h, p2, ch, e, byte_at(a, p2))
    case _ _:
      (a, c) = r
      (a, p)

# strides by the mode, summing the bytes it lands on
def stride(fl: Nat, +m: Mode, +p: U32, +s: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl:
    case 0n:
      (a, c) = r
      (a, (p * 1000 + s : U32))
    case 1n+k:
      (a, +c) = r
      +p2 = adv(m, p)
      stride(k, m, p2, (s + c : U32), byte_at(a, p2))

# a state machine: the next state is a pick of an enumeration's
# constructors on the byte just read (a branch), and the state picks the
# step through adv (a select: its test is no invariant)
def esc(fl: Nat, +m: Mode, +p: U32, +s: U32, +e: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl:
    case 0n:
      (a, c) = r
      (a, (p * 1000 + s : U32))
    case 1n+k:
      (a, +c) = r
      +m2 = Bool.pick(Mode, U32.is_eq(c, 92) && (p < e : U32), Two{}, One{})
      +p2 = adv(m, p)
      esc(k, m2, p2, (s * 3 + c : U32), e, byte_at(a, p2))

# a merge through next: the test compares two loaded bytes (a select)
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

def mg(fl: Nat, +i: U32, +j: U32, +h: U32, r: KK) -> U32:
  match fl:
    case 0n:
      h
    case 1n+k:
      KK{a, +x, +y} = r
      +le = (x <= y : U32)
      +i2 = next(le, i)
      mg(k, i2, j, (h * 31 + i2 + x : U32), rd(a, i2, j))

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

# "ab\,cd,e\\,fg" (13 bytes), then a 0 in the padding byte at 13
def text() -> Array<U32>:
  put([97, 98, 92, 44, 99, 100, 44, 101, 92, 92, 44, 102, 103], Array.new(U32, 3n, 0), 0)

def show(r: Array<U32> & U32) -> String:
  (a, +x) = r
  U32.show(x)

def find_at(+p: U32, +ch: U32) -> String:
  a = text()
  show(find(20n, False{}, p, ch, byte_at(a, p)))

def find2_at(+p: U32, +ch: U32) -> String:
  a = text()
  show(find2(20n, False{}, p, ch, 13, byte_at(a, p)))

def stride_at(+m: Mode, +p: U32) -> String:
  a = text()
  show(stride(9n, m, p, 0, byte_at(a, p)))

def esc_at(+p: U32, +e: U32) -> String:
  a = text()
  show(esc(8n, One{}, p, 0, e, byte_at(a, p)))

def mg_at(+i: U32, +j: U32) -> String:
  a = text()
  U32.show(mg(8n, i, j, 0, rd(a, i, j)))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(find_at(0, 44) ++ " " ++ find_at(4, 44) ++ " "
      ++ find_at(11, 0) ++ " " ++ find_at(1, 120))
    Unit <- IO.print(find2_at(0, 44) ++ " " ++ find2_at(4, 44) ++ " "
      ++ find2_at(7, 44) ++ " " ++ find2_at(11, 44))
    Unit <- IO.print(stride_at(One{}, 0) ++ " " ++ stride_at(Two{}, 1)
      ++ " " ++ stride_at(Stay{}, 3) ++ " " ++ esc_at(0, 13) ++ " "
      ++ esc_at(1, 13) ++ " " ++ esc_at(0, 2))
    IO.print(mg_at(0, 4) ++ " " ++ mg_at(5, 1))

#|3 6 13 21
#|6 6 10 13
#|9767 19537 3396 321992 313651 321307
#|312017024 2958985672
