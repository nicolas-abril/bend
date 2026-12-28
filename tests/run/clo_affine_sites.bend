# A combinator that applies each lambda it is given at most once (br, as
# bend-assist's lib/scan writes it: a Bool picks one of two thunks) called
# from 160 places with new lambdas each, more than CLO_GROW lets br be
# copied (4096 / 28 lines). Its copies cost no code their call would not,
# so each site still gets one: in a tail and in an operand (every odd s
# adds 1 to br's answer). 2,000 steps; IO.now keeps the count out of
# constant folding.
# The output is the same where the copies are lost: then the C has br itself
# as a segment (read where the gate knows #c lines).
import Base

def br(-A: Type, c: Bool, a: Unit -> A, b: Unit -> A) -> A:
  match c:
    case True{}:
      a(Unit{})
    case False{}:
      b(Unit{})

def s0(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 3 : U32), u => U32.xor(acc, (n + 7 : U32)))

def s1(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 4 : U32), u => U32.xor(acc, (n + 8 : U32))) + 1 : U32)

def s2(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 5 : U32), u => U32.xor(acc, (n + 9 : U32)))

def s3(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 6 : U32), u => U32.xor(acc, (n + 10 : U32))) + 1 : U32)

def s4(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 7 : U32), u => U32.xor(acc, (n + 11 : U32)))

def s5(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 8 : U32), u => U32.xor(acc, (n + 12 : U32))) + 1 : U32)

def s6(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 9 : U32), u => U32.xor(acc, (n + 13 : U32)))

def s7(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 10 : U32), u => U32.xor(acc, (n + 14 : U32))) + 1 : U32)

def s8(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 11 : U32), u => U32.xor(acc, (n + 15 : U32)))

def s9(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 12 : U32), u => U32.xor(acc, (n + 16 : U32))) + 1 : U32)

def s10(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 13 : U32), u => U32.xor(acc, (n + 17 : U32)))

def s11(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 14 : U32), u => U32.xor(acc, (n + 18 : U32))) + 1 : U32)

def s12(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 15 : U32), u => U32.xor(acc, (n + 19 : U32)))

def s13(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 16 : U32), u => U32.xor(acc, (n + 20 : U32))) + 1 : U32)

def s14(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 17 : U32), u => U32.xor(acc, (n + 21 : U32)))

def s15(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 18 : U32), u => U32.xor(acc, (n + 22 : U32))) + 1 : U32)

def s16(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 19 : U32), u => U32.xor(acc, (n + 23 : U32)))

def s17(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 20 : U32), u => U32.xor(acc, (n + 24 : U32))) + 1 : U32)

def s18(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 21 : U32), u => U32.xor(acc, (n + 25 : U32)))

def s19(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 22 : U32), u => U32.xor(acc, (n + 26 : U32))) + 1 : U32)

def s20(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 23 : U32), u => U32.xor(acc, (n + 27 : U32)))

def s21(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 24 : U32), u => U32.xor(acc, (n + 28 : U32))) + 1 : U32)

def s22(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 25 : U32), u => U32.xor(acc, (n + 29 : U32)))

def s23(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 26 : U32), u => U32.xor(acc, (n + 30 : U32))) + 1 : U32)

def s24(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 27 : U32), u => U32.xor(acc, (n + 31 : U32)))

def s25(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 28 : U32), u => U32.xor(acc, (n + 32 : U32))) + 1 : U32)

def s26(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 29 : U32), u => U32.xor(acc, (n + 33 : U32)))

def s27(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 30 : U32), u => U32.xor(acc, (n + 34 : U32))) + 1 : U32)

def s28(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 31 : U32), u => U32.xor(acc, (n + 35 : U32)))

def s29(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 32 : U32), u => U32.xor(acc, (n + 36 : U32))) + 1 : U32)

def s30(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 33 : U32), u => U32.xor(acc, (n + 37 : U32)))

def s31(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 34 : U32), u => U32.xor(acc, (n + 38 : U32))) + 1 : U32)

