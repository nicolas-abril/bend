# a word a match has decided is the parameter itself, so a call on it does
# not shrink
import Base

def spin(+n: U32) -> Empty:
  match n:
    case 5: spin(n)
    case +k: spin(5)

#|SOME PROOFS FAIL
#|Error:
#|- expected : a call smaller than spin(5) (arguments are read left to right: each passed unchanged until one shrinks)
#|- observed : spin(5)
#|Location: spin
#|6 |   match n:
#|7>|     case 5: spin(n)
#|  |             ^^^^
#|8 |     case +k: spin(5)
#|exit 1
