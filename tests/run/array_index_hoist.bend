# bounds that reach a loop from outside it: a countdown through a helper
# cycle, an index made before the loop, checks of a short inner loop or of
# a straight helper made once by the loop around it, and arrays handed back
# by an inner loop. Each shape runs in range (no masks) and out of it: an
# array shorter than the loop, a size 1 array, an index past 2^32 and a
# row * stride past 2^32 all wrap as the masks do
import Base

# a count the compiler cannot read: no loop here is unrolled
def zero(r: Array<U32> & U32) -> U32:
  (a, x) = r
  x

def nat(+k: U32) -> Nat:
  U32.to_nat((k + zero(Array.get(U32, [0 : U32*1n], 0)) : U32))

def num(+k: U32) -> U32:
  (k + zero(Array.get(U32, [0 : U32*1n], 0)) : U32)

# n cells from i, the countdown through a helper (sum.at gets the rest)
@unsafe def sum.at(n: Nat, +i: U32, +acc: U32, r: Array<U32> & U32) -> U32:
  (a, +x) = r
  sum.go(n, (i + 1 : U32), (acc * 31 + x : U32), a)

@unsafe def sum.go(n: Nat, +i: U32, +acc: U32, a: Array<U32>) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      sum.at(p, i, acc, a[i])

def sum(+n: U32, a: Array<U32>) -> U32:
  sum.go(nat(n), 0, 7, a)

# a[i] <- i * k + 1 for n cells from i, the step in a helper
@unsafe def fill.at(p: Nat, +i: U32, +k: U32, a: Array<U32>) -> Array<U32>:
  fill(p, (i + 1 : U32), k, a[i] <- (i * k + 1 : U32))

@unsafe def fill(n: Nat, +i: U32, +k: U32, a: Array<U32>) -> Array<U32>:
  match n:
    case 0n:
      a
    case 1n+p:
      fill.at(p, i, k, a)

# the first index made outside, passed on as s + 1
def fill1(+n: U32, +s: U32, a: Array<U32>) -> Array<U32>:
  fill(nat(n), (s + 1 : U32), 3, a)

type Two is Type:
  Two{a: Array<U32>, c: Array<U32>}

# c[at + j] <- c[at + j] + a[j + o] for w cells: a loop of a few turns
@unsafe def row.at(n: Nat, +at: U32, +j: U32, +o: U32, c: Array<U32>, r: Array<U32> & U32) -> Two:
  (a, +x) = r
  row.put(n, at, j, o, a, x, c[(at + j : U32)])

@unsafe def row.put(n: Nat, +at: U32, +j: U32, +o: U32, a: Array<U32>, +x: U32, r: Array<U32> & U32) -> Two:
  (c, +y) = r
  row(n, at, (j + 1 : U32), o, a, c[(at + j : U32)] <- (y * 3 + x : U32))

@unsafe def row(n: Nat, +at: U32, +j: U32, +o: U32, a: Array<U32>, c: Array<U32>) -> Two:
  match n:
    case 0n:
      Two{a, c}
    case 1n+p:
      row.at(p, at, j, o, c, a[(j + o : U32)])

# h rows of w from row r: the rows' checks are made once, by this loop
def rows(n: Nat, +r: U32, +w: U32, +o: U32, t: Two) -> Two:
  match n:
    case 0n:
      t
    case 1n+p:
      Two{a, c} = t
      rows(p, (r + 1 : U32), w, o, row(nat(w), (r * w : U32), 0, o, a, c))

def both(+n: U32, t: Two) -> U32:
  Two{a, c} = t
  (sum(17, a) * 17 + sum(n, c) : U32)

def grid(+h: U32, +r: U32, +w: U32, +o: U32, a: Array<U32>, c: Array<U32>) -> U32:
  both(130, rows(nat(h), r, w, o, Two{a, c}))

def a16() -> Array<U32>:
  fill(nat(16), 0, 5, [0 : U32*16n])

# three cells from i, in a helper that does not loop
def get3.b(+x: U32, +y: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +z) = r
  (a, (x * 7 + y * 5 + z : U32))

