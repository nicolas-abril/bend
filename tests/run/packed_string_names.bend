# A def's loop over a String by cursor has a slow half, a C function of its
# own: its name is no other def's.

import Base

def hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: a
    case SCon{Chr{c}, r}: hash(r, (a * 31 + c + 7 : U32))

def hash.far(n: Nat, +a: U32) -> U32:
  match n:
    case 0n: a
    case 1n+p: hash.far(p, (a * 3 + 1 : U32))

# of the slow half's type, too
def hash_far(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: 0
    case SCon{Chr{c}, r}: hash_far(r, (a + 1 : U32))

def far_hash(s: String, +a: U32) -> U32:
  match s:
    case SNil{}: (a * 7 : U32)
    case SCon{Chr{c}, r}: far_hash(r, (a * 5 + c : U32))

def main() -> IO(Unit):
  do IO<Unit>:
    args : List<String> <- IO.args()
    +k : U32 = U32.from_nat(List.length(&1, String, args))
    IO.print(U32.show(hash(SCon{Chr{(97 + k : U32)}, "bc"}, 1)))
    IO.print(U32.show(hash.far(U32.to_nat((3 + k : U32)), 2)))
    IO.print(U32.show(hash_far(SCon{Chr{(97 + k : U32)}, "bc"}, 1)))
    IO.print(U32.show(far_hash(SCon{Chr{(97 + k : U32)}, "bc"}, 1)))

#|134057
#|202
#|0
#|22148
