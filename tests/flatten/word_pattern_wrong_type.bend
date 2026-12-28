# a word a match has decided is reported where it is named, as the literal's
# type and not as its bits
import Base

def f(+x: F32) -> U32:
  match x:
    case 1.5: x
    case _: 0

#|SOME PROOFS FAIL
#|Error:
#|- expected : U32
#|- observed : F32
#|Location: f
#|6 |   match x:
#|7>|     case 1.5: x
#|  |               ^
#|8 |     case _: 0
#|exit 1
