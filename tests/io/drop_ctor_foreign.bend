# drop: a default constructor that every match takes as the other at zero
# fields stays where a foreign def's type names the datatype: its C and JS
# build and read both constructors by name.
import Base

type Cnt is Data:
  Cnt0{}
  Cnt{n: U32}

law cnt.make:
  U32 -> IO(Cnt)

def cnt.make(n):
  import "./drop_ctor_foreign.c"
  import "./drop_ctor_foreign.js"

law cnt.kind:
  Cnt -> IO(U32)

def cnt.kind(c):
  import "./drop_ctor_foreign.c"
  import "./drop_ctor_foreign.js"

def cnt.get(c: Cnt) -> U32:
  match c:
    case Cnt0{}:
      0
    case Cnt{n}:
      n

def main() -> IO(Unit):
  do IO<Unit>:
    a : Cnt <- cnt.make(0)
    b : Cnt <- cnt.make(7)
    k : U32 <- cnt.kind(Cnt0{})
    l : U32 <- cnt.kind(Cnt{0})
    IO.print(U32.show(cnt.get(a)))
    IO.print(U32.show(cnt.get(b)))
    IO.print(U32.show(k))
    IO.print(U32.show(l))

#|0
#|7
#|10
#|20
