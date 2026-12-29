#include <sys/stat.h>

// The String's bytes walked node by node, as foreign C written for plain
// nodes does (bend2-libs posix-at's px_bytes): an unshared node taken, a
// shared one read in place; then stat: the path's type times 1000 plus its
// bytes, 9999 if a char is past 255 or NUL.
Term path_kind_run(Env e, Term* f, IoWork* w) {
  char buf[256];
  u64  n = 0, bad = 0;
  Term s = f[0], root = 0, fb[2];
  for (;; root = s) {
    while (term_aux(s) == CID(SCon) && (root || term_triv(s) || !term_rfc(s)
      || (a32_load(a32_at(e.mem, term_loc(s))) & RFC_CNT) == 1)) {
      if (root) {
        COPY(fb, e.mem + term_peek(e.mem, s), 2);
      } else {
        spare_free(e, cls_fit(2), ctr_take(e, s, 2, fb));
      }
      bad |= fb[0] > 255 || fb[0] == 0 || n >= 255;
      buf[n < 255 ? n++ : n] = (char)fb[0];
      s = fb[1];
    }
    if (root || term_aux(s) != CID(SCon)) {
      break;
    }
  }
  term_sink(e, root);
  buf[n] = 0;
  if (bad) {
    return (Term)9999;
  }
  struct stat st;
  u32 k = stat(buf, &st) != 0 ? 0 : S_ISDIR(st.st_mode) ? 2 : 1;
  return (Term)(k * 1000 + (u32)n);
}

static void __attribute__((constructor)) path_kind_use(void) {
  io_eff(CID(path.kind), path_kind_run);
}
