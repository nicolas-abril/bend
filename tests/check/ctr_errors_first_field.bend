# two fields are wrong: the first one, by its place, is the one reported
import Base

type P3 is Type:
  P3{a: U32, -b: U32, c: U32}

def main() -> P3:
  P3{1, True{}, 0n}

#|SOME PROOFS FAIL
#|Error:
#|- expected : U32
#|- observed : Bool
#|Location: main
#|7 | def main() -> P3:
#|8>|   P3{1, True{}, 0n}
#|  |         ^^^^^^
#|9 | 
#|exit 1