def get3.a(+i: U32, +x: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +y) = r
  get3.b(x, y, a[(i + 2 : U32)])

def get3(+i: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +x) = r
  get3.a(i, x, a[(i + 1 : U32)])

def tri.go(n: Nat, +i: U32, +acc: U32, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      (a, +v) = r
      tri.go(p, (i + 1 : U32), (acc * 13 + v : U32), get3((i + 1 : U32), a[(i + 1 : U32)]))

def tri(+n: U32, +s: U32, a: Array<U32>) -> U32:
  tri.go(nat(n), s, 1, get3(s, a[s]))

# an inner loop that hands its two arrays back swapped on odd counts: the
# loop around it may not take the first for the one it passed
def swap(n: Nat, +i: U32, t: Two) -> Two:
  match n:
    case 0n:
      t
    case 1n+p:
      Two{a, c} = t
      swap(p, (i + 1 : U32), Two{c[i] <- (i + 2 : U32), a})

@unsafe def swaps(n: Nat, +k: U32, t: Two) -> Two:
  match n:
    case 0n:
      t
    case 1n+p:
      swaps.k(p, k, swap(nat((k % 3 : U32)), 0, t))

@unsafe def swaps.k(n: Nat, +k: U32, t: Two) -> Two:
  Two{a, c} = t
  swaps(n, (k + 1 : U32), Two{a[(k * 5 : U32)] <- k, c[k] <- (k + 9 : U32)})

def swapped(+n: U32) -> U32:
  both(9, swaps(nat(n), 0, Two{[1 : U32*128n], [2 : U32*4n]}))

# a literal index past the end, in a loop whose other index (i & 3) stays
# in range: cell 5 of 4 is cell 1
@unsafe def lit.b(n: Nat, +i: U32, +acc: U32, +x: U32, r: Array<U32> & U32) -> U32:
  (a, +y) = r
  lit(n, (i + 1 : U32), (acc * 3 + x * 5 + y : U32), a)

@unsafe def lit.a(n: Nat, +i: U32, +acc: U32, r: Array<U32> & U32) -> U32:
  (a, +x) = r
  lit.b(n, i, acc, x, a[U32.and(i, 3)])

@unsafe def lit(n: Nat, +i: U32, +acc: U32, a: Array<U32>) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      lit.a(p, i, acc, a[5])

# an inner loop's arrays read by the loop around it: on odd k they come back
# swapped, so the short one is read where the long one was
@unsafe def sw.x(n: Nat, +k: U32, +acc: U32, c: Array<U32>, r: Array<U32> & U32) -> U32:
  (a, +x) = r
  sw.go(n, (k + 1 : U32), (acc * 7 + x : U32), Two{a, c})

@unsafe def sw.at(n: Nat, +k: U32, +acc: U32, t: Two) -> U32:
  Two{a, c} = t
  sw.x(n, k, acc, c, a[k])

@unsafe def sw.go(n: Nat, +k: U32, +acc: U32, t: Two) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      sw.at(p, k, acc, swap(nat((k % 2 : U32)), 0, t))

# the countdown's predecessor as the index, one cell past the end at most
@unsafe def down.at(+n: Nat, +acc: U32, r: Array<U32> & U32) -> U32:
  (a, +x) = r
  down(n, (acc * 5 + x : U32), a)

@unsafe def down(+n: Nat, +acc: U32, a: Array<U32>) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      down.at(p, acc, a[U32.from_nat(p)])

# the last three again, each loop one def, its reads in helpers that do not
# loop: a literal index, arrays handed back swapped, a predecessor index
def lit1.b(+x: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +y) = r
  (a, (x * 5 + y : U32))

def lit1.a(+i: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +x) = r
  lit1.b(x, a[U32.and(i, 3)])

def lit1(n: Nat, +i: U32, +acc: U32, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      (a, +v) = r
      lit1(p, (i + 1 : U32), (acc * 3 + v : U32), lit1.a(i, a[5]))

type Read is Type:
  Read{a: Array<U32>, c: Array<U32>, x: U32}

def sw1.b(c: Array<U32>, r: Array<U32> & U32) -> Read:
  (a, +x) = r
  Read{a, c, x}

def sw1.a(+k: U32, t: Two) -> Read:
  Two{a, c} = t
  sw1.b(c, a[k])

def sw1(n: Nat, +k: U32, +acc: U32, r: Read) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      Read{a, c, +x} = r
      sw1(p, (k + 1 : U32), (acc * 7 + x : U32), sw1.a(k, swap(nat((k % 2 : U32)), 0, Two{a, c})))

# the loop itself swaps them, around a short loop that writes to the first
def put1(n: Nat, +i: U32, +x: U32, a: Array<U32>) -> Array<U32>:
  match n:
    case 0n:
      a
    case 1n+p:
      put1(p, (i + 1 : U32), x, a[i] <- (x + i : U32))

def alt1(n: Nat, +k: U32, a: Array<U32>, c: Array<U32>) -> Two:
  match n:
    case 0n:
      Two{a, c}
    case 1n+p:
      alt1(p, (k + 1 : U32), c, put1(U32.to_nat((U32.and(num(k), 1) + 1 : U32)), k, (k * 7 : U32), a))

def down1(n: Nat, +acc: U32, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+(+p):
      (a, +x) = r
      down1(p, (acc * 5 + x : U32), a[U32.from_nat(p)])

# and in loops that have a mask-free copy by themselves: a sum, whose turns
# run side by side, over a literal index and over a predecessor
def lit2.b(+i: U32, +acc: U32, +x: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +y) = r
  (a, (acc + (x * i + y : U32) : U32))

def lit2.a(+i: U32, +acc: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +x) = r
  lit2.b(i, acc, x, a[U32.and(i, 3)])

def lit2(n: Nat, +i: U32, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      zero(r)
    case 1n+p:
      (a, +acc) = r
      lit2(p, (i + 1 : U32), lit2.a(i, acc, a[5]))

def down2.a(+k: U32, +acc: U32, r: Array<U32> & U32) -> Array<U32> & U32:
  (a, +x) = r
  (a, (acc + (x * (k + 3 : U32) : U32) : U32))

def down2(n: Nat, r: Array<U32> & U32) -> U32:
  match n:
    case 0n:
      zero(r)
    case 1n+(+p):
      (a, +acc) = r
      down2(p, down2.a(U32.from_nat(p), acc, a[U32.from_nat(p)]))

# five writes a turn, to two arrays that change places each turn
def one(+i: U32, +x: U32, a: Array<U32>) -> Array<U32>:
  a[i] <- x

def five(+k: U32, a: Array<U32>) -> Array<U32>:
  one((k + 4 : U32), k, one((k + 3 : U32), 5, one((k + 2 : U32), k, one((k + 1 : U32), 7, one(k, 9, a)))))

def alt2(n: Nat, +k: U32, t: Two) -> Two:
  match n:
    case 0n:
      t
    case 1n+p:
      Two{a, c} = t
      alt2(p, (k + 1 : U32), Two{c, five(k, a)})

# (and to one that stays: past the end on its last turns, or past 2^32)
def fives(n: Nat, +k: U32, a: Array<U32>) -> Array<U32>:
  match n:
    case 0n:
      a
    case 1n+p:
      fives(p, (k + 1 : U32), five(k, a))

def main() -> IO(Unit):
  do IO<Unit>:
    # through a helper cycle: in range, past the end, size 1, from 2^32 - 6
    IO.print(U32.show(sum(32, fill(nat(32), 0, 3, [0 : U32*32n]))))
    IO.print(U32.show(sum(40, fill(nat(40), 20, 3, [0 : U32*32n]))))
    IO.print(U32.show(sum(3, fill(nat(20), 0, 5, [0 : U32*1n]))))
    IO.print(U32.show(sum(32, fill1(30, num(4294967289), [0 : U32*32n]))))
    # a short row loop under the rows: in range, past c's end, past a's end,
    # a size 1 a, row * stride past 2^32
    IO.print(U32.show(grid(20, 0, 5, 0, a16(), [0 : U32*128n])))
    IO.print(U32.show(grid(20, 0, 5, 0, a16(), [0 : U32*64n])))
    IO.print(U32.show(grid(20, 0, 5, 14, a16(), [0 : U32*128n])))
    IO.print(U32.show(grid(20, 0, 5, 0, [3 : U32*1n], [0 : U32*128n])))
    IO.print(U32.show(grid(20, num(858993457), 5, 0, a16(), [0 : U32*128n])))
    # a straight helper in a loop: in range, its last reads past the end
    IO.print(U32.show(tri(20, 0, fill(nat(32), 0, 7, [0 : U32*32n]))))
    IO.print(U32.show(tri(30, 0, fill(nat(32), 0, 7, [0 : U32*32n]))))
    IO.print(U32.show(tri(20, num(4294967290), fill(nat(32), 0, 7, [0 : U32*32n]))))
    # arrays handed back swapped: c is the short one
    IO.print(U32.show(swapped(40)))
    # a literal index: in range, then past a short array's end
    IO.print(U32.show(lit(nat(20), 0, 1, fill(nat(8), 0, 3, [0 : U32*8n]))))
    IO.print(U32.show(lit(nat(20), 0, 1, fill(nat(4), 0, 3, [0 : U32*4n]))))
    # swapped arrays read by the outer loop: c is the short one
    IO.print(U32.show(sw.go(nat(40), 0, 1, Two{fill(nat(64), 0, 3, [0 : U32*64n]), fill(nat(4), 0, 5, [0 : U32*4n])})))
    # a predecessor index: all cells, then one past the end in the loop
    IO.print(U32.show(down(nat(32), 1, fill(nat(32), 0, 3, [0 : U32*32n]))))
    IO.print(U32.show(down(nat(34), 1, fill(nat(32), 0, 3, [0 : U32*32n]))))
    # one def a loop: in range, then past the end
    IO.print(U32.show(lit1(nat(20), 0, 1, (fill(nat(8), 0, 3, [0 : U32*8n]), 2))))
    IO.print(U32.show(lit1(nat(20), 0, 1, (fill(nat(4), 0, 3, [0 : U32*4n]), 2))))
    IO.print(U32.show(sw1(nat(40), 0, 1, Read{fill(nat(64), 0, 3, [0 : U32*64n]), fill(nat(4), 0, 5, [0 : U32*4n]), 2})))
    IO.print(U32.show(both(4, alt1(nat(40), 0, [1 : U32*64n], [2 : U32*4n]))))
    IO.print(U32.show(down1(nat(32), 1, (fill(nat(32), 0, 3, [0 : U32*32n]), 2))))
    IO.print(U32.show(down1(nat(33), 1, (fill(nat(32), 0, 3, [0 : U32*32n]), 2))))
    # with copies of their own: in range, then past the end
    IO.print(U32.show(lit2(nat(20), 0, (fill(nat(8), 0, 3, [0 : U32*8n]), 2))))
    IO.print(U32.show(lit2(nat(20), 0, (fill(nat(4), 0, 3, [0 : U32*4n]), 2))))
    IO.print(U32.show(down2(nat(32), (fill(nat(32), 0, 3, [0 : U32*32n]), 2))))
    IO.print(U32.show(down2(nat(33), (fill(nat(32), 0, 3, [0 : U32*32n]), 2))))
    IO.print(U32.show(both(4, alt2(nat(40), 0, Two{[1 : U32*64n], [2 : U32*4n]}))))
    IO.print(U32.show(sum(64, fives(nat(60), 0, [1 : U32*64n]))))
    IO.print(U32.show(sum(64, fives(nat(61), 0, [1 : U32*64n]))))
    IO.print(U32.show(sum(64, fives(nat(40), num(4294967270), [1 : U32*64n]))))
#|1928594999
#|923979715
#|303865
#|1981644628
#|1790911742
#|3061395052
#|1222811454
#|3097034499
#|2427331614
#|2415092899
#|2060288662
#|3301482315
#|176226652
#|1026244007
#|3796894407
#|3362693417
#|570195697
#|2707593374
#|2127815643
#|1619710031
#|931530413
#|2252804902
#|3664276478
#|2069066423
#|3152
#|872
#|36306
#|36341
#|626752347
#|3509108401
#|4269584411
#|1968820053
