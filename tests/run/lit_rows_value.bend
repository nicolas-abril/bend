# a match on a word spelled bit by bit, as a value: the compiler makes it a
# row (lits_rows) inside a term it may run or copy (a closed call, a call
# with a known function), where the row has to be the match again
import Base

def hof(f: U32 -> U32, x: U32) -> U32:
  f(x)

def twice(~f: U32 -> U32, n: Nat, x: U32) -> U32:
  match n:
    case 0n: x
    case 1n+p: twice(~f, p, f(x))

def five() -> U32 -> U32:
  \{U32: \{WCon: \{True: \{WCon: \{False: \{WCon: \{True: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WNil: 10}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}}

def top() -> U32 -> U32:
  \{U32: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{True: \{WNil: 0}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}; b => t => 2147483648}}}

def main() -> IO(Unit):
  do IO<Unit>:
    IO.print(U32.show(hof(\{U32: \{WCon: \{True: \{WCon: \{False: \{WCon: \{True: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WNil: 10}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}}, 5)))
    IO.print(U32.show(hof(\{U32: \{WCon: \{True: \{WCon: \{False: \{WCon: \{True: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WNil: 10}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}; b => t => 7}}}, 4)))
    w : List<String> <- IO.args()
    +n : U32 = U32.from_nat(List.length(&1, String, w))
    IO.print(U32.show(hof(five(), U32.add(n, 4))))
    IO.print(U32.show(hof(top(), U32.add(n, 2147483647))))
    IO.print(U32.show(twice(~top(), 3n, n)))
    IO.print(U32.show(twice(~({\{U32: \{WCon: \{False: \{WCon: \{True: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WCon: \{False: \{WNil: 3}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}; b => t => 2}}} : U32 -> U32}), 4n, n)))

#|10
#|7
#|10
#|0
#|2147483648
#|3
