# a constructor short of a field, with a wrong field too: the count comes first
import Base

type P3 is Type:
  P3{a: U32, -b: U32, c: U32}

def main() -> P3:
  P3{True{}, 1}

#|SOME PROOFS FAIL
#|Error:
#|- expected : P3 with 3 fields
#|- observed : P3{True{}, 1}
#|Location: main
#|7 | def main() -> P3:
#|8>|   P3{True{}, 1}
#|  |   ^^^^^^^^^^^^^
#|9 | 
#|exit 1
