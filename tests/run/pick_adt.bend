# Picks on any datatype: a match whose arms are words. Arms that read no
# field (a List's, a Maybe's, a tree's tag; 2, 3 and 5 constructors, a
# default arm) on a node lent and owned (an owned node is dropped once, as
# each arm would), packed constructors (a Nil, a one-word leaf) next to
# nodes; arms that read word fields of a lent node where every constructor's
# node holds that word (a select) and where one does not (an immediate
# constructor, a shorter node: a branch); an owned node whose arms read
# fields (a branch); Maybe<U32> and a record-like sum of words (no node);
# picks in loops' carried values and in tails, on the host and the device
import Base

type Expr is Data:
  Num{v: U32}
  Add{l: Expr, r: Expr}
  Neg{e: Expr}

type Op is Data:
  OLit{v: U32}
  OAdd{l: Op, r: Op}
  OSub{l: Op, r: Op}
  OMul{l: Op, r: Op}
  ONeg{e: Op}

# every constructor's node holds w at word 0
type Wt is Data:
  WLeaf{w: U32, x: U32}
  WNode{w: U32, l: Wt, r: Wt}

# Wt's twin, only ever owned
type Wo is Data:
  OLeaf{w: U32, x: U32}
  ONode{w: U32, l: Wo, r: Wo}

# an immediate constructor: its w is in no node
type Wt2 is Data:
  W2Nil{}
  W2Node{w: U32, l: Wt2, r: Wt2}

# z at word 2: WA's node is two words
type Wt3 is Data:
  WA{x: U32, y: U32}
  WB{l: Wt3, r: Wt3, z: U32}

# a packed constructor whose word is a far address: a node's field read
# under its test only
type Pk is Data:
  PNum{v: U32}
  PNode{w: U32, l: Pk, r: Pk}

type Shape is Data:
  Circle{r: U32}
  Rect{w: U32, h: U32}
  Tri{a: U32, b: U32, c: U32}

# tag-only: List, 2 arms
def is_nil(xs: List<U32>) -> U32:
  match xs:
    case []:
      1
    case _ <> _:
      0

# tag-only: 3 arms, a packed Num and nodes
def kind(e: Expr) -> U32:
  match e:
    case Num{_}:
      10
    case Add{_, _}:
      20
    case Neg{_}:
      30

# tag-only with a default, 5 constructors
def is_arith(o: Op, +k: U32) -> U32:
  match o:
    case OAdd{_, _}:
      (k + 1 : U32)
    case OSub{_, _}:
      (k + 2 : U32)
    case _:
      k

def op_code(o: Op) -> U32:
  match o:
    case OLit{_}: 5
    case OAdd{_, _}: 6
    case OSub{_, _}: 7
    case OMul{_, _}: 8
    case ONeg{_}: 9

# Maybe<U32>: no node, arms read the field
def get_or(m: Maybe<U32>, +d: U32) -> U32:
  match m:
    case Some{v}:
      (v + 1 : U32)
    case None{}:
      d

def is_some(m: Maybe<U32>) -> Bool:
  match m:
    case Some{_}:
      True{}
    case None{}:
      False{}

# a sum of words: no node
def area(s: Shape) -> U32:
  match s:
    case Circle{r}:
      (r * 3 : U32)
    case Rect{w, h}:
      (w * h : U32)
    case Tri{a, b, c}:
      (a + (b + c : U32) : U32)

# field reads where every node holds the word: a select
def weight(t: Wt) -> U32:
  match t:
    case WLeaf{w, x}:
      (w + x : U32)
    case WNode{w, _, _}:
      (w * 2 : U32)

# the same reads where a constructor has no node, or a shorter one: branches
def weight2(t: Wt2) -> U32:
  match t:
    case W2Nil{}:
      0
    case W2Node{w, _, _}:
      (w * 2 : U32)

def zed(t: Wt3) -> U32:
  match t:
    case WA{x, _}:
      x
    case WB{_, _, z}:
      (z + 1 : U32)

# a packed constructor's field: no load
def num_or(e: Expr, +d: U32) -> U32:
  match e:
    case Num{v}:
      v
    case _:
      d

def pk_w(t: Pk, +d: U32) -> U32:
  match t:
    case PNum{v}:
      (v + d : U32)
    case PNode{w, _, _}:
      w

