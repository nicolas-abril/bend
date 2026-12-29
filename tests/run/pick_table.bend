# A match on an enumeration whose default arm covers several constructors, as
# a table: words, floats, constructors, and the default's constructors first,
# last or between the arms'
import Base

type Day is Data:
  Mon{}
  Tue{}
  Wed{}
  Thu{}
  Fri{}
  Sat{}
  Sun{}

def day(k: U32) -> Day:
  match k:
    case 0:
      Mon{}
    case 1:
      Tue{}
    case 2:
      Wed{}
    case 3:
      Thu{}
    case 4:
      Fri{}
    case 5:
      Sat{}
    case _:
      Sun{}

def last(d: Day) -> U32:
  match d:
    case Mon{}:
      11
    case Tue{}:
      12
    case Wed{}:
      13
    case _:
      99

def first(d: Day) -> U32:
  match d:
    case Fri{}:
      21
    case Sat{}:
      22
    case Sun{}:
      23
    case _:
      88

def between(d: Day) -> F32:
  match d:
    case Mon{}:
      0.5
    case Wed{}:
      F32.neg(0.0)
    case Fri{}:
      1.5
    case Sun{}:
      2.5
    case _:
      7.0

def next(d: Day) -> Day:
  match d:
    case Fri{}:
      Mon{}
    case Sat{}:
      Mon{}
    case Mon{}:
      Tue{}
    case Tue{}:
      Wed{}
    case Wed{}:
      Thu{}
    case _:
      Fri{}

def go(n: Nat, +i: U32) -> String:
  match n:
    case 0n:
      ""
    case 1n++n:
      +d = day((i * 3 % 7 : U32))
      U32.show(last(d)) ++ " " ++ U32.show(first(d)) ++ " "
        ++ U32.show(F32.bits(between(d))) ++ " " ++ U32.show(last(next(d))) ++ " "
        ++ U32.show(first(next(d))) ++ "\n" ++ go(n, (i + 1 : U32))

def main() -> IO(Unit):
  IO.print(go(8n, 0))

#|11 88 1056964608 12 88
#|99 88 1088421888 99 21
#|99 23 1075838976 99 21
#|13 88 2147483648 99 88
#|99 22 1088421888 11 88
#|12 88 1088421888 13 88
#|99 21 1069547520 11 88
#|11 88 1056964608 12 88
