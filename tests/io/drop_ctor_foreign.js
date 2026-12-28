// 0 is Cnt0{}, any other n is Cnt{n}.
function cnt_make(n) {
  return n === 0 ? { $: CID(Cnt0) } : { $: CID(Cnt), n };
}

// 10 for Cnt0{}, 20 for Cnt{n}.
function cnt_kind(c) {
  return c.$ === CID(Cnt0) ? 10 : 20;
}

io_eff(CID(cnt.make), cnt_make);
io_eff(CID(cnt.kind), cnt_kind);