def s32(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 35 : U32), u => U32.xor(acc, (n + 39 : U32)))

def s33(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 36 : U32), u => U32.xor(acc, (n + 40 : U32))) + 1 : U32)

def s34(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 37 : U32), u => U32.xor(acc, (n + 41 : U32)))

def s35(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 38 : U32), u => U32.xor(acc, (n + 42 : U32))) + 1 : U32)

def s36(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 39 : U32), u => U32.xor(acc, (n + 43 : U32)))

def s37(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 40 : U32), u => U32.xor(acc, (n + 44 : U32))) + 1 : U32)

def s38(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 41 : U32), u => U32.xor(acc, (n + 45 : U32)))

def s39(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 42 : U32), u => U32.xor(acc, (n + 46 : U32))) + 1 : U32)

def s40(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 43 : U32), u => U32.xor(acc, (n + 47 : U32)))

def s41(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 44 : U32), u => U32.xor(acc, (n + 48 : U32))) + 1 : U32)

def s42(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 45 : U32), u => U32.xor(acc, (n + 49 : U32)))

def s43(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 46 : U32), u => U32.xor(acc, (n + 50 : U32))) + 1 : U32)

def s44(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 47 : U32), u => U32.xor(acc, (n + 51 : U32)))

def s45(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 48 : U32), u => U32.xor(acc, (n + 52 : U32))) + 1 : U32)

def s46(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 49 : U32), u => U32.xor(acc, (n + 53 : U32)))

def s47(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 50 : U32), u => U32.xor(acc, (n + 54 : U32))) + 1 : U32)

def s48(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 51 : U32), u => U32.xor(acc, (n + 55 : U32)))

def s49(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 52 : U32), u => U32.xor(acc, (n + 56 : U32))) + 1 : U32)

def s50(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 53 : U32), u => U32.xor(acc, (n + 57 : U32)))

def s51(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 54 : U32), u => U32.xor(acc, (n + 58 : U32))) + 1 : U32)

def s52(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 55 : U32), u => U32.xor(acc, (n + 59 : U32)))

def s53(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 56 : U32), u => U32.xor(acc, (n + 60 : U32))) + 1 : U32)

def s54(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 57 : U32), u => U32.xor(acc, (n + 61 : U32)))

def s55(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 58 : U32), u => U32.xor(acc, (n + 62 : U32))) + 1 : U32)

def s56(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 59 : U32), u => U32.xor(acc, (n + 63 : U32)))

def s57(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 60 : U32), u => U32.xor(acc, (n + 64 : U32))) + 1 : U32)

def s58(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 61 : U32), u => U32.xor(acc, (n + 65 : U32)))

def s59(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 62 : U32), u => U32.xor(acc, (n + 66 : U32))) + 1 : U32)

def s60(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 63 : U32), u => U32.xor(acc, (n + 67 : U32)))

def s61(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 64 : U32), u => U32.xor(acc, (n + 68 : U32))) + 1 : U32)

def s62(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 65 : U32), u => U32.xor(acc, (n + 69 : U32)))

def s63(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 66 : U32), u => U32.xor(acc, (n + 70 : U32))) + 1 : U32)

def s64(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 67 : U32), u => U32.xor(acc, (n + 71 : U32)))

def s65(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 68 : U32), u => U32.xor(acc, (n + 72 : U32))) + 1 : U32)

def s66(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 69 : U32), u => U32.xor(acc, (n + 73 : U32)))

def s67(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 70 : U32), u => U32.xor(acc, (n + 74 : U32))) + 1 : U32)

def s68(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 71 : U32), u => U32.xor(acc, (n + 75 : U32)))

def s69(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 72 : U32), u => U32.xor(acc, (n + 76 : U32))) + 1 : U32)

def s70(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 73 : U32), u => U32.xor(acc, (n + 77 : U32)))

def s71(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 74 : U32), u => U32.xor(acc, (n + 78 : U32))) + 1 : U32)

def s72(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 75 : U32), u => U32.xor(acc, (n + 79 : U32)))