def mk_pk.at(+m: U32, +i: U32) -> Pk:
  match m:
    case 0:
      PNum{(4294967295 - i : U32)}
    case _:
      PNode{i, PNum{1}, PNum{4294967200}}

def mk_pk(+i: U32) -> Pk:
  mk_pk.at((i % 2 : U32), i)

def range(+n: Nat, +i: U32) -> List<U32>:
  match n:
    case 0n:
      []
    case 1n+p:
      i <> range(p, (i + 1 : U32))

def build(+d: Nat, +x: U32, +m: U32) -> Expr:
  match d:
    case 0n:
      Num{x}
    case 1n+p:
      match m:
        case 0:
          Add{build(p, (x + 1 : U32), ((x + 1 : U32) % 3 : U32)), build(p, (x + 2 : U32), ((x + 2 : U32) % 3 : U32))}
        case 1:
          Neg{build(p, (x * 2 : U32), ((x * 2 : U32) % 3 : U32))}
        case _:
          Num{x}

def bld(+d: Nat, +x: U32) -> Expr:
  build(d, x, (x % 3 : U32))

def mk_op.at(+m: U32, +i: U32) -> Op:
  match m:
    case 0:
      OLit{i}
    case 1:
      OAdd{OLit{1}, OLit{i}}
    case 2:
      OSub{OLit{i}, OLit{2}}
    case 3:
      OMul{OLit{3}, ONeg{OLit{i}}}
    case _:
      ONeg{OLit{i}}

def mk_op(+i: U32) -> Op:
  mk_op.at((i % 5  : U32), i)

def mk_wt(+d: Nat, +i: U32) -> Wt:
  match d:
    case 0n:
      WLeaf{i, (i * 7 : U32)}
    case 1n+p:
      WNode{i, mk_wt(p, (i + 1 : U32)), WLeaf{i, i}}

def mk_wt2(+d: Nat, +i: U32) -> Wt2:
  match d:
    case 0n:
      W2Nil{}
    case 1n+p:
      W2Node{i, mk_wt2(p, (i + 1 : U32)), W2Nil{}}

def mk_wt3.at(+m: U32, +i: U32) -> Wt3:
  match m:
    case 0:
      WA{i, (i + 1 : U32)}
    case _:
      WB{WA{1, 2}, WA{3, 4}, i}

def mk_wt3(+i: U32) -> Wt3:
  mk_wt3.at((i % 2  : U32), i)

def mk_maybe.at(+m: U32, +i: U32) -> Maybe<U32>:
  match m:
    case 0:
      None{}
    case _:
      Some{(i * 5 : U32)}

def mk_maybe(+i: U32) -> Maybe<U32>:
  mk_maybe.at((i % 3  : U32), i)

def mk_shape.at(+m: U32, +i: U32) -> Shape:
  match m:
    case 0:
      Circle{i}
    case 1:
      Rect{i, (i + 2 : U32)}
    case _:
      Tri{i, 1, 2}

def mk_shape(+i: U32) -> Shape:
  mk_shape.at((i % 3  : U32), i)

# owned scrutinees: a node built here and dropped by the pick
def own_nil(+n: Nat) -> U32:
  is_nil(range(n, 3))

def own_kind(+d: Nat, +x: U32) -> U32:
  kind(bld(d, x))

def own_op(+i: U32, +k: U32) -> U32:
  is_arith(mk_op(i), k)

# an owned node whose arms read a field: a branch, each arm its own drop
def mk_wo(+d: Nat, +i: U32) -> Wo:
  match d:
    case 0n:
      OLeaf{i, (i * 7 : U32)}
    case 1n+p:
      ONode{i, mk_wo(p, (i + 1 : U32)), OLeaf{i, i}}

def own_w(t: Wo) -> U32:
  match t:
    case OLeaf{w, _}:
      w
    case ONode{w, _, _}:
      (w + 1000 : U32)

def own_weight(+d: Nat, +i: U32) -> U32:
  own_w(mk_wo(d, i))

