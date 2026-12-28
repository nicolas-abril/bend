import Base

# A spin that walks a shared list of records gets a borrowed copy. Its records
# are unpacked into a callee's flat parameters, and the list inside each one
# is consumed there: the borrowed copy must count that list once more.

type P is Data:
  P{n: U32, xs: List<&2, U32>}

def sum(xs: List<&2, U32>, +acc: U32) -> U32:
  match xs:
    case Nil{}:
      acc
    case Con{h, t}:
      sum(t, (acc + h : U32))

# the first c items summed into x, and the rest (which escapes: lead owns ts)
def lead(ts: List<&2, U32>, c: Nat, +x: U32) -> List<&2, U32> & U32:
  match ts c:
    case Nil{} _:
      (Nil{}, x)
    case Con{h, rest} 0n:
      (Con{h, rest}, x)
    case Con{h, rest} 1n+m:
      lead(rest, m, (x + h : U32))

def tail.at(r: List<&2, U32> & U32) -> U32:
  (ts, +x) = r
  (x + 3 * sum(ts, 0) : U32)

def use(p: P) -> U32:
  P{+n, xs} = p
  tail.at(lead(xs, 2n, n))

def walk(ps: List<&2, P>, +acc: U32) -> U32:
  match ps:
    case Nil{}:
      acc
    case Con{p, rest}:
      walk(rest, (acc + use(p) : U32))

def junk(c: Nat, +i: U32) -> List<&2, U32>:
  match c:
    case 0n:
      Nil{}
    case 1n+r:
      Con{(i * 7 : U32), junk(r, (i + 1 : U32))}

def loop(c: Nat, +ps: List<&2, P>, +acc: U32) -> U32:
  match c:
    case 0n:
      acc
    case 1n+r:
      +a = walk(ps, acc)
      loop(r, ps, (a + sum(junk(16n, a), 0) : U32))

def rows(c: Nat, +i: U32) -> List<&2, P>:
  match c:
    case 0n:
      Nil{}
    case 1n+r:
      Con{P{i, [i, (i + 1 : U32), (i + 2 : U32), (i * 5 : U32), (i * 9 : U32)]}, rows(r, (i + 1 : U32))}

def main() -> IO(Unit):
  do IO<Unit>:
    +ps : List<&2, P> <- IO.pure(List<&2, P>, rows(8n, 1))
    IO.print(U32.show(loop(64n, ps, 0)))
#|3010932736
