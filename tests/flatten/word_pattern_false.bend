# a match that decides a word's 32 bits knows that word and no other: the
# last arm holds of no word but 2147483648
import Base

def high(+x: U32) -> U32:
  match x:
    case 2147483648: x
    case +o: o

def yes(+x: U32) -> {high(x) == high(x) : U32}:
  match x:
    case 2147483648: {==}
    case _: {==}

def no(+x: U32) -> {x == 2147483649 : U32}:
  match x:
    case 2147483649: {==}
    case 2147483648: {==}
    case _: ?TODO

#|SOME PROOFS FAIL
#|Error:
#|- expected : 2147483648
#|- observed : 2147483649
#|Location: no
#|17 |     case 2147483649: {==}
#|18>|     case 2147483648: {==}
#|   |                      ^^^^
#|19 |     case _: ?TODO
#|Note: the left side of the equality is the expected, the right side is the observed.
#|exit 1