def s73(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 76 : U32), u => U32.xor(acc, (n + 80 : U32))) + 1 : U32)

def s74(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 77 : U32), u => U32.xor(acc, (n + 81 : U32)))

def s75(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 78 : U32), u => U32.xor(acc, (n + 82 : U32))) + 1 : U32)

def s76(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 79 : U32), u => U32.xor(acc, (n + 83 : U32)))

def s77(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 80 : U32), u => U32.xor(acc, (n + 84 : U32))) + 1 : U32)

def s78(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 81 : U32), u => U32.xor(acc, (n + 85 : U32)))

def s79(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 82 : U32), u => U32.xor(acc, (n + 86 : U32))) + 1 : U32)

def s80(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 83 : U32), u => U32.xor(acc, (n + 87 : U32)))

def s81(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 84 : U32), u => U32.xor(acc, (n + 88 : U32))) + 1 : U32)

def s82(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 85 : U32), u => U32.xor(acc, (n + 89 : U32)))

def s83(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 86 : U32), u => U32.xor(acc, (n + 90 : U32))) + 1 : U32)

def s84(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 87 : U32), u => U32.xor(acc, (n + 91 : U32)))

def s85(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 88 : U32), u => U32.xor(acc, (n + 92 : U32))) + 1 : U32)

def s86(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 89 : U32), u => U32.xor(acc, (n + 93 : U32)))

def s87(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 90 : U32), u => U32.xor(acc, (n + 94 : U32))) + 1 : U32)

def s88(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 91 : U32), u => U32.xor(acc, (n + 95 : U32)))

def s89(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 92 : U32), u => U32.xor(acc, (n + 96 : U32))) + 1 : U32)

def s90(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 93 : U32), u => U32.xor(acc, (n + 97 : U32)))

def s91(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 94 : U32), u => U32.xor(acc, (n + 98 : U32))) + 1 : U32)

def s92(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 95 : U32), u => U32.xor(acc, (n + 99 : U32)))

def s93(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 96 : U32), u => U32.xor(acc, (n + 100 : U32))) + 1 : U32)

def s94(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 97 : U32), u => U32.xor(acc, (n + 101 : U32)))

def s95(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 98 : U32), u => U32.xor(acc, (n + 102 : U32))) + 1 : U32)

def s96(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 99 : U32), u => U32.xor(acc, (n + 103 : U32)))

def s97(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 100 : U32), u => U32.xor(acc, (n + 104 : U32))) + 1 : U32)

def s98(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 101 : U32), u => U32.xor(acc, (n + 105 : U32)))

def s99(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 102 : U32), u => U32.xor(acc, (n + 106 : U32))) + 1 : U32)

def s100(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 103 : U32), u => U32.xor(acc, (n + 107 : U32)))

def s101(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 104 : U32), u => U32.xor(acc, (n + 108 : U32))) + 1 : U32)

def s102(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 105 : U32), u => U32.xor(acc, (n + 109 : U32)))

def s103(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 106 : U32), u => U32.xor(acc, (n + 110 : U32))) + 1 : U32)

def s104(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 107 : U32), u => U32.xor(acc, (n + 111 : U32)))

def s105(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 108 : U32), u => U32.xor(acc, (n + 112 : U32))) + 1 : U32)

def s106(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 109 : U32), u => U32.xor(acc, (n + 113 : U32)))

def s107(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 110 : U32), u => U32.xor(acc, (n + 114 : U32))) + 1 : U32)

def s108(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 111 : U32), u => U32.xor(acc, (n + 115 : U32)))

def s109(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 112 : U32), u => U32.xor(acc, (n + 116 : U32))) + 1 : U32)

def s110(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 113 : U32), u => U32.xor(acc, (n + 117 : U32)))

def s111(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 114 : U32), u => U32.xor(acc, (n + 118 : U32))) + 1 : U32)

def s112(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 115 : U32), u => U32.xor(acc, (n + 119 : U32)))

def s113(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 116 : U32), u => U32.xor(acc, (n + 120 : U32))) + 1 : U32)

