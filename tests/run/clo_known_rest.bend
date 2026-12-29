import Base

# end's call of step gets a copy with its list known, one variable long: the
# match on that variable is applied to it, and its arms take the arguments
# past it. Its type was lost there, and the build stopped.
def step(n: Nat, p: String, q: String, xs: List<&2, String>, a: U32) -> String:
  match n p q xs:
    case 0n _ +z _: z
    case _ _ SCon{_, _} Con{SCon{_, _}, Con{s, _}}: s
    case _ _ SCon{_, t} _: t
    case 1n+m +z _ r: step(m, z, z, r, 1)

def end(n: Nat, p: String) -> String:
  match n p:
    case 0n +z: step(2n, z, z, Con{z, Nil{}}, 1)
    case _ z: z

# the same with a match on a word past the variable, and one answered True
def word(n: Nat, xs: List<&2, String>, w: U32, b: Bool, +a: U32) -> U32:
  match n xs w b:
    case 1n+m Con{SCon{Chr{c}, _}, Nil{}} 3 True{}: (a * 7 + c : U32)
    case 1n+m r 3 b: word(m, r, 3, b, (a + 1 : U32))
    case 1n+m r _ b: word(m, r, 3, b, (a + 2 : U32))
    case _ _ _ _: a

def words(+s: String, +k: U32) -> U32:
  +x : U32 = word(3n, Con{s, Nil{}}, 5, True{}, k)
  +y +z = word(3n, Con{s, Nil{}}, 3, True{}, k) word(3n, Con{s, Nil{}}, k, False{}, x)
  (x * 10000 + y * 100 + z : U32)

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    +s : String = U32.show((k + 123 : U32))
    IO.print(end(U32.to_nat((k - k : U32)), s))
    IO.print(U32.show(words(s, k)))

#|24
#|705674
