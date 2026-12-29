Term text_tail_heap_pages(Env e, Term* f, IoWork* w) {
  return a32_load(a32_at(e.mem, H_BUMP));
}

static void __attribute__((constructor)) text_tail_heap_use(void) {
  io_eff(CID(Heap.pages), text_tail_heap_pages);
}
