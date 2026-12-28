// 0 is Cnt0{}, any other n is Cnt{n}, each packed in its word.
Term cnt_make_run(Env e, Term* f, IoWork* w) {
  u32 n = (u32)f[0];
  return n == 0 ? term_pak(CID(Cnt0), 0) : term_pak(CID(Cnt), n);
}

// 10 for Cnt0{}, 20 for Cnt{n}.
Term cnt_kind_run(Env e, Term* f, IoWork* w) {
  return term_aux(f[0]) == CID(Cnt0) ? 10 : 20;
}

static void __attribute__((constructor)) drop_ctor_foreign_use(void) {
  io_eff(CID(cnt.make), cnt_make_run);
  io_eff(CID(cnt.kind), cnt_kind_run);
}
