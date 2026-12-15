# Branch picks by shape on a datatype with fields: a scan whose step is a
# match on a mode the loop passes back unchanged (an invariant), a Step
# with a word field (SBy), and a Maybe<U32>; its arms read no field and move
# the index by constants (a branch). An arm that reads the field (SBy's n:
# no index moved by a constant) keeps the pick as it was.
import Base

type Step is Data:
  SBy{n: U32}
  SSkip{}
  SHalt{}

def wb_of(r: Array<U32> & U32, +sh: U32) -> Array<U32> & U32:
  (a, +w) = r
  (a, (U32.shrn(w, U32.to_nat(sh)) .&. 255 : U32))

def byte_at(a: Array<U32>, +j: U32) -> Array<U32> & U32:
  wb_of(Array.get(U32, a, (j >> 2n : U32)), ((j .&. 3) << 3n : U32))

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

def text() -> Array<U32>:
  put([97, 98, 92, 44, 99, 100, 44, 101, 92, 92, 44, 102, 103], Array.new(U32, 3n, 0), 0)

def show(r: Array<U32> & U32) -> String:
  (a, +x) = r
  U32.show(x)

# tag-only: the index moved by constants
def adv(s: Step, +p: U32) -> U32:
  match s:
    case SBy{_}:
      (p + 1 : U32)
    case SSkip{}:
      (p + 2 : U32)
    case SHalt{}:
      p

def adv_m(m: Maybe<&2, U32>, +p: U32) -> U32:
  match m:
    case Some{_}:
      (p + 3 : U32)
    case _:
      (p + 1 : U32)

# an arm reads the field: no shape
def adv_n(s: Step, +p: U32) -> U32:
  match s:
    case SBy{n}:
      (p + n : U32)
    case SSkip{}:
      (p + 2 : U32)
    case SHalt{}:
      p

def stride(fl: Nat, +m: Step, +p: U32, +s: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl:
    case 0n:
      (a, c) = r
      (a, (p * 1000 + s : U32))
    case 1n+k:
      (a, +c) = r
      +p2 = adv(m, p)
      stride(k, m, p2, (s + c : U32), byte_at(a, p2))

def stride_m(fl: Nat, +m: Maybe<&2, U32>, +p: U32, +s: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl:
    case 0n:
      (a, c) = r
      (a, (p * 1000 + s : U32))
    case 1n+k:
      (a, +c) = r
      +p2 = adv_m(m, p)
      stride_m(k, m, p2, (s * 3 + c : U32), byte_at(a, p2))

def stride_n(fl: Nat, +m: Step, +p: U32, +s: U32, r: Array<U32> & U32) ->
  Array<U32> & U32:
  match fl:
    case 0n:
      (a, c) = r
      (a, (p * 1000 + s : U32))
    case 1n+k:
      (a, +c) = r
      +p2 = adv_n(m, p)
      stride_n(k, m, p2, (s + c : U32), byte_at(a, p2))

def at(+m: Step, +p: U32) -> String:
  a = text()
  show(stride(5n, m, p, 0, byte_at(a, p)))

def at_m(+m: Maybe<&2, U32>, +p: U32) -> String:
  a = text()
  show(stride_m(4n, m, p, 0, byte_at(a, p)))

def at_n(+m: Step, +p: U32) -> String:
  a = text()
  show(stride_n(4n, m, p, 0, byte_at(a, p)))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(at(SBy{7}, 0) ++ " " ++ at(SSkip{}, 1) ++ " " ++ at(SHalt{}, 3))
    Unit <- IO.print(at_m(Some{5}, 0) ++ " " ++ at_m(None{}, 2))
    IO.print(at_n(SBy{2}, 0) ++ " " ++ at_n(SSkip{}, 1) ++ " " ++ at_n(SHalt{}, 5))

#|5430 11435 3220
#|15239 9277
#|8332 9343 5400
