# A String's node put back on its tail and handed to another def, which has
# room for a node of the caller's: the loop over the packed String reads by
# cursor and has no node to give.
import Base

def pair(s: String) -> List<&2, String>:
  match s:
    case SCon{_, SCon{_, SCon{_, +t}}}: t <> SCon{'a', t} <> Nil{}
    case +r: r <> SCon{'é', SCon{'€', r}} <> Nil{}

def second(xs: List<&2, String>) -> String:
  match xs:
    case _ <> t <> _: t
    case _: ""

def front(s: String) -> String:
  match s:
    case SNil{}: "none"
    case SCon{'b', SCon{_, t}}: t
    case r: second(pair(r))

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def turns(n: Nat, s: String, +a: U32) -> U32:
  match n:
    case 0n: hash(s, a)
    case 1n+p:
      +r = front(s)
      turns(p, SCon{'c', SCon{'b', r}}, hash(r, a))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(turns(9n, "b", k)))
    IO.print(U32.show(turns(9n, SCon{Chr{(97 + k : U32)}, "xyzéab€cd"}, k)))
    IO.print(U32.show(turns(5n, SCon{Chr{(98 + k : U32)}, ""}, k)))
    IO.print(U32.show(turns(5n, "", k)))

#|371375258
#|18945984
#|1262961914
#|3144943665
