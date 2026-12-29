// The native heap's size: nothing to bound here.
function text_tail_heap() {
  return 0;
}

io_eff(CID(Heap.pages), text_tail_heap);