# a loop carrying picks of every kind
def walk(+n: Nat, +i: U32, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      +e = bld(2n, i)
      +o = mk_op(i)
      +w = mk_wt((Nat.mod(U32.to_nat(i), 3n)), i)
      +a = (kind(e) + is_arith(o, i) : U32)
      +b = (op_code(o) + (weight(w) * weight(w) : U32) : U32)
      +c = (get_or(mk_maybe(i), 7) + area(mk_shape(i)) : U32)
      +f = (num_or(e, 9) + zed(mk_wt3(i)) : U32)
      +g = (weight2(mk_wt2(Nat.mod(U32.to_nat(i), 2n), i)) + own_kind(1n, i) : U32)
      +pk = mk_pk(i)
      +h = (own_op(i, 3) + (own_weight(1n, i) + (pk_w(pk, i) * pk_w(pk, 1) : U32) : U32) : U32)
      walk(p, (i + 1 : U32), (acc * 31 + (a + (b + (c + (f + (g + h : U32) : U32) : U32) : U32) : U32) : U32))

# a list's tag in a loop, lent each step
def nils(xs: List<List<U32>>, +acc: U32) -> U32:
  match xs:
    case []:
      acc
    case h <> t:
      nils(t, (acc * 3 + is_nil(h) : U32))

def lists(+n: Nat) -> List<List<U32>>:
  match n:
    case 0n:
      []
    case 1n+p:
      range(Nat.mod(n, 3n), 0) <> lists(p)

# picks at the leaves of a fork, run on the device too
def fan(+n: Nat, +i: U32) -> U32:
  match n:
    case 0n:
      +o = mk_op(i)
      +w = mk_wt(1n, i)
      (op_code(o) + (weight(w) + get_or(mk_maybe(i), 1) : U32) : U32)
    case 1n+p:
      a b = fan(p, (i * 2 : U32)) fan(p, ((i * 2 : U32) + 1 : U32))
      (a + b : U32)

def each(+n: Nat, +i: U32) -> String:
  match n:
    case 0n:
      ""
    case 1n+p:
      +e = bld(1n, i)
      +o = mk_op(i)
      +w = mk_wt(Nat.mod(U32.to_nat(i), 2n), i)
      +w2 = mk_wt2(Nat.mod(U32.to_nat(i), 2n), i)
      +t3 = mk_wt3(i)
      +pk = mk_pk(i)
      U32.show((pk_w(pk, 3) + pk_w(pk, 5) : U32)) ++ ":" ++ U32.show(kind(e)) ++ "," ++ U32.show(is_arith(o, 40)) ++ "," ++ U32.show(op_code(o))
        ++ "," ++ U32.show((weight(w) + weight(w) : U32)) ++ "," ++ U32.show((weight2(w2) * weight2(w2) : U32)) ++ ","
        ++ U32.show((zed(t3) + zed(t3) : U32)) ++ "," ++ U32.show(num_or(e, 77)) ++ ","
        ++ U32.show(get_or(mk_maybe(i), 7)) ++ "," ++ U32.show(Bool.to_u32(is_some(mk_maybe(i))))
        ++ "," ++ U32.show(area(mk_shape(i))) ++ "," ++ U32.show(own_nil(Nat.mod(U32.to_nat(i), 2n)))
        ++ "," ++ U32.show(own_kind(Nat.mod(U32.to_nat(i), 3n), i)) ++ "," ++ U32.show(own_op(i, 50))
        ++ "," ++ U32.show(own_weight(Nat.mod(U32.to_nat(i), 2n), i)) ++ "," ++ U32.show(is_nil(range(Nat.mod(U32.to_nat(i), 2n), i)))
        ++ " " ++ each(p, (i + 1 : U32))

def main.out() -> String:
  each(6n, 0) ++ "\n" ++ U32.show(walk(300n, 0, 1)) ++ "\n" ++ U32.show(nils(lists(40n), 0))
    ++ "\n" ++ U32.show(fan(6n, 0))

def main() -> IO(Unit):
  do IO<Unit>:
    Unit <- IO.print(main.out())
    IO.print(U32.show(fan!(6n, 0)))


#|6:20,40,5,0,0,0,77,7,0,0,1,10,50,0,1 2:30,41,6,4,4,4,77,6,1,3,0,30,51,1001,0 2:10,42,7,32,0,4,2,11,1,5,1,10,52,2,1 6:20,40,8,12,36,8,77,7,0,9,0,10,50,1003,0 4294967294:30,40,9,64,0,8,77,21,1,24,1,30,50,4,1 10:10,40,5,20,100,12,5,26,1,8,0,10,50,1005,0
#|805611521
#|2061903009
#|11157
#|11157
