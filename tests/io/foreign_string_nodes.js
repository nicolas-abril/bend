// The path's type times 1000 plus its length in bytes (each char one).
function path_kind(p) {
  const fs = require("fs");
  p = str_out(p);
  if ([...p].some((c) => c.codePointAt(0) > 255)) return 9999;
  let k = 0;
  try {
    k = fs.statSync(p).isDirectory() ? 2 : 1;
  } catch (e) {}
  return k * 1000 + [...p].length;
}

io_eff(CID(path.kind), path_kind);
