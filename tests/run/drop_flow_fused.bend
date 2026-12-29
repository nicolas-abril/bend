import Base

# Rec's name alone is read, so a Rec travels as its name, and run's call fuses
# total with rows. The fused copy must be made from the bodies the first pass
# leaves: made before it, the copy hands Rec.name a whole record.
type Rec is Data:
  Rec{name: String, n: U32}

def Rec.name(r: Rec) -> String:
  match r:
    case Rec{s, n}: s

def rows(n: Nat, +s: String) -> List<&2, String>:
  match n:
    case 0n: Con{Rec.name(Rec{s, 1}), Nil{}}
    case 1n+p: rows(p, SCon{'a', s})

def len(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{h, r}: len(r, (a + 1 : U32))

def total(xs: List<&2, String>, +a: U32) -> U32:
  match xs:
    case Nil{}: a
    case s <> r: total(r, len(s, a))

def run(n: Nat) -> U32:
  total(rows(n, "bc"), 0)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    IO.print(U32.show(run(Nat.add(3n, List.length(&1, String, args)))))

#|6
