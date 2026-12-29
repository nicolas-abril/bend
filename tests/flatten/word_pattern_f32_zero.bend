# 0.0 and -0.0 are equal as numbers and not as words: no proof says they are
import Base

def neg() -> F32:
  F32{WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{False{}, WCon{True{}, WNil{}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}

def no(+x: F32) -> {x == neg() : F32}:
  match x:
    case 0.0: {==}
    case _: ?TODO

#|SOME PROOFS FAIL
#|Error:
#|- expected : 0.0
#|- observed : -0.0
#|Location: no
#| 8 |   match x:
#| 9>|     case 0.0: {==}
#|   |               ^^^^
#|10 |     case _: ?TODO
#|Note: the left side of the equality is the expected, the right side is the observed.
#|exit 1
