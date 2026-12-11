# io (io_read_array): File.read_array reads a file's bytes as they are,
# 0..255 one cell each, into a new Array<U32> of depth d, the cells past
# them 0, beside how many came. A file is written with "Olá\n" (the á is
# C3 A1 on disk) and read back at depth 3 (8 cells, 5 bytes), at depth 2
# (max capped at its 4 cells), past its end (0 bytes, every cell 0) and at
# depth 32 (EINVAL, nothing read).
import Base

def tmp(salt: U32) -> String:
  "/tmp/bend_t_io_read_array_" ++ U32.show(salt)

def cells(n: Nat, +i: U32, r: Array<U32> & U32) -> String:
  match n:
    case 0n:
      (a, x) = r
      ""
    case 1n+k:
      (a, +x) = r
      " " ++ U32.show(x) ++ cells(k, (i + 1 : U32), Array.get(U32, a, (i + 1 : U32)))

def shown(+c: U32, r: Array<U32> & U32) -> String:
  (a, +n) = r
  U32.show(n) ++ ":" ++ cells(U32.to_nat(c), 0, Array.get(U32, a, 0))

def write_go(w: File & Result<&1, &1, U32 & String, Unit>) -> IO(Unit):
  (f, r) = w
  do IO<Unit>:
    u : Unit <- IO.pass(Unit, r)
    File.close(f)

def read_go(+c: U32, m: File & Result<&1, &1, U32 & String, Array<U32> & U32>) -> IO(File):
  (f, r) = m
  match r:
    case Done{got}:
      do IO<File>:
        p : Unit <- IO.print(shown(c, got))
        return f
    case Fail{err}:
      (+code, text) = err
      do IO<File>:
        p : Unit <- IO.print("fail " ++ U32.show(code))
        return f

def read_at(+d: U32, +c: U32, +max: U32, f: File) -> IO(File):
  do IO<File>:
    m : File & Result<&1, &1, U32 & String, Array<U32> & U32> <- File.read_array(f, d, max)
    read_go(c, m)

def main() -> IO(U32):
  do IO<U32>:
    +salt : U32 <- IO.try(U32, IO.random_u32())
    f : File <- IO.try(File, File.open(tmp(salt), "w"))
    w : File & Result<&1, &1, U32 & String, Unit> <- File.write(f, "Olá\n")
    x : Unit <- write_go(w)
    g : File <- IO.try(File, File.open(tmp(salt), "r"))
    g1 : File <- read_at(3, 8, 64, g)
    y : Unit <- File.close(g1)
    h : File <- IO.try(File, File.open(tmp(salt), "r"))
    h1 : File <- read_at(2, 4, 64, h)
    h2 : File <- read_at(32, 0, 64, h1)
    h3 : File <- read_at(1, 2, 64, h2)
    h4 : File <- read_at(1, 2, 64, h3)
    z : Unit <- File.close(h4)
    gone : Result<&1, &1, U32 & String, U32 & (String & String)> <-
      Process.run("rm", ["-f", tmp(salt)], "", 128, 1000)
    return 0

#|5: 79 108 195 161 10 0 0 0
#|4: 79 108 195 161
#|fail 22
#|1: 10 0
#|0: 0 0
