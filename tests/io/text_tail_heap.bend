# io (io_text_tail_heap): a few chars kept of each chunk of a file hold no
# more than themselves: the heap stays as it was, not a chunk larger a read.
# Nor do the tails of one String kept take a copy each.
import Base

def Heap.pages() -> IO(U32):
  import "./text_tail_heap.c"
  import "./text_tail_heap.js"

def cut(n: Nat, s: String) -> String:
  match n s:
    case 1n+p SCon{h, r}: cut(p, r)
    case _ r: r

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def all(ss: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case s <> r: all(r, hash(s, a))

def one(m: File & Result<&1, &1, U32 & String, String>, ts: List<&2, String>) -> IO(File & List<&2, String>):
  (f, r) = m
  do IO<File & List<&2, String>>:
    t : String <- IO.pass(String, r)
    return (f, cut(65526n, t) <> ts)

def go(n: Nat, q: File & List<&2, String>) -> IO(List<&2, String>):
  match n:
    case 0n:
      (f, ts) = q
      do IO<List<&2, String>>:
        u : Unit <- File.close(f)
        return ts
    case 1n+p:
      (f, ts) = q
      do IO<List<&2, String>>:
        m : File & Result<&1, &1, U32 & String, String> <- File.read(f, 65536)
        q : File & List<&2, String> <- one(m, ts)
        go(p, q)

def tails(n: Nat, +s: String) -> List<&2, String>:
  match n:
    case 0n: Nil{}
    case 1n+p: cut(52000n, s) <> tails(p, s)

def rep(n: Nat, +c: U32, acc: String) -> String:
  match n:
    case 0n: acc
    case 1n+p: rep(p, c, SCon{Chr{c}, acc})

def count(ss: List<&2, String>, +a: U32) -> U32:
  match ss:
    case Nil{}: a
    case s <> r: count(r, (a + 1 : U32))

# under 2 MB more: the chunks are 8 MB, the tails' copies 4 MB
def few(a: U32, b: U32) -> String:
  Bool.show(U32.is_lt(b, (a + 2048 : U32)))

def main() -> IO(Unit):
  do IO<Unit>:
    f : File <- IO.try(File, File.open("/dev/zero", "r"))
    a : U32 <- Heap.pages()
    ts : List<&2, String> <- go(128n, (f, Nil{}))
    +b : U32 <- Heap.pages()
    IO.print(few(a, b))
    IO.print(U32.show(all(ts, 1)))
    +s : String = rep(60000n, 97, "b")
    ts : List<&2, String> = tails(400n, s)
    c : U32 <- Heap.pages()
    IO.print(few(b, c))
    IO.print(U32.show((count(ts, 0) + hash(s, 1) : U32)))

#|True
#|2690486273
#|True
#|491068952