def s114(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 117 : U32), u => U32.xor(acc, (n + 121 : U32)))

def s115(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 118 : U32), u => U32.xor(acc, (n + 122 : U32))) + 1 : U32)

def s116(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 119 : U32), u => U32.xor(acc, (n + 123 : U32)))

def s117(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 120 : U32), u => U32.xor(acc, (n + 124 : U32))) + 1 : U32)

def s118(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 121 : U32), u => U32.xor(acc, (n + 125 : U32)))

def s119(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 122 : U32), u => U32.xor(acc, (n + 126 : U32))) + 1 : U32)

def s120(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 123 : U32), u => U32.xor(acc, (n + 127 : U32)))

def s121(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 124 : U32), u => U32.xor(acc, (n + 128 : U32))) + 1 : U32)

def s122(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 125 : U32), u => U32.xor(acc, (n + 129 : U32)))

def s123(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 126 : U32), u => U32.xor(acc, (n + 130 : U32))) + 1 : U32)

def s124(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 127 : U32), u => U32.xor(acc, (n + 131 : U32)))

def s125(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 128 : U32), u => U32.xor(acc, (n + 132 : U32))) + 1 : U32)

def s126(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 129 : U32), u => U32.xor(acc, (n + 133 : U32)))

def s127(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 130 : U32), u => U32.xor(acc, (n + 134 : U32))) + 1 : U32)

def s128(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 131 : U32), u => U32.xor(acc, (n + 135 : U32)))

def s129(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 132 : U32), u => U32.xor(acc, (n + 136 : U32))) + 1 : U32)

def s130(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 133 : U32), u => U32.xor(acc, (n + 137 : U32)))

def s131(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 134 : U32), u => U32.xor(acc, (n + 138 : U32))) + 1 : U32)

def s132(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 135 : U32), u => U32.xor(acc, (n + 139 : U32)))

def s133(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 136 : U32), u => U32.xor(acc, (n + 140 : U32))) + 1 : U32)

def s134(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 137 : U32), u => U32.xor(acc, (n + 141 : U32)))

def s135(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 138 : U32), u => U32.xor(acc, (n + 142 : U32))) + 1 : U32)

def s136(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 139 : U32), u => U32.xor(acc, (n + 143 : U32)))

def s137(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 140 : U32), u => U32.xor(acc, (n + 144 : U32))) + 1 : U32)

def s138(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 141 : U32), u => U32.xor(acc, (n + 145 : U32)))

def s139(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 2), u => (acc + n * 142 : U32), u => U32.xor(acc, (n + 146 : U32))) + 1 : U32)

def s140(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 3), u => (acc + n * 143 : U32), u => U32.xor(acc, (n + 147 : U32)))

def s141(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 1), u => (acc + n * 144 : U32), u => U32.xor(acc, (n + 148 : U32))) + 1 : U32)

def s142(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 2), u => (acc + n * 145 : U32), u => U32.xor(acc, (n + 149 : U32)))

def s143(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 3), u => (acc + n * 146 : U32), u => U32.xor(acc, (n + 150 : U32))) + 1 : U32)

def s144(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 1), u => (acc + n * 147 : U32), u => U32.xor(acc, (n + 151 : U32)))

def s145(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 2), u => (acc + n * 148 : U32), u => U32.xor(acc, (n + 152 : U32))) + 1 : U32)

def s146(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 7 : U32), 3), u => (acc + n * 149 : U32), u => U32.xor(acc, (n + 153 : U32)))

def s147(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 1 : U32), 1), u => (acc + n * 150 : U32), u => U32.xor(acc, (n + 154 : U32))) + 1 : U32)

def s148(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 2 : U32), 2), u => (acc + n * 151 : U32), u => U32.xor(acc, (n + 155 : U32)))

def s149(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 3 : U32), 3), u => (acc + n * 152 : U32), u => U32.xor(acc, (n + 156 : U32))) + 1 : U32)

def s150(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 4 : U32), 1), u => (acc + n * 153 : U32), u => U32.xor(acc, (n + 157 : U32)))

