# io (io_foreign_string_nodes): a foreign def's C walks a String's nodes by
# hand (term_peek, ctr_take), as bend2-libs posix-at does to get a path's
# bytes for fstatat, openat and the rest. With Strings packed (a literal a
# view, a built String a block, a shared one a slice) that C read a block
# as a node: a path came out as garbage, and the tar demo, which walks its
# directories through posix-at, failed with "in: Cannot stat". A packed
# String now goes to foreign C from outside the runtime as plain nodes;
# the C answers the path's type (1 file, 2 directory, 0 none) times 1000
# plus the bytes it read, or 9999 if a char is past 255 or the walk ends on
# something that is not a String.
import Base

def path.kind(p: String) -> IO(U32):
  import "./foreign_string_nodes.c"
  import "./foreign_string_nodes.js"

def dots(n: Nat) -> String:
  match n:
    case 0n:
      "."
    case 1n+p:
      SCon{'.', SCon{'/', dots(p)}}

def both(+p: String) -> IO(Unit):
  do IO<Unit>:
    a : U32 <- path.kind(p)
    b : U32 <- path.kind(p)
    IO.print(U32.show(a) ++ " " ++ U32.show(b) ++ " " ++ p)

def main() -> IO(Unit):
  do IO<Unit>:
    a : U32 <- path.kind(".")
    Unit <- IO.print(U32.show(a))
    b : U32 <- path.kind("./" ++ ".")
    Unit <- IO.print(U32.show(b))
    c : U32 <- path.kind(dots(3n))
    Unit <- IO.print(U32.show(c))
    d : U32 <- path.kind(String.reverse("niam-on/."))
    Unit <- IO.print(U32.show(d))
    e : U32 <- path.kind("./no-" ++ SCon{Char.from_u32(233), SNil{}})
    Unit <- IO.print(U32.show(e))
    both("./" ++ "./.")

#|2001
#|2003
#|2007
#|9
#|6
#|2005 2005 ././.