def s151(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 5 : U32), 2), u => (acc + n * 154 : U32), u => U32.xor(acc, (n + 158 : U32))) + 1 : U32)

def s152(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 6 : U32), 3), u => (acc + n * 155 : U32), u => U32.xor(acc, (n + 159 : U32)))

def s153(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 7 : U32), 1), u => (acc + n * 156 : U32), u => U32.xor(acc, (n + 160 : U32))) + 1 : U32)

def s154(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 1 : U32), 2), u => (acc + n * 157 : U32), u => U32.xor(acc, (n + 161 : U32)))

def s155(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 2 : U32), 3), u => (acc + n * 158 : U32), u => U32.xor(acc, (n + 162 : U32))) + 1 : U32)

def s156(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 3 : U32), 1), u => (acc + n * 159 : U32), u => U32.xor(acc, (n + 163 : U32)))

def s157(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 4 : U32), 2), u => (acc + n * 160 : U32), u => U32.xor(acc, (n + 164 : U32))) + 1 : U32)

def s158(+n: U32, +acc: U32) -> U32:
  br(U32, U32.is_lt((n .&. 5 : U32), 3), u => (acc + n * 161 : U32), u => U32.xor(acc, (n + 165 : U32)))

def s159(+n: U32, +acc: U32) -> U32:
  (br(U32, U32.is_lt((n .&. 6 : U32), 1), u => (acc + n * 162 : U32), u => U32.xor(acc, (n + 166 : U32))) + 1 : U32)

def all(+n: U32, +acc: U32) -> U32:
  s159(n, s158(n, s157(n, s156(n, s155(n, s154(n, s153(n, s152(n, s151(n, s150(n, s149(n, s148(n, s147(n, s146(n, s145(n, s144(n, s143(n, s142(n, s141(n, s140(n, s139(n, s138(n, s137(n, s136(n, s135(n, s134(n, s133(n, s132(n, s131(n, s130(n, s129(n, s128(n, s127(n, s126(n, s125(n, s124(n, s123(n, s122(n, s121(n, s120(n, s119(n, s118(n, s117(n, s116(n, s115(n, s114(n, s113(n, s112(n, s111(n, s110(n, s109(n, s108(n, s107(n, s106(n, s105(n, s104(n, s103(n, s102(n, s101(n, s100(n, s99(n, s98(n, s97(n, s96(n, s95(n, s94(n, s93(n, s92(n, s91(n, s90(n, s89(n, s88(n, s87(n, s86(n, s85(n, s84(n, s83(n, s82(n, s81(n, s80(n, s79(n, s78(n, s77(n, s76(n, s75(n, s74(n, s73(n, s72(n, s71(n, s70(n, s69(n, s68(n, s67(n, s66(n, s65(n, s64(n, s63(n, s62(n, s61(n, s60(n, s59(n, s58(n, s57(n, s56(n, s55(n, s54(n, s53(n, s52(n, s51(n, s50(n, s49(n, s48(n, s47(n, s46(n, s45(n, s44(n, s43(n, s42(n, s41(n, s40(n, s39(n, s38(n, s37(n, s36(n, s35(n, s34(n, s33(n, s32(n, s31(n, s30(n, s29(n, s28(n, s27(n, s26(n, s25(n, s24(n, s23(n, s22(n, s21(n, s20(n, s19(n, s18(n, s17(n, s16(n, s15(n, s14(n, s13(n, s12(n, s11(n, s10(n, s9(n, s8(n, s7(n, s6(n, s5(n, s4(n, s3(n, s2(n, s1(n, s0(n, acc))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))

def go(n: Nat, +i: U32, +acc: U32) -> U32:
  match n:
    case 0n:
      acc
    case 1n+p:
      go(p, (i + 1 : U32), all(i, acc))

def main() -> IO(Unit):
  do IO<Unit>:
    t : Nat <- IO.now()
    +z : U32 = U32.from_nat(Nat.mod(t, 1n))
    IO.print(U32.show(go(2000n, (0 + z : U32), 1)))

#|300819865
#c- FID_br
