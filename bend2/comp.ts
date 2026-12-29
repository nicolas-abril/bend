// NOTE: Bend's runtime was designed by humans, but this file was mostly written
// by AI's, as it includes a ton of optimizations. It works and tests pass, yet,
// bugs ARE expected. It will take some time for the compiler to be stable.

// Comp
// ====

// Compiles a checked Book to C, one source for host and device, or to JS.

import * as Bend from "./bend.ts";

// (as main.ts loads it)
const fs = process.getBuiltinModule("node:fs");

// Types
// =====

type Kind = "w32" | "w64" | "box";

type Lay = { ks: Kind[]; arms: Record<Name, Lay[]> | null; grp?: Grp;
  free?: number };

// A grouped parameter of a copy (grp_defs): no word of its own, its
// words at off in the node that the binding ptr (GRP_PTR) holds.
type Grp = { off: number; lay: Lay; ptr: Of<"Var"> };

type Val = { ws: string[]; lay: Lay; stat: boolean; rs: (string | null)[];
  iv?: Iv; nv?: Nv };

type Bind = { val: Val; n: number; A: HTerm };

type Seg = {
  fid: string;
  def: Name;
  ret: Lay;
  lines: string[];
  params: string[];
  own: boolean[];
  ks: Kind[];
  frame: { pop: number; at: number[]; of?: Name } | null;
  refs: Set<string>;
  tab: number;
  spin: boolean;
  fork: boolean;
  native: boolean;
  head?: string;
  kept?: number;
  // an owned copy's parameters its def borrows (emit_args' mine)
  mine?: boolean[];
  als: Map<string, string>;
  st: number[];
  pre: string[];
  lane?: Name;
  // a lazy fork's noted-frame return: drops the note, then its continuation
  pass?: string;
  // a two-copy spin: the mask-free copy's lines, right after the head
  ix?: number;
  // a native's result words as its returns put them (null: two differ)
  puts?: Map<number, string | null>;
  // the locals assigned again after their declaration (term_keep, a loop)
  reas?: Set<string>;
};

type Spine = {
  h: HTerm;
  t: HTerm;
  all: HTerm[];
  args: HTerm[];
  live: boolean[];
  tld: Bend.TLD | undefined;
  k: Name | null;
  xs: HTerm[];
  b?: boolean;
};

type HTerm = Bend.HTerm;

type Name = Bend.Name;

type File = ReturnType<typeof file_new>;

type Scope = {
  seg: Seg;
  fresh: Map<string, number>;
  spares: Spare[];
  uses: Map<Of<"Var">, Bind>;
  rest: HTerm[];
  def: Name;
  fuel: { n: number };
  // an owned copy's parameters (k~i) an enclosing arm took apart as a node
  // with fields
  peel?: string[];
  nz?: string[];
  zr?: string[];
  inl?: boolean;
  low?: number;
  hole?: string;
  then?: (sc: Scope) => void;
};

// A spare an owned match left (not taken: read in place) knows its node's
// constructor and the local each field word was read into (ws, by field).
// cand: the native call it may go to (spare_pass).
type Spare = { cls: number; name: string; taken: boolean; k?: Name;
  ws?: (string | null)[]; cand?: Cand };

type Cand = { tok: number; used: boolean; frees: number;
  pass: () => [string, string] };

type Native = Record<Name, { intr: string; elim?: string[]; cond?: string }>;

type Of<K> = Extract<HTerm, { $: K }>;

// A value's bounds over a spin's whole run, as C over the spin's entry
// arguments. p and add: it is parameter word p's current value plus add. sp
// and st: parameter word sp stepped by st, a self call's form ("@k" plus
// word k, "~c" minus c, "~@k" minus word k). ds: its step a turn ("0" none,
// "c" a constant, "w" a word fixed for the loop; none: not along a line).
type Iv = { lo: string; hi: string; p?: number; add?: number; sp?: number;
  st?: string; ds?: string };

// A spin's index analysis: what each self call passes for each parameter
// word (forms), the roles read off them, each variable's bounds, and the
// checks (conds, over the temporaries tmps) its mask-free copy needs. A
// helper it calls is emitted in place inl times at most (seen: it calls
// one), and outs holds what each word of such a helper's result is.
type Ix = { forms: Map<number, Set<string>>; roles: string[] | null;
  info: Map<number, Iv>; conds: string[]; tmps: Map<string, string>;
  exs: Map<string, string>; outs: Map<string, Iv>; inl: number;
  seen: boolean; lanes: Lane[]; wr?: boolean; arrs?: Set<number>;
  rt?: boolean; stride?: boolean; over: Map<string, string>;
  hold?: boolean; far: number; vary?: boolean; wants?: Set<string> };

// A countdown loop's lanes over an array (emit_lanes): the lane variable u,
// the array words the turn hands b, b's result words that hold them, b's
// spin and lane variant. ok: the loop's copy passed its check (lane_arrs).
type Lane = { u: string; arrs: string[]; rets: string[]; end: string;
  step: string; aj: number[]; uni: number[]; fid?: string; ok?: boolean };

type Row = [HTerm, number, number, number];

type Open = { ps: Of<"Var">[]; b: HTerm };

type Cell = number | boolean;

type Intr = { C?: string | string[] | null; JS?: string };

type Dom = [Bend.Quant, Name, HTerm];

type Unit = { name: string; segs: Seg[]; n: number; lent: Set<string>;
  arrs: Map<string, string[]>; places: Map<string, string[]>;
  lends: [string, string][]; clos: Set<string>; emit: () => void;
  brd: Set<Name>; kept: boolean; cands: Cand[];
  miss?: Map<Has, Set<string>>; amiss: Set<string> };

type Has = { has(k: string): boolean };

type Fun = { n: number; h: HTerm | null; live: Dom[]; lays: Lay[]; ret: Lay };

// Constants
// =========

// CLO_APPLY and IO~emit are runtime segments (~ keeps files from declaring
// them). FOLD_FUEL caps what unfolds add to a segment, and a statement
// unfolds only in a frame of under DEEP_WIDE live words; a SPIN_FAR-char spin
// is a device call (DFAR), and a host call too if it loops on F32 math (SLP
// misjudges it); a loop's call to a spin of several sites and over HOT_SIZE
// terms, its callees' included, is inlined there (HOT): clang would call it;
// so is a call, in a loop or a def a loop calls, to a spin that loops or
// calls one (nest_of): clang calls tar's chain walk, at 1.4x the cycles;
// but not a spin of over HOT_WIDE words: inlined before its own callees,
// it calls them out of line, every word through memory (powerwindow's
// 977-step loop called its 166-word step so, 1.7x the cycles; statemate's
// 100-word steps ran 1.3x even with all of them inlined, where autopilot's
// copies of 65 to 81 words ran 0.74x); and not
// one that would grow its caller, inlined HOT callees included, past
// HOT_MAX lines, nor one into or out of a body of over HOT_OWN, nor one of
// a loop grown past HOT_LOOP, nor one in a worklist segment of a spin grown
// past it (hot_cap), nor a copy that costs clang more than a call costs the
// run (hot_same); a node past WIDE pads to its size class. A part
// of the device's switch (dev_parts) is filled up to 2 << PART segments, for
// Metal is superlinear in one switch.
// A literal count entering an innermost cycle of several defs is hidden from
// clang if it times the cycle's terms passes HIDE_BIG (emit_spin).

const CLO_APPLY = "Clo~apply";

const PART = 3;

const FOLD_FUEL = 8192;

const DEEP_WIDE = 64;

const EXACT = { fround: Math.fround, imul: Math.imul };

const ROWS = new Map<string, (...xs: unknown[]) => Cell>();

const SPIN_FAR = 8192;
const PK_LINES = 1024;

const PURE = /^(\} else \{|(\} else )?if \(.*\) \{|\w+ \w+ = \(\w+ - \d+\);)$/;

const HOT_SIZE = 1024;

const HOT_MAX = 16384;

const HOT_OWN = 2048;

const HOT_LOOP = 4096;

const HOT_WIDE = 96;

const HOT_FEW = 8;

const HOT_SAME = 4;

const HOT_COPY = 256;

const HOT_LINKS = 8;

const BASE_MAX = 8;

const LANES = 16;

const LANE_MIN = 8;

const HIDE_BIG = 12288;

const USE0 = Bend.Emp<number>();

const W32: Lay = { ks: ["w32"], arms: null };

const BOX: Lay = { ks: ["box"], arms: null };

const NONE: Lay = { ks: [], arms: null };

const W64: Lay = { ks: ["w64"], arms: null };

const WORDS: Record<string, Lay> = Object.setPrototypeOf(
  { U32: W32, F32: W32, Nat: W64 }, null);

const WIDE = 247;

const INST_GEN = 2;

// A group's node costs its reads a load on the way to their words: where
// each call waits on the last (no fork inside the cycle), it pays from 20;
// forked calls hide it, and there it pays from 8.
const GRP_MIN = 20;

const GRP_FORK = 8;

const GRP_OWN = "~own";

const GRP_PTR = "~grp";

const ERRS = ("|*|*|out of memory: run again with a bigger span, as in"
  + " +RTS --gpu 8GB|a function the device does not hold|a Nat past the"
  + " largest immediate 2^48-1|*|memory fault (machine stack overflow?)|an"
  + " array past the deepest block class 31 (depth + log2 words per"
  + " cell)|a value has more than 2^24-1 live copies: keep fewer alive at"
  + " once, or build it again for some of them (each build counts its own"
  + " copies)|expected a Nat host number: an integer from 0 to 2^53")
  .replaceAll("*", "runtime fail-stop").split("|");

// Operations
// ----------

// Array operations have no C text: arr_op lays them out by element.

const CMPS = "is_eq:==:=== is_ne:!=:!== is_lt:< is_le:<= is_gt:> is_ge:>=";

const AT = "$0[$1 & $0.length - 1]";

const OPERATIONS: Record<string, Intr> = Object.setPrototypeOf({
  ...tpl_ops("U32.", "add:+ sub:- and:& or:| xor:^",
    "U32_BIN($0, $o, $1)", "(($0 $o $1) >>> 0)"),
  ...tpl_ops("U32.", CMPS, "U32_BIN($0, $o, $1)", "($0 $o $1)"),
  "U32.mul": { C: "U32_BIN($0, *, $1)", JS: "(Math.imul($0, $1) >>> 0)" },
  // C only: intr_of skips an op with no JS, so JS runs Base's
  "U32.pow": { C: "u32_pow($0, $1)" },
  "U32.log2": { C: "(31 - clz((u32)$0 | 1))" },
  "U32.popcount": { C: "popcount((u32)$0)" },
  "Map.msb.u": { C: "map_msb_u($0, $1)" },
  "Map.bit": { C: ["$0", "map_bit(e, $0, $1)"] },
  "U32.div": {
    C:  "((u32)($1) == 0 ? 0 : (u64)U32_QUO((u32)($0), (u32)($1)))",
    JS: "($1 === 0 ? 0 : ($0 / $1) >>> 0)",
  },
  "U32.mod": {
    C:  "((u32)($1) == 0 ? $0 : U32_BIN($0, -,"
      + " U32_QUO((u32)($0), (u32)($1)) * $1))",
    JS: "($1 === 0 ? $0 : $0 % $1)",
  },
  ...tpl_ops("U32.", "inc:+ shl:<< shr:>>:>>>", "U32_BIN($0, $o, 1)",
    "(($0 $o 1) >>> 0)"),
  ...tpl_ops("U32.", "shln:<< shrn:>>:>>>",
    "($1 >= 32 ? 0 : U32_BIN($0, $o, $1))",
    "($1 >= 32 ? 0 : ($0 $o $1) >>> 0)"),
  "U32.not": { C: "((u64)~(u32)($0))", JS: "(~$0 >>> 0)" },
  "U32.is_zero": { C: "U32_BIN($0, ==, 0)", JS: "($0 === 0)" },
  "U32.cmp": {
    C:  "(U32_BIN($0, >, $1) + U32_BIN($0, >=, $1))",
    JS: "cmp_new($0, $1)",
  },
  ...tpl_ops("", "U32.to_f32:(u32):>>>0 F32.from_nat::",
    "f32_rewrap((f32)$o($0))", "Math.fround($0 $o)"),
  ...tpl_ops("U32.", "to_nat:: from_nat:(u32):>>>0",
    "((u64)$o($0))", "($0 $o)"),
  ...tpl_ops("F32.", "add:+ sub:- mul:* div:/",
    "f32_rewrap(f32_unbox($0) $o f32_unbox($1))", "Math.fround($0 $o $1)"),
  "F32.neg": { C: "f32_rewrap(-f32_unbox($0))", JS: "(-$0)" },
  ...tpl_ops("F32.", CMPS, "((u64)(f32_unbox($0) $o f32_unbox($1)))",
    "($0 $o $1)"),
  ...tpl_ops("F32.", "sqrt exp log log2 log10 sin cos tan asin acos atan"
    + " sinh cosh tanh floor ceil trunc abs:fabs:abs",
    "f32_rewrap((f32)$o(f32_unbox($0)))", "Math.fround(Math.$o($0))"),
  ...tpl_ops("F32.", "atan2",
    "f32_rewrap((f32)$o(f32_unbox($0), f32_unbox($1)))",
    "Math.fround(Math.$o($0, $1))"),
  // IEEE's pow(1, y) and pow(-1, inf) are 1; JS's Math.pow says NaN
  "F32.pow": {
    C:  "f32_rewrap((f32)pow(f32_unbox($0), f32_unbox($1)))",
    JS: "($0 === 1 || $0 === -1 && Math.abs($1) === Infinity ? 1"
      + " : Math.fround(Math.pow($0, $1)))",
  },
  "F32.mod": {
    C:  "f32_rewrap((f32)fmod(f32_unbox($0), f32_unbox($1)))",
    JS: "Math.fround($0 % $1)",
  },
  "F32.to_u32": {
    C:  "f32_to_u32($0)",
    JS: "($0 >= 1 && $0 < 4294967296 ? Math.floor($0) : 0)",
  },
  "F32.bits": { C: "$0", JS: "f32_bits($0)" },
  ...tpl_ops("F32.", "show read", "f32_$o(e, $0)", "f32_$o($0)"),
  ...tpl_ops("Nat.", "add:$1 double:$0", "nat_chk(e, $0 + $o)",
    "nat_chk($0 + $o)"),
  "Nat.mul": { C: "nat_mul(e, $0, $1)", JS: "nat_chk($0 * $1)" },
  "Nat.cmp": { C: "(($0 > $1) + ($0 >= $1))", JS: "cmp_new($0, $1)" },
  ...tpl_ops("Nat.", "sub", "($0 < $1 ? 0 : $0 - $1)"),
  ...tpl_ops("Nat.", "is_lt", "($0 < $1)"),
  ...tpl_ops("Nat.", "min:< max:>", "($0 $o $1 ? $0 : $1)"),
  "Nat.divmod": {
    C:  ["($1 == 0 ? 0 : $0 / $1)", "($1 == 0 ? $0 : $0 % $1)"],
    JS: "nat_divmod($0, $1)",
  },
  ...tpl_ops("Bool.", "or:|:|| xor:^:!==", "(($0) $o ($1))", "($0 $o $1)"),
  "String.append": { JS: "($0 + $1)" },
  "String.contains": { JS: "string_contains($0, $1)" },
  "String.eq": { JS: "($0 === $1)" },
  "String.length": { JS: "[...str_out($0)].length" },
  ...Object.fromEntries(Object.entries({
    new: "array_new($0, $1, $2)", set: `(${AT} = $2, $0)`,
    get: `tup_new($0, ${AT})`,
    get_unchecked: "tup_new($0, $0[$1])",
    swap: "array_swap($0, $1, $2)",
    size: "tup_new($0, $0.length)",
  }).map(([k, JS]) => ["Array." + k, { C: null, JS }])),
  "Array.clone": {
    C:  ["$0", "blk_copy(e, $0)"],
    JS: "tup_new($0, $0.slice())",
  },
  ...Object.fromEntries(Object.entries({
    add: "($o + $2) >>> 0", min: "Math.min($o, $2)", max: "Math.max($o, $2)",
    and: "($o & $2) >>> 0", or: "($o | $2) >>> 0", xor: "($o ^ $2) >>> 0",
    exch: "$2", cmpx: "$o === $2 ? $3 : $o", fadd: "Math.fround($o + $2)",
  }).map(([k, js]) => ["Array.atomic." + k.replace("cmpx", "cas"), {
    C:  ["$0", "a32_" + k + "(blk_ptr(e.mem, blk_loc(e.mem, $0),"
      + " blk_at($0, $1, 0)), (u32)$2" + (k === "cmpx" ? ", (u32)$3)" : ")")],
    JS: `array_swap($0, $1, ${js.replaceAll("$o", AT)})`,
  }])),
}, null);

// Optimized
// ---------

// Per native constructor: builder, field readers, test. The runtime lays
// out RUNTIME_ADTS; OWNED are Base names the compiler encodes, Base's alone.

const OPTIMIZED: Record<Name, Native> = Object.setPrototypeOf({
  Bool: {
    False: { intr: "false", cond: "!$0" },
    True: { intr: "true", cond: "$0" },
  },
  U32: { U32: { intr: "word_to_u32($0)" } },
  F32: { F32: { intr: "f32_from_bits(word_to_u32($0))" } },
  Char: { Chr: { intr: "char_new($0)", elim: ["char_code($0)"] } },
  Array: {
    ALeaf: { intr: "[$0]", elim: ["$0[0]"], cond: "$0.length === 1" },
    ANode: {
      intr: "array_node($0, $1)",
      elim: ["$0.slice(0, $0.length >> 1)", "$0.slice($0.length >> 1)"],
      cond: "$0.length !== 1",
    },
  },
  String: {
    SNil: { intr: "\"\"", cond: "$0 === \"\"" },
    SCon: {
      intr: "($0 + $1)",
      elim: ["$0.slice(0, char_len($0))", "$0.slice(char_len($0))"],
      cond: "$0 !== \"\"",
    },
  },
} satisfies Record<Name, Native>, null);

const RUNTIME_ADTS = ["Sigma", "String", "Word.Con", "IO.OP", "Result",
  "Poll", "Maybe", "Bool", "Unit"];

const OWNED = ["IO", ...RUNTIME_ADTS, "Nat", ...Object.keys(OPTIMIZED)];

// Native
// ------

// On Metal, sin, cos and tan are fast:: (same pixels), the rest precise::;
// atan2_c99 is libm's +-0 or +-pi at the origin, not NaN; U32_QUO halves
// the dividend, as Metal folds one near 2^32 through an f32.

const SHIMS = "sqrt exp log log2 log10 sin cos tan pow fmod".split(" ")
  .map((n) => "#define " + n.padEnd(5) + ("sin cos tan".includes(n)
    ? " fast::" : " precise::") + n).join("\n") + "\n#define atan2 atan2_c99";

// Caches
// ------

export const PROBES: Of<"Var">[] = [];

const DUMMY = probe("~");

let FL: File;

// Name
// ====

function name_clean(k: string): string {
  return k.replace(/[^A-Za-z0-9_]/g, "_");
}

function name_local(sc: Scope, k: Name): string {
  const base = name_clean(k).replace(/^_+/, "");
  const n = sc.fresh.get(base) ?? 0;
  sc.fresh.set(base, n + 1);
  const name = `_${base}_${n}`;
  FL.locals.set(name, k);
  return name;
}

function name_id(pre: string, k: string): string {
  return memo(FL.ids, pre + k, () => {
    const base = pre + name_clean(k);
    let id = base;
    for (let n = 1; FL.taken.has(id); n++) {
      id = base + "_" + n;
    }
    FL.taken.add(id);
    return id;
  });
}

function cid_mac(k: string): string {
  return name_id("CID_", k);
}

// Char
// ====

// A non-scalar Char is 0xDC00 and its u32 in three pieces (str_out writes
// U+FFFD). The JS runtime copies this function.
function char_new(c: number): string {
  return c < 0xD800 ? String.fromCharCode(c)
    : c >= 0xE000 && c <= 0x10FFFF ? String.fromCodePoint(c)
    : String.fromCharCode(0xDC00, c >>> 22, c >>> 11 & 0x7FF, c & 0x7FF);
}

// Tpl
// ===

function tpl(t: string, xs: string[]): string {
  return t.replace(/\$(\d)/g, (_, i) => xs[i]);
}

function nat_peel(t: HTerm, step = (s: HTerm) => s): [HTerm | null, number] {
  let s = Bend.term_strip(step(t));
  let n = 0;
  for (; s.$ === "Ctr" && s.k === "Succ"; n++) {
    s = Bend.term_strip(step(s.x.at(-1)!));
  }
  return s.$ === "Lit" ? [null, n + Number(s.v)]
    : s.$ === "Ctr" ? [null, n] : [s, n];
}

// Probe
// =====

function probe(k: Name): Of<"Var"> {
  const p = Bend.Var(k, PROBES.length) as Of<"Var">;
  PROBES.push(p);
  return p;
}

// With u, a call of one def and a call of another copy of it (clo_make)
// are the same if their bodies, the calls' arguments put in, are: a word
// match's levels each hold their own copy of a default's lambdas (mat_lits).
// u holds the pairs being opened, and one met again is not the same.
function term_same(a: HTerm, b: HTerm, d = 1 << 29,
  u: Set<string> | null = null): boolean {
  // a datatype of no parameter is its name, evaluated or not
  const bare = (t: HTerm): HTerm => {
    const s = Bend.term_strip(t);
    return s.$ === "ADT" && s.x.length + s.r.length === 0 ? Bend.Ref(s.k) : s;
  };
  const x = bare(a);
  const y = bare(b) as any;
  // a binder the front end named (_12) is the same under another number
  const nm = (k: Name | Name[]) => String(k).replace(/\b_\d+\b/g, "_");
  const key = (t: HTerm) => JSON.stringify(Bend.term_lower(t, d), (k, v) => {
    const s = v?.$ === "Ann" ? Bend.term_strip(v) as any : v;
    return k === "s" ? undefined
      : /^(Lam|All|Let|Var)$/.test(s?.$) ? { ...s, k: nm(s.k) } : s;
  });
  if (x === y || x.$ !== y.$) {
    return x === y;
  }
  if (x.$ === "Lam" || x.$ === "All") {
    const v: HTerm = Bend.Var(x.k, d);
    const all = (t: any) => t.$ === "All" ? t.B(v) : t.f(v);
    return nm(x.k) === nm(y.k) && x.q?.$ === y.q?.$
      && term_same(all(x), all(y), d + 1, u)
      && (x.$ === "Lam" || term_same(x.A, y.A, d, u));
  }
  if (u && x.$ === "Let") {
    const vs: HTerm[] = x.k.map((k, j) => Bend.Var(k, d + j));
    return nm(x.k) === nm(y.k) && x.v.length === y.v.length
      && x.q.every((q, j) => q.$ === y.q[j]?.$)
      && x.v.every((t, j) => term_same(t, y.v[j], d, u))
      && term_same(x.f(vs), y.f(vs), d + vs.length, u);
  }
  if (u && x.$ === "App") {
    const [f, xs] = Bend.term_unapply(x);
    const [g, ys] = Bend.term_unapply(y as HTerm);
    const [p, q] = [Bend.term_strip(f), Bend.term_strip(g)];
    const src = (k: Name) => FL.clo_of.get(k)?.src ?? k;
    if (p.$ === "Ref" && q.$ === "Ref" && p.k !== q.k
      && src(p.k) === src(q.k)) {
      const pq = p.k + " " + q.k;
      const open = (k: Name, as: HTerm[]) => {
        const e = (tld_of(k) as Bend.Def | undefined)?.e;
        return e && as.reduce((t, a) => Bend.term_apply(t, a),
          Bend.term_higher(e));
      };
      const [l, r] = [open(p.k, xs), open(q.k, ys)];
      if (!l || !r || u.has(pq)) {
        return false;
      }
      u.add(pq);
      const out = term_same(l, r, d, u);
      u.delete(pq);
      return out;
    }
  }
  return x.$ === "App" ? term_same(x.f, y.f, d, u) && term_same(x.x, y.x, d, u)
    : x.$ === "Lit" ? x.k === y.k && x.v === y.v
    : x.$ === "Ref" ? x.k === y.k && !x.b === !y.b
    : x.$ === "Ctr" || x.$ === "ADT" ? x.k === y.k
      && (x as any).r?.join() === y.r?.join() && x.x.length === y.x.length
      && x.x.every((t, i) => term_same(t, y.x[i], d, u))
    : x.$ === "Mat" ? x.k === y.k && term_same(x.h, y.h, d, u)
      && term_same(x.m, y.m, d, u) : key(x) === key(y);
}

function probe_of(t: HTerm): Of<"Var"> {
  return PROBES[(t as Of<"Var">).i];
}

// Graph
// =====

function graph_close<K>(set: Set<K>, edges: K[][]): Set<K> {
  const out = new Map<K, K[]>();
  edges.forEach(([a, b]) => memo(out, a, () => []).push(b));
  set.forEach((k) => out.get(k)?.forEach((b) => set.add(b)));
  return set;
}

// Term
// ====

// A literal is a constant tree, but a Nat past the cap is U32.to_nat of its
// word. A spine calls its def on as many live arguments as it has
// parameters, else Clo~apply over the outermost live one.

function lit_call(s: Of<"Lit">): HTerm | null {
  return s.k === "Nat" && s.v > Bend.NAT_LITERAL_MAX
    ? Bend.App(Bend.Ref("U32.to_nat"), Bend.Lit("U32", s.v)) : null;
}

function term_force(t: HTerm): HTerm {
  const s: HTerm = t.$ === "Var" ? Bend.term_force(t) : t;
  return s.$ !== "Lit" ? s
    : memo(FL.steps, s.k + s.v, () => lit_call(s) ?? Bend.lit_step(s));
}

function term_strip(t: HTerm): HTerm {
  return term_force(Bend.term_strip(t));
}

// (a hit makes no closure, here and below)
function term_open(t: Of<"Lam"> | Of<"Let">): Open {
  return FL.opens.get(t) ?? memo(FL.opens, t, () => {
    const ps = (t.$ === "Lam" ? [t.k] : t.k).map(probe);
    return { ps, b: t.$ === "Lam" ? t.f(ps[0]) : t.f(ps) };
  });
}

function let_open(ps: Of<"Var">[], vs: HTerm[], b: HTerm,
  q?: Bend.Quant[]): Of<"Let"> {
  const l = Bend.Let(ps.map((p) => p.k), ps.map(() => 0), vs,
    () => die("a pre-opened let"), undefined, q) as Of<"Let">;
  FL.opens.set(l, { ps, b });
  return l;
}

function let_live(t: Of<"Let">): boolean[] {
  const o = term_open(t);
  return o.ps.map((p) => rest_use([o.b], p) > 0);
}

function term_spine(tm: HTerm): Spine {
  return FL.spines.get(tm) ?? memo(FL.spines, tm, () => {
    const apps: Of<"App">[] = [];
    let h = tm;
    let c = term_force(tm);
    while (c.$ === "Ann" || c.$ === "App") {
      if (c.$ === "App") {
        apps.unshift(c);
        h = c.f;
      }
      c = term_force(c.$ === "App" ? c.f : c.x);
    }
    const tld = c.$ === "Ref" ? tld_of(c.k) : undefined;
    const T = tld?.$ === "Def" ? tld.T : ty_ann(h);
    const qs = T === null || apps.length === 0 ? [] : tele_unbind(T).doms;
    const live = apps.map((_, i) => i >= qs.length || dom_live(qs[i]));
    const all = apps.map((a) => a.x);
    const args = all.filter((_, i) => live[i]);
    const def = c.$ === "Ref" && !intr_of(c.k) && fun_runs(tld) ? c.k : null;
    const need = def === null ? 0 : fun_of(def).lays.length;
    const m = { h, t: c, all, args, live, tld, k: null, xs: args };
    const a = apps[live.lastIndexOf(true)];
    return def !== null && args.length === need
      ? { ...m, k: def, b: (c as Of<"Ref">).b }
      : args.length > need && (def !== null || c.$ !== "Ref")
      ? { ...m, k: CLO_APPLY, xs: [a.f, a.x] } : m;
  });
}

// named: the params take T's names, as a def's own do
function term_eta(t: HTerm, T: HTerm, n: number, named = false): HTerm {
  return n === 0 ? t : Bend.Ann(Bend.Lam(named ? ty_all(T).k : "x", 0,
    (y: HTerm) => term_eta(Bend.App(t, y), ty_all(T).B(y), n - 1, named)), T);
}

function call_eta(t: HTerm): HTerm | null {
  const m = term_spine(t);
  const f = m.t.$ === "Ref" && fun_of(m.t.k);
  return !f || m.args.length >= f.live.length
    ? null : term_eta(t, tele_fill(m.tld!.T, m.all), f.n - m.all.length);
}

function term_kids(t: HTerm): HTerm[] {
  if (t.$ === "Let") {
    const on = let_live(t);
    return [...t.v.filter((_, j) => on[j]), term_open(t).b];
  }
  if (t.$ === "App") {
    const m = term_spine(t);
    return [m.h, ...m.args];
  }
  return t.$ === "Ann" ? [t.x] : t.$ === "Lam" ? [term_open(t).b]
    : t.$ === "Ctr" && !term_const(t) ? ctr_flds(t)
    : t.$ === "Mat" ? [t.h, t.m] : t.$ === "Rwt" ? [t.f] : [];
}

// term_kids(s) in place, no array a node: each node's kids are read first,
// as term_kids reads them, then walked in its order. A Let's body and the
// kids of Ann, Lam, Mat and Rwt stay in the tail.
function term_any(t: HTerm, p: (s: HTerm, tail: boolean) => boolean,
  tail = true): boolean {
  const s = term_force(t);
  if (p(s, tail)) {
    return true;
  }
  switch (s.$) {
    case "Let": {
      const on = let_live(s);
      const b = term_open(s).b;
      for (let j = 0; j < s.v.length; j++) {
        if (on[j] && term_any(s.v[j], p, false)) {
          return true;
        }
      }
      return term_any(b, p, tail);
    }
    case "App": {
      const m = term_spine(s);
      if (term_any(m.h, p, false)) {
        return true;
      }
      for (const a of m.args) {
        if (term_any(a, p, false)) {
          return true;
        }
      }
      return false;
    }
    case "Ann":
      return term_any(s.x, p, tail);
    case "Lam":
      return term_any(term_open(s).b, p, tail);
    case "Ctr":
      return !term_const(s) && ctr_flds(s).some((x) => term_any(x, p, false));
    case "Mat":
      return term_any(s.h, p, tail) || term_any(s.m, p, tail);
    case "Rwt":
      return term_any(s.f, p, tail);
    default:
      return false;
  }
}

// The most calls of k along one path: a match takes its arm with the most.
function term_calls(t: HTerm, k: Name): number {
  const s = term_force(t);
  return term_kids(s).map((x) => term_calls(x, k)).reduce((a, b) =>
    s.$ === "Mat" ? Math.max(a, b) : a + b,
  Number(s.$ === "App" && term_spine(s).k === k));
}

function term_const(t: HTerm): boolean {
  const s = Bend.term_strip(t);
  return s.$ === "Lit" ? lit_call(s) === null
    : s.$ === "Ctr" && (FL.ground.get(s)
      ?? memo(FL.ground, s, () => s.x.every(term_const)));
}

function term_uses(tm: HTerm): Bend.PMap<number> {
  return FL.uses.get(tm) ?? memo(FL.uses, tm, () => {
    const t = term_force(tm);
    const add = t.$ === "Mat" ? Math.max : (a: number, b: number) => a + b;
    const u = term_kids(t).reduce((u, x) => Bend.pmap_union(u, term_uses(x),
      add), t.$ === "Var" ? Bend.pmap_set(USE0, t.i, 1) : USE0);
    return t.$ !== "Lam" && t.$ !== "Let" ? u
      : term_open(t).ps.reduce((m, p) => Bend.pmap_set(m, p.i, 0), u);
  });
}

// Every path uses p or fails: a match on each arm, else at one part.
function path_pos(tm: HTerm, p: Of<"Var">): boolean {
  const t = term_force(tm);
  return t.$ === "Var" ? t.i === p.i : t.$ === "Efq" ? true
    : t.$ === "Mat" ? term_kids(t).every((x) => path_pos(x, p))
    : term_kids(t).some((x) => path_pos(x, p));
}

function rest_use(rest: HTerm[], p: Of<"Var">): number {
  return rest.reduce((n, r) =>
    n + (Bend.pmap_get(term_uses(r), p.i) ?? 0), 0);
}

function fun_live(x: HTerm, ty: HTerm | null): boolean {
  return mat_head(x) || x.$ === "Lam" && ty_all(ty).q.$ !== "None";
}

function flat_call(t: HTerm): boolean {
  const ck = term_spine(t);
  return ck.k !== null && !ck.b && flat_of(ck.k);
}

// Dom
// ===

function dom_live([q]: Dom): boolean {
  return q.$ !== "None";
}

// Intr
// ====

function intr_of(k: Name): Intr | undefined {
  const tld = tld_of(k);
  const it = tld?.$ === "Def" && tld.i === undefined
    && (tld.b && OPERATIONS[k] || !FL.js && idiom_of(k));
  return it && (FL.js ? it.JS : it.C !== undefined) ? it : undefined;
}

// Idiom
// =====

// A def of two U32s to a U32 whose body (lets and U32 operations) spells the
// high word of their product from 16-bit halves is one 64-bit multiply in
// C; JS runs the def. Sums, products and bit operations match in any order
// and grouping, as U32 arithmetic is.

type Sx = { o: string; xs: Sx[]; key: string };

const SX_OPS: Record<string, string> = Object.setPrototypeOf({
  "U32.add": "+", "U32.mul": "*", "U32.and": "&", "U32.or": "|",
  "U32.xor": "^", "U32.sub": "-", "U32.shrn": ">>", "U32.shln": "<<",
  "U32.shr": ">>1", "U32.is_eq": "=", "U32.is_ne": "~",
}, null);

const MUL_HI = "((u64)(u32)(((u64)(u32)($0) * (u32)($1)) >> 32))";

function sx(o: string, xs: Sx[]): Sx {
  const ac = "+*&|^=~".includes(o);
  const ys = !ac ? xs : xs.flatMap((x) => x.o === o ? x.xs : [x])
    .sort((p, q) => p.key < q.key ? -1 : p.key > q.key ? 1 : 0);
  return { o, xs: ys, key: o + "(" + ys.map((y) => y.key).join(",") + ")" };
}

// The value of t applied to xs: calls of defs unfold, a match on a Bool is
// its arm or a choice (?) of both, a Nat literal n is n<n>.
function sx_of(t: HTerm, env: Map<number, Sx>, fuel: { n: number },
  xs: (Sx | null)[] = []): Sx | null {
  const s = Bend.term_strip(t);
  if (--fuel.n < 0) {
    return null;
  }
  if (xs.length > 0) {
    const [x, ...ys] = xs;
    if (s.$ === "Lam") {
      const o = term_open(s);
      const to = new Map(env);
      x ? to.set(o.ps[0].i, x) : to.delete(o.ps[0].i);
      return sx_of(o.b, to, fuel, ys);
    }
    const f = s.$ === "Mat" && s.k === "True" ? Bend.term_strip(s.m) : null;
    if (s.$ !== "Mat" || !x || f?.$ !== "Mat" || f.k !== "False") {
      return null;
    }
    const [a, b] = [s.h, f.h].map((h, i) => x.o === (i ? "True" : "False")
      ? x : sx_of(h, env, fuel, ys));
    return !a || !b ? null : x.o === "True" ? a : x.o === "False" ? b
      : sx("?", [x, a, b]);
  }
  const u = Bend.u32_from_term(s);
  if (u !== null) {
    return sx("#" + u, []);
  }
  if (s.$ === "Var") {
    return env.get(s.i) ?? null;
  }
  if (s.$ === "Let") {
    const o = term_open(s);
    o.ps.forEach((p, j) => {
      const v = sx_of(s.v[j], env, fuel);
      v ? env.set(p.i, v) : env.delete(p.i);
    });
    return sx_of(o.b, env, fuel);
  }
  if (s.$ === "Ctr" && (s.k === "True" || s.k === "False")) {
    return sx(s.k, []);
  }
  const [b, n] = nat_peel(s);
  if (b === null) {
    return sx("n" + n, []);
  }
  const m = s.$ === "App" ? term_spine(s) : null;
  if (m?.t.$ !== "Ref" || m.t.b) {
    return null;
  }
  const op = SX_OPS[m.t.k];
  const ys = m.all.map((x) => sx_of(x, env, fuel));
  if (op === undefined) {
    const h = intr_of(m.t.k) ? null : fun_of(m.t.k).h;
    return h && sx_of(h, new Map(), fuel, ys);
  }
  const by = op.length === 2 ? ys.pop()?.o : "";
  return by === undefined || by !== "" && !/^n\d+$/.test(by) ? null
    : ys.every((y) => y !== null) ? sx(op + by.slice(1), ys as Sx[]) : null;
}

// The two spellings: the middle word apart (Hacker's Delight's mulhs, as
// mulhu), and the middle word chained through one product.
const MUL_HI_KEYS = (() => {
  const v = (k: string) => sx(k, []);
  const c = (n: number) => sx("#" + n, []);
  const lo = (x: Sx) => sx("&", [x, c(65535)]);
  const hi = (x: Sx) => sx(">>16", [x]);
  return new Set([["a", "b"], ["b", "a"]].flatMap(([p, q]) => {
    const [a0, a1, b0, b1] = [lo(v(p)), hi(v(p)), lo(v(q)), hi(v(q))];
    const [ll, lh, hl] = [sx("*", [a0, b0]), sx("*", [a0, b1]),
      sx("*", [a1, b0])];
    const hh = sx("*", [a1, b1]);
    const mid = sx("+", [hi(ll), lo(lh), lo(hl)]);
    const t = sx("+", [hl, hi(ll)]);
    return [sx("+", [hh, hi(lh), hi(hl), hi(mid)]),
      sx("+", [hh, hi(t), hi(sx("+", [lh, lo(t)]))])].map((x) => x.key);
  }));
})();

function idiom_of(k: Name): Intr | undefined {
  if (FL.idioms.has(k)) {
    return FL.idioms.get(k)!;
  }
  FL.idioms.set(k, undefined);
  const f = fun_of(k);
  const w32 = f.h && f.n === 2 && f.live.length === 2
    && [...f.lays, f.ret].every((l) => l.ks.join() === "w32");
  const got = w32 ? sx_of(f.h!, new Map(), { n: 512 },
    [sx("a", []), sx("b", [])]) : null;
  const it = got && MUL_HI_KEYS.has(got.key) ? { C: MUL_HI } : undefined;
  FL.idioms.set(k, it);
  return it;
}

function op_bare(t: HTerm): boolean {
  const s = term_strip(t);
  return s.$ === "Var" || term_const(s) && !(s.$ === "Ctr"
    && (s.k in OPTIMIZED.Array || FL.js
    && Bend.u32_from_term(s, "F32")! >= 2 ** 31));
}

function tpl_ops(pre: string, names: string, C: string, JS = C) {
  return Object.fromEntries(names.split(" ").map((p) => {
    const [k, o = k, jo = o] = p.split(":");
    return [pre + k, { C: C.replaceAll("$o", o), JS: JS.replaceAll("$o", jo) }];
  }));
}

// Tele
// ====

function tele_unbind(T: HTerm) {
  return FL.teles.get(T)
    ?? memo(FL.teles, T, () => Bend.tele_unbind(FL.book, T));
}

function tele_fill(T: HTerm, xs: HTerm[]): HTerm {
  return Bend.tele_fill(FL.book, T, xs, Bend.ctx_nil());
}

// Ty
// ==

function ty_ann(t: HTerm): HTerm | null {
  const v = term_force(t);
  return v.$ === "Ann" ? v.T : null;
}

function ty_wnf(ty: HTerm | null): HTerm | null {
  const t = ty && Bend.term_wnf(FL.book, ty);
  return t?.$ === "Rwt" ? ty_wnf(t.f) : t;
}

function ty_all(ty: HTerm | null): Of<"All"> {
  return Bend.tele_open(FL.book, ty!)!;
}

function ty_peel(tm: HTerm, ty: HTerm | null): [HTerm, HTerm | null] {
  let x = term_force(tm);
  while (x.$ === "Ann" || x.$ === "Rwt") {
    ty = x.$ === "Ann" ? x.T : ty;
    x = term_force(x.$ === "Ann" ? x.x : x.f);
  }
  return [x, ty];
}

function ty_adt(A: HTerm | null): Of<"ADT"> | null {
  const t = ty_wnf(A);
  return t?.$ === "ADT" ? t : null;
}

function adt_of(A: HTerm | null): Of<"ADT"> {
  const adt = ty_adt(A)!;
  if (adt.k === "Array") {
    lay_el(adt.x[0]);
  }
  return adt;
}

// Whether A holds a type p seeks. Each datatype p rejects, other than the
// words, is looked into per instance; once it re-enters its own family with
// one of its value arguments grown, those arguments count as unknown (a
// field stuck on them holds). on keeps each family's shortest value keys on
// the current path. An answer is cached per file when it holds or met only
// instances opened under it, since a new walk would then agree.
function ty_holds(A: HTerm | null, p: Name | { tags: string; not: boolean },
  w = { seen: new Map<string, number>(), on: new Map<Name, number[]>(),
    low: Infinity }): boolean {
  const t = ty_wnf(A);
  if (t?.$ === "Lam") {
    return ty_holds(t.f(DUMMY), p, w);
  }
  const hit = typeof p === "string" ? t?.$ === "ADT" && t.k === p
    : ty_tag(t, p.tags) !== p.not;
  if (hit || t?.$ !== "ADT" || WORDS[t.k]) {
    return hit;
  }
  const tld = tld_of(t.k);
  const ks = tld?.$ === "ADT" ? tele_unbind(tld.T).doms : [];
  const vs = t.x.map((_, i) => ty_value(ks[i]?.[2] ?? null));
  if (t.x.some((x, i) => !vs[i] && ty_holds(x, p, w))) {
    return true;
  }
  const xs = t.x.map((x, i) => vs[i] ? ty_key(x) : "");
  const ys = w.on.get(t.k);
  const re = !!ys && xs.some((x, i) => x.length > ys[i]);
  const key = JSON.stringify([t.k, re ? null : xs]);
  const at = w.seen.get(key);
  if (tld?.$ !== "ADT" || at !== undefined) {
    w.low = Math.min(w.low, at ?? Infinity);
    return false;
  }
  const id = JSON.stringify([p, key, ...w.on]);
  if (FL.hold.has(id)) {
    return FL.hold.get(id)!;
  }
  const [n, low] = [w.seen.size, w.low];
  w.seen.set(key, n);
  w.low = Infinity;
  const us = t.x.map((x, i) => re && vs[i] ? DUMMY : x);
  w.on.set(t.k, xs.map((x, i) => Math.min(x.length, ys?.[i] ?? Infinity)));
  const r = tld.c.some((c) => ctr_doms(c, us).some((f) => ty_holds(f, p, w)));
  ys ? w.on.set(t.k, ys) : w.on.delete(t.k);
  if (r || w.low >= n) {
    FL.hold.set(id, r);
  }
  w.low = Math.min(low, w.low);
  return r;
}

function ty_key(T: HTerm): string {
  return FL.keys.get(T)
    ?? memo(FL.keys, T, () => Bend.term_key(Bend.term_lower(T)));
}

function tld_of(k: Name): Bend.TLD {
  return FL.book.tlds[k] ?? FL.made[k];
}

function ty_tag(t: HTerm | null, tags: string): boolean {
  return tags.split(" ").includes(t?.$ ?? "");
}

function ty_value(K: HTerm | null): boolean {
  const k = ty_wnf(K);
  return k?.$ === "All" ? ty_value(k.B(DUMMY))
    : !ty_holds(k, { tags: "ADT Qnt Eql", not: true });
}

function ty_srcs(T: HTerm, add = src_add): void {
  const t = ty_wnf(T);
  if (t?.$ === "ADT" && !WORDS[t.k] && t.k !== "Array") {
    add(t.k);
  }
  (t?.$ === "All" ? [t.A, t.B(DUMMY)] : t?.$ === "Lam" ? [t.f(DUMMY)]
    : t?.$ === "ADT" ? t.x : []).forEach((x) => ty_srcs(x, add));
}

// Foreign C lays out the types it names or takes, and what they hold.
function ty_fix(k: Name): void {
  const tld = tld_of(k);
  if (!FL.fixed.has(k) && FL.fixed.add(k) && tld?.$ === "ADT") {
    tld.c.forEach((c) => ctr_doms(c).forEach((F) => ty_srcs(F, ty_fix)));
  }
}

// Lay
// ===

// An Array, an IO.OP, a self-entering datatype (maybe via a family) and a
// type former (a function, say) are a box. A lay without arms is W32, W64 or
// BOX. An Array cell takes its element type's open layout, so callers agree;
// lay_el refuses an open one (a variable, hole, bodiless law or family).

function lay_of(A: HTerm | null): Lay {
  const t = ty_adt(A);
  return t === null ? BOX : WORDS[t.k] ?? memo(FL.lays, ty_key(t), (key) => {
    const tld = tld_of(t.k);
    if (t.k === "Array" || t.k === "IO.OP" || tld?.$ !== "ADT"
      || tld.c.some((c) => ctr_doms(c).some((F) => ty_holds(F, t.k)))) {
      return BOX;
    }
    FL.lays.set(key, BOX);
    const lay = lay_pack(tld.c.map((c) => [c.k, ctr_doms(c, t.x).map(lay_of)]));
    return lay.ks.length > WIDE ? BOX : lay;
  });
}

function lay_el(A: HTerm | null): Lay {
  const t = ty_wnf(A);
  if (t?.$ !== "ADT") {
    return ty_tag(t, "All Eql Typ Qnt") ? BOX
      : die("an open Array element type in " + Bend.name_key(FL.unit!.name));
  }
  const tld = tld_of(t.k);
  return lay_of(tld?.$ === "ADT" && tld.c[0] ? tele_unbind(tld.c[0].T).ret : A);
}

function lay_pack(arms: [Name, Lay[]][]): Lay {
  const tag = Number(arms.length > 1);
  const ks: Kind[] = tag ? ["w32"] : [];
  for (const [, lays] of arms) {
    let at = tag;
    for (const k of lays.flatMap((lay) => lay.ks)) {
      const old = ks[at] ?? "w32";
      ks[at++] = old === "box" || k === "w32" ? old : k;
    }
  }
  return { ks, arms: Object.fromEntries(arms) };
}

function lay_node(k: Name): Lay {
  return memo(FL.nodes, k, () => {
    const lay = lay_pack([[k, (FL.book.ctrs[k] ? ctr_doms(FL.book.ctrs[k])
      : []).map(lay_of)]]);
    while (lay.ks.length > WIDE && lay.ks.length & (lay.ks.length - 1)) {
      lay.ks.push("w32");
    }
    return lay;
  });
}

// A word's bits: a tag's, 32 for a w32, else 64.
function lay_bits(lay: Lay): number[] {
  const arms = Object.values(lay.arms ?? {}), t = +(arms.length > 1);
  const bs = lay.arms ? t ? [32 - Math.clz32(arms.length - 1)] : []
    : [lay.ks[0] === "w32" ? 32 : 64];
  arms.forEach((ls) => ls.flatMap(lay_bits).forEach((b, i) =>
    bs[t + i] = Math.max(bs[t + i] ?? 0, b)));
  return bs;
}

// A node's w32 and tag words share words when that drops its size class:
// at[j] is word j's [slot, shift, bits]. Words under 2^56 are trivial to the
// runtime; a word over 56 bits (two w32) is raw, and the runtime walks a
// node's words but its last raw ones (CID_T's raw): the shared words first,
// then the 64-bit fields, the raw words last. Raw words only where they drop
// the class further. Not for a type the runtime or foreign C lays out.
function node_pack(k: Name) {
  return memo(FL.packs, k, () => {
    const c = FL.book.ctrs[k];
    const bs = c ? ctr_doms(c).map(lay_of).flatMap(lay_bits) : [];
    const fit = (cap: number) => {
      const used: number[] = [];
      let w = 0;
      const at = bs.map((b) => b > 32 ? [w++, 0, b] : []);
      bs.map((b, j) => [b, j]).sort((x, y) => y[0] - x[0]).forEach(([b, j]) => {
        if (b <= 32) {
          let i = used.findIndex((u) => u + b <= cap);
          i = i < 0 ? used.push(0) - 1 : i;
          at[j] = [i, used[i], b];
          used[i] += b;
        }
      });
      // trivial words keep their order before the raw ones
      const ord = used.map((u, i) => [u > 56 ? 1 : 0, i]).sort((x, y) =>
        x[0] - y[0] || x[1] - y[1]).map(([, i]) => i);
      const raw = used.filter((u) => u > 56).length, low = used.length - raw;
      at.forEach((a) => a[0] = a[2] > 32 ? a[0] + low
        : ord.indexOf(a[0]) < low ? ord.indexOf(a[0])
        : ord.indexOf(a[0]) + w);
      return { n: w + used.length, at, raw };
    };
    const [p, q] = [fit(56), fit(64)];
    const pk = cls_fit(q.n) < cls_fit(p.n) ? q : p;
    return OWNED.includes(c?.f) || FL.fixed.has(c?.f) || bs.length > WIDE
      || cls_fit(pk.n) >= cls_fit(bs.length) ? null : pk;
  });
}

// A shared value's walk seals a shared type's node (rfc_wrap: a count cell
// each box field), so that a shared read can take them. A frozen
// constructor's never are: no match
// takes its node ("thaw" otherwise: an owned match, or a borrowed read in a
// unit that keeps a lent word or answers a borrowed part), so every read
// peeks it and its fields stay its own; its root alone is counted. Not for a
// type the runtime or foreign C reads (a node of words alone seals nothing).
function node_seal(k: Name): boolean {
  const f = FL.book.ctrs[k]?.f;
  return fact("ctr", k) && (fact("thaw", k) || !f || OWNED.includes(f)
    || FL.fixed.has(f) || !lay_node(k).ks.includes("box"));
}

// A thaw is a fact (another round) only once it can change a build.
function node_thaw(k: Name): void {
  if (!FL.thaws.has(k)) {
    FL.thaws.add(k);
    fact_when("ctr", k, () => lay_node(k).ks.includes("box")
      && fact_add("thaw", k));
  }
}

// An open type takes its value's layout.
function lay_at(A: HTerm | null, v: Val): Lay {
  return A && memo(FL.ty_opens, ty_key(A), () =>
    ty_holds(A, { tags: "Var App", not: false })) ? v.lay : lay_of(A);
}

function lay_eq(a: Lay, b: Lay, seen = new Map<Lay, Lay>()): boolean {
  if (a === b || seen.get(a) === b) {
    return true;
  }
  seen.set(a, b);
  const x = a.arms ?? {}, y = b.arms ?? {};
  return a.ks.join() === b.ks.join()
    && Object.keys(x).join() === Object.keys(y).join()
    && Object.entries(x).every(([k, ls]) => ls.length === y[k].length
      && ls.every((l, i) => lay_eq(l, y[k][i], seen)));
}

function lay_c(k: Kind): string {
  return k === "w32" ? "u32" : "Term";
}

function lay_packed(lay: Lay): boolean {
  return ["", "w32"].includes(lay.ks.join());
}

function lay_arr(lay: Lay) {
  return { arr: Number(lay.ks.some((k) => k !== "w32")),
    lgs: cls_fit(lay.ks.length) };
}

// Ctr
// ===

function ctr_adt(x: Of<"Ctr">, ty: HTerm | null): [Of<"ADT">, number | null] {
  const f = FL.book.ctrs[x.k].f;
  if (!ty && tld_of(f).n) die("a constructor outside a datatype");
  // a folded constant's field can reach an arm annotated with a level the
  // fold's raise left unbound (tests/run/fold_poly_unfold): a datatype
  // with no parameters is then its constructor's own
  const adt = adt_of(ty && (ty_adt(ty) || tld_of(f).n) ? ty : Bend.ADT(f, []));
  return [adt, adt.k === "U32" || adt.k === "F32"
    ? Bend.u32_from_term(x, adt.k) : null];
}

function ctr_tail(ctr: Bend.Ctr, xs?: HTerm[]): Dom[] {
  const doms = (xs ? Bend.tele_unbind(FL.book, tele_fill(ctr.T, xs))
    : tele_unbind(ctr.T)).doms;
  return doms.slice(doms.length - ctr.n);
}

function ctr_live(ctr: Bend.Ctr, xs?: HTerm[]): Dom[] {
  return ctr_tail(ctr, xs).filter(dom_live);
}

function ctr_doms(ctr: Bend.Ctr, xs?: HTerm[]): HTerm[] {
  return ctr_live(ctr, xs).map(([, , A]) => A);
}

function lay_holds(A: HTerm | null, lay: Lay, fam: Name): Lay {
  return lay.arms ? lay_pack(Object.entries(lay.arms).map(([k, lays]) =>
    [k, ctr_doms(FL.book.ctrs[k], ty_adt(A)!.x).map((F, i) =>
      memo(FL.holds, fam + " " + ty_key(F),
        () => lay_holds(F, lays[i], fam)))]))
    : lay === BOX && !ty_holds(A, fam) ? W32 : lay;
}

function ctr_flds(x: Of<"Ctr">): HTerm[] {
  const ds = ctr_tail(FL.book.ctrs[x.k]);
  return x.x.filter((_, j) => !ds[j] || dom_live(ds[j]));
}

function src_add(k: Name): void {
  memo(FL.srcs, k, () => null);
}

function ctr_build(sc: Scope, k: Name, exprs: string[], stat = false): string {
  const ctr = FL.book.ctrs[k];
  if (ctr) {
    src_add(ctr.f);
  }
  const cid = cid_mac(k);
  if (lay_node(k).ks.join() === "w32" || exprs.length === 0) {
    return `term_pak(${cid}, ${exprs[0] ?? 0})`;
  }
  const lp = pk_of(k);
  const lit = stat && lp?.l ? pk_lit(k, lp.nil, exprs) : null;
  if (lit) {
    fact_add("stat", k);
    return lit;
  }
  if (lp && !stat) {
    const shape = `${lp.w}, ${lp.ti}, ${cid_mac(lp.nil)}, ${lp.l}`;
    const ws = exprs.join(", ");
    return lp.w === 1
      ? `pk_cons2(e, ${cid}, ${lp.ti}, ${cid_mac(lp.nil)}, ${lp.l}, ${ws})`
      : `pk_cons(e, ${cid}, ${shape}, (Term[]){${ws}})`;
  }
  const pk = node_pack(k);
  const fs = exprs;
  exprs = !pk ? exprs : [...Array(pk.n).keys()].map((q) => pk.at.flatMap(
    ([p, s, b], j) => p !== q ? [] : b > 32 ? [exprs[j]] : [`(u64)((u32)(${
      exprs[j]})${b < 32 ? ` & ${2 ** b - 1}u` : ""}) << ${s}`]).join(" | "));
  if (stat) {
    fact_add("stat", k);
    const at = memo(FL.lits, exprs.join(", "), () =>
      FL.img.push(...exprs) - exprs.length);
    return `term_ctr(${cid}, STAT_OFF + ${at})`;
  }
  const cls = cls_fit(exprs.length);
  const alloc = `heap_alloc(e, ${cls})`;
  // A spare of k's own node keeps the words the build passes through (each
  // field the local read from it, at the same place, not assigned since):
  // they go unwritten.
  const keep = (s: Spare) => exprs.map((_, q) => !s.taken && s.k === k
    && !!s.ws && fs.every((x, j) =>
      (pk ? pk.at[j][0] : j) !== q || (!!x && x === s.ws![j]
        && !sc.seg.reas?.has(x))));
  const fit = sc.spares.map((s) => s.cls !== cls ? -1
    : keep(s).filter((b) => b).length);
  const best = Math.max(...fit);
  const at = best > 0 ? fit.indexOf(best) : fit.indexOf(0);
  const [s] = at < 0 ? [] : sc.spares.splice(at, 1);
  if (s?.cand) {
    s.cand.used = true;
  }
  if (!s && sc.seg.native) {
    alc_add(sc.seg.fid, cls);
  }
  const got = s?.taken ? `${s.name} >= HEAP_OFF ? ${s.name} : ${alloc}`
    : s?.name ?? alloc;
  return `term_ctr(${cid}, ${node_fill(sc, "nd", got, exprs,
    s ? keep(s) : [])})`;
}

// A String literal: a token for its chars, laid out by pk_lits as UTF-8 after
// the static image and read through a view (which, as a literal, holds
// nothing). Each of its tails is one too, so a literal holds its first char
// and its tail's token ("" for the empty one), not its chars.
function pk_lit(k: Name, nil: Name, exprs: string[]): string | null {
  const c = /^(\d+)ull$/.exec(exprs[0]);
  const tl = exprs[1] === `term_pak(${cid_mac(nil)}, 0)` ? "" : exprs[1];
  if (!c || tl !== "" && !FL.pkcs.has(tl)) {
    return null;
  }
  return memo(FL.pkls, c[1] + " " + tl, () => {
    const id = `PKL_${FL.pkcs.size}`;
    FL.pkcs.set(id, { k, c: Number(c[1]), tl });
    return id;
  });
}

function pk_chars(id: string): number[] {
  const cs: number[] = [];
  for (let l = FL.pkcs.get(id); l; l = FL.pkcs.get(l.tl)) {
    cs.push(l.c);
  }
  return cs;
}

// as the runtime's utf8_enc: past U+10FFFF, F8 and 4 bytes
function utf8_of(cs: number[]): number[] {
  return cs.flatMap((c) => {
    const n = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : c < 0x110000
      ? 4 : 5;
    return n === 1 ? [c] : n === 5 ? [0xF8, ...[24, 16, 8, 0].map((k) =>
      c >>> k & 255)] : [(0xF00 >> n | c >>> 6 * (n - 1)) & 255,
      ...[...Array(n - 1).keys()].map((i) => 0x80 | c >>> 6 * (n - 2 - i)
        & 0x3F)];
  });
}

// The literals code reads, after the static image: longest first, one that
// ends another read inside it. The code comes as its lines, in order, read
// one at a time (joined, a large program's is a string of tens of MB).
function pk_lits(code: string[][]): string {
  const seen = new Set<string>();
  code.forEach((ls) => ls.forEach((l) =>
    l.match(/\bPKL_\d+\b/g)?.forEach((id) => seen.add(id))));
  const ids = [...seen]
    .map((id) => ({ id, k: FL.pkcs.get(id)!.k, cs: pk_chars(id) }))
    .sort((a, b) => b.cs.length - a.cs.length);
  const bs: number[] = [], laid: [number[], number][] = [];
  const defs = ids.map(({ id, k, cs }) => {
    const p = laid.find(([qs]) => qs.length >= cs.length
      && cs.every((c, i) => c === qs[qs.length - cs.length + i]));
    const off = p ? p[1] + utf8_of(p[0].slice(0, p[0].length - cs.length))
      .length : bs.length;
    if (!p) {
      laid.push([cs, off]);
      bs.push(...utf8_of(cs), 0xFF);
    }
    return `#define ${id} term_make(TAG_PKV, ${cid_mac(k)}, PK_OFF * 8 + ${off})`;
  });
  const ws: string[] = [];
  for (let i = 0; i < bs.length; i += 8) {
    const w = bs.slice(i, i + 8).reduceRight((a, b) => a << 8n | BigInt(b), 0n);
    ws.push(`0x${w.toString(16)}ull`);
  }
  defs.push(`#define PK_LEN ${ws.length}`,
    `CONSTV u64 PK_IMG[] = { ${ws.join(", ") || 0} };`);
  return defs.join("\n");
}

// A constructor's node as the runtime sees it, computed once: its words
// (node_pack's, if it shares them), its last raw ones, term_drop's spine
// (the last word that holds its own family, lay_holds, counted from the
// end of its terms) and, when the datatype is list-shaped and its words are
// its fields, how the runtime may pack it. List-shaped: two constructors, one
// with no fields, the other with exactly one field of the type itself (its
// tail, the only word holding the family) and every field one word. Not for
// a type the runtime or foreign C reads in place.
type Shape = { words: number; raw: number; spine: number;
  list: { w: number; ti: number; nil: Name } | null };

const PK_NOT = ["Word.Con"];

function ctr_shape(k: Name): Shape {
  return memo(FL.shapes, k, () => {
    const ctr = FL.book.ctrs[k];
    const tld = ctr && tld_of(ctr.f);
    const lay = lay_node(k), n = lay.ks.length, pk = node_pack(k);
    const words = pk?.n ?? n, raw = pk?.raw ?? 0;
    if (!ctr || tld?.$ !== "ADT") {
      return { words, raw, spine: 0, list: null };
    }
    const rec = lay_holds(tele_unbind(ctr.T).ret, lay, ctr.f).ks
      .flatMap((x, i) => x === "box" ? [i] : []);
    const doms = ctr_doms(ctr);
    const self = doms.flatMap((A, i) => ty_adt(A)?.k === ctr.f ? [i] : []);
    const nil = tld.c.length === 2 ? tld.c.find((c) => c.k !== k) : undefined;
    const list = !FL.js && nil && ctr_doms(nil).length === 0
      && rec.length === 1 && self.length === 1 && rec[0] === self[0]
      && n === doms.length && n >= 2 && !lay_packed(lay) && !pk
      && !PK_NOT.includes(ctr.f) ? { w: n - 1, ti: self[0], nil: nil.k } : null;
    const at = rec.at(-1);
    return { words, raw, list,
      spine: at === undefined ? 0 : words - raw - 1 - (pk?.at[at][0] ?? at) };
  });
}

// Packing is on for String (its Chars as UTF-8), where it measured a win;
// any other list-shaped type packs only with BEND_PACK=all (its words as
// they are), until a policy can tell a list built once and walked from one
// used as a stack.
const PK_ALL = (globalThis as any).process?.env?.BEND_PACK === "all";

function pk_of(k: Name): (NonNullable<Shape["list"]> & { l: number }) | null {
  const sh = ctr_shape(k).list;
  const f = FL.book.ctrs[k]?.f;
  if (!sh || f !== "String" && !PK_ALL) {
    return null;
  }
  return { ...sh, l: f === "String" && sh.w === 1 && sh.ti === 1 ? 1 : 0 };
}

// a constructor's packed shape for CID_T (pkw, pkti, pknil, pkl), which only
// BEND_PACK=all keeps there: else String's is known
function pk_cid(k: Name): string {
  const pk = pk_of(k);
  return !PK_ALL ? "" : pk ? `, ${pk.w}, ${pk.ti}, ${cid_mac(pk.nil)}, ${pk.l}`
    : ", 0, 0, 0, 0";
}

function ctr_packed(t: HTerm): boolean {
  const s = term_strip(t);
  return s.$ === "Ctr" && lay_packed(lay_node(s.k));
}

// Mat
// ===

// A Nat or word match's row holds the arm (a default's is ""), the low bits
// known (32: a hit), their value and the fields bound; a Nat row binds the
// scrutinee less its level (64). A default covers deeper rows replaying it.
// A U32 match reads a table if its hits cover over half of 0..max and the
// rest share a body.

function mat_head(t: HTerm): boolean {
  return t.$ === "Mat" || t.$ === "Efq";
}

function mat_arms(t: HTerm) {
  const arms: [Name, HTerm][] = [];
  let end = t;
  for (let m = term_strip(end); m.$ === "Mat"; m = term_strip(end)) {
    arms.push([m.k, m.h]);
    end = m.m;
  }
  return { arms, end };
}

// The front end makes a match on word literals a match per bit, the default
// copied under each: 32 copies a literal, and more where literals nest. On a
// checked body, lits_rows makes it an arm per literal (k#bits, no fields)
// and one default, a lambda on the word, if the copies say the same of the
// word, at the same types. Else, or if an arm binds bits, it stays a tree.

type LitEnd = { b: any; i: number; j: number; q?: Bend.Quant; bits: number;
  val: number };

function lit_bits(k: Name): number | null {
  const i = k.indexOf("#");
  return i < 0 ? null : Number(k.slice(i + 1));
}

// the fields an arm of a match binds
function ctr_n(k: Name): number {
  return lit_bits(k) === null ? FL.book.ctrs[k].n : 0;
}

// The arm a match takes on c, and whether it binds c's fields; null is the
// default, undefined a word some of whose bits are not known.
function mat_arm(arms: [Name, HTerm][], c: Of<"Ctr">):
  [HTerm, boolean] | null | undefined {
  const w = lit_bits(arms[0][0]) !== null;
  const v = w ? Bend.u32_from_term(c, c.k as "U32") : null;
  const arm = arms.find(([k]) => k === (w ? `${c.k}#${v}` : c.k));
  return w && v === null ? undefined : arm ? [arm[1], !w] : null;
}

function lits_rows(t: any): any {
  if (!t || typeof t !== "object" || "Var Ref Lit".includes(t.$)) {
    return t;
  }
  const s = t.$ === "Ann" && t.x.$ === "Mat" && WORDS[t.x.k] === W32
    && lits_mat(t.x, t.T) || t;
  let out = s;
  for (const j in s) {
    const y = "sTkiq$".includes(j) ? s[j] : lits_rows(s[j]);
    if (y !== s[j]) {
      out = out !== s ? out : Array.isArray(s) ? [...s] : { ...s };
      out[j] = y;
    }
  }
  return out;
}

function lits_mat(m: any, T: any): any | null {
  const rows: [number, any][] = [];
  const ends: LitEnd[] = [];
  const bare = (t: any): any => t.$ === "Ann" ? bare(t.x) : t;
  const walk = (t: any, bits: number, val: number): boolean => {
    const h = bare(t);
    if (h.$ !== "Mat" || bits === 32) {
      return h.$ === "Mat" && rows.push([val, h.h]) > 0;
    }
    let s = bare(h.h), n = 0;
    for (; s.$ === "Mat"; s = bare(s.m), n++) {
      if (!walk(s.h, bits + 1, val + (s.k === "True" ? 2 ** bits : 0))) {
        return false;
      }
    }
    const f = s.$ === "Lam" ? bare(s.f) : s;
    return n > 1 || f.$ === "Lam" && s !== f
      && ends.push({ b: f.f, i: s.i, j: f.i, q: s.q, bits, val }) > 0;
  };
  // whether t is the matched word, as the copy e has taken it apart
  const self = (t: any, e: LitEnd): boolean => {
    let w = t.$ === "Ctr" && t.k === m.k && bare(t.x[0]);
    for (let i = 0; i <= e.bits && w.$ === "Ctr"; i++) {
      const [b, r] = w.x.map(bare);
      w = i === e.bits ? b.$ === "Var" && b.i === e.i && r.$ === "Var"
        && r.i === e.j : b.k === (e.val >>> i & 1 ? "True" : "False") && r;
    }
    return w === true;
  };
  // a binder the front end named (_12) is the same under another number
  const name = (k: any) => String(k).replace(/\b_\d+\b/g, "_");
  const same = (a: any, b: any, p: LitEnd, q: LitEnd): boolean => {
    if (!a || !b || typeof a !== "object" || a.$ !== b.$) {
      return a === b;
    }
    if (a.$ === "Ann") {
      return same(a.x, b.x, p, q) && term_same(a.T, b.T);
    }
    if (a.$ === "Ctr" && (self(a, p) || self(b, q))) {
      return self(a, p) && self(b, q);
    }
    for (const j in a) {
      if (j !== "s" && a[j] !== b[j] && !(j === "k" && "LamLetVar".includes(a.$)
        ? name(a.k) === name(b.k) : same(a[j], b[j], p, q))) {
        return false;
      }
    }
    return a.length === b.length;
  };
  // the default under one lambda, not two, unless it reads a bit or holds a
  // type that names the word or a binder of its own
  let ok = walk(m.h, 0, 0) && rows.length > 0 && ends.length > 0;
  const e = ends.at(-1)!;
  const put = (t: any): any => {
    if (!ok || !t || typeof t !== "object" || t.$ === "Var" && t.i < e.i) {
      ok &&= t?.$ !== "Var" || !t.v || !lt_past(Bend.term_lower(t, 1 << 29),
        e.i);
      return t;
    }
    if (self(t, e)) {
      return Bend.Var("c", e.i, t.s);
    }
    ok = t.$ !== "Var" || t.i > e.j;
    const out: any = Array.isArray(t) ? [] : {};
    for (const j in t) {
      out[j] = "sq".includes(j) ? t[j] : j !== "i" ? put(t[j])
        : Array.isArray(t.i) ? t.i.map((i: number) => i - 1) : t.i - 1;
    }
    return out;
  };
  ok &&= ends.every((x) => x === e || same(x.b, e.b, x, e));
  const end = ok && Bend.Ann(Bend.Lam("c", e.i, put(e.b), m.s, e.q), T);
  return ok ? Bend.Ann(rows.reduceRight((d: any, [v, h]) =>
    Bend.Mat(`${m.k}#${v}`, h, d, m.s), end), T) : null;
}

// whether a type's term names a level from i on
function lt_past(t: any, i: number): boolean {
  return !!t && typeof t === "object" && (t.$ === "Var" && t.i >= i
    && t.i < 1 << 29 || Object.keys(t).some((j) => j !== "s"
    && lt_past(t[j], i)));
}

// t with its rows the matches per bit again, which the checker reads: a
// def's v, and a body a pass has it elaborate again, never hold rows.
let LIT_VAR = 1 << 28;

function lits_open(t: any): any {
  if (!t || typeof t !== "object" || "Var Ref Lit".includes(t.$)) {
    return t;
  }
  if (t.$ === "Mat" && lit_bits(t.k) !== null) {
    const k = t.k.slice(0, t.k.indexOf("#"));
    const rows: [number, any][] = [];
    let l = t;
    for (; l.$ === "Mat" || l.$ === "Ann"; l = l.$ === "Ann" ? l.x : l.m) {
      l.$ === "Mat" && rows.push([lit_bits(l.k)!, lits_open(l.h)]);
    }
    const end = lits_open(l.f);
    const node = (rs: typeof rows, i: number, val: number): any => {
      if (i === 32) {
        return Bend.Mat("WNil", rs[0][1], Bend.Efq());
      }
      const on = rs[0][0] >>> i & 1;
      const [xs, ys] = [on, 1 - on].map((b) =>
        rs.filter(([v]) => (v >>> i & 1) === b));
      const [b, w] = [0, 1].map((): any =>
        ({ $: "PVar", k: "_", i: LIT_VAR++ }));
      let c: any = { $: "PCtr", k: "WCon", x: [b, w] };
      for (let j = i - 1; j >= 0; j--) {
        c = { $: "PCtr", k: "WCon", x: [{ $: "PCtr", k: val >>> j & 1 ? "True"
          : "False", x: [] }, c] };
      }
      const arm = (b: number, rs: typeof rows, m: any) => Bend.Mat(b ? "True"
        : "False", node(rs, i + 1, val + b * 2 ** i), m);
      return Bend.Mat("WCon", arm(on, xs, ys.length > 0
        ? arm(1 - on, ys, Bend.Efq()) : Bend.Lam("_", b.i, Bend.Lam("_", w.i,
          Bend.Sub(l.i, { $: "PCtr", k, x: [c] }, end), t.s, l.q), t.s, l.q)),
      Bend.Efq());
    };
    return Bend.Mat(k, node(rows, 0, 0), Bend.Efq());
  }
  let out = t;
  for (const j in t) {
    const y = "sTkiq$".includes(j) ? t[j] : lits_open(t[j]);
    if (y !== t[j]) {
      out = out !== t ? out : Array.isArray(t) ? [...t] : { ...t };
      out[j] = y;
    }
  }
  return out;
}

// Which levels of x answer for themselves does not hang on self: the walk
// is kept with x (FL.wlits) and each call re-forms its own rows from it.
function mat_lits(x: HTerm, k: Name, self: HTerm): Row[] {
  const { arms: lits, end } = mat_arms(x);
  if (lit_bits(lits[0][0]) !== null) {
    const l = Bend.term_strip(end) as Of<"Lam">;
    const { ps, b } = term_open(l);
    return [...lits.map(([k, h]): Row => [h, 32, lit_bits(k)!, 0]),
      [rest_use([b], ps[0]) > 0 ? l.f(self) : b, 0, 0, 0]];
  }
  const back = (bits: number, val: number) => (ps: HTerm[]) => {
    let w = ps.length === 2 ? Bend.Ctr("WCon", ps) : ps[0];
    for (let i = bits - 1; i >= 0; i--) {
      w = Bend.Ctr("WCon", [Bend.Ctr(val >>> i & 1 ? "True" : "False", []), w]);
    }
    return Bend.Ctr(k, [w]);
  };
  const plan = memo(memo(FL.wlits, x, () => new Map()), k, () => {
    const ws: [HTerm, number, number, number][] = [];
    const walk = (t: HTerm, bits: number, val: number,
      cov: ((w: HTerm) => HTerm) | null) => {
      const h = mat_arms(t).arms[0]?.[1];
      if (h && bits === 32) {
        ws.push([h, bits, val, 0]);
        return;
      }
      const { arms, end } = mat_arms(h ?? t);
      const inst = (w: HTerm) => (h ? (w as Of<"Ctr">).x : [w])
        .reduce((f, a) => Bend.term_apply(f, a), end);
      const w = arms.length < 2 && cov
        && Bend.Ctr("WCon", [probe("b"), probe("t")]) as HTerm;
      const own = arms.length < 2
        && !(w && term_same(cov!(w), inst(w), 1 << 29, new Set()));
      const sub = own ? inst : cov;
      for (const [c, a] of arms) {
        walk(a, bits + 1, val + (c === "True" ? 2 ** bits : 0), sub && ((v) =>
          sub(Bend.Ctr("WCon", [Bend.Ctr(c, []), v]))));
      }
      if (own) {
        ws.push([end, bits, val, h ? 2 : 1]);
      }
    };
    walk(mat_arms(x).arms[0][1], 0, 0, null);
    return ws;
  });
  return lits_join(plan.map(([a, bits, val, n]): Row => {
    if (n === 0) {
      return [a, bits, val, 0];
    }
    const [arm, flds] = arm_self(a, n, self, back(bits, val));
    return [arm, bits, val, flds];
  }));
}

// With no arm for both values of a bit, each side has its own default. One
// that says the same of self as the last row is that row, unless a row after
// it takes some of its words.
function lits_join(rows: Row[]): Row[] {
  const [end, , , flds] = rows.at(-1)!;
  const same = rows.map(([a, bits, , f]) => bits < 32 && f + flds === 0
    && term_same(a, end));
  return rows.filter(([, bits, val], i) => !same[i] || i === rows.length - 1
    || rows.some(([, b, v], j) => j > i && !same[j]
      && (val - v) % 2 ** Math.min(bits, b) === 0));
}

// An arm in which no node is re-formed comes out as it went in, whatever
// self is: its walk is kept with the arm (FL.selfs), with the node back
// built for each length of ps it compared against, and a later call whose
// back builds the same nodes takes it (mat_rows, mat_lits and emit_match
// ask again for the same arms in every round).
function arm_self(arm: HTerm, n: number, self: HTerm,
  back: (ps: HTerm[]) => HTerm, box?: (j: number) => boolean):
  [HTerm, number, boolean] {
  const was = FL.selfs.get(arm)?.find((w) => w.n === n && w.bks.every(([l,
    t]) => term_same(back(w.ps.slice(0, l)), t)));
  const [ps, out, b, on] = was ? [was.ps, arm, was.b, was.on]
    : arm_walk(arm, n, self, back, box);
  // the last: self is nowhere in the arm
  return box && (ps.length < n || on.some((u, j) => u && box(j)))
    ? [arm, -1, true] : ps.length < n || on.includes(true)
    ? [out, n, out === arm] : [b, 0, out === arm];
}

function arm_walk(arm: HTerm, n: number, self: HTerm,
  back: (ps: HTerm[]) => HTerm, box?: (j: number) => boolean):
  [Of<"Var">[], HTerm, HTerm, boolean[]] {
  const ps: Of<"Var">[] = [];
  const bks: [number, HTerm][] = [];
  // ps only grows, so back's node is built once per length
  let bk = self, bn = 0;
  const go = (t: HTerm, top: boolean): HTerm => {
    const s = Bend.term_force(t);
    const lam = s.$ === "Lam";
    const hd = top && lam && ps.length < n;
    if (term_const(s)) {
      return s;
    }
    if (s.$ === "Ctr" && ps.length && term_same(s, bn === ps.length ? bk
      : (bn = ps.length, bk = back(ps), bks.push([bn, bk]), bk))) {
      return self;
    }
    if (lam || s.$ === "Let") {
      const o = term_open(s);
      hd && ps.push(o.ps[0]);
      const b = go(o.b, hd);
      const vs = lam ? [] : s.v.map((v) => go(v, false));
      if (b === o.b && vs.every((v, j) => v === s.v[j])) {
        return s;
      }
      // An erased field's binder is entered with a fresh variable (emit_body),
      // where back(ps) no longer matches: a field binder answers b.
      const l = (lam ? Bend.Lam(s.k, s.i, hd && box ? () => b
        : (y: HTerm) => go(s.f(y), false), s.s, s.q) : Bend.Let(s.k, s.i, vs, (ys: HTerm[]) => go(s.f(ys), false),
        s.s, s.q)) as Of<"Lam"> | Of<"Let">;
      FL.opens.set(l, { ps: o.ps, b });
      return l;
    }
    const re = (ys: HTerm[], mk: (xs: HTerm[]) => HTerm) => {
      const xs = ys.map((y) => go(y, top && s.$ === "Ann"));
      return xs.every((x, j) => x === ys[j]) ? s : mk(xs);
    };
    return s.$ === "Ann" ? re([s.x], ([x]) => Bend.Ann(x, s.T, s.s))
      : s.$ === "App" ? re([s.f, s.x], ([f, x]) => Bend.App(f, x, s.s))
      : s.$ === "Ctr" ? re(s.x, (xs) => Bend.Ctr(s.k, xs, s.s))
      : s.$ === "Mat" ? re([s.h, s.m], ([h, m]) => Bend.Mat(s.k, h, m, s.s))
      : s.$ === "Rwt" ? re([s.f], ([f]) => Bend.Rwt(s.e, s.p, f, s.s)) : s;
  };
  const out = go(arm, true);
  const b = ps.reduce((t) => term_open(Bend.term_strip(t) as Of<"Lam">).b, out);
  const on = ps.map((p) => rest_use([b], p) > 0);
  if (out === arm) {
    memo(FL.selfs, arm, () => []).push({ n, ps, bks, b, on });
  }
  return [ps, out, b, on];
}

function mat_rows(sc: Scope, x: HTerm, ty: HTerm | null, self: HTerm) {
  const all = ty_all(ty);
  const adt = adt_of(all.A);
  const ret = all.B(DUMMY);
  if (adt.k === "Nat") {
    const rows: Row[] = [];
    const nat = (h: HTerm, bits: number, val: number): Row => {
      const [arm, flds] = arm_self(h, 1, self, ([p]) =>
        [...Array(val)].reduce((t: HTerm) => Bend.Ctr("Succ", [t]), p));
      return [arm, bits, val, flds];
    };
    for (let m = x, n = 0; ; n++) {
      const { arms, end } = mat_arms(m);
      const { Zero, Succ } = Object.fromEntries(arms);
      rows.push(Zero ? [Zero, 64, n, 0] : nat(end, 64, n));
      m = term_strip(Succ ?? end);
      if (!Succ || m.$ !== "Mat") {
        rows.push(nat(Succ ?? end, 0, Succ ? n + 1 : n));
        return { adt, ret, rows, cells: rows.map(([a]) => a) };
      }
    }
  }
  const rows = WORDS[adt.k] === W32 ? mat_lits(x, adt.k, self) : null;
  if (rows === null && !FL.js) {
    // an enumeration's tag reads a table in C, of 4 arms or more
    const { arms, end } = mat_arms(x);
    const of = Object.fromEntries(arms);
    const cs = enum_cs(arms[0][0]);
    return { adt, ret, rows, cells: Math.min(cs.length, arms.length + 1) < 4
      ? null : cs.map((c) => of[c.k] ?? end) };
  }
  if (rows === null || adt.k !== "U32") {
    return { adt, ret, rows, cells: null };
  }
  const hit = new Map(rows.flatMap(([a, b, v]) => b === 32 ? [[v, a]] : []));
  const out = rows.filter(([, b]) => b < 32);
  const rs = new Set(out.map(([a]) => emit_row(sc, a, ret)));
  const len = Math.max(-1, ...hit.keys()) + 1;
  return { adt, ret, rows, cells: hit.size * 2 > len && rs.size === 1
    ? [...Array(len + 1)].map((_, i) => hit.get(i) ?? out[0][0]) : null };
}

function lits_cond(w: string, bits: number, val: number): string {
  return bits >= 32 ? `${w} == ${val}` : `(${w} & ${2 ** bits - 1}) == ${val}`;
}

// An IO.OP default takes its constructors, never a foreign request.
function mat_ctrs(x: HTerm, adt: Of<"ADT">): [Name, HTerm][] {
  const { arms, end } = mat_arms(x);
  const io = adt.k === "IO.OP";
  return io && term_strip(end).$ !== "Efq"
    ? [...arms, ["_", end], ["", Bend.Efq()]]
    : io || arms.length < Bend.book_adt(FL.book, adt, Bend.Emp()).c.length
    ? [...arms, ["", end]] : arms;
}

function mat_ops(eq: (k: Name) => string): string {
  return ["Emit", "Halt", "Exit"].map(eq).join(" || ");
}

// Fun
// ===

// fun_of raises a def's arity by the lambdas its body opens past its
// parameters under every arm. A def is flat if it and its callees have no
// fork, no bang call and only tail self-calls; loop_of is its tail cycle.
// A cycle of several defs is flat too if none calls another in an argument
// and one is a head: each other def is named once in the cycle, so the
// head's spin holds its body in place of that call.

function fun_of(k: Name): Fun {
  return memo(FL.funs, k, () => {
    const tld = tld_of(k);
    if (tld?.$ !== "Def") {
      return { n: 0, h: null, live: [], lays: [BOX, BOX], ret: BOX };
    }
    const doms = tele_unbind(tld.T).doms;
    const h0 = FL.cfh.get(k) ?? (tld.e ? Bend.term_higher(tld.e) : null);
    const h = k.endsWith("~core") ? sv_core(k.slice(0, -5)) : h0
      && sv_body(k, lt_any(tld.e, (t) => t.$ === "App"
      && !!fuse_pair(t.f, t.x)) ? def_fuse(h0) : h0);
    const n = tld.n + (h === null ? 0
      : Math.min(def_raise(h, tld.n), doms.length - tld.n));
    const live = doms.slice(0, n).filter(dom_live);
    if (def_foreign(tld)) {
      return { n, h, live, lays: Array(live.length + 1).fill(BOX), ret: BOX };
    }
    const lays = live.map(([, , A]) => lay_of(A));
    const ret = lay_of(tele_fill(tld.T, Array(n).fill(DUMMY)));
    const wide = lays.flatMap((l) => l.ks).length > WIDE;
    return { n, h, live, lays: lays.map((l) => wide && l.ks.length > 1 ? BOX
      : l), ret: ret.ks.length === 0 ? BOX : ret };
  });
}

// A consumer c called on what a producer p builds, c(p(xs), ys), runs as
// one def c<p(xs, ys): p's body with c applied at each result, where a
// constructor meets c's match and is never built, and c called on a call
// of p is c<p again. Both call themselves and take live closed datatypes;
// a lone let of a producer, or a result's let of a constructor, forwards.

function term_head(t: HTerm): [HTerm, HTerm[]] {
  const xs: HTerm[] = [];
  let c = Bend.term_strip(t);
  for (; c.$ === "App"; c = Bend.term_strip(c.f)) {
    xs.push(c.x);
  }
  return [c, xs.reverse()];
}

function term_under(t: HTerm, n: number, f: (t: HTerm) => HTerm): HTerm {
  const s = term_force(t);
  return n === 0 ? f(s) : s.$ === "Ann" ? Bend.Ann(term_under(s.x, n, f), s.T)
    : s.$ === "Lam" ? Bend.Lam(s.k, s.i, (x: HTerm) =>
      term_under(s.f(x), n - 1, f), s.s, s.q)
    : s.$ === "Mat" ? Bend.Mat(s.k, term_under(s.h, n - 1
      + ctr_n(s.k), f), term_under(s.m, n, f)) : s;
}

function let_end(t: HTerm): HTerm {
  const s = term_strip(t);
  return s.$ === "Let" ? let_end(term_open(s).b) : t;
}

function tele_of(ds: Dom[], R: HTerm): HTerm {
  return ds.reduceRight((B, [q, k, A]) => Bend.All(q, k, 0, A, () => B), R);
}

function fuse_pair(f: HTerm, x: HTerm): Name | null {
  const [c, p] = [Bend.term_strip(f), term_head(x)[0]];
  return c.$ === "Ref" && p.$ === "Ref" && !c.b && !p.b && !/(<.*){3}/.test(c.k)
    && fuse_def(c.k) && fuse_def(p.k) ? fuse_of(c.k, p.k) : null;
}

function fuse_def(k: Name): Bend.Def | null {
  return memo(FL.fusable, k, () => {
    const d = tld_of(k);
    if (d?.$ !== "Def" || !d.v || d.x || def_foreign(d) || intr_of(k)) {
      return null;
    }
    const { doms, ret } = tele_unbind(d.T);
    return doms.length === d.n && [...doms.map((x) => x[2]), ret].every(ty_adt)
      && doms.every(dom_live)
      && (FL.made[k] || lt_any(d.e, (t) => t.$ === "Ref" && t.k === k)) ? d
      : null;
  });
}

function fuse_of(c: Name, p: Name): Name | null {
  return memo(FL.fuses, c + "<" + p, (k) => {
    const [dc, dp] = [fuse_def(c)!, fuse_def(p)!];
    const [tc, tp] = [tele_unbind(dc.T), tele_unbind(dp.T)];
    const ys = tc.doms.slice(1);
    if (WORDS[ty_adt(tp.ret)!.k]) {
      return null;
    }
    FL.fuses.set(k, k);
    let [hit, lost] = [false, false];
    // the first argument is the producer's result: a bare constructor of a
    // datatype with parameters needs its type
    const call = ([x, ...zs]: HTerm[]) => Bend.Ann(zs.reduce((f, z) =>
      Bend.App(f, z), Bend.App(Bend.Ref(c), Bend.Ann(x, tc.doms[0][2]))),
    tc.ret);
    // A result that forks (a parallel let forwarded into it, or two calls in
    // its fields) is not fused into an arm that loops on c: c's tail call
    // would run the producer's calls one after the other.
    const leaf = (r: HTerm, zs: HTerm[], fk = false): HTerm => {
      const s = term_strip(r);
      if (s.$ === "Let") {
        return s.q.every((q) => q.$ === "Lone")
          && term_strip(let_end(s)).$ === "Ctr"
          ? leaf(s.f(s.v), zs, fk || s.v.length > 1)
          : Bend.Let(s.k, s.i, s.v, (vs: HTerm[]) => leaf(s.f(vs), zs), s.s, s.q);
      }
      let b = Bend.term_higher(dc.e!);
      for (let xs = [s, ...zs], w = term_strip(b); xs.length > 0;
        w = term_strip(b)) {
        const x = term_strip(xs[0]);
        if (w.$ === "Lam" && (w.q?.$ !== "Many" || term_const(x)
          || x.$ === "Var")) {
          b = w.f(xs[0]);
          xs = xs.slice(1);
          continue;
        }
        if (w.$ !== "Mat" || x.$ !== "Ctr") {
          return call([s, ...zs]);
        }
        const { arms, end } = mat_arms(w);
        const arm = mat_arm(arms, x);
        if (arm === undefined) {
          return call([s, ...zs]);
        }
        [b, xs] = arm ? [arm[0], [...arm[1] ? x.x : [], ...xs.slice(1)]]
          : [end, xs];
      }
      hit = true;
      lost ||= (fk || s.$ === "Ctr" && s.x.filter((f) => {
        const g = term_spine(f).k;
        return g !== null && !intr_of(g);
      }).length > 1) && term_any(b, (y, tail) => tail
        && term_spine(y).k === c);
      return Bend.Ann(b, tc.ret);
    };
    const lams = (r: HTerm, zs: HTerm[]): HTerm => zs.length === ys.length
      ? leaf(r, zs) : Bend.Lam(ys[zs.length][1], 0, (z: HTerm) =>
        lams(r, [...zs, z]), undefined, ys[zs.length][0]);
    const v = term_under(Bend.term_higher(dp.e!), dp.n, (r) =>
      Bend.Ann(lams(r, []), tele_of(ys, tc.ret)));
    const d: Bend.Def = { $: "Def", n: dp.n + ys.length, x: 0,
      T: tele_of([...tp.doms, ...ys], tc.ret), v, e: Bend.term_lower(v) };
    if (!hit || lost) {
      return null;
    }
    FL.made[k] = d;
    d.e = Bend.term_lower(def_fuse(v));
    return k;
  });
}

function term_map(t: HTerm, f: (s: HTerm) => HTerm | null): HTerm {
  const s = Bend.term_force(t);
  const go = (x: HTerm) => term_map(x, f);
  const got = term_const(s) ? s : f(s);
  if (got !== null) {
    return got;
  }
  const re = (ys: HTerm[], mk: (xs: HTerm[]) => HTerm) => {
    const xs = ys.map(go);
    return xs.every((x, j) => x === ys[j]) ? s : mk(xs);
  };
  if (s.$ === "Lam" || s.$ === "Let") {
    const o = term_open(s);
    return re([o.b, ...s.$ === "Let" ? s.v : []], ([b, ...vs]) => {
      const l = (s.$ === "Lam"
        ? Bend.Lam(s.k, s.i, (y: HTerm) => go(s.f(y)), s.s, s.q)
        : Bend.Let(s.k, s.i, vs, (ys: HTerm[]) => go(s.f(ys)), s.s, s.q)) as
        Of<"Lam"> | Of<"Let">;
      FL.opens.set(l, { ps: o.ps, b });
      return l;
    });
  }
  return s.$ === "Ann" ? re([s.x], ([x]) => Bend.Ann(x, s.T, s.s))
    : s.$ === "App" ? re([s.f, s.x], ([f, x]) => Bend.App(f, x, s.s))
    : s.$ === "Ctr" ? re(s.x, (xs) => Bend.Ctr(s.k, xs, s.s))
    : s.$ === "Mat" ? re([s.h, s.m], ([h, m]) => Bend.Mat(s.k, h, m, s.s))
    : s.$ === "Rwt" ? re([s.f], ([f]) => Bend.Rwt(s.e, s.p, f, s.s)) : s;
}

function def_fuse(t: HTerm): HTerm {
  return term_map(t, (s) => {
    const [p] = s.$ === "Let" ? term_head(s.v[0]) : [s];
    if (p.$ === "Ref" && s.$ === "Let" && s.q[0].$ === "Lone" && !s.v[1]
      && fuse_def(p.k)) {
      return def_fuse(s.f(s.v));
    }
    const [c, [x, ...ys]] = term_head(s);
    const [q, zs] = x ? term_head(x) : [c, []];
    const k = s.$ === "App" && c.$ === "Ref" && q.$ === "Ref"
      && ys.length + 1 === fuse_def(c.k)?.n && zs.length === fuse_def(q.k)?.n
      && fuse_pair(c, x);
    return k ? def_fuse([...zs, ...ys].reduce((f, y) => Bend.App(f, y),
      Bend.Ref(k))) : null;
  });
}

function brw_of(k: Name): boolean[] {
  const { live, lays } = fun_of(k);
  const done = done_live(tld_of(k));
  return lays.map((l, i) => done && l.ks.slice(Number(slot_q(k, i)))
    .includes("box")
    && ty_adt(live[i][2])?.k !== "Array" && !fact("own", arg_key(k, i)));
}

// Parameters of words alone (no box: scalars, enums, records) that every
// call inside a cycle of calls passes a parameter of the caller as it is
// are a group, when the cycle has a call inside it that is not a tail (a
// tail loop holds the words in place) and they hold GRP_FORK words or more
// where the cycle forks inside, GRP_MIN where it does not. In d~grp, a copy
// of each def of the cycle that holds the group, the first grouped
// parameter takes a node of all their words (raw: no count, no borrow) and
// the others no word, each reading its words off the node; the defs as
// written take the words, and their first call into the cycle builds the
// node (grp_args). Calls inside the cycle go to the copies (grp_route), so
// frames, forks and tasks hold the group as one word.
type GrpSite = { d: Name; tail: boolean; fork: boolean; from: number[] };

type Slot = { i: number; off: number; lay: Lay };

// The calls in k's body: the callee, whether in a tail or a fork, and per
// argument the parameter of k it passes as it is (-1 for any other).
function grp_sites(k: Name): GrpSite[] | null {
  const f = fun_of(k);
  const doms = tele_unbind(tld_of(k).T).doms.slice(0, f.n);
  const live = doms.flatMap((d, j) => dom_live(d) ? [j] : []);
  const tr = def_tree(k, doms.map(() => true));
  if (tr.shape) {
    return null;
  }
  const out: GrpSite[] = [];
  const forks = new Set<HTerm>();
  tr.leaves.forEach((pv, l) => term_any(l, (s, tail) => {
    const m = term_spine(s);
    if (s.$ === "Let" && s.k.length > 1) {
      s.v.forEach((v) => forks.add(term_strip(v)));
    }
    if (s.$ === "App" && m.k !== null && m.k !== CLO_APPLY) {
      out.push({ d: m.k, tail, fork: forks.has(s), from: m.xs.map((a) => {
        const v = term_strip(a);
        return v.$ === "Var" ? live.indexOf(pv.indexOf(v.i)) : -1;
      }) });
    }
    return false;
  }));
  return out;
}

function grp_defs(): void {
  const words = (k: Name, i: number): number => {
    const l = fun_of(k).lays[i];
    return l.ks.includes("box") ? 0 : l.ks.length;
  };
  const seen = new Set<Name>();
  let id = 0;
  for (const [k] of done_defs()) {
    if (seen.has(k) || flat_of(k) || !def_cyc(k)
      || fun_of(k).lays.reduce((n, _, i) => n + words(k, i), 0) < GRP_FORK) {
      continue;
    }
    const ds = def_cyc_order(k);
    ds.forEach((d) => seen.add(d));
    const sites = new Map([...ds].map((d) => [d, grp_sites(d)]));
    // a def that opens otherwise passes what no site shows
    const gs = [...sites.values()].includes(null) ? null
      : grp_slots(ds, sites as Map<Name, GrpSite[]>, words);
    if (!gs) {
      continue;
    }
    for (const d of ds) {
      const f = fun_of(d), dg = d + "~grp", g = gs.slots.get(d);
      FL.grpcyc.set(d, id).set(dg, id);
      if (g) {
        FL.grpof.set(d, dg);
        FL.made[dg] = tld_of(d);
        FL.srcs.set(dg, FL.srcs.get(d) ?? null);
        FL.grps.set(dg, { gs: g, cls: gs.cls });
        FL.funs.set(dg, { ...f, lays: f.lays.map((l, i) => {
          const j = g.findIndex((x) => x.i === i);
          return j === 0 ? W64 : j > 0 ? NONE : l;
        }) });
      }
    }
    id += 1;
  }
}

// A cycle's slots: of the parameters with words, those every call inside
// the cycle passes a parameter of the caller in the same slot, a slot being
// the parameters such calls join. Each def holding any holds each slot once,
// all the same slots, enough words in all; a slot has one offset in the
// node, and a def's first grouped parameter takes the node.
function grp_slots(ds: Set<Name>, sites: Map<Name, GrpSite[]>,
  words: (d: Name, i: number) => number):
  { slots: Map<Name, Slot[]>; cls: number } | null {
  const inner = [...sites].flatMap(([a, ss]) =>
    ss.filter((s) => ds.has(s.d)).map((s): [Name, GrpSite] => [a, s]));
  if (inner.every(([, s]) => s.tail)) {
    return null;
  }
  const gs = new Set<string>();
  ds.forEach((d) => fun_of(d).lays.forEach((_, i) => words(d, i) > 0
    && gs.add(arg_key(d, i))));
  for (let cut = true; cut;) {
    cut = false;
    inner.forEach(([a, s]) => s.from.forEach((i, j) =>
      gs.has(arg_key(s.d, j)) && !(i >= 0 && gs.has(arg_key(a, i)))
      && (gs.delete(arg_key(s.d, j)), cut = true)));
  }
  const up = new Map<string, string>();
  const root = (x: string): string => up.has(x) ? root(up.get(x)!) : x;
  inner.forEach(([a, s]) => s.from.forEach((i, j) => {
    const [x, y] = [root(arg_key(a, i)), root(arg_key(s.d, j))];
    gs.has(arg_key(s.d, j)) && x !== y && up.set(x, y);
  }));
  const of = new Map<Name, Map<string, number>>();
  for (const key of gs) {
    const at = key.lastIndexOf("~");
    const m = memo(of, key.slice(0, at), () => new Map<string, number>());
    if (m.has(root(key))) {
      return null;
    }
    m.set(root(key), Number(key.slice(at + 1)));
  }
  const [d0, m0] = [...of][0] ?? [];
  const lay = (d: Name, r: string) => fun_of(d).lays[of.get(d)!.get(r)!];
  if (!m0 || [...of].some(([d, m]) => m.size !== m0.size
    || [...m0.keys()].some((r) => !m.has(r) || !lay_eq(lay(d, r), lay(d0, r))))) {
    return null;
  }
  let n = 0;
  const offs = new Map([...m0.keys()].map((r) =>
    [r, (n += lay(d0, r).ks.length) - lay(d0, r).ks.length]));
  if (n < (inner.some(([, s]) => s.fork) ? GRP_FORK : GRP_MIN)) {
    return null;
  }
  return { cls: cls_fit(n), slots: new Map([...of].map(([d, m]) => [d,
    [...m].map(([r, i]) => ({ i, off: offs.get(r)!, lay: lay(d, r) }))
      .sort((x, y) => x.i - y.i)])) };
}

// A grouped parameter's words, read off its node.
function grp_read(sc: Scope, v: Val): Val {
  const { off, lay, ptr } = v.lay.grp!;
  const nd = sc.uses.get(ptr)!.val.ws[0];
  return val_new(lay.ks.map((kd, j) =>
    `${kd === "w32" ? "(u32)" : ""}e.mem[${nd} + ${off + j}]`), lay);
}

// A copy's parameters as it holds them: the node's word in a binding of
// its own; a body emitted in place reads off the binding that holds the
// word already (an owner's, so the node lives while the body reads it).
function grp_vals(sc: Scope, k: Name, vals: Val[]): Val[] {
  const g = FL.grps.get(k);
  if (!g) {
    return vals;
  }
  const w = vals[g.gs[0].i].ws[0];
  const ptr = [...sc.uses].find(([q, b]) => (q.k === GRP_PTR
    || b.val.lay.free !== undefined) && b.val.ws[0] === w)?.[0]
    ?? probe(GRP_PTR);
  sc.uses.has(ptr) || sc.uses.set(ptr, { val: vals[g.gs[0].i], n: 1,
    A: fun_of(k).live[g.gs[0].i][2] });
  return vals.map((v, i) => {
    const x = g.gs.find((y) => y.i === i);
    return x ? val_new([], { ...NONE, grp: { off: x.off, lay: x.lay, ptr } })
      : v;
  });
}

// Whether a call hands a copy a node its caller owns (grp_args).
function grp_owned(sc: Scope, ck: Spine): boolean {
  const x = term_strip(ck.xs[FL.grps.get(ck.k!)!.gs[0].i]);
  const ptr = sc.uses.get(probe_of(x))!.val.lay.grp!.ptr;
  return sc.uses.get(ptr)?.val.lay.free !== undefined;
}

// Whether a call to a copy hands it its group's node: each grouped argument
// a grouped parameter at the same offset.
function grp_held(sc: Scope, ck: Spine): boolean {
  return FL.grps.get(ck.k!)!.gs.every(({ i, off }) => {
    const x = term_strip(ck.xs[i]);
    return x.$ === "Var" && sc.uses.get(probe_of(x))?.val.lay.grp?.off === off;
  });
}

// A call to a copy with a group passes the group's node on, or builds one
// from its words, in a binding of its own (a node's owner): a variable used
// again reads its words off the node from then on, and the owner frees the
// node once no such variable lives (bind_set). The node a call passes is not
// freed until its continuation; a tail call would leave it, so it is a cut.
function grp_args(sc: Scope, ck: Spine, vs: (Val | null)[]): Map<number, Val> {
  const { gs, cls } = FL.grps.get(ck.k!)!;
  const xs = ck.xs.map(term_strip);
  let nd: string;
  if (grp_held(sc, ck)) {
    nd = sc.uses.get(sc.uses.get(probe_of(xs[gs[0].i]))!.val.lay.grp!.ptr)!
      .val.ws[0];
    gs.forEach(({ i }) => {
      const p = probe_of(xs[i]);
      const b = sc.uses.get(p)!;
      b.n > 1 ? sc.uses.set(p, { ...b, n: b.n - 1 }) : sc.uses.delete(p);
    });
  } else {
    // one owner per call: a fork's join takes its tasks' bindings
    const q = memo(FL.grpq, ck.xs, () => probe(GRP_OWN));
    const ws = gs.map(({ i, off, lay }) => {
      const p = xs[i].$ === "Var" ? probe_of(xs[i]) : null;
      const b = p && sc.uses.get(p);
      if (b && b.n > 1) {
        const w = val_own(val_to(sc, b.val, lay));
        sc.uses.set(p!, { ...b, n: b.n - 1, val: val_new([],
          { ...NONE, grp: { off, lay, ptr: q } }) });
        return w;
      }
      return val_own(val_to(sc, vs[i] ?? bind_pop(sc, xs[i], lay), lay));
    });
    nd = name_local(sc, "grp");
    file_push(sc, `u64 ${nd} = heap_alloc(e, ${cls});`, ...gs.flatMap(
      ({ off }, j) => ws[j].map((w, q) => `e.mem[${nd} + ${off + q}] = ${w};`)));
    sc.uses.set(q, { val: val_new([nd], { ...W64, free: cls }), n: 1,
      A: fun_of(ck.k!).live[gs[0].i][2] });
  }
  return new Map(gs.map(({ i }, j) =>
    [i, val_new(j === 0 ? [nd] : [], j === 0 ? W64 : NONE)]));
}

// A call into a cycle with a group goes to the copies from inside the
// cycle, or when it hands the copy its group's node; from outside it goes
// to the def itself.
function grp_route(sc: Scope, ck: Spine, inside = true): Spine {
  const dg = ck.k === null || ck.b ? undefined : FL.grpof.get(ck.k);
  return dg !== undefined && (inside && FL.grpcyc.get(sc.def)
    === FL.grpcyc.get(ck.k) || grp_held(sc, { ...ck, k: dg }))
    ? { ...ck, k: dg } : ck;
}

// The def a copy (d~grp) copies.
function tld_name(k: Name): Name {
  return k.endsWith("~grp") && FL.grpof.get(k.slice(0, -4)) === k
    ? k.slice(0, -4) : k;
}

// Whether a call to a copy builds its group's node or, with lent, hands it
// a node its caller owns: a tail call either way would leave the node, so
// it is a cut, and the caller frees the node.
function grp_fresh(sc: Scope, ck: Spine, lent = false): boolean {
  return ck.k !== null && FL.grps.has(ck.k)
    && (!grp_held(sc, ck) || lent && grp_owned(sc, ck));
}

// A slot parameter is a flat pair of an Array and a value: the array word is
// the callee's, and the value's boxes are borrowed while the callee leaves
// the array alone (arr_event).
function slot_q(k: Name, i: number): boolean {
  const { live, lays } = fun_of(k);
  const adt = ty_adt(live[i]?.[2] ?? null);
  return adt?.k === "Sigma" && lays[i].ks.length > 1
    && ty_adt(adt.x[2])?.k === "Array";
}

// The array of a slot parameter is written, freed or handed on: a value
// still borrowed from it must be the callee's own.
function arr_event(sc: Scope, ws: string[], vs: Val[] = [],
  all = false): void {
  const hit = ws.flatMap((w) => FL.unit!.arrs.get(w) ?? []);
  if (hit.length > 0) {
    [...vs, ...[...sc.uses.values()].map((b) => b.val)].forEach((v) =>
      v.rs.forEach((r) => r !== null && has(FL.slots, r)
        && fact_add("own", r)));
    if (all) {
      hit.forEach((r) => fact_add("own", r));
    }
  }
}

// A def whose every result is a part of its borrowed parameter i (rets,
// found by a probe pass over every unit) answers a borrowed box: the
// caller's result is rooted where its argument i is. "rown" takes it back.
function unit_def(): Name {
  return FL.unit!.name.replace(/^spin /, "");
}

// Only a unit that can be in rets goes through the probe: a live def with a
// box result and a box parameter, or a unit that is no live def.
function ret_can(unit: string): boolean {
  const k = unit.replace(/^spin /, "");
  const { ret, lays } = fun_of(k);
  return !done_live(tld_of(k))
    || ret.ks.join() === "box" && lays.some((l) => l.ks.join() === "box");
}

function ret_at(k: Name): number {
  const i = FL.rets.get(k) ?? -1;
  return i >= 0 && !fact("rown", k) && brw_of(k)[i] ? i : -1;
}

function ret_root(k: Name, vs: Val[]): (string | null)[] {
  const i = ret_at(k);
  const at = i < 0 ? null : vs[i].rs[0];
  // a root that holds for the whole def: a parameter's, or a guarded read's
  const r = at !== null && (has(FL.slots, at)
    || at.startsWith(unit_def() + "~")) ? at : null;
  if (i >= 0 && r === null) {
    fact_add("own", arg_key(k, i));
  }
  return [r];
}

function arr_mark(w: string, rs: string[]): void {
  FL.unit!.arrs.set(w, [...FL.unit!.arrs.get(w) ?? [], ...rs]);
}

function def_raise(t: HTerm, left: number): number {
  const s = term_strip(t);
  if (s.$ === "Lam") {
    const b = term_open(s).b;
    return left > 0 ? def_raise(b, left - 1) : 1 + def_raise(b, 0);
  }
  if (s.$ === "Mat") {
    return Math.min(def_raise(s.h, left - 1 + ctr_n(s.k)),
      def_raise(s.m, left));
  }
  return s.$ === "Efq" ? Infinity : 0;
}

function def_foreign(tld?: Bend.TLD): tld is Bend.Def & { i: string[] } {
  return tld?.$ === "Def" && tld.i !== undefined;
}

function done_live(tld?: Bend.TLD): tld is Bend.Def {
  return tld?.$ === "Def" && tld.v !== null;
}

function fun_runs(tld?: Bend.TLD): tld is Bend.Def {
  return done_live(tld) || def_foreign(tld);
}

function done_defs(live = done_live): [Name, Bend.Def][] {
  return [...FL.srcs.keys()].map((k) =>
    [k, tld_of(k)] as [Name, Bend.Def]).filter(([, d]) => live(d));
}

function loop_of(k: Name): Name[] {
  const stack: Name[] = [];
  const visit = (k: Name) => {
    const id = stack.push(k) - 1;
    let low = id;
    let self = false;
    if (done_live(tld_of(k))) {
      term_any(fun_of(k).h!, (s, tail) => {
        const d = tail ? term_spine(s).k : null;
        if (d !== null) {
          const at = stack.indexOf(d);
          self ||= d === k;
          low = Math.min(low, at >= 0 ? at : FL.loops.has(d) ? low : visit(d));
        }
        return false;
      });
    }
    if (low === id) {
      const all = stack.splice(id);
      all.forEach((d) => FL.loops.set(d, all.length > 1 || self ? all : []));
    }
    return low;
  };
  return memo(FL.loops, k, () => (visit(k), FL.loops.get(k)!));
}

function loop_head(h: Name): boolean {
  const all = loop_of(h);
  return all.every((d) => d === h || all.reduce((n, c) => {
    const k = FL.sites.get(c + " " + d) ?? 0;
    return n + (k > 1 ? row_count(fun_of(c).h!, (s) => s.$ === "Ref"
      && s.k === d) : k);
  }, 0) === 1);
}

// The nodes of t that p holds of, as the emitter meets them: a literal match
// on a word is its rows (mat_lits), each arm once. Walked as a term it is a
// match per bit, so a default after one literal is there 32 times.
function row_count(t: HTerm, p: (s: HTerm) => boolean): number {
  const s = term_force(t);
  const ks = s.$ === "Mat" && s.k === "U32"
    ? mat_lits(s, s.k, DUMMY).map(([arm]) => arm) : term_kids(s);
  return ks.reduce((n, x) => n + row_count(x, p), Number(p(s)));
}

// A def that answers a Nat, a U32 or a Bool and calls itself outside a tail
// goes on in d~acc, which takes the result so far first, if every such call
// is an operand of a tail op: a Nat add, a U32 add (inc), mul, xor, and or
// or, a Bool or or xor, the first such op on a tail deciding which: there,
// under successors, or bound by a let used once. The other operands join the
// result, bound before the calls, each call takes it in turn (the last as a
// tail call), and any other answer joins it: the ops are associative and
// commutative, no part of a sum of Nats passes the whole, and U32 wraps. d
// calls d~acc with the op's unit. A def in a tail cycle with another keeps
// its tail calls.
// loop_of opens d's body, so a let's probe is past every index term_lower
// gives.
const ACC_OPS: Record<string, Record<Name, HTerm>> = (() => {
  const u = (k: "U32" | "Nat", v: number) => Bend.Lit(k, v) as HTerm;
  const no = Bend.Ctr("False", []) as HTerm;
  return { Nat: { "Nat.add": u("Nat", 0) }, U32: { "U32.add": u("U32", 0),
    "U32.mul": u("U32", 1), "U32.xor": u("U32", 0), "U32.or": u("U32", 0),
    "U32.and": u("U32", 0xFFFFFFFF) }, Bool: { "Bool.or": no, "Bool.xor": no } };
})();

function acc_def(d: Name): void {
  const f = fun_of(d);
  const { T, u } = tld_of(d) as Bend.Def;
  const R = ty_adt(tele_fill(T, Array(f.n).fill(DUMMY)));
  const ops = ACC_OPS[R?.k ?? ""] ?? {};
  // the checks the walk for op does not feed, first
  if (FL.js || f.lays.length >= WIDE || Object.keys(ops).length === 0
    || !term_any(f.h!, (s, tail) => !tail && term_spine(s).k === d)) {
    return;
  }
  let op = "";
  term_any(f.h!, (s, tail) => {
    const m = term_spine(s);
    const k = m.t.$ === "Ref" && m.t.k === "U32.inc" ? "U32.add" : m.t.$
      === "Ref" ? m.t.k : "";
    op ||= tail && k in ops && m.args.some((a) => term_any(a, (y) =>
      term_spine(y).k === d)) ? k : "";
    return op !== "";
  });
  op ||= R?.k + ".add" in ops ? R!.k + ".add" : "";
  const unit = ops[op];
  const uv = (t: HTerm) => t.$ === "Ctr" && /^(True|False)$/.test(t.k) ? t.k
    : Bend.u32_from_term(t) ?? nat_peel(t)[1];
  const w = d + "~acc";
  if (!op || !intr_of(op) || loop_of(d).length > 1) {
    return;
  }
  const go = (t: HTerm, a: HTerm, env: Map<number, Spine>): any => {
    const s = term_force(t);
    const on = (x: HTerm) => go(x, a, env);
    if (s.$ === "Lam") {
      return { ...s, f: (x: HTerm) => on(s.f(x)) };
    }
    if (s.$ === "Let") {
      const o = term_open(s);
      const m = term_spine(s.v[0]);
      const one = s.k.length === 1 && m.k === d && !m.b
        && rest_use([o.b], o.ps[0]) === 1;
      return { ...s, f: (xs: Of<"Var">[]) => go(s.f(xs), a,
        one ? new Map(env).set(xs[0].i, m) : env) };
    }
    if (s.$ === "Mat") {
      return { ...s, h: on(s.h), m: on(s.m) };
    }
    if (s.$ === "Ann") {
      return { ...s, x: on(s.x) };
    }
    if (s.$ === "Rwt") {
      return { ...s, f: on(s.f) };
    }
    if (s.$ === "Efq") {
      return s;
    }
    const cs: Spine[] = [];
    const flat = (x: HTerm): void => {
      const y = term_strip(x);
      const m = term_spine(y);
      const [b, n] = y.$ === "Ctr" && y.k === "Succ" ? nat_peel(y) : [null, 0];
      const c = m.k === d && !m.b ? m : y.$ === "Var" && env.get(y.i);
      if (b !== null) {
        flat(b);
        flat(Bend.Lit("Nat", n));
      } else if (m.t.$ === "Ref" && m.t.k === op) {
        m.args.forEach(flat);
      } else if (m.t.$ === "Ref" && m.t.k === "U32.inc" && op === "U32.add") {
        flat(m.args[0]);
        flat(Bend.Lit("U32", 1));
      } else if (c) {
        cs.push(c);
      } else if (!term_const(y) || uv(y) !== uv(unit)) {
        // the op's unit changes nothing: the result goes on as it is
        a = Bend.Ann(Bend.App(Bend.App(Bend.Ref(op), a), Bend.Ann(x, R!)), R!);
      }
    };
    flat(s);
    return cs.length === 0 ? a : Bend.Let(["a"], [0], [Bend.Ann(a, R!)],
      (xs: HTerm[]) => cs.reduce((a, m) => Bend.Ann(m.all.reduce((g, x) =>
        Bend.App(g, x), Bend.App(Bend.Ref(w), a)), R!), xs[0]));
  };
  // the types in d's body name its params by level: lowered and raised
  // again first, they follow the params when acc goes in front of them
  const h = Bend.term_higher(Bend.term_lower(f.h!));
  const e = Bend.term_lower(Bend.Lam("acc", 0, (a: HTerm) =>
    go(h, a, new Map())));
  const v = Bend.term_higher(e);
  if (!term_any(v, (s) => s.$ === "Ref" && s.k === d)) {
    FL.made[w] = { $: "Def", n: f.n + 1, x: 0, v, e, u,
      T: Bend.All(Bend.Many(), "acc", 0, R!, () => T) };
    // a type var of d's own params reads as one only by T's name and level
    f.h = Bend.term_higher(Bend.term_lower(term_eta(Bend.App(Bend.Ref(w),
      unit), T, f.n, true)));
  }
}

// loop_count answers the parameters that count k's tail cycle down: a Nat
// each def of the cycle matches or passes on, as itself or less, in one place
// of every call in the cycle, less at least once in each turn.

function loop_count(k: Name): number[] {
  return memo(FL.counts, k, () => {
    const all = loop_of(k);
    all.forEach((d) => FL.counts.set(d, []));
    const doms = all.length < 2 ? [] : tele_unbind(tld_of(k)!.T).doms;
    doms.slice(0, fun_of(k).n).forEach((dm, i) => dom_live(dm)
      && ty_adt(dm[2])?.k === "Nat" && loop_down(all, k, i)?.forEach((j, d) =>
        FL.counts.get(d)!.push(j)));
    return FL.counts.get(k) ?? [];
  });
}

// the size of k's cycle in terms, 0 if a loop other than it is reachable
// from it: clang runtime-unrolls an innermost loop only

function loop_size(k: Name): number {
  const all = loop_of(k);
  const seen = new Set(all);
  const bare = (d: Name): boolean => [...FL.srcs.get(d) ?? []].every((x) =>
    seen.has(x) || (seen.add(x), loop_of(x).length === 0 && bare(x)));
  let n = 0;
  all.forEach((d) => term_any(fun_of(d).h!, () => (n++, false)));
  return all.every(bare) ? n : 0;
}

function loop_down(all: Name[], k: Name, i: number): Map<Name, number> | null {
  const at = new Map([[k, i]]);
  const same: Name[][] = [];
  const id = (x?: HTerm) => x && term_strip(x).$ === "Var"
    ? (term_strip(x) as Of<"Var">).i : -1;
  for (const d of at.keys()) {
    const ps = Array.from({ length: fun_of(d).n }, () => probe("c"));
    const less = new Map([[ps[at.get(d)!].i, false]]);
    const go = (t: HTerm, xs: HTerm[]): boolean => {
      const w = term_strip(t);
      if (w.$ === "Lam" || w.$ === "Let" || w.$ === "Rwt") {
        return w.$ === "Rwt" ? go(w.f, xs) : w.$ === "Lam" && xs.length > 0
          ? go(w.f(xs[0]), xs.slice(1)) : go(term_open(w).b, xs);
      }
      if (w.$ === "Mat") {
        const { arms, end } = mat_arms(w);
        return go(end, xs) && arms.every(([c, h]) => {
          const fs = Array.from({ length: ctr_n(c) }, () => probe("f"));
          fs.forEach((f) => c === "Succ" && less.has(id(xs[0]))
            && less.set(f.i, true));
          return go(h, xs.length > 0 ? [...fs, ...xs.slice(1)] : []);
        });
      }
      const m = term_spine(w);
      if (m.all.length > 0 && mat_head(term_strip(m.t))) {
        return go(m.t, [...m.all, ...xs]);
      }
      const g = m.t.$ === "Ref" ? m.t.k : "";
      if (!all.includes(g)) {
        return true;
      }
      const js = m.all.map(id);
      at.set(g, at.get(g) ?? js.findIndex((j) => less.has(j)));
      const j = js[at.get(g)!];
      if (!less.get(j)) {
        same.push([d, g]);
      }
      return xs.length === 0 && m.k === g && less.has(j);
    };
    if (!go(fun_of(d).h!, ps)) {
      return null;
    }
  }
  // peel the defs no call passes the same count to: all go if each turn lessens
  const left = new Set(all);
  all.forEach(() => left.forEach((d) =>
    same.some(([a, b]) => a === d && left.has(b)) || left.delete(d)));
  return at.size === all.length && left.size === 0 ? at : null;
}

function flat_of(k: Name): boolean {
  return memo(FL.flats, k, () => {
    const all = [k, ...loop_of(k)];
    all.forEach((d) => FL.flats.set(d, false));
    const ok = all.some(loop_head) && all.every((d) => {
      const deps = FL.srcs.get(d);
      return deps != null && [...deps].every((x) => all.includes(x)
        || flat_of(x)) && !term_any(fun_of(d).h!, (s, tail) =>
        !tail && all.includes(term_spine(s).k!));
    });
    all.forEach((d) => FL.flats.set(d, ok));
    return ok;
  });
}

// Same
// ====

// A def whose result answers boxed parameters unchanged (the variable, or a
// node rebuilt from the fields its match bound) and one word besides gets
// f~core, which answers the word only: its parameters no longer escape, so
// they are borrowed, and a call is `c = f~core(xs)` rebuilt around xs. The
// walk inlines non-recursive helpers and resolves matches on known
// constructors; a self-call is taken to answer its arguments, which is
// induction on Bend's structural recursion. In the core, a self-call that
// the rest only rebuilds is the tail call. A shape the walk does not take
// bails, and the def compiles as without the pass.

// the nodes matched on the way here, the last first: each arm adds one to
// its match's (a copied Map per arm cost awfy json's parser 800 MB)
type SvCx = { s: HTerm; c: [Name, HTerm[]]; up: SvCx } | null;
type SvK = (v: HTerm, cx: SvCx) => HTerm;
type Same = { T: HTerm; kids: Same[] | null; j: number | null };
type SvSt = { def: Name; S: Same | null; core: boolean; fuel: number;
  R: HTerm };

const SV_BAIL = {};
// the matches the walk builds applied to a value, which the emitter takes
// in place (a source match applied in place compiles as before)
const SV_CASES = new WeakSet<HTerm>();

const SEERS = new WeakMap<object, Has>();

function sv_try<T>(f: () => T, or: T): T {
  try {
    return f();
  } catch (e) {
    if (e !== SV_BAIL) {
      throw e;
    }
    return or;
  }
}

function sv_raw(k: Name): HTerm {
  return memo(FL.raws, k, () => Bend.term_higher((tld_of(k) as Bend.Def).e!));
}

function sv_tree(T: HTerm): Same {
  const t = ty_adt(T);
  return { T, j: null, kids: t?.k !== "Sigma" ? null
    : [sv_tree(t.x[2]), sv_tree(Bend.term_apply(t.x[3], DUMMY))] };
}

function sv_leaves(t: Same): Same[] {
  return t.kids ? t.kids.flatMap(sv_leaves) : [t];
}

// v's part at the leaf l of t, if v is pairs down to it
function sv_at(v: HTerm, t: Same, l: Same): HTerm | null {
  const s = term_strip(v);
  const i = t.kids?.findIndex((u) => sv_leaves(u).includes(l)) ?? -1;
  return t === l ? v : i < 0 || s.$ !== "Ctr" || s.k !== "Tuple" ? null
    : sv_at(ctr_flds(s)[i], t.kids![i], l);
}

function sv_ann(v: HTerm, T: HTerm | null): HTerm {
  return T === null || term_force(v).$ === "Ann" ? v : Bend.Ann(v, T);
}

// a body's variables are its probes by index
function sv_var(t: HTerm): HTerm {
  const s = term_strip(t);
  return s.$ === "Var" && s.i > 0 && PROBES[s.i]?.k === s.k ? PROBES[s.i] : s;
}

function sv_at_node(cx: SvCx, s: HTerm): [Name, HTerm[]] | undefined {
  while (cx && cx.s !== s) {
    cx = cx.up;
  }
  return cx?.c;
}

// whether t is u, or the node u matched, rebuilt
function sv_eqv(t: HTerm, u: HTerm, cx: SvCx): boolean {
  const s = sv_var(t);
  const c = sv_at_node(cx, sv_var(u));
  const d: [Name, HTerm[]] | undefined = s.$ === "Var"
    ? sv_at_node(cx, s)
    : s.$ === "Ctr" ? [s.k, s.x] : undefined;
  return s === sv_var(u) || !!c && !!d && c[0] === d[0]
    && c[1].length === d[1].length
    && d[1].every((y, i) => sv_eqv(y, c[1][i], cx));
}

function sv_unapply(t: HTerm): [HTerm, HTerm[]] {
  const xs: HTerm[] = [];
  let h = t;
  for (let c = Bend.term_force(t); ; c = Bend.term_force(h)) {
    if (c.$ === "App") {
      xs.unshift(c.x);
      h = c.f;
    } else if (c.$ === "Ann" && term_strip(c.x).$ === "App") {
      h = c.x;
    } else {
      return [h, xs];
    }
  }
}

function sv_uses(t: HTerm, p: HTerm): number {
  const s = Bend.term_force(t);
  const sum = (ts: HTerm[]) => ts.reduce((n, u) => n + sv_uses(u, p), 0);
  return s === p ? 1 : s.$ === "Ann" ? sv_uses(s.x, p)
    : s.$ === "Lam" ? sv_uses(s.f(DUMMY), p)
    : s.$ === "Let" ? sum([...s.v, term_open(s).b])
    : s.$ === "App" ? sum([s.f, s.x]) : s.$ === "Ctr" ? sum(s.x)
    : s.$ === "Mat" ? Math.max(sv_uses(s.h, p), sv_uses(s.m, p))
    : s.$ === "Rwt" ? sv_uses(s.f, p) : 0;
}

// a body's names, kept with the body: fun_of asks again in every file
const SV_REFS = new WeakMap<object, Set<Name>>();

// the names a def's body calls (its cells may be cyclic)
function sv_refs(k: Name): Set<Name> {
  const e = (tld_of(k) as Bend.Def).e;
  const was = e && SV_REFS.get(e);
  if (was) {
    return was;
  }
  const out = new Set<Name>();
  const seen = new WeakSet<object>();
  const go = (t: any): void => {
    if (typeof t !== "object" || t === null || seen.has(t) || t.$ === "Var") {
      return;
    }
    seen.add(t);
    if (t.$ === "Ref") {
      out.add(t.k);
    }
    for (const f in t) {
      f !== "s" && (t.$ !== "Ann" || f === "x") && go(t[f]);
    }
  };
  go(e);
  e && SV_REFS.set(e, out);
  return out;
}

function sv_seq(ts: HTerm[], cx: SvCx, st: SvSt,
  k: (vs: HTerm[], cx: SvCx) => HTerm, vs: HTerm[] = []): HTerm {
  return vs.length === ts.length ? k(vs, cx) : sv_ev(ts[vs.length], [],
    ty_ann(ts[vs.length]), cx, (v, c) => sv_seq(ts, c, st, k, [...vs, v]), st);
}

// t applied to xs, its every result handed to k
function sv_ev(t: HTerm, xs: HTerm[], T: HTerm | null, cx: SvCx, k: SvK,
  st: SvSt): HTerm {
  const s = term_force(t);
  const fn = s.$ === "Lam" || s.$ === "Mat";
  if (--st.fuel < 0 || fn && !T
    || fn !== xs.length > 0 && !"Ann Ref App".includes(s.$)) {
    throw SV_BAIL;
  }
  switch (s.$) {
    case "Ann": {
      return sv_ev(s.x, xs, s.T, cx, xs.length > 0 ? k
        : (v, c) => k(sv_ann(v, s.T), c), st);
    }
    case "Lam": {
      const all = ty_all(T);
      const x = xs[0];
      const o = term_open(s);
      if (all.q.$ !== "None" && sv_var(x).$ !== "Var" && !term_const(x)
        && sv_uses(o.b, o.ps[0]) > 1) {
        throw SV_BAIL;
      }
      return sv_ev(s.f(x), xs.slice(1), all.B(x), cx, k, st);
    }
    case "Mat": {
      const all = ty_all(T);
      return sv_ev(xs[0], [], all.A, cx, (v, c) =>
        sv_mat(s, all, v, xs.slice(1), c, k, st), st);
    }
    case "Ctr": {
      return sv_seq(s.x, cx, st, (vs, c) =>
        k(vs.every((v, j) => v === s.x[j]) ? s : Bend.Ctr(s.k, vs, s.s), c));
    }
    case "Ref":
    case "App": {
      const [h, as] = sv_unapply(s);
      const all = [...as, ...xs];
      const g = term_strip(h);
      const tld = g.$ === "Ref" && !intr_of(g.k) ? tld_of(g.k) : undefined;
      if (g.$ === "Ref" && tld?.$ === "Def") {
        const sm = g.k === st.def ? st.S : sv_same(g.k);
        if (sm && all.length === tele_unbind(tld.T).doms.length) {
          return sv_call(g.k, sm, all, cx, k, st);
        }
        if (done_live(tld) && !def_foreign(tld) && all.length >= tld.n
          && !sv_refs(g.k).has(g.k) && g.k !== st.def) {
          return sv_ev(sv_raw(g.k), all, tld.T, cx, k, st);
        }
      }
      return sv_seq(all, cx, st, (vs, c) =>
        k(vs.reduce((f, v) => Bend.App(f, v), h), c));
    }
    default: {
      return k(s, cx);
    }
  }
}

// a match on v: its arm if v is a constructor, else each arm on typed
// fields, v known to be that node there
function sv_mat(M: Of<"Mat">, all: Of<"All">, v: HTerm, rest: HTerm[],
  cx: SvCx, k: SvK, st: SvSt): HTerm {
  const { arms, end } = mat_arms(M);
  const sc = sv_var(v);
  const adt = ty_adt(all.A);
  const arm = sc.$ === "Ctr" && mat_arm(arms, sc);
  if (arm) {
    return sv_ev(arm[0], [...arm[1] ? ctr_flds(sc as Of<"Ctr">) : [], ...rest],
      null, cx, k, st);
  }
  if (sc.$ === "Ctr" || !adt || term_strip(end).$ !== "Efq"
    || arms.some(([c]) => c === "WCon" || lit_bits(c) !== null)) {
    throw SV_BAIL;
  }
  const on = (s: HTerm): HTerm => {
    const m = arms.reduceRight<HTerm>((m, [c, h]) => Bend.Mat(c,
      sv_fields(c, adt.x, st, (ys) => sv_ev(h, [...ys, ...rest], null,
        { s, c: [c, ys], up: cx }, k, st)), m), Bend.Efq());
    SV_CASES.add(m);
    return Bend.App(Bend.Ann(m, Bend.All(all.q, "s", 0, all.A,
      (_: HTerm) => st.R)), s);
  };
  const p = probe("s");
  return sc.$ === "Var" ? on(sc) : let_open([p], [sv_ann(v, all.A)], on(p));
}

// a constructor's arm, a typed lambda per field, into st.R (the walk that
// only reads results opens it at once)
function sv_fields(c: Name, xs: HTerm[], st: SvSt,
  body: (ys: HTerm[]) => HTerm): HTerm {
  const ctr = FL.book.ctrs[c];
  if (ctr_live(ctr, xs).length !== ctr.n) {
    throw SV_BAIL;
  }
  const ty = (t: HTerm): HTerm => {
    const a = Bend.tele_open(FL.book, t);
    return a ? Bend.All(a.q, a.k, 0, a.A, (y: HTerm) => ty(a.B(y))) : st.R;
  };
  const go = (t: HTerm, ys: HTerm[]): HTerm => {
    const a = Bend.tele_open(FL.book, t);
    const p = st.core ? null : probe(a?.k ?? "");
    return !a ? body(ys) : p ? go(a.B(p), [...ys, p]) : Bend.Ann(Bend.Lam(a.k,
      0, (y: HTerm) => go(a.B(y), [...ys, y]), undefined, a.q), ty(t));
  };
  return go(tele_fill(ctr.T, xs), []);
}

// g(args), g answering its arguments at sm's leaves: c = g~core(args), and
// the pairs around it; in g's own core, a rest that only rebuilds them is
// the tail call
function sv_call(g: Name, sm: Same, args: HTerm[], cx: SvCx, k: SvK,
  st: SvSt): HTerm {
  const ls = sv_leaves(sm);
  if (ls.some((l) => l.j !== null && sv_var(args[l.j]).$ !== "Var")) {
    throw SV_BAIL;
  }
  const call = sv_core_call(g, sm, args);
  const c = probe("c");
  const body = k(sv_build(sm, args, c), cx);
  return st.core && g === st.def && sv_var(body) === c ? call
    : let_open([c], [call], body);
}

function sv_core_call(g: Name, sm: Same, args: HTerm[]): HTerm {
  const core = tld_of(g + "~core");
  return Bend.Ann(args.reduce((f: HTerm, a) => Bend.App(f, a),
    Bend.Ref(g + "~core")), core ? tele_fill(core.T, args)
    : sv_leaves(sm).find((l) => l.j === null)!.T);
}

// the result: the core's answer c, the arguments at the holes
function sv_build(t: Same, args: HTerm[], c: HTerm): HTerm {
  return Bend.Ann(t.kids ? Bend.Ctr("Tuple", t.kids.map((u) =>
    sv_build(u, args, c))) : t.j === null ? c : args[t.j], t.T);
}

// the leaves of k's result that answer a parameter unchanged, if a core
// can answer the rest
function sv_same(k: Name): Same | null {
  const tld = tld_of(k);
  if (FL.js || FL.sames.has(k) || !done_live(tld) || def_foreign(tld)
    || !tld.e || intr_of(k)) {
    return FL.sames.get(k) ?? null;
  }
  FL.sames.set(k, null);
  const { doms, ret } = tele_unbind(tld.T);
  const S = sv_tree(ret);
  const ls = sv_leaves(S);
  const box = (T: HTerm) => lay_of(T).ks.includes("box");
  const key = (T: HTerm) => ty_key(ty_wnf(T)!);
  // a hole is a parameter passed as one boxed word, so the core spares a
  // rebuild: a flattened record is handed back in registers for free, and
  // an array is never borrowed
  const held = (T: HTerm) => lay_of(T).ks.join() === "box"
    && ty_adt(T)?.k !== "Array";
  ls.forEach((l) => {
    const j = held(l.T) ? doms.findIndex(([, , A], i) => key(A) === key(l.T)
      && !ls.some((m) => m.j === i)) : -1;
    l.j = j < 0 ? null : j;
  });
  const ans = ls.filter((l) => l.j === null);
  if (ans.length !== 1 || ls.length < 2 || box(ans[0].T)) {
    return null;
  }
  const ps = doms.map(([, x]) => probe(x));
  const tails: [HTerm, SvCx][] = [];
  const st = { def: k, S, core: false, fuel: 20000, R: DUMMY };
  const same = sv_try(() => (sv_ev(sv_raw(k), ps, tld.T, null,
    (v, cx) => (tails.push([v, cx]), DUMMY), st), tails.every(([v, cx]) =>
    ls.every((l) => {
      const x = l.j === null ? v : sv_at(v, S, l);
      return x !== null && (l.j === null || sv_eqv(x, ps[l.j], cx));
    }))), false);
  const at = ls.indexOf(ans[0]);
  const ty = (T: HTerm, n: number): HTerm => {
    const a = ty_all(T);
    return n === 0 ? sv_leaves(sv_tree(T))[at].T
      : Bend.All(a.q, a.k, 0, a.A, (y: HTerm) => ty(a.B(y), n - 1));
  };
  if (same) {
    // no source body: sv_core builds it, so passes that rewrite source
    // bodies (and would lower the walk's lets) leave the core alone
    FL.book.tlds[k + "~core"] = { ...tld, T: ty(tld.T, doms.length),
      e: undefined };
    FL.sames.set(k, S);
    // the core is built in full once, or the def keeps none
    if (!sv_try(() => sv_uses(sv_core(k), DUMMY) >= 0, false)) {
      delete FL.book.tlds[k + "~core"];
      FL.sames.set(k, null);
    }
  }
  return FL.sames.get(k)!;
}

function sv_core(k: Name): HTerm {
  const tld = tld_of(k) as Bend.Def;
  const S = FL.sames.get(k)!;
  const ans = sv_leaves(S).find((l) => l.j === null)!;
  const n = tele_unbind(tld.T).doms.length;
  const go = (T: HTerm, ps: HTerm[]): HTerm => {
    const all = ty_all(T);
    return ps.length === n ? sv_ev(sv_raw(k), ps, tld.T, null, (v) => {
      const x = sv_at(v, S, ans);
      if (x === null) {
        throw SV_BAIL;
      }
      return sv_ann(x, T);
    }, { def: k, S, core: true, fuel: 20000, R: T })
      : Bend.Ann(Bend.Lam(all.k, 0, (y: HTerm) => go(all.B(y), [...ps, y]),
        undefined, all.q), T);
  };
  return go(tld_of(k + "~core").T, []);
}

// a body whose calls to a def with a core go through it
function sv_body(k: Name, h: HTerm): HTerm {
  if (FL.js || ![...sv_refs(k)].some((g) => sv_same(g))) {
    return h;
  }
  const map = (t: HTerm): HTerm => {
    const s = Bend.term_force(t);
    if (s.$ === "App" || s.$ === "Ref") {
      const [g, as] = sv_unapply(s);
      const ys = as.map(map);
      const r = term_strip(g);
      const f = r.$ === "Ref" ? r.k : "";
      const sm = f ? sv_same(f) : null;
      const doms = sm ? tele_unbind(tld_of(f).T).doms : [];
      if (!sm || ys.length !== doms.length) {
        return ys.reduce((f, y) => Bend.App(f, y), g);
      }
      // each argument is a variable, so the caller is never walked, and the
      // lets are plain ones, which later passes may lower
      const go = (as: HTerm[]): HTerm => as.length === ys.length
        ? Bend.Let(["c"], [0], [sv_core_call(f, sm, as)],
          (cs: HTerm[]) => sv_build(sm, as, cs[0]))
        : sv_var(ys[as.length]).$ === "Var" ? go([...as, ys[as.length]])
        : Bend.Let(["a"], [0], [sv_ann(ys[as.length], doms[as.length][2])],
          (zs: HTerm[]) => go([...as, zs[0]]));
      return go([]);
    }
    return s.$ === "Ann" ? Bend.Ann(map(s.x), s.T, s.s)
      : s.$ === "Lam" ? Bend.Lam(s.k, s.i, (y: HTerm) => map(s.f(y)), s.s, s.q)
      : s.$ === "Mat" ? Bend.Mat(s.k, map(s.h), map(s.m), s.s)
      : s.$ === "Let" ? Bend.Let(s.k, s.i, s.v.map(map),
        (ys: HTerm[]) => map(s.f(ys)), s.s, s.q)
      : s.$ === "Ctr" ? Bend.Ctr(s.k, s.x.map(map), s.s)
      : s.$ === "Rwt" ? Bend.Rwt(s.e, s.p, map(s.f), s.s) : s;
  };
  return map(h);
}

// Share
// =====

// An arm (a def's expression below its lambdas and matches) that computes
// the same checked Nat operation or division twice computes it once, bound
// at the arm's head, when clang could not merge the two: the term contains
// a checked add or mul (its limit test posts an error, which clang does not
// move), or one runs between two of its copies. Two divisions with nothing
// checked between them clang already merges, and binding one in the source
// only reshaped its loop (digitsum, +2.7% instructions). Only a term whose
// variables are bound above the arm moves (none bound by one of its lets),
// and none inside a closure.
// The terms are pure, so the arm answers the same; a program that stops on
// the Nat limit can stop at another point of the same run. C lane only.

const SHARE_CHK = new Set(["Nat.add", "Nat.mul", "Nat.double"]);

const SHARE_DIV: Record<string, string> = Object.setPrototypeOf({
  "Nat.add": "Nat", "Nat.mul": "Nat", "Nat.double": "Nat", "Nat.div": "Nat",
  "Nat.mod": "Nat", "U32.div": "U32", "U32.mod": "U32" }, null);

type Copy = { t: HTerm; k: Name; at: number; to: number };

function share_head(t: HTerm): [Name | null, HTerm[]] {
  const xs: HTerm[] = [];
  let h = Bend.term_strip(t);
  while (h.$ === "App") {
    xs.unshift(h.x);
    h = Bend.term_strip(h.f);
  }
  return [h.$ === "Ref" ? h.k : null, xs];
}

// The arm's candidates and checked operations, numbered in the order the
// arm runs them: arguments left to right, each before its call.
function share_scan(t: HTerm, out: Copy[], chk: number[], n: { i: number },
  bound: Set<number>): void {
  const s = Bend.term_strip(t);
  const at = n.i;
  const go = (x: HTerm) => share_scan(x, out, chk, n, bound);
  if (s.$ === "Let") {
    const o = term_open(s);
    o.ps.forEach((p) => bound.add(p.i));
    s.v.forEach(go);
    return go(o.b);
  }
  if (s.$ === "Ctr") {
    return s.x.forEach(go);
  }
  if (s.$ !== "App") {
    return;
  }
  const [k, xs] = share_head(s);
  if (k === null) {
    go(s.f);
    return go(s.x);
  }
  xs.forEach(go);
  n.i++;
  if (SHARE_CHK.has(k)) {
    chk.push(n.i);
  }
  if (k in SHARE_DIV && xs.length === 2) {
    out.push({ t: s, k, at, to: n.i });
  }
}

function share_arm(t: HTerm): HTerm {
  const cs: Copy[] = [];
  const chk: number[] = [];
  const bound = new Set<number>();
  share_scan(t, cs, chk, { i: 0 }, bound);
  const groups: Copy[][] = [];
  for (const c of cs) {
    const g = groups.find((g) => term_same(g[0].t, c.t));
    g ? g.push(c) : groups.push([c]);
  }
  const keep = groups.filter((g) => g.length > 1
    && ![...share_frees(g[0].t)].some((p) => bound.has(p))
    && (cs.some((c) => SHARE_CHK.has(c.k) && c.at >= g[0].at && c.to <= g[0].to)
      || g.some((c, j) => j > 0 && chk.some((i) => i > g[j - 1].to && i <= c.at))))
    .filter((g, _, all) => !all.some((o) => o !== g && g.every((c) =>
      o.some((d) => d.at <= c.at && c.to <= d.to))));
  return keep.reduceRight((b: HTerm, g) => Bend.Let(["x"], [0],
    [Bend.Ann(g[0].t, Bend.Ref(SHARE_DIV[g[0].k]))], (ys: HTerm[]) =>
      share_swap(b, g[0].t, ys[0]), undefined, [Bend.Many()]), t);
}

function share_frees(t: HTerm): Set<number> {
  const out = new Set<number>();
  term_any(t, (s) => (s.$ === "Var" && s.i >= 0 && out.add(s.i), false));
  return out;
}

// t with each copy of s (outside closures) read from x.
function share_swap(t: HTerm, s: HTerm, x: HTerm): HTerm {
  const go = (u: HTerm): HTerm => {
    if (u.$ === "Ann") {
      return Bend.term_strip(u).$ === "App" && share_head(u)[0] !== null
        && term_same(u, s) ? x : { ...u, x: go(u.x) };
    }
    switch (u.$) {
      case "App": {
        return term_same(u, s) ? x : { ...u, f: go(u.f), x: go(u.x) };
      }
      case "Let": {
        return { ...u, v: u.v.map(go), f: (ys: HTerm[]) => go(u.f(ys)) };
      }
      case "Ctr": {
        return { ...u, x: u.x.map(go) };
      }
      default: {
        return u;
      }
    }
  };
  return go(t);
}

// The case tree, as it is; each arm through share_arm.
// A changed lambda opens the walk again on each opening, so it never holds
// a probe of another's.
function share_walk(t: HTerm): HTerm {
  switch (t.$) {
    case "Ann": {
      const x = share_walk(t.x);
      return x === t.x ? t : { ...t, x };
    }
    case "Lam": {
      const o = term_open(t);
      return share_walk(o.b) === o.b ? t
        : { ...t, f: (y: HTerm) => share_walk(t.f(y)) };
    }
    case "Mat": {
      const [h, m] = [share_walk(t.h), share_walk(t.m)];
      return h === t.h && m === t.m ? t : { ...t, h, m };
    }
    case "Efq":
    case "Rwt": {
      return t;
    }
    default: {
      return share_arm(t);
    }
  }
}

// A def that calls itself computes once a call fixed for the recursion: one
// that yields words, runs a def that loops or is not flat, does not unfold,
// and whose variables are parameters every self call passes back as they
// are. An arm that holds the call binds it first and goes on in k~fix, a copy
// of the def that takes the value last and reads it where the call was. So
// the call still runs in each arm that reached it, and in no other.

function lt_any(t: any, p: (t: any) => boolean): boolean {
  if (!t || typeof t !== "object") {
    return false;
  }
  if (p(t)) {
    return true;
  }
  for (const j in t) {
    if (j !== "s" && j !== "T" && lt_any(t[j], p)) {
      return true;
    }
  }
  return false;
}

// The leaves of k's body under its parameters' lambdas and matches, each
// with its parameters' variables; fixed[j] holds while every self call
// passes parameter j back as it is, calls holds the leaves that call k, and
// bad counts a body that opens otherwise or names k unapplied.
function def_tree(k: Name, fixed: boolean[]) {
  const f = fun_of(k);
  const leaves = new Map<HTerm, number[]>();
  const calls = new Set<HTerm>();
  let bad = 0;
  const tree = (t: HTerm, left: number[], pv: number[]): void => {
    const s = Bend.term_strip(t);
    if (left.length === 0) {
      leaves.set(s, pv);
    } else if (s.$ === "Lam") {
      const o = term_open(s);
      tree(o.b, left.slice(1), pv.map((p, j) => j === left[0] ? o.ps[0].i : p));
    } else if (s.$ === "Mat") {
      tree(s.h, [...Array(ctr_n(s.k)).fill(-1), ...left.slice(1)], pv);
      tree(s.m, left, pv);
    } else if (s.$ !== "Efq") {
      bad = 1;
    }
  };
  const own = (s: HTerm): Spine | null => {
    const m = term_spine(s);
    return s.$ === "App" && m.t.$ === "Ref" && m.t.k === k
      && m.all.length === f.n ? m : null;
  };
  tree(f.h!, [...Array(f.n).keys()], Array(f.n).fill(-2));
  const shape = bad;
  for (const [l, pv] of leaves) {
    term_any(l, (s) => {
      const m = own(s);
      bad += m ? 1 : s.$ === "Ref" && s.k === k ? -1 : 0;
      m?.all.forEach((a, j) => {
        const v = Bend.term_strip(a);
        fixed[j] &&= v.$ === "Var" && v.i === pv[j];
      });
      m && calls.add(l);
      return false;
    });
  }
  return { leaves, calls, bad, own, shape };
}

function def_fix(k: Name): boolean {
  const kf = k + "~fix";
  const d = tld_of(k) as Bend.Def;
  const f = fun_of(k);
  if (k.endsWith("~fix") || tld_of(kf) || d.x) {
    return false;
  }
  const fixed = tele_unbind(d.T).doms.slice(0, f.n).map(([, , A]) => !(d.u
    && (ty_holds(A, "Array")
      || ty_holds(A, { tags: "ADT Typ Qua Min Eql", not: true }))));
  const hits: [HTerm, HTerm, HTerm, string][] = [];
  const longs = new Map<Name, boolean>();
  const tr = def_tree(k, fixed);
  const { leaves, calls, own } = tr;
  let { bad } = tr;
  const long = (g: Name): boolean => memo(longs, g, () => FL.srcs.has(g)
    && done_live(tld_of(g)) && !intr_of(g) && (!flat_of(g)
      || loop_of(g).length > 0 || [...FL.srcs.get(g)!].some(long)));
  const scan = (t: HTerm, T: HTerm | null, l: HTerm, pv: number[]): void => {
    const s = term_force(t);
    const n = hits.length;
    if (s.$ === "Ann") {
      return scan(s.x, s.T, l, pv);
    }
    const m = term_spine(s);
    if (s.$ === "Lam" || mat_head(s) || (s.$ === "App" && m.tld?.$ === "Def"
      && m.args.length < tele_unbind(m.tld.T).doms.filter(dom_live).length)) {
      return;
    }
    if ((s.$ === "App" || s.$ === "Ref") && T
      && !lay_of(T).ks.includes("box")
      && !lt_any(Bend.term_lower(T), (y) => y.$ === "Var")
      && !lt_any(s, (y) => y.$ === "Var" ? !fixed[pv.indexOf(y.i)]
        : y.$ === "Ref" ? y.k === k || y.b || def_foreign(tld_of(y.k))
        : "Lam Let Mat Efq".includes(y.$))
      && lt_any(s, (y) => y.$ === "Ref" && long(y.k))) {
      hits.push([l, s, T, JSON.stringify(s, (j, v) => j === "s" || j === "T"
        ? undefined : v?.$ === "Var" ? pv.indexOf(v.i) : v)]);
    } else {
      term_kids(s).forEach((x) => scan(x, null, l, pv));
    }
    if (hits.length > n && (emit_fold(scope_new(), s) ?? s) !== s) {
      hits.length = n;
    }
  };
  leaves.forEach((pv, l) => bad || scan(l, null, l, pv));
  const hit = hits.find(([l]) => calls.has(l));
  if (bad || !hit) {
    return false;
  }
  const cs = new Map<HTerm, HTerm>();
  hits.forEach(([l, s, , key]) => key === hit[3] && cs.set(l, s).set(s, s));
  const tele = (T: HTerm, n: number): HTerm => {
    const a = n ? Bend.tele_open(FL.book, T) : null;
    bad ||= Number(n && !a);
    return a ? Bend.All(a.q, a.k, a.i, a.A, (x) => tele(a.B(x), n - 1), a.s)
      : Bend.All(Bend.Many(), "c", 0, hit[2], () => T);
  };
  const pc = Bend.Var("c", 1 << 30) as any;
  const lv = new Map<number, HTerm>();
  let at: HTerm | undefined;
  const low = (t: HTerm, mode: number): any => {
    const s = Bend.term_force(t);
    const go = (x: HTerm, n = 0) => low(x, mode > 2 ? mode + n : mode);
    if (mode > 1 && leaves.has(s)) {
      at = cs.get(s);
      return mode > 2 ? Bend.Lam("c", pc.i, low(s, 1), undefined, Bend.Many())
        : low(s, at ? -1 : 0);
    }
    if (mode < 0 && s.$ !== "Ann" && !(s.$ === "Let" && !s.v.some((v) =>
      term_any(v, (y) => cs.get(y) === y)))) {
      return Bend.Let(["c"], [pc.i], [Bend.Ann(low(at!, 0),
        Bend.term_cell(hit[2]))], low(s, 1), undefined, [Bend.Many()]);
    }
    if (mode === 1 && cs.get(s) === s) {
      return pc;
    }
    const m = mode === 1 ? own(s) : null;
    if (m) {
      return Bend.App(m.all.reduce((g: any, a) => Bend.App(g, go(a)),
        { ...m.t, k: kf }), pc);
    }
    const o = s.$ === "Lam" || s.$ === "Let" ? term_open(s)
      : s.$ === "All" ? { ps: [probe(s.k)], b: s } : null;
    o?.ps.forEach((p, j) =>
      lv.set(p.i, Bend.Var(p.k, [(s as any).i].flat()[j])));
    bad ||= Number(s !== t || (s.$ === "Var" && !lv.has(s.i)));
    return s.$ === "Lam" ? Bend.Lam(s.k, s.i, go(o!.b, -1), s.s, s.q)
      : s.$ === "Let" ? Bend.Let(s.k, s.i, s.v.map((v) =>
        low(v, Math.max(mode, 0))), go(o!.b), s.s, s.q)
      : s.$ === "Ann" ? Bend.Ann(go(s.x), Bend.term_cell(mode > 2
        ? tele(s.T, mode - 3) : s.T), s.s)
      : s.$ === "App" ? Bend.App(go(s.f), go(s.x), s.s)
      : s.$ === "Ctr" || s.$ === "ADT" ? { ...s, x: s.x.map((x) => go(x)) }
      : s.$ === "Mat" ? Bend.Mat(s.k, go(s.h, ctr_n(s.k) - 1),
        go(s.m), s.s)
      : s.$ === "Rwt" ? Bend.Rwt(Bend.term_cell(s.e), Bend.term_cell(s.p),
        go(s.f), s.s)
      : s.$ === "All" ? Bend.All(s.q, s.k, s.i, go(s.A), go(s.B(o!.ps[0])),
        s.s)
      : s.$ === "Var" ? lv.get(s.i)
      : "Ref Lit Efq Rfl".includes(s.$) ? s : Bend.term_cell(s);
  };
  const [e, h] = [low(f.h!, 3 + f.n), low(f.h!, 2)];
  if (bad) {
    return false;
  }
  FL.made[kf] = { $: "Def", n: f.n + 1, x: 0, T: tele(d.T, f.n),
    v: Bend.term_higher(e), e, u: d.u };
  f.h = Bend.term_higher(h);
  return true;
}

// The argument lists of the calls of def d in the lowered term e, types
// aside.
function clo_calls(e: any, d: Name): any[][] {
  const out: any[][] = [];
  const go = (t: any): void => {
    if (Array.isArray(t)) {
      t.forEach(go);
    } else if (t && typeof t === "object" && t.$) {
      const xs: any[] = [];
      let s = t;
      for (; s.$ === "Ann" || s.$ === "App"; s = s.$ === "Ann" ? s.x : s.f) {
        s.$ === "App" && xs.unshift(s.x);
      }
      t.$ === "Ann" && s.$ === "Ref" && s.k === d
        && xs.length === (tld_of(d) as Bend.Def).n && out.push(xs);
      ["f", "x", "h", "m", "v"].forEach((j) => go(t[j]));
    }
  };
  go(e);
  return out;
}

// Fold
// ===

// A call of a def on closed arguments (no variable in them) runs at compile
// time, on the checker's evaluator (term_wnf) with CF_FUEL def unfoldings (CF_ALL in
// a program), and becomes its value when that is a constant of at most
// CF_SIZE nodes: Nats, U32s, strings and other constructors, no F32, no
// function, no Array. Nothing that reaches an @unsafe def is run: its
// copies of an Array alias at run time (tests/run/array_lent). A call whose
// one open argument calls a def that answers a closed constant from every
// arm of its match (word(k) in textstats) calls a copy of that def whose
// arms answer the outer call's values (score(word(k)): one Nat an arm).
// An unfolding copies its def's body, so a call also stops past CF_NODES
// body nodes: kmeans' U32.show(rbatch!(..)), the whole benchmark, copied 72M
// in 0.8 s (1.2 GB) before its fuel ran out; the most a value folded took is
// 3.3M (tests/compile/record_wide_boxed_params), 1.2M in the benchmarks.
// 2^13 unfoldings: 2^16 folded more in 12 of 269 programs, none in a hot
// path, and its calls that ran out took ~5 s of the 244 benchmarks' emit.

const CF_FUEL = 1 << 13;
const CF_NODES = 1 << 23;
const CF_ALL = 1 << 22;
const CF_SIZE = 64;
const CF_OUT = { lit: true };

function cf_book(roots: Name[]): void {
  const todo = [...roots];
  const seen = new Set<Name>();
  while (todo.length > 0) {
    const k = todo.pop()!;
    const tld = tld_of(k);
    if (seen.has(k) || !done_live(tld) || def_foreign(tld) || !tld.e) {
      seen.add(k);
      continue;
    }
    seen.add(k);
    const h = FL.funs.get(k)?.h ?? FL.cfh.get(k);
    const e0 = h ? cf_lower(h) : tld.e;
    // a body that names no def a call could run is not walked
    const e = clo_names(e0).some(cf_def) ? cf_walk(e0) : e0;
    if (e !== e0) {
      FL.funs.has(k) ? fun_of(k).h = Bend.term_higher(e)
        : FL.cfh.set(k, Bend.term_higher(e));
    }
    todo.push(...clo_names(e));
  }
  // the lowered bodies serve this pass alone: kept, each would hold a second
  // copy of its body through emission, which never reads them
  FL.lows = new WeakMap();
}

// A def's body as fun_of would give it, without computing fun_of (its
// layouts are read later, once the units are known).
function cf_body(k: Name): HTerm {
  const tld = tld_of(k) as Bend.Def;
  return FL.funs.get(k)?.h ?? FL.cfh.get(k) ?? Bend.term_higher(tld.e!);
}

const CF_KIDS = ["f", "x", "h", "m", "v"];

function cf_walk(t: any, call: (t: any) => any = cf_call): any {
  let out = (t.$ === "Ann" ? call(t) : null) ?? t;
  for (const j of CF_KIDS) {
    const y = out[j];
    let v = y;
    if (Array.isArray(y)) {
      for (let i = 0; i < y.length; i++) {
        const z = cf_walk(y[i], call);
        if (z !== y[i]) {
          v = v === y ? [...y] : v;
          v[i] = z;
        }
      }
    } else if (y && typeof y === "object" && y.$) {
      v = cf_walk(y, call);
    }
    if (v !== y) {
      out = out === t ? { ...t } : out;
      out[j] = v;
    }
  }
  return out;
}

// The nodes of a def's body, each once, types aside.
function cf_nodes(d: Bend.Def): number {
  return memo(FL.cfn, d, () => {
    const seen = new Set<object>();
    const go = (t: any): void => {
      if (t && typeof t === "object" && !seen.has(t)) {
        seen.add(t);
        for (const j in t) {
          j !== "s" && j !== "T" && go(t[j]);
        }
      }
    };
    go(d.e);
    return seen.size;
  });
}

// A full call's head def and arguments, under its annotations.
function cf_spine(t: any): { k: Name; xs: any[] } | null {
  let s = t;
  const xs: any[] = [];
  for (; s.$ === "Ann" || s.$ === "App"; s = s.$ === "Ann" ? s.x : s.f) {
    s.$ === "App" && xs.unshift(s.x);
  }
  const d = s.$ === "Ref" && !s.b && cf_def(s.k);
  return d && xs.length === d.n ? { k: s.k, xs } : null;
}

// k, if a call of it may run at compile time
function cf_def(k: Name): Bend.Def | null {
  const d = tld_of(k);
  return done_live(d) && !def_foreign(d) && !(k in FL.made) && !d.u
    && d.x === 0 ? d : null;
}

// A body as term_lower gives it, built once per body (clo_book's walk
// leaves the ones it built).
function cf_lower(h: HTerm): any {
  return memo(FL.lows, h, () => Bend.term_lower(h));
}

// t's spine with argument j replaced by x, head by k and types' results by R
function cf_swap(t: any, j: number, x: any, k?: Name, R?: any): any {
  const n = cf_spine(t)!.xs.length;
  const go = (s: any, i: number, top: boolean): any => s.$ === "Ann"
    ? Bend.Ann(go(s.x, i, false), R ? top ? R : cf_ret(s.T, R) : s.T, s.s)
    : s.$ === "App" ? Bend.App(go(s.f, i - 1, false),
      i === j ? x : s.x, s.s)
    : k ? Bend.Ref(k, s.s) : s;
  return go(t, n - 1, true);
}

function cf_ret(T: any, R: any): any {
  return T.$ === "All" ? Bend.All(T.q, T.k, T.i, T.A, cf_ret(T.B, R), T.s) : R;
}

const cf_open = (t: any) => lt_any(t, (y) => y.$ === "Var");

function cf_call(t: any): any | null {
  const m = cf_spine(t);
  if (m === null || lt_any(t.T, (y) => y.$ === "Var" || y.$ === "All"
    || ((y.$ === "Ref" || y.$ === "ADT") && "IO F32 Array".split(" ")
      .includes(y.k)))) {
    return null;
  }
  // the open arguments, up to two (a call with two is not run)
  const open: number[] = [];
  for (let i = 0; i < m.xs.length && open.length < 2; i++) {
    cf_open(m.xs[i]) && open.push(i);
  }
  // A fork's call (f!(..)) is work its author sends away, not a constant:
  // a call over one is not run (U32.show(batch!(..)) ran out of fuel in
  // every bench, 5-135 ms of its emit). Its arguments still fold.
  if (open.length === 0
    && m.xs.some((x) => lt_any(x, (y) => y.$ === "Ref" && !!y.b))) {
    return null;
  }
  if (open.length === 0) {
    const v = cf_eval(t);
    return v && Bend.Ann(v, t.T, t.s);
  }
  const g = open.length === 1 ? cf_spine(m.xs[open[0]]) : null;
  const gd = g && tld_of(g.k) as Bend.Def;
  if (!g || !gd!.e || def_raise(cf_body(g.k), gd!.n) !== 0) {
    return null;
  }
  // g's body, each arm's closed answer a replaced by this call's value on a
  const j = open[0];
  const key = `${g.k}~${m.k}~${Bend.term_key(cf_swap(t, j, Bend.Ref("~")))}`;
  let kf: Name | null | undefined = FL.cfk.get(key);
  if (kf === undefined) {
    // one open answer, or more than 32, and no arm is worth a run
    let n = 0;
    const shut = (s: any): boolean => {
      const x = s.$ === "Ann" ? s.x : s;
      return x.$ === "Mat" ? shut(x.h) && shut(x.m) : x.$ === "Lam" ? shut(x.f)
        : x.$ === "Efq" || (++n <= 32 && !cf_open(s));
    };
    const arms = (s: any): any => {
      const x = s.$ === "Ann" ? s.x : s;
      if (s.$ === "Ann" && "Mat Lam Efq".includes(x.$)) {
        const b = arms(x);
        return b && Bend.Ann(b, cf_ret(s.T, t.T), s.s);
      }
      if (x.$ === "Mat") {
        const h = arms(x.h);
        const e = h && arms(x.m);
        return e && Bend.Mat(x.k, h, e, x.s);
      }
      if (x.$ === "Lam") {
        const b = arms(x.f);
        return b && Bend.Lam(x.k, x.i, b, x.s, x.q);
      }
      if (x.$ === "Efq") {
        return x;
      }
      const v = cf_eval(cf_swap(t, j, s));
      return v && Bend.Ann(v, t.T, s.s);
    };
    const l = cf_lower(cf_body(g.k));
    const e = shut(l) ? arms(l) : null;
    kf = e ? `${g.k}~lit${FL.cfk.size}` : null;
    FL.cfk.set(key, kf);
    if (e) {
      FL.made[kf!] = { ...gd!, T: Bend.term_higher(cf_ret(Bend.term_lower(gd!.T),
        t.T)), v: Bend.term_higher(e), e };
    }
  }
  return kf && cf_swap(m.xs[j], -1, null, kf, t.T);
}

// A closed call's value, as a constant term, or null. Only what is read is
// evaluated, one weak head at a time, so a shared result is not expanded.
// The evaluator is pure and fuel only falls, so a call that failed fails
// again: it answers null at once and spends what it would have spent,
// its unfoldings or all the fuel there is, whichever is less (cfno holds
// one more than the fuel for a call that ran out). A call cf_low proves
// needs more unfoldings than the fuel is not run either.
function cf_eval(t: any): any | null {
  const n = Math.min(CF_FUEL, FL.cffuel);
  const key = Bend.term_key(t);
  const no = FL.cfno.get(key) ?? (cf_low(t) > n ? n + 1 : undefined);
  if (no !== undefined) {
    FL.cffuel -= Math.min(no, n);
    return null;
  }
  let fuel = n, nodes = CF_NODES, out = true;
  const tlds = new Proxy(FL.book.tlds, { get: (o, k) => {
    const d = o[k as Name];
    if (--fuel < 0 || (d?.$ === "Def" && (d.u || (nodes -= cf_nodes(d)) < 0))) {
      throw CF_OUT;
    }
    return d;
  } });
  const book = { ...FL.book, tlds };
  // a word's or a string's literal stays one (term_force would open its bits
  // and its chars)
  const wnf = (y: HTerm): HTerm => {
    const s = Bend.term_strip(Bend.term_wnf(book, y));
    return s.$ === "Lit" && (s.k === "U32" || s.k === "String") ? s
      : term_force(s);
  };
  const chars = (v: string) => [...v].map((c) => c.codePointAt(0)!);
  let size = 0;
  const u32 = (y: HTerm): number | null => {
    const s = wnf(y);
    if (s.$ === "Lit" || s.$ !== "Ctr" || s.k !== "U32") {
      return s.$ === "Lit" && s.k === "U32" ? s.v : null;
    }
    let [w, v] = [wnf(s.x[0]), 0];
    for (let i = 0; i < 32; i++, w = wnf(w.x[1])) {
      const b = w.$ === "Ctr" && w.k === "WCon" ? wnf(w.x[0]) : null;
      if (b?.$ !== "Ctr" || (b.k !== "True" && b.k !== "False")) {
        return null;
      }
      v += b.k === "True" ? 2 ** i : 0;
    }
    return w.$ === "Ctr" && w.k === "WNil" ? v : null;
  };
  const go = (y: HTerm): any => {
    let s = wnf(y);
    if (++size > CF_SIZE || s.$ === "Lit") {
      return size <= CF_SIZE && s.$ === "Lit" && s.k !== "F32"
        && (s.k !== "String" || chars(s.v).length <= 4 * CF_SIZE) ? s : null;
    }
    if (s.$ !== "Ctr" || s.k === "F32") {
      return null;
    }
    if (s.k === "U32") {
      const v = u32(s);
      return v === null ? null : Bend.Lit("U32", v);
    }
    if (s.k === "Succ" || s.k === "Zero") {
      let k = 0;
      for (; s.$ === "Ctr" && s.k === "Succ"; s = wnf(s.x[0])) {
        k++;
      }
      k += s.$ === "Lit" && s.k === "Nat" ? s.v : 0;
      return (s.$ === "Lit" && s.k === "Nat") || (s.$ === "Ctr" && s.k === "Zero")
        ? k < 2 ** 48 ? Bend.Lit("Nat", k) : null : null;
    }
    if (s.k === "SCon" || s.k === "SNil") {
      const cs: number[] = [];
      for (; s.$ === "Ctr" && s.k === "SCon"; s = wnf(s.x[1])) {
        const c = wnf(s.x[0]);
        const u = c.$ === "Ctr" && c.k === "Chr" ? u32(c.x[0]) : null;
        if (u === null || cs.length > 4 * CF_SIZE) {
          return null;
        }
        cs.push(u);
      }
      const tail = s.$ === "Lit" && s.k === "String" ? chars(s.v)
        : s.$ === "Ctr" && s.k === "SNil" ? [] : null;
      return tail && cs.length + tail.length <= 4 * CF_SIZE
        ? Bend.lit_of([...cs, ...tail]) : null;
    }
    const xs = s.x.map(go);
    return xs.every((x) => x) ? Bend.Ctr(s.k, xs) : null;
  };
  // The run is lazy, the program strict: every cell the run made (an
  // argument, a let's value, a field) is read in full, a Nat to its end,
  // and a call whose run would stop there (a Nat past 2^48-1 read only by
  // a comparison, an argument of a branch not taken) is not folded.
  const nat = new Map<HTerm, number>();
  const whole = (y: HTerm): number | null => {
    const ys: HTerm[] = [];
    let s = wnf(y), k: number | undefined;
    for (; k === undefined && s.$ === "Ctr" && s.k === "Succ"; s = wnf(y)) {
      ys.push(y);
      y = s.x[0];
      k = nat.get(y);
    }
    k ??= s.$ === "Lit" && s.k === "Nat" ? s.v
      : s.$ === "Ctr" && s.k === "Zero" ? 0 : undefined;
    for (let i = ys.length - 1; k !== undefined && i >= 0; i--) {
      nat.set(ys[i], ++k);
    }
    return k ?? null;
  };
  const type = (y: any): boolean => {
    for (y = Bend.term_force(y); y.$ === "Ann" || y.$ === "App"; ) {
      y = Bend.term_force(y.$ === "Ann" ? y.x : y.f);
    }
    return ["All", "Typ", "ADT", "Eql"].includes(y.$)
      || (y.$ === "Ref" && FL.book.tlds[y.k]?.$ === "ADT");
  };
  const log: HTerm[] = [];
  // a cell not yet read whose term names no def that may build a Nat, nor
  // a successor, needs no strict read: what it runs cannot stop (Base's
  // word bits); the cells it names are read on their own
  const quiet = (y: any): boolean => {
    for (const st = [y]; st.length > 0; ) {
      const s = st.pop();
      if (s.$ === "Ann" || s.$ === "App") {
        st.push(s.$ === "Ann" ? s.x : s.f, ...s.$ === "App" ? [s.x] : []);
      } else if (s.$ === "Ctr" && s.k !== "Succ") {
        st.push(...s.x);
      } else if (s.$ === "Var" && s.v !== undefined) {
        log.push(s);
      } else if (s.$ === "Ref" ? cf_builds(s.k) : s.$ !== "Lit") {
        return false;
      }
    }
    return true;
  };
  const was = Bend.CELLS.log;
  Object.assign(Bend.CELLS, { log, run: Bend.CELLS.run + 1, dead: cf_free });
  let lazy = 0;
  try {
    const v = go(Bend.term_higher(lits_open(t)));
    // the strict reads get fuel and nodes of their own: Base's bit-level
    // words leave many cells the lazy run skipped (U32.pow's partial
    // products), each cheap for the run's native op
    [lazy, fuel, nodes] = [n - fuel, n, CF_NODES];
    const seen = new Set<HTerm>();
    for (let i = 0; v !== null && i < log.length; i++) {
      const c = log[i] as Of<"Var">;
      if (seen.has(c)) {
        continue;
      }
      seen.add(c);
      // a cell not yet read that only lambdas whose body never names it
      // took (an argument or a field nobody reads) is not read either: a
      // value nobody uses may pass 2^48-1 (the termination checker takes
      // it as not run)
      const s = type(c) || (c.i === -1 && ((c as any).d === Bend.CELLS.run
        || quiet(c.v))) ? null : wnf(c);
      // a call this evaluator cannot run (of a copy the closure pass made,
      // not in the book) may stop the run: not folded
      let h: any = s;
      while (h?.$ === "App") {
        h = term_strip(h.f);
      }
      if (h?.$ === "Ref" && !(h.k in FL.book.tlds)) {
        throw CF_OUT;
      }
      const k = s?.$ === "Lit" && s.k === "Nat" || s?.$ === "Ctr"
        && (s.k === "Succ" || s.k === "Zero") ? whole(log[i]) : 0;
      if (k === null || k > 2 ** 48 - 1 || log.length > CF_NODES) {
        throw CF_OUT;
      }
    }
    v === null && FL.cfno.set(key, lazy + n - fuel);
    return v;
  } catch (x) {
    x === CF_OUT && FL.cfno.set(key, lazy + n - fuel);
    return null;
  } finally {
    Bend.CELLS.log = was;
    FL.cffuel -= lazy + n - Math.max(fuel, 0);
  }
}

// Whether a lambda's body never names its variable, types aside.
function cf_free(f: any): boolean {
  return cf_dead(f[Bend.LOW] ?? memo(FL.cfl, f, () => Bend.term_lower(f)));
}

// The same for a lowered lambda. One walk answers for every lambda in it.
function cf_dead(l: any): boolean {
  if (!FL.cfd.has(l)) {
    const at: any[] = [];
    const go = (t: any): void => {
      if (t?.$ === "Var") {
        at[t.i] && !t.v && FL.cfd.set(at[t.i], false);
        return;
      }
      const p = t?.$ === "Lam" ? at[t.i] : null;
      t?.$ === "Lam" && FL.cfd.set(at[t.i] = t, true);
      for (const j in t) {
        j !== "s" && j !== "T" && typeof t[j] === "object" && go(t[j]);
      }
      t?.$ === "Lam" && (at[t.i] = p);
    };
    go(l);
  }
  return FL.cfd.get(l)!;
}

// Whether running k may build a Nat (a successor, as Nat.add, mul and
// double do, or a call of a def that may), by its body and every def it
// names, types aside.
function cf_builds(k: Name): boolean {
  return memo(FL.cfb, k, () => {
    const seen = new Set<Name>([k]);
    const todo = [k];
    let hit = false;
    const go = (t: any): void => {
      if (hit || !t || typeof t !== "object") {
        return;
      }
      hit = t.$ === "Ctr" && t.k === "Succ";
      if (t.$ === "Ref" && !seen.has(t.k)) {
        seen.add(t.k);
        todo.push(t.k);
      }
      for (const j in t) {
        j !== "T" && j !== "s" && go(t[j]);
      }
    };
    while (!hit && todo.length > 0) {
      const d = tld_of(todo.pop()!);
      d?.$ === "ADT" || (d?.$ === "Def" && d.e ? go(d.e) : hit = true);
    }
    return hit;
  });
}

// A lower bound on the unfoldings a closed Nat sum, product or difference
// of literals takes to read in full (cf_eval reads a Nat to its end), from
// Base's unary definitions (CF_ARITH, checked once): an add unfolds once
// for each Succ of its left side and once more, a mul once for each of its
// left side, and once more, and it adds its right side as often. Every
// Succ is read, so each side is read in full, but sub's right side only
// when the left is larger. A def without parameters adds its unfolding.
// The fuel runs out before the node cap: these defs are small. 0 when t is
// not such a term.
const CF_ARITH: Record<Name, string> = {
  "Nat.add": "Zero(\\0,Succ(\\\\Succ(((Nat.add 0) 1)),!))",
  "Nat.mul": "Zero(\\Nat0,Succ(\\\\((Nat.add 1) ((Nat.mul 0) 1)),!))",
  "Nat.sub": "Zero(\\Nat0,Succ(\\Zero(Succ(0),Succ(\\((Nat.sub 0) 1),!)),!))",
};

function cf_low(t: any): number {
  const sk = (t: any): string => t.$ === "Ann" ? sk(t.x)
    : t.$ === "Lam" ? "\\" + sk(t.f) : t.$ === "Mat" ? `${t.k}(${sk(t.h)},${sk(t.m)})`
    : t.$ === "App" ? `(${sk(t.f)} ${sk(t.x)})` : t.$ === "Var" ? `${t.i}`
    : t.$ === "Ref" ? t.k : t.$ === "Lit" ? t.k + t.v : t.$ === "Efq" ? "!"
    : t.$ === "Ctr" ? `${t.k}(${t.x.map(sk)})` : "?";
  FL.cfok ??= Object.keys(CF_ARITH).every((k) => {
    const d = tld_of(k);
    return d?.$ === "Def" && d.e && !d.u && cf_nodes(d) * CF_FUEL < CF_NODES / 2
      && sk(d.e) === CF_ARITH[k];
  });
  let nodes = 0;
  // [value, unfoldings] or null
  const go = (t: any, deep: number): [bigint, bigint] | null => {
    for (; t.$ === "Ann"; t = t.x);
    if (t.$ === "Lit") {
      return t.k === "Nat" ? [BigInt(t.v), 0n] : null;
    }
    if (t.$ === "Ctr" && (t.k === "Zero" || t.k === "Succ")) {
      const r = t.k === "Zero" ? [0n, 0n] as [bigint, bigint] : go(t.x[0], deep);
      return r && [r[0] + BigInt(t.k === "Succ"), r[1]];
    }
    const m = deep < 16 ? cf_spine(t) : null;
    const d = m && tld_of(m.k) as Bend.Def;
    if (m && m.xs.length === 0 && d.e && !d.u) {
      nodes += cf_nodes(d);
      const r = go(d.e, deep + 1);
      return r && [r[0], r[1] + 1n];
    }
    const [a, b] = m && m.xs.length === 2 && m.k in CF_ARITH
      ? m.xs.map((x) => go(x, deep)) : [null, null];
    if (!a || !b) {
      return null;
    }
    const [[va, pa], [vb, pb]] = [a, b];
    return m!.k === "Nat.add" ? [va + vb, va + 1n + pa + pb]
      : m!.k === "Nat.mul" ? [va * vb, va + 1n + va * (vb + 1n) + pa
        + (va > 0n ? pb : 0n)]
      : [va > vb ? va - vb : 0n, (va < vb ? va : vb) + 1n + pa
        + (va > vb ? pb : 0n)];
  };
  const r = FL.cfok ? go(t, 0) : null;
  return r && nodes < CF_NODES / 2 ? Number(r[1] < 1n << 40n ? r[1] : 1n << 40n)
    : 0;
}

// Clo
// ===

// A call that passes a source lambda to a def k calls k~cN instead: a copy
// of k that takes the variables the lambda captures first, then k's other
// parameters, and holds the lambda where k held its parameter, so it is
// applied in place and no closure is built. A copy reached again with the
// same lambda (k passing it on unchanged, or through a def k calls) is
// called again, so a recursion keeps one copy. One copy per def and lambda,
// CLO_GROW terms of copies per def (clo_cost), and a copy of k that
// passes k a new lambda leaves it a closure, so copies stop: so does one
// made further down from a copy of k (k and a def it calls passing each
// other a new lambda each step), and one of a copy of k, whose captures
// can be lambdas in turn. A lambda applied in place is reduced: a variable
// or a constant in place, any other argument bound by a let. C only; it
// runs before file_book reads a body.

const CLO_GROW = 4096;
const CLO_FAIL = { clo: true };
const CLO_VAL = 16;
const CLO_SPLIT = 4;
const CLO_WORK = 64;
const CLO_AFF = 64;

type CloBind = { k: Name; q: Bend.Quant; A: HTerm | null };

// sub: the constructor a split fixed a variable (by level) to, in its arm
type CloDef = { d: Name; env: CloBind[]; hit: boolean; sub?: Map<number,
  HTerm> };

function clo_book(roots: Name[]): void {
  const todo = [...roots];
  const seen = new Set<Name>();
  while (todo.length > 0) {
    const k = todo.pop()!;
    const tld = tld_of(k);
    if (seen.has(k) || !done_live(tld) || def_foreign(tld)) {
      seen.add(k);
      continue;
    }
    seen.add(k);
    // a def with no source body (a core of the hand-back pass) is built as
    // it is emitted, with lets that are never lowered
    if (!tld.e) {
      continue;
    }
    const f = fun_of(k);
    // a body with no lambda nor constant in a call is not walked
    const strip = (t: any): any => t.$ === "Ann" ? strip(t.x) : t;
    if (tld.e && !lt_any(tld.e, (t) => t.$ === "App"
      && (strip(t.f).$ === "Lam" || "Lam Lit Ctr".includes(strip(t.x).$)))) {
      todo.push(...clo_names(tld.e));
      continue;
    }
    const c: CloDef = { d: k, env: [], hit: false };
    const e = clo_walk(c, f.h!, 0, tld.T, true);
    // what the walk built is term_lower(f.h), copied or not: cf_book's,
    // if the body is still this one
    if (c.hit) {
      f.h = Bend.term_higher(e);
    }
    FL.lows.set(f.h!, e);
    todo.push(...clo_names(e));
  }
}

// The Ref names of an LTerm, types included, as a walk of every node
// pushing each Ref would leave them to pops: each name once, ordered by its
// last occurrence. The walk runs backwards and passes a shared node once.
// Kept with the term: clo_book and cf_book each ask of most bodies.
const CLO_NAMES = new WeakMap<object, Name[]>();

function clo_names(t: any): Name[] {
  const was = CLO_NAMES.get(t);
  if (was) {
    return was;
  }
  const seen = new Set<object>();
  const ks = new Set<Name>();
  const go = (t: any): void => {
    if (Array.isArray(t)) {
      for (let i = t.length - 1; i >= 0; i--) {
        go(t[i]);
      }
    } else if (t.$ === "Ref") {
      ks.add(t.k);
    } else if (t.$ !== "Lit" && !(t.$ === "Var" && !t.v) && !seen.has(t)) {
      seen.add(t);
      const js = Object.keys(t);
      for (let i = js.length - 1; i >= 0; i--) {
        const y = js[i] !== "s" ? t[js[i]] : null;
        y !== null && typeof y === "object" && go(y);
      }
    }
  };
  t && typeof t === "object" && go(t);
  const out = [...ks].reverse();
  CLO_NAMES.set(t, out);
  return out;
}

// Every node of an LTerm, types included.
function clo_vars(t: any, f: (y: any) => void): void {
  if (t && typeof t === "object") {
    if (t.$) {
      f(t);
    }
    for (const j in t) {
      j !== "s" && clo_vars(t[j], f);
    }
  }
}

function share_def(d: Name): void {
  const f = fun_of(d);
  if (!FL.js && f.h !== null) {
    f.h = share_walk(f.h);
  }
}

// tail: t is the body's result (a split there is the body's case tree; in
// an operand it would be a closure)
function clo_walk(c: CloDef, t: HTerm, d: number, T: HTerm | null,
  tail = false): Bend.LTerm {
  const s = Bend.term_force(t);
  const go = (x: HTerm, U: HTerm | null = null, n = d, tl = false) =>
    clo_walk(c, x, n, U, tl);
  if (s.$ === "Ann") {
    return Bend.Ann(go(s.x, s.T, d, tail), Bend.term_lower(s.T, d), s.s);
  }
  if (s.$ === "Lam") {
    const all = T && Bend.tele_open(FL.book, T);
    const x: HTerm = Bend.Var(s.k, d);
    c.env[d] = { k: s.k, q: all ? all.q : Bend.Many(), A: all ? all.A : null };
    return Bend.Lam(s.k, d, go(s.f(x), all ? all.B(x) : null, d + 1, tail),
      s.s, s.q);
  }
  if (s.$ === "Let") {
    // a function a call with a lambda picks, read once as a call's function
    // outside a lambda: the call goes there, an over-applied call (#2's
    // f = choose(flag, λa, λb); f(x))
    if (s.k.length === 1 && clo_pick(s.v[0]) && clo_once(Bend.term_lower(
      s.f([Bend.Var(s.k[0], d)]), d + 1), d)) {
      c.hit = true;
      return go(s.f([s.v[0]]), T, d, tail);
    }
    const xs = s.k.map((k, j): HTerm => Bend.Var(k, d + j));
    const vs = s.v.map((v) => go(v));
    s.k.forEach((k, j) => c.env[d + j] = { k, q: s.q[j], A: ty_ann(s.v[j]) });
    return Bend.Let(s.k, xs.map((_, j) => d + j), vs,
      go(s.f(xs), T, d + s.k.length, tail), s.s, s.q);
  }
  if (s.$ === "Mat") {
    return Bend.Mat(s.k, go(s.h, null, d, tail), go(s.m, null, d, tail), s.s);
  }
  if (s.$ === "Ctr") {
    return Bend.Ctr(s.k, s.x.map((x) => go(x)), s.s);
  }
  if (s.$ === "Rwt") {
    return Bend.Rwt(Bend.term_lower(s.e, d), Bend.term_lower(s.p, d),
      go(s.f, T, d, tail), s.s);
  }
  if (s.$ !== "App") {
    return s.$ === "Var" && c.sub?.has(s.i) ? go(c.sub.get(s.i)!, T)
      : Bend.term_lower(s, d);
  }
  const apps: Of<"App">[] = [];
  let h: HTerm = s;
  let U: HTerm | null = null;
  for (; h.$ === "App" || h.$ === "Ann"; h = Bend.term_force(h.$ === "App"
    ? h.f : h.x)) {
    if (h.$ === "App") {
      apps.unshift(h);
      U = null;
    } else {
      U = h.T;
    }
  }
  const all = apps.map((a) => {
    const x = term_strip(a.x);
    return x.$ === "Var" && c.sub?.get(x.i) || a.x;
  });
  if (h.$ === "Lam") {
    // a lambda applied in place
    c.hit = true;
    const lam = h;
    const dom = U && Bend.tele_open(FL.book, U);
    const a = term_strip(all[0]);
    const re = (b: HTerm) => all.slice(1).reduce((g, x) => Bend.App(g, x), b);
    return go(!dom || dom.q.$ === "None" || a.$ === "Var" || term_const(a)
      ? re(lam.f(all[0])) : Bend.Let([lam.k], [0], [Bend.Ann(all[0], dom.A)],
        (ys: HTerm[]) => re(lam.f(ys[0])), s.s, [Bend.Many()]), T, d, tail);
  }
  const k = h.$ === "Ref" && !h.b ? h.k : "";
  const tld = tld_of(k) as Bend.Def;
  const fn = k && tld ? fun_of(k).n : 0;
  const ds = done_live(tld) && !def_foreign(tld) && !intr_of(k)
    && all.length >= fn ? tele_unbind(tld.T).doms : [];
  const known = all.flatMap((a, i) => ds[i] && i < tld.n && dom_live(ds[i])
    && clo_known(a, ds[i]) ? [i] : []);
  // An over-applied call with a known lambda (#2's choose(flag, λa, λb)(x)):
  // its extra arguments, variables or constants, are known too, so its
  // copy applies the lambda each arm returns (a variable a capture).
  const more = all.length > fn && fn === tld?.n && known.some((i) =>
    term_strip(all[i]).$ === "Lam") && all.slice(fn).every((a) =>
    term_strip(a).$ === "Var" || clo_val(a)) ? all.slice(fn).map((_, j) =>
    fn + j) : [];
  const doms = all.length === fn || more.length > 0 ? ds : [];
  const is = doms.length > 0 ? [...known, ...more] : [];
  const lam = is.filter((i) => Bend.term_strip(all[i]).$ === "Lam");
  // A small def that names each lambda it is given at most once: a copy of
  // it for this call's lambdas costs no code its call would not (the copy
  // has one call, marked HOT, which clang inlines), so it is made outside
  // CLO_GROW. bend-assist's br(T, c, u => A, u => B), 13k sites,
  // were left closures once br's copies passed CLO_GROW. Put in place as a
  // term instead, a match in an operand is a closure, and debie ran 69x the
  // instructions (out of memory).
  const lams = ds.length > 0 && fn === tld.n ? all.slice(0, fn).flatMap((a,
    i) => term_strip(a).$ === "Lam" && dom_live(ds[i]) ? [i] : []) : [];
  const affine = lams.length > 0 && clo_cost(k) <= CLO_AFF
    && lams.every((i) => clo_uses(k)[i] <= 1) && !clo_self(k);
  // the call of g's copy, its captures first
  const call = (g: { k: Name; cs: number[]; ks: number[] }, xs: HTerm[],
    n = d) => [...g.cs.map((l): Bend.LTerm => Bend.Ann(Bend.Var(c.env[l].k, l),
    Bend.term_lower(c.env[l].A!, n))), ...xs.filter((_, i) => !g.ks.includes(
      i)).map((a) => go(a, null, n))].reduce<Bend.LTerm>((f, x) =>
      Bend.App(f, x), Bend.Ref(g.k));
  // A variable of a field-less enum (Bool) k's recursion passes on as it is
  // splits the call: a match on it calls a copy of k per constructor, each
  // fixed to it (#51's flag split, here as terms); so does a record (one
  // constructor, no parameters) of such fields, taken apart first: tar's
  // level settings cf, whose slow and fast pick its matcher. Its copies
  // made, k's calls in them pass the constant again. At most CLO_SPLIT ways.
  // A pick: the argument, its field (-1: itself), the constructors.
  type Pick = [number, number, Name[]];
  const pk = (i: number, f: number, A: HTerm): Pick[] => {
    const ks = clo_enum(A);
    return ks.length > 0 ? [[i, f, ks]] : [];
  };
  // only in a tail: an operand's split would be a closure
  const vars = T && tail && more.length === 0 ? all.flatMap((a, i) => doms[i]
    && i < tld.n && !is.includes(i) && dom_live(doms[i])
    && term_strip(a).$ === "Var" ? [i] : []) : [];
  // only a flag that reaches a match in k's body or a def it passes it to
  // (clo_hits): there the copies fold a branch
  const en = vars.flatMap((i) => pk(i, -1, doms[i][2])).filter(([i]) =>
    clo_hits(k, i, null));
  const recs = vars.flatMap((i) => {
    const t = ty_adt(doms[i][2]), adt = t && tld_of(t.k);
    const ctr = adt?.$ === "ADT" && adt.n === 0 && adt.c.length === 1
      ? adt.c[0] : null, fs = ctr ? ctr_tail(ctr) : [];
    const ps = fs.length === ctr?.n ? fs.flatMap(([, , F], f) =>
      pk(i, f, F)).filter(([, f]) => clo_hits(k, i, [f])) : [];
    return ps.length > 0 ? [ps] : [];
  });
  // a record, else all the variables at once, else each alone: a variable
  // the recursion changes (double.at's yes beside its odd) fails the copies
  for (const ps of [...recs, en, ...en.length > 1 ? en.map((p) => [p]) : []]) {
    const r = clo_split(ps);
    if (r) {
      c.hit = true;
      return r;
    }
  }
  function clo_split(ps: Pick[]): Bend.LTerm | null {
    if (ps.length === 0 || ps.reduce((n, p) => n * p[2].length, 1)
      > CLO_SPLIT) {
      return null;
    }
    const ri = ps[0][1] < 0 ? -1 : ps[0][0], A = ri < 0 ? null : doms[ri][2];
    const ctr = A && (tld_of(ty_adt(A)!.k) as Bend.ADT).c[0];
    const fs = ctr ? ctr_tail(ctr) : [], n = d + fs.length;
    fs.forEach(([q, f, F], j) => c.env[d + j] = { k: f, q, A: F });
    const at = (x: number, f: number) => ps.findIndex(([i, g]) => i === x
      && g === f);
    const tree = (j: number, vs: Name[]): Bend.LTerm | null => {
      if (j === ps.length) {
        const fix = (x: number, F: HTerm, f = -1): HTerm => Bend.Ann(Bend.Ctr(
          vs[at(x, f)], []), F);
        const xs = all.map((a, x) => x === ri ? Bend.Ann(Bend.Ctr(ctr!.k,
          fs.map(([, f, F], m): HTerm => at(x, m) >= 0 ? fix(x, F, m)
            : Bend.Var(f, d + m))), A!) : at(x, -1) >= 0 ? fix(x, doms[x][2])
          : a);
        const g = clo_site(c, k, xs, [...is, ...new Set(ps.map(([i]) => i))],
          n);
        // in its arm the other arguments see each split variable fixed
        // (bitonic's warp(sa, sb, s) under flow's split on s)
        const was = c.sub;
        c.sub = new Map(was);
        ps.forEach(([i]) => c.sub!.set((term_strip(all[i]) as Of<"Var">).i,
          xs[i]));
        const r = g && Bend.Ann(call(g, xs, n), Bend.term_lower(T!, n));
        c.sub = was;
        return r;
      }
      const [i, f, ks] = ps[j];
      const arms = ks.map((kk) => tree(j + 1, [...vs, kk]));
      return arms.some((x) => x === null) ? null : Bend.Ann(Bend.App(Bend.Ann(
        ks.reduceRight<Bend.LTerm>((m, kk, x) => Bend.Mat(kk, arms[x]!, m),
          Bend.Efq()), Bend.All(Bend.Many(), "x", n, Bend.term_lower(f < 0
          ? doms[i][2] : fs[f][2], n), Bend.term_lower(T!, n + 1))), f < 0
        ? go(all[i], null, n) : Bend.Var(fs[f][1], d + f)), Bend.term_lower(T!,
        n));
    };
    const r = tree(0, []);
    // a record's fields bound in turn, the split below them
    return !r || ri < 0 ? r : Bend.Ann(Bend.App(Bend.Ann(Bend.Mat(ctr!.k,
      Bend.Ann(fs.reduceRight((b: Bend.LTerm, [, f], j) => Bend.Lam(f, d + j,
        b), r), fs.reduceRight((b: Bend.LTerm, [q, f, F], j) => Bend.All(q, f,
        d + j, Bend.term_lower(F, d + j), b), Bend.term_lower(T!, n))),
      Bend.Efq()), Bend.All(Bend.Many(), "x", d, Bend.term_lower(A!, d),
      Bend.term_lower(T!, d + 1))), go(all[ri])), Bend.term_lower(T!, d));
  }
  // all the known arguments, else the lambdas, else each alone: coins'
  // ways(False, amount, kp, 0n) has no copy for its False (the recursion
  // changes it), but d's 0n alone is the copy its sibling call made; held
  // to the original, copy and original called each other (+143% cycles)
  let g: ReturnType<typeof clo_site> = null;
  for (const x of [is, lam, ...is.length > 1 ? is.map((i) => [i]) : []]) {
    if (x.length > 0 && (x === is || x.length < is.length)
      && (g = clo_site(c, k, all, x, d, affine && lams.every((i) =>
        x.includes(i))))) {
      break;
    }
  }
  if (g === null) {
    return Bend.App(go(s.f), go(s.x), s.s);
  }
  c.hit = true;
  return call(g, all);
}

// Whether def g's parameter j reaches a match on a flag whose arms do work
// (an arm calls a def of CLO_WORK nodes or more): j is the flag (picks
// null), or a record whose fields picks are flags, which a match on it
// binds. It is followed into the defs a call passes it to unchanged,
// through lets of it, and through a def that answers one of its picked
// fields (tar's cf_slow(cf)). A flag that only picks a value (tree-bitonic's
// s, in Bool.xor(s, x > y)) folds no work: its copies only cost (+1.6%
// cycles there, the branch predictor serving more code).
function clo_hits(g: Name, j: number, picks: number[] | null,
  seen?: Set<string>): boolean {
  const key = g + " " + j + " " + picks?.join();
  // a walk from the call site answers the same for each site of g
  return seen ? clo_hits1(g, j, picks, seen, key)
    : memo(FL.hits, key, () => clo_hits1(g, j, picks, new Set(), key));
}

function clo_hits1(g: Name, j: number, picks: number[] | null,
  seen: Set<string>, key: string): boolean {
  const d = tld_of(g);
  if (seen.has(key) || seen.size > 64 || d?.$ !== "Def" || !d.e
    || def_foreign(d) || intr_of(g)) {
    return false;
  }
  seen.add(key);
  type Kind = number[] | null | undefined;
  // tracked levels; a binder shadows its level, and an arm's are its own
  // (levels repeat across arms)
  const tr = new Map<number, number[] | null>();
  const bind = (i: number, k: Kind) => k !== undefined ? tr.set(i, k)
    : tr.delete(i);
  const scoped = (f: () => boolean): boolean => {
    const saved = new Map(tr);
    const r = f();
    tr.clear();
    saved.forEach((v, l) => tr.set(l, v));
    return r;
  };
  const bare = (t: any): any => t?.$ === "Ann" ? bare(t.x) : t;
  const work = (t: any): boolean => lt_any(t, (y) => {
    const d = y.$ === "Ref" && !intr_of(y.k) ? tld_of(y.k) : null;
    return d?.$ === "Def" && !!d.e && clo_size(y.k) >= CLO_WORK;
  });
  const mat = (t: any, k: Kind, rest: Kind[]): boolean => {
    if (k === null) {
      const arms: any[] = [];
      for (let m = bare(t); m?.$ === "Mat"; m = bare(m.m)) {
        arms.push(m.h);
      }
      return arms.some(work);
    }
    for (let m = bare(t); m?.$ === "Mat"; m = bare(m.m)) {
      const fs = Array.from({ length: FL.book.ctrs[m.k]?.n ?? 0 },
        (_, f): Kind => k?.includes(f) ? null : undefined);
      if (scoped(() => tree(m.h, [...fs, ...rest]))) {
        return true;
      }
    }
    return false;
  };
  const tree = (t: any, pend: Kind[]): boolean => {
    const s = bare(t);
    if (pend.length === 0 || (s.$ !== "Lam" && s.$ !== "Mat")) {
      return expr(s);
    }
    if (s.$ === "Lam") {
      bind(s.i, pend[0]);
      return tree(s.f, pend.slice(1));
    }
    return mat(s, pend[0], pend.slice(1));
  };
  const kind = (x: any): Kind => {
    const v = bare(x);
    if (v?.$ === "Var") {
      return tr.has(v.i) ? tr.get(v.i) : undefined;
    }
    // a call answering a picked field of a tracked record is that flag
    const xs: any[] = [];
    let h = v;
    for (; h?.$ === "App" || h?.$ === "Ann"; h = h.$ === "App" ? h.f : h.x) {
      h.$ === "App" && xs.unshift(h.x);
    }
    return h?.$ === "Ref" && xs.some((x, i) => {
      const k = kind(x);
      return Array.isArray(k) && clo_field(h.k, i, k);
    }) ? null : undefined;
  };
  const expr = (t: any): boolean => {
    if (!t || typeof t !== "object") {
      return false;
    }
    if (Array.isArray(t)) {
      return t.some(expr);
    }
    if (t.$ === "App") {
      const xs: any[] = [];
      let h = t;
      for (; h.$ === "App" || h.$ === "Ann"; h = h.$ === "App" ? h.f : h.x) {
        h.$ === "App" && xs.unshift(h.x);
      }
      const ks = xs.map(kind);
      if (h.$ === "Mat" && mat(h, ks[0], ks.slice(1))
        || h.$ === "Ref" && ks.some((k, i) => k !== undefined
          && clo_hits(h.k, i, k, seen))) {
        return true;
      }
      return expr(h) || xs.some(expr);
    }
    if (t.$ === "Lam") {
      return scoped(() => (bind(t.i, undefined), expr(t.f)));
    }
    if (t.$ === "Let") {
      return t.v.some(expr) || scoped(() => (t.v.forEach((v: any,
        i: number) => bind(t.i[i], kind(v))), expr(t.f)));
    }
    return Object.entries(t).some(([j, v]) => j !== "s" && j !== "T"
      && expr(v));
  };
  return tree(d.e, Array.from({ length: j + 1 }, (_, x): Kind => x === j
    ? picks : undefined));
}

// Whether every answer of def g is a field of its parameter j that picks
// names (a field read: tar's cf_slow).
function clo_field(g: Name, j: number, picks: number[]): boolean {
  const d = tld_of(g);
  if (d?.$ !== "Def" || !d.e || def_foreign(d) || intr_of(g)) {
    return false;
  }
  const bare = (t: any): any => t?.$ === "Ann" ? bare(t.x) : t;
  const fs = new Set<number>();
  const tree = (t: any, pend: (number[] | null | undefined)[]): boolean => {
    const s = bare(t);
    if (s.$ === "Lam" && pend.length > 0) {
      pend[0] === null ? fs.add(s.i) : fs.delete(s.i);
      return tree(s.f, pend.slice(1));
    }
    if (s.$ === "Mat" && pend.length > 0) {
      let ok = true;
      for (let m = s; m?.$ === "Mat"; m = bare(m.m)) {
        const saved = new Set(fs);
        ok &&= tree(m.h, [...Array.from({ length: FL.book.ctrs[m.k]?.n ?? 0 },
          (_, f) => pend[0] && pend[0].includes(f) ? null : undefined),
        ...pend.slice(1)]);
        fs.clear();
        saved.forEach((l) => fs.add(l));
      }
      return ok;
    }
    return pend.length === 0 && s.$ === "Var" && fs.has(s.i);
  };
  return tree(d.e, Array.from({ length: j + 1 }, (_, x) => x === j ? picks
    : undefined));
}

// A datatype of field-less constructors, at most CLO_SPLIT: those
// constructors (none for any other type).
function clo_enum(A: HTerm): Name[] {
  const t = ty_adt(A), tld = t && tld_of(t.k);
  return tld?.$ !== "ADT" || tld.c.length > CLO_SPLIT || tld.c.some((c) =>
    c.n !== 0) ? [] : tld.c.map((c) => c.k);
}

// A call's argument that a copy of its def holds in place of its parameter:
// a source lambda for a function, a constant (clo_val), or a constructor
// of constants and variables, its variables the copy's captures.
function clo_known(a: HTerm, dom: Dom): boolean {
  const x = term_strip(a);
  // a lambda's own type is a function's where its parameter's is a variable
  // (#2's choose(-A: Type, flag: Bool, a: A, b: A))
  const fun = (t: HTerm): boolean => !!Bend.tele_open(FL.book, t);
  const own = (t: HTerm): boolean => t.$ === "Ann" && (fun(t.T)
    || own(Bend.term_force(t.x)));
  return x.$ === "Lam" ? fun(dom[2]) || own(Bend.term_force(a)) : clo_val(a)
    || x.$ === "Ctr" && x.x.some((y) => clo_val(y)) && x.x.every((y) =>
      clo_val(y) || term_strip(y).$ === "Var");
}

// A call of a def with a lambda among its arguments.
function clo_pick(v: HTerm): boolean {
  const xs: HTerm[] = [];
  let h = Bend.term_force(v);
  for (; h.$ === "App" || h.$ === "Ann"; h = Bend.term_force(h.$ === "App"
    ? (xs.push(h.x), h.f) : h.x));
  return h.$ === "Ref" && !h.b && !intr_of(h.k) && xs.some((x) =>
    term_strip(x).$ === "Lam");
}

// Whether level l is read once in t, as a call's function, under no lambda
// (a match arm's field binders aside): so its value, put there, runs as
// often as before.
function clo_once(t: any, l: number): boolean {
  let n = 0;
  const go = (x: any, lam: boolean, head: boolean): boolean =>
    !x || typeof x !== "object" ? true : Array.isArray(x) ? x.every((y) =>
      go(y, lam, false)) : x.$ === "Var" ? x.i !== l || (++n === 1 && head
      && !lam) : x.$ === "Ann" ? go(x.x, lam, head) && go(x.T, true, false)
      : x.$ === "App" ? go(x.f, lam, true) && go(x.x, lam, false)
      : x.$ === "Lam" ? go(x.f, true, false)
      : x.$ === "Mat" ? arm(x.h, FL.book.ctrs[x.k]?.n ?? 0, lam)
        && go(x.m, lam, false)
      : Object.entries(x).every(([j, y]) => j === "s" || go(y, lam, false));
  const arm = (x: any, k: number, lam: boolean): boolean => k > 0
    && x?.$ === "Lam" ? arm(x.f, k - 1, lam) : go(x, lam, false);
  return go(t, false, false) && n === 1;
}

// A constant: a Nat or U32 literal, or a constructor whose fields are
// constants, CLO_VAL nodes at most.
function clo_val(a: HTerm, n = { left: CLO_VAL }): boolean {
  const x = term_strip(a);
  return --n.left >= 0 && (x.$ === "Lit" && (x.k === "Nat" || x.k === "U32")
    || x.$ === "Ctr" && x.k in FL.book.ctrs && x.x.every((y) => clo_val(y, n)));
}

// A known value's constructor and fields, for a match on it: a Nat literal
// is Zero or Succ of the one below it.
function clo_ctr(v: HTerm | null): { k: Name; xs: HTerm[] } | null {
  const x = v && term_strip(v);
  return !x ? null : x.$ === "Lit" && x.k === "Nat" ? { k: x.v ? "Succ"
    : "Zero", xs: x.v ? [Bend.Ann(Bend.Lit("Nat", x.v - 1), Bend.Ref("Nat"))]
    : [] } : x.$ === "Ctr" ? { k: x.k, xs: x.x } : null;
}

// The copy of k for the lambdas at is, made if new: its name and the levels
// it captures, in order. k's erased arguments are filled in too, so the
// copy's types are the caller's. It captures every variable the lambdas and
// those arguments name, the ones they read at run time live, the others (a
// type's) erased, and the variables their types name in turn.
function clo_site(c: CloDef, k: Name, all: HTerm[], is: number[], d: number,
  own = false): { k: Name; cs: number[]; ks: number[] } | null {
  const tld = tld_of(k) as Bend.Def;
  const doms = tele_unbind(tld.T).doms;
  const ks = all.flatMap((_, i) => is.includes(i) || i < tld.n
    && !dom_live(doms[i]) ? [i] : []);
  const live = new Set<number>();
  is.forEach((i) => clo_live(Bend.term_strip(all[i]), d, d, live));
  // a lambda keeps its own type, the innermost
  const xs = ks.map((i) => {
    let [x, T] = [Bend.term_force(all[i]), null as HTerm | null];
    for (; is.includes(i) && x.$ === "Ann"; x = Bend.term_force(x.x)) {
      T = x.T;
    }
    return Bend.term_lower(T ? Bend.Ann(x, T) : x, d);
  });
  const caps = new Set<number>();
  const free = (t: Bend.LTerm, n: number) => clo_vars(t, (y) => y.$ === "Var"
    && y.i >= 0 && y.i < n && caps.add(y.i));
  xs.forEach((x) => free(x, d));
  const tys = new Map<number, Bend.LTerm>();
  for (const l of caps) {
    const A = l < d ? c.env[l]?.A : null;
    if (!A || (live.has(l) && c.env[l].q.$ === "None")) {
      return null;
    }
    tys.set(l, Bend.term_lower(A, l));
    free(tys.get(l)!, l);
  }
  const cs = [...caps].sort((a, b) => a - b);
  const qs = cs.map((l) => live.has(l));
  // binders and bound variables relative to n, captures by their place
  const ren = (t: Bend.LTerm, n: number) => JSON.stringify(t, function (j, v) {
    return j === "s" ? undefined : v?.$ === "Var" && v.i >= 0 ? v.i < n
      ? "$" + cs.indexOf(v.i) : "#" + (v.i - n) : j === "i" && this.$ !== "Var"
      ? [v].flat().map((i: number) => i - n) : v;
  });
  const key = [ks.join(), is.join(), ...xs.map((x, j) => ren(is.includes(
    ks[j]) && x.$ === "Ann" ? x.x : x, d)), ...cs.map((l, j) =>
    (qs[j] ? c.env[l].q.$ : "None") + ren(tys.get(l)!, l))].join("\n");
  const mine = memo(FL.clos, k, () => new Map<string, Name | null>());
  if (!mine.has(key)) {
    const n = key.length;
    // a copy of k's source made below a copy of it, its key no shorter
    const src = (g: Name): Name => FL.clo_of.get(g)?.src ?? g;
    const grows = (d: Name): boolean => {
      const of = FL.clo_of.get(d);
      return !!of && ((of.src === src(k) && n >= of.n) || grows(of.from));
    };
    // own: an affine copy (clo_walk), its site's own, not counted
    const out = FL.cfree.get(k) ?? 0;
    const no = !own && (mine.size - out + 1) * clo_cost(k) > CLO_GROW
      || grows(c.d);
    own && !no && FL.cfree.set(k, out + 1);
    mine.set(key, no ? null
      : clo_make(c, k, ks, xs, cs, qs, tys, n, is.filter((i) => i < tld.n
        && Bend.term_strip(all[i]).$ !== "Lam"), all.length));
  }
  const g = mine.get(key);
  return g ? { k: g, cs, ks } : null;
}

// The free levels below n that t reads at run time, its binders at d on.
function clo_live(t: HTerm, d: number, n: number, out: Set<number>): void {
  const s = Bend.term_force(t);
  if (s.$ === "Var") {
    s.i >= 0 && s.i < n && out.add(s.i);
  } else if (s.$ === "Lam") {
    clo_live(s.f(Bend.Var(s.k, d)), d + 1, n, out);
  } else if (s.$ === "Let") {
    s.v.forEach((v) => clo_live(v, d, n, out));
    clo_live(s.f(s.k.map((k, j) => Bend.Var(k, d + j))), d + s.k.length, n,
      out);
  } else {
    term_kids(s).forEach((x) => clo_live(x, d, n, out));
  }
}

// The terms a copy of k adds to the program: its types are erased, and a
// word's literal match is an arm per row (row_count). By clo_size, a def of
// four lines that matches a U32 on 0 is 9,201 nodes.
function clo_cost(k: Name): number {
  return memo(FL.ccost, k, () => row_count(fun_of(k).h!, () => true));
}

// Whether k's body calls k.
function clo_self(k: Name): boolean {
  return term_any(fun_of(k).h!, (y) => y.$ === "Ref" && y.k === k);
}

// How often k's body names each of its parameters at run time. Its
// parameters are bound as def_raise reads them: a match takes the next as
// its scrutinee, each arm binding its fields and then the rest again; a
// parameter bound under anything else counts as named often.
function clo_uses(k: Name): number[] {
  return memo(FL.cuses, k, () => {
    const out: number[] = Array(fun_of(k).n).fill(0);
    const go = (t: HTerm, ps: (Of<"Var"> | null)[], fs: number): void => {
      const s = term_strip(t);
      if (s.$ === "Lam" && (fs > 0 || ps.length < out.length)) {
        const o = term_open(s);
        go(o.b, fs > 0 ? ps : [...ps, o.ps[0]], Math.max(fs - 1, 0));
      } else if (s.$ === "Mat" && ps.length < out.length) {
        go(s.h, [...ps, null], FL.book.ctrs[s.k]?.n ?? 0);
        go(s.m, ps, 0);
      } else if (s.$ !== "Efq") {
        ps.forEach((p, i) => p && term_any(s, (y) => (y.$ === "Var"
          && y.i === p.i && out[i]++, false)));
        out.fill(Infinity, ps.length);
      }
    };
    go(fun_of(k).h!, [], 0);
    return out;
  });
}

function clo_size(k: Name): number {
  const e = (tld_of(k) as Bend.Def).e;
  return memo(FL.csize, e, () => {
    let n = 0;
    clo_vars(e, () => n++);
    return n;
  });
}

// k's body and type are lowered and raised again first: a cell's levels
// are its def's, and the copy's are not.
function clo_make(c: CloDef, k: Name, ks: number[], xs: Bend.LTerm[],
  cs: number[], qs: boolean[], tys: Map<number, Bend.LTerm>, n: number,
  vs: number[] = [], len = fun_of(k).n): Name | null {
  const tld = tld_of(k) as Bend.Def;
  const f = fun_of(k);
  const [h, T0] = [f.h!, tld.T].map((t) =>
    Bend.term_higher(Bend.term_lower(t)));
  let g = "";
  for (let j = 0; tld_of(g = k + "~c" + j); j++);
  const left = (env: Bend.Env) => Array.from({ length: len }, (_, i) =>
    ks.includes(i) ? Bend.term_higher(xs[ks.indexOf(i)], env) : null);
  const caps = <X>(mk: (b: CloBind, q: Bend.Quant, A: HTerm,
    B: (x: HTerm) => X) => X, end: (env: Bend.Env) => X): X => {
    const go = (j: number, env: Bend.Env): X => j === cs.length ? end(env)
      : mk(c.env[cs[j]], qs[j] ? c.env[cs[j]].q : Bend.None(),
        Bend.term_higher(tys.get(cs[j])!, env), (x) =>
          go(j + 1, Bend.list_set(env, cs[j], x)));
    return go(0, null);
  };
  try {
    const T = caps<HTerm>((b, q, A, B) => Bend.All(q, b.k, 0, A, B),
      (env) => clo_tele(T0, left(env)));
    const e = Bend.term_lower(Bend.Ann(caps<HTerm>((b, _q, _A, B) =>
      Bend.Lam(b.k, 0, B), (env) => clo_rm(h, left(env), T0)), T));
    // a constant the copy's own calls of k all pass again, so the copy calls
    // only itself: not a count the recursion steps (binom's n 27, which
    // would unroll), nor a copy and k calling each other (coins' neg false:
    // +137% cycles, its accumulator loop split between two defs)
    // variables by capture place: the copy's at levels 0.., k's call's at cs
    const bare = (t: any): any => t?.$ === "Ann" ? bare(t.x) : t;
    const key = (t: any, at: (l: number) => number) => JSON.stringify(bare(t),
      (j, v) => j === "s" ? undefined : v?.$ === "Var" ? "$" + at(v.i)
        : bare(v));
    const ys = vs.length > 0 ? clo_calls(e, k) : [];
    if (vs.length > 0 && (ys.length === 0 || ys.some((y) => vs.some((i) =>
      key(y[i], (l) => l) !== key(xs[ks.indexOf(i)], (l) => cs.indexOf(l)))))) {
      clo_fail();
    }
    FL.made[g] = { $: "Def", n: cs.length + len - ks.length, x: 0, T,
      v: Bend.term_higher(e), e, u: tld.u || (tld_of(c.d) as Bend.Def).u };
  } catch (x) {
    if (x !== CLO_FAIL) {
      throw x;
    }
    return null;
  }
  FL.clo_of.set(g, { src: FL.clo_of.get(k)?.src ?? k, n, from: c.d });
  return g;
}

// T with the parameters that left holds a value for filled with it.
function clo_tele(T: HTerm, left: (HTerm | null)[]): HTerm {
  if (!left.some((x) => x)) {
    return T;
  }
  const a = Bend.tele_open(FL.book, T) ?? clo_fail();
  return left[0] ? clo_tele(a.B(left[0]), left.slice(1)) : Bend.All(a.q, a.k,
    a.i, a.A, (x: HTerm) => clo_tele(a.B(x), left.slice(1)), a.s);
}

// A def's body, its parameters that left holds a value for bound to it: a
// match on a known constructor keeps that constructor's arm, its fields
// known in turn. A match on any other value (a variable among those fields)
// is applied to it, its arms bound to the values past it; that and any
// other term applied here keeps its type T, which the emitter reads there.
function clo_rm(t: HTerm, left: (HTerm | null)[], T: HTerm | null = null):
  HTerm {
  if (!left.some((x) => x)) {
    return t;
  }
  const s = Bend.term_force(t);
  const [v, ...vs] = left;
  // a match on words stays, applied to the word
  const c = s.$ === "Mat" && lit_bits(s.k) === null ? clo_ctr(v) : null;
  // the type past the next parameter, x
  const past = (x: HTerm) => T && Bend.tele_open(FL.book, T)?.B(x) || null;
  if (s.$ === "Ann") {
    return Bend.Ann(clo_rm(s.x, left, s.T), clo_tele(s.T, left), s.s);
  }
  if (s.$ === "Lam") {
    return v ? clo_rm(s.f(v), vs, past(v)) : Bend.Lam(s.k, s.i, (x: HTerm) =>
      clo_rm(s.f(x), vs, past(x)), s.s, s.q);
  }
  if (s.$ === "Efq") {
    return s;
  }
  if (s.$ === "Mat" && c) {
    return c.k === s.k ? clo_rm(s.h, [...c.xs, ...vs]) : clo_rm(s.m, left, T);
  }
  if (s.$ === "Mat" && !v) {
    return Bend.Mat(s.k, clo_rm(s.h, [...Array(ctr_n(s.k)).fill(null),
      ...vs]), clo_rm(s.m, left, T), s.s);
  }
  if (!v || !T) {
    return clo_fail();
  }
  return s.$ === "Mat" ? Bend.App(clo_rm(Bend.Ann(s, T), [null, ...vs]), v)
    : clo_rm(Bend.App(Bend.Ann(s, T), v), vs, past(v));
}

function clo_fail(): never {
  throw CLO_FAIL;
}

// Drop
// ====

// A datatype D{} | P{f..} with no parameters and U32 or Nat fields, whose
// D{} acts as P{0, ..} at every match the program runs, keeps P alone: D{}
// is built as P{0, ..} and every D arm goes, so a value has no tag word and
// a match one arm where it had two. Each match on the type must have both
// arms, D's equal to P's at zero fields once both are normalised (literals
// folded, x + 0, x * 1 and the like dropped, and D{} read as P{0, ..}):
// replacing every D{} by P{0, ..} is then a simulation, values related by it
// going to related results at every match. It is a fact about this
// program's uses, so every def it reaches is checked, and the type is
// refused if a foreign def, main or a def's type names it or D (C, the
// printer or a type would see D). Each def that builds or matches D is
// written again without it and elaborated by bend.ts' def_check against the
// type with one constructor; if one is refused, nothing changes. C only.

type Drop = { T: Name; D: Name; P: Name; zs: Bend.LTerm[] };

const DROP_U32: Record<string, (a: number, b: number) => number> =
  Object.setPrototypeOf({
    "U32.add": (a: number, b: number) => (a + b) >>> 0,
    "U32.sub": (a: number, b: number) => (a - b) >>> 0,
    "U32.mul": (a: number, b: number) => Math.imul(a, b) >>> 0,
    "U32.and": (a: number, b: number) => (a & b) >>> 0,
    "U32.or": (a: number, b: number) => (a | b) >>> 0,
    "U32.xor": (a: number, b: number) => (a ^ b) >>> 0,
  }, null);

// the unit u of each operation (x op u = x; also u op x = x if it commutes)
const DROP_UNIT: Record<string, [number, boolean]> = Object.setPrototypeOf({
  "U32.add": [0, true], "U32.sub": [0, false], "U32.mul": [1, true],
  "U32.or": [0, true], "U32.xor": [0, true], "U32.and": [0xFFFFFFFF, true],
  "Nat.add": [0, true], "Nat.mul": [1, true] }, null);

function drop_lit(t: HTerm): number | null {
  const s = Bend.term_strip(t);
  return s.$ === "Lit" && (s.k === "U32" || s.k === "Nat") ? s.v : null;
}

// t with literals folded, units dropped and D{} read as P{0, ..}.
function drop_norm(t: HTerm, dr: Drop): HTerm {
  const go = (u: HTerm): HTerm => {
    const s = Bend.term_strip(u);
    switch (s.$) {
      case "Ctr": {
        return s.k === dr.D ? Bend.Ctr(dr.P, dr.zs.map((z) =>
          Bend.term_higher(z))) : { ...s, x: s.x.map(go) };
      }
      case "Lam": {
        return { ...s, f: (y: HTerm) => go(s.f(y)) };
      }
      case "Let": {
        return { ...s, v: s.v.map(go), f: (ys: HTerm[]) => go(s.f(ys)) };
      }
      case "App": {
        const xs: HTerm[] = [];
        let h: HTerm = s;
        for (let c: HTerm = s; c.$ === "App"; c = Bend.term_strip(c.f)) {
          xs.unshift(go(c.x));
          h = Bend.term_strip(c.f);
        }
        const k = h.$ === "Ref" ? h.k : "";
        const [a, b] = xs.map(drop_lit);
        const u = DROP_UNIT[k];
        if (xs.length === 2 && a !== null && b !== null
          && (DROP_U32[k] || k === "Nat.add" && a + b <= 0xFFFFFFFF)) {
          return Bend.Lit(k.slice(0, 3) as "U32" | "Nat",
            DROP_U32[k] ? DROP_U32[k](a, b) : a + b);
        }
        if (xs.length === 2 && u && b === u[0]) {
          return xs[0];
        }
        if (xs.length === 2 && u && u[1] && a === u[0]) {
          return xs[1];
        }
        if (k === "U32.inc" && xs.length === 1 && a !== null) {
          return Bend.Lit("U32", (a + 1) >>> 0);
        }
        return xs.reduce((f: HTerm, x) => Bend.App(f, x), go(h));
      }
      default: {
        return s;
      }
    }
  };
  return go(t);
}

// Whether a and b are the same case tree with equal leaves, normalised.
function drop_same(a: HTerm, b: HTerm, dr: Drop): boolean {
  const x = Bend.term_strip(a);
  const y = Bend.term_strip(b);
  if (x.$ === "Lam" || y.$ === "Lam") {
    const p = probe("x");
    return x.$ === "Lam" && y.$ === "Lam" && drop_same(x.f(p), y.f(p), dr);
  }
  if (x.$ === "Mat" || y.$ === "Mat" || x.$ === "Efq" || y.$ === "Efq") {
    if (x.$ !== y.$) {
      return false;
    }
    if (x.$ === "Efq") {
      return true;
    }
    const [A, B] = [mat_arms(x), mat_arms(y)];
    return A.arms.length === B.arms.length && A.arms.every(([k, h], i) =>
      B.arms[i][0] === k && drop_same(h, B.arms[i][1], dr))
      && drop_same(A.end, B.end, dr);
  }
  return term_same(drop_norm(x, dr), drop_norm(y, dr));
}

// Every match chain on T in t, under fresh probes, and whether D is built.
function drop_scan(t: HTerm, T: Name, f: (m: HTerm) => void): void {
  const go = (u: HTerm, head: boolean): void => {
    const s = Bend.term_strip(u);
    switch (s.$) {
      case "Lam": {
        return go(s.f(probe(s.k)), true);
      }
      case "Let": {
        s.v.forEach((v) => go(v, true));
        return go(s.f(s.k.map(probe)), true);
      }
      case "App": {
        go(s.f, true);
        return go(s.x, true);
      }
      case "Ctr": {
        return s.x.forEach((x) => go(x, true));
      }
      case "Mat": {
        const on = FL.book.ctrs[s.k]?.f === T;
        if (on && head) {
          f(s);
        }
        go(s.h, true);
        return go(s.m, !on);
      }
      case "Rwt": {
        return go(s.f, true);
      }
    }
  };
  go(t, true);
}

function drop_try(T: Name, reach: Name[]): [Drop, Bend.Book] | null {
  const adt = FL.book.tlds[T];
  if (adt?.$ !== "ADT" || adt.b || adt.n !== 0 || adt.c.length !== 2
    || OWNED.includes(T)) {
    return null;
  }
  const [D, P] = adt.c[0].n === 0 ? adt.c : [adt.c[1], adt.c[0]];
  const doms = ctr_doms(P);
  if (D.n !== 0 || P.n === 0 || doms.length !== P.n) {
    return null;
  }
  const zs: Bend.LTerm[] = [];
  for (const F of doms) {
    const k = ty_adt(F)?.k;
    if (k !== "U32" && k !== "Nat") {
      return null;
    }
    zs.push(Bend.Lit(k, 0));
  }
  const dr: Drop = { T, D: D.k, P: P.k, zs };
  const defs = cut_defs(T, [D.k], reach);
  let ok = defs !== null && defs.length > 0;
  for (const k of defs ?? []) {
    ok && drop_scan(Bend.term_higher((tld_of(k) as Bend.Def).e!), T, (m) => {
      const { arms } = mat_arms(m);
      const hd = arms.find(([c]) => c === D.k)?.[1];
      let hp = arms.find(([c]) => c === P.k)?.[1];
      for (const z of zs) {
        const l = hp && Bend.term_strip(hp);
        hp = l?.$ === "Lam" ? l.f(Bend.term_higher(z)) : undefined;
      }
      ok &&= hd !== undefined && hp !== undefined && drop_same(hd, hp, dr);
    });
  }
  const book = ok ? cut_book(T, [D.k], defs!, dr) : null;
  return book && [dr, book];
}

// The defs main reaches, by the names their checked terms call.
function drop_reach(roots: Name[]): Name[] {
  return book_reach(roots).ks;
}

// Flows
// =====

// A flow is a set of values that can meet: a def's parameter or result, a
// pattern or let variable, a field of the constructors of another flow,
// joined by unification over the checked terms of every def main reaches
// (field by field, so a list's elements and its tails are flows of their
// own). A flow escapes when a value of it reaches what is not analysed: a
// foreign def or main's result, a closure or a def used as a value, a `!`
// call, an intrinsic that takes more than words, a generic field or
// parameter. Two rewrites follow, each on a flow that does not escape:
//
// - a dead flow, whose values nobody matches, reads or passes on to an
//   escape, is erased: each parameter of it goes from its def and from every
//   call (an affine value nobody reads may be dropped where it was made);
// - a live flow of a datatype that builds one constructor, whose fields but
//   one are dead flows (or never set) and whose other constructors it never
//   builds, carries that field alone: K{.., x, ..} is x, the match on it is a
//   lambda, and the positions of the flow take the field's type. Values of
//   the flow are not stored in another constructor, have no catch-all arm,
//   and the field is not of the type itself.
//
// Every def these touch is written again (unannotated) and elaborated by
// bend.ts' def_check against its new signature; if one is refused, nothing
// changes. Nothing is read differently: a dead value had no reader, and the
// one-field flow's only reader of the wrapper took the field. A dead value
// is no longer computed, so a program that stopped computing it (the Nat
// limit, an @unsafe recursion) no longer stops there.

type FNode = { up: number; kids: Map<string, number>; esc: boolean;
  read: boolean; kid: boolean; ctrs: any[]; mats: any[] };

// A list a join took in whole, in its place in the taker's list: copied, a
// list met in many joins cost its length each time (kostya json: 14M).
class FSub {
  constructor(readonly xs: any[]) {}
}

class Flows {
  ns: FNode[] = [];
  // each root's sites in the order the joins left them
  flat(): void {
    const go = (xs: any[]): any[] => {
      const out: any[] = [];
      const st: [any[], number][] = [[xs, 0]];
      while (st.length > 0) {
        const top = st[st.length - 1];
        if (top[1] === top[0].length) {
          st.pop();
          continue;
        }
        const x = top[0][top[1]++];
        x instanceof FSub ? st.push([x.xs, 0]) : out.push(x);
      }
      return out;
    };
    const sub = (xs: any[]) => xs.some((x) => x instanceof FSub);
    this.ns.forEach((n, r) => {
      if (n.up === r) {
        sub(n.ctrs) && (n.ctrs = go(n.ctrs));
        sub(n.mats) && (n.mats = go(n.mats));
      }
    });
  }
  mk(): number {
    return this.ns.push({ up: this.ns.length, kids: new Map(), esc: false,
      read: false, kid: false, ctrs: [], mats: [] }) - 1;
  }
  find(a: number): number {
    while (this.ns[a].up !== a) {
      a = this.ns[a].up = this.ns[this.ns[a].up].up;
    }
    return a;
  }
  at(a: number): FNode {
    return this.ns[this.find(a)];
  }
  kid(a: number, k: string): number {
    let c = this.at(a).kids.get(k);
    if (c === undefined) {
      c = this.mk();
      this.ns[c].kid = true;
      this.at(a).kids.set(k, c);
    }
    return c;
  }
  join(a: number, b: number): number {
    const todo: [number, number][] = [[a, b]];
    while (todo.length > 0) {
      let [x, y] = todo.pop()!;
      [x, y] = [this.find(x), this.find(y)];
      if (x !== y) {
        const [nx, ny] = [this.ns[x], this.ns[y]];
        ny.up = x;
        nx.esc ||= ny.esc;
        nx.read ||= ny.read;
        nx.kid ||= ny.kid;
        ny.ctrs.length > 0 && nx.ctrs.push(new FSub(ny.ctrs));
        ny.mats.length > 0 && nx.mats.push(new FSub(ny.mats));
        // the smaller map goes into the larger, which x keeps: copied the
        // other way, a wide flow joined into a new one cost its width each
        // time (a 1.1 MB program: 16M entries, 5 GB)
        const [into, from] = nx.kids.size < ny.kids.size
          ? [ny.kids, nx.kids] : [nx.kids, ny.kids];
        for (const [k, c] of from) {
          const d = into.get(k);
          d === undefined ? into.set(k, c)
            : todo.push(from === ny.kids ? [d, c] : [c, d]);
        }
        nx.kids = into;
        ny.kids = from === ny.kids ? ny.kids : new Map();
        ny.kids.clear();
      }
    }
    return this.find(a);
  }
  esc(a: number): number {
    this.at(a).esc = true;
    return a;
  }
}

// intrinsics on words only: their operands are read, nothing escapes
function flow_word_op(k: Name): boolean {
  return /^(U32|Nat|F32|Bool|Char)\./.test(k) && !k.includes("show")
    && !k.includes("read");
}

function flow_open(T: HTerm | null): boolean {
  const t = T && ty_wnf(T);
  return t === null || t.$ === "Var" || t.$ === "App";
}

type FSite = { d: Name; t: any; n: number; k?: Name; g?: Name };

function flow_analyse(defs: Name[], es: Map<Name, any>) {
  const F = new Flows();
  const pos = new Map<string, number>();
  const param = (d: Name, j: number) => memo(pos, d + "\0" + j, () => F.mk());
  const ret = (d: Name) => memo(pos, d + "\0r", () => F.mk());
  // a def's own parameters (its type may unfold into more, as IO does)
  const doms = (d: Name) => tele_unbind((tld_of(d) as Bend.Def).T).doms
    .slice(0, (tld_of(d) as Bend.Def).n);
  const calls: FSite[] = [];
  for (const d of defs) {
    const tld = tld_of(d) as Bend.Def;
    doms(d).forEach(([, , A], j) => {
      if (flow_open(A) && !ty_tag(ty_wnf(A), "Typ Qnt")) {
        F.esc(param(d, j));
      }
      if (def_foreign(tld)) {
        F.esc(param(d, j));
      }
    });
    if (def_foreign(tld) || d === "main") {
      F.esc(ret(d));
    }
  }
  const open = new Map<string, boolean>();
  const fld = (n: number, k: Name, i: number) => {
    const c = F.kid(n, k + "#" + i);
    if (memo(open, k + "#" + i, () => flow_open(ctr_doms(FL.book.ctrs[k])[i]
      ?? null))) {
      F.esc(c);
    }
    return c;
  };
  const expr = (d: Name, t: any, env: number[]): number => {
    switch (t.$) {
      case "Ann": {
        return expr(d, t.x, env);
      }
      case "Var": {
        return env[t.i] ?? F.esc(F.mk());
      }
      case "Ctr": {
        const n = F.mk();
        const ctr = FL.book.ctrs[t.k];
        F.ns[n].ctrs.push({ d, t, n, k: t.k });
        // a word's literal is one site: no flow but its own joins its bits
        if ((t.k === "U32" || t.k === "F32")
          && Bend.u32_from_term(t, t.k) !== null) {
          fld(n, t.k, 0);
          return n;
        }
        const ds = ctr ? ctr_tail(ctr) : [];
        let i = 0;
        t.x.forEach((x: any, j: number) => {
          const e = expr(d, x, env);
          if (!ds[j] || dom_live(ds[j])) {
            F.join(fld(n, t.k, i++), e);
          }
        });
        return n;
      }
      case "Let": {
        const vs = t.v.map((v: any) => expr(d, v, env));
        vs.forEach((n: number, j: number) => env[t.i[j]] = n);
        return expr(d, t.f, env);
      }
      case "Rwt": {
        return expr(d, t.f, env);
      }
      case "App":
      case "Ref": {
        const [h, xs] = lt_spine(t);
        const ns = xs.map((x) => expr(d, x, env));
        if (h.$ === "Ref" && intr_of(h.k)) {
          const word = flow_word_op(h.k);
          ns.forEach((n) => word ? F.at(n).read = true : F.esc(n));
          return word ? F.mk() : F.esc(F.mk());
        }
        const g = h.$ === "Ref" ? tld_of(h.k) : null;
        if (h.$ === "Ref" && g?.$ === "Def" && xs.length === doms(h.k).length) {
          ns.forEach((n, j) => F.join(param(h.k, j), n));
          calls.push({ d, t, n: 0, g: h.k });
          return h.b ? (ns.forEach((n) => F.esc(n)), F.esc(ret(h.k))) : ret(h.k);
        }
        if (h.$ === "Ref" && g?.$ === "Def") {
          doms(h.k).forEach((_, j) => F.esc(param(h.k, j)));
          F.esc(ret(h.k));
        }
        ns.forEach((n) => F.esc(n));
        if (h.$ !== "Ref") {
          F.esc(expr(d, h, env));
        }
        return F.esc(F.mk());
      }
      case "Lam":
      case "Mat": {
        skel(d, t, [F.esc(F.mk())], env, F.esc(F.mk()));
        return F.esc(F.mk());
      }
      default: {
        return F.mk();
      }
    }
  };
  // binders are depths: a deeper one overwrites, a sibling sets its own
  const skel = (d: Name, t: any, pend: number[], env: number[],
    out: number): void => {
    if (t.$ === "Ann") {
      return skel(d, t.x, pend, env, out);
    }
    if (t.$ === "Lam" && pend.length > 0) {
      env[t.i] = pend[0];
      return skel(d, t.f, pend.slice(1), env, out);
    }
    if (t.$ === "Mat" && pend.length > 0) {
      const sc = pend[0];
      F.at(sc).read = true;
      F.at(sc).mats.push({ d, t, n: sc });
      const n = FL.book.ctrs[t.k]?.n ?? 0;
      const fs = [...Array(n).keys()].map((i) => fld(sc, t.k, i));
      skel(d, t.h, [...fs, ...pend.slice(1)], env, out);
      return skel(d, t.m, pend, env, out);
    }
    if (t.$ === "Efq") {
      return;
    }
    F.join(out, expr(d, t, env));
    pend.forEach((n) => F.esc(n));
  };
  for (const d of defs) {
    const tld = tld_of(d) as Bend.Def;
    if (tld.e && !def_foreign(tld)) {
      es.set(d, tld.e);
      skel(d, tld.e, doms(d).map((_, j) => param(d, j)), [], ret(d));
    }
  }
  F.flat();
  return { F, param, ret, calls, doms };
}

// Empties every cache that a layout or a body of the book went into, once a
// pass has rewritten its defs: a def fused or cored from an old body would
// call the new defs by their old types.
function book_facts(): void {
  FL.made = Object.create(null);
  for (const m of [FL.lays, FL.nodes, FL.holds, FL.hold, FL.funs, FL.idioms,
    FL.sames, FL.raws, FL.fuses, FL.fusable, FL.spines, FL.uses]) {
    m.clear();
  }
  FL.teles = new WeakMap();
}

function flow_book(roots: Name[]): void {
  if (FL.js || FLOWED.has(FL)) {
    return;
  }
  FLOWED.add(FL);
  const defs = drop_reach(roots).filter((k) => tld_of(k)?.$ === "Def");
  const es = new Map<Name, any>();
  const { F, param, ret, calls, doms } = flow_analyse(defs, es);
  const root = (n: number) => F.find(n);
  const dead = (n: number | undefined) => n === undefined
    || !F.at(n).read && !F.at(n).esc;
  // the live flows that carry one field
  const one = new Map<number, [Name, number, number]>();
  for (let r = 0; r < F.ns.length; r++) {
    const n = F.ns[r];
    if (F.find(r) !== r || n.esc || n.kid || n.ctrs.length === 0
      || !n.read || n.mats.length === 0) {
      continue;
    }
    const ks = new Set(n.ctrs.map((c) => c.k as Name));
    const T = FL.book.ctrs[[...ks][0]]?.f;
    const adt = FL.book.tlds[T];
    if (ks.size !== 1 || adt?.$ !== "ADT" || OWNED.includes(T)
      || n.mats.some((m) => FL.book.ctrs[m.t.k]?.f !== T)) {
      continue;
    }
    const k = [...ks][0];
    const live = [...Array(FL.book.ctrs[k].n).keys()].filter((i) =>
      !dead(n.kids.get(k + "#" + i)));
    if (live.length !== 1 || adt.c.length < 1) {
      continue;
    }
    const kf = n.kids.get(k + "#" + live[0]);
    const FT = ctr_doms(FL.book.ctrs[k])[live[0]];
    // no catch-all arm, the field not of the type itself
    const rest = (t: any): any => t.$ === "Ann" ? rest(t.x) : t;
    if (n.mats.some((m) => !["Mat", "Efq"].includes(rest(m.t.m).$))
      || ty_adt(FT)?.k === T || kf === undefined) {
      continue;
    }
    one.set(r, [k, live[0], n.ctrs.length]);
  }
  if (one.size === 0) {
    return;
  }
  // the dead flows erased: those stored only in fields the one-field flows drop
  const gone = new Set<number>();
  for (const [r, [k, i]] of one) {
    const kids = F.ns[r].kids;
    for (const [s, c] of kids) {
      if (s !== k + "#" + i && dead(c)) {
        gone.add(root(c));
      }
    }
  }
  // a parameter is erased if its flow is; a def's new signature
  const sig = new Map<Name, { drop: Set<number>; ty: Map<number | "r", HTerm> }>();
  const sigOf = (d: Name) => memo(sig, d, () => ({ drop: new Set<number>(),
    ty: new Map<number | "r", HTerm>() }));
  // the field's type at a position, the type's arguments there filled in
  const unwrap = (n: number, A: HTerm): HTerm | null => {
    const o = one.get(root(n));
    const t = o && ty_adt(A);
    return t ? ctr_doms(FL.book.ctrs[o[0]], t.x)[o[1]] : null;
  };
  for (const d of defs) {
    // a def whose result is erased is only called where its call goes too
    if (gone.has(root(ret(d)))) {
      continue;
    }
    doms(d).forEach(([, , A], j) => {
      const n = param(d, j);
      const u = unwrap(n, A);
      if (gone.has(root(n))) {
        sigOf(d).drop.add(j);
      } else if (u) {
        sigOf(d).ty.set(j, u);
      }
    });
    const tld = tld_of(d) as Bend.Def;
    const u = unwrap(ret(d), tele_fill(tld.T, Array(tld.n).fill(DUMMY)));
    if (u) {
      sigOf(d).ty.set("r", u);
    }
  }
  // the sites rewritten, by object
  const ctrAt = new Map<any, [Name, number]>();
  const matAt = new Map<any, [Name, number]>();
  for (const [r, [k, i]] of one) {
    F.ns[r].ctrs.forEach((c) => ctrAt.set(c.t, [k, i]));
    F.ns[r].mats.forEach((m) => matAt.set(m.t, [k, i]));
  }
  const touched = new Set<Name>(sig.keys());
  for (const r of one.keys()) {
    F.ns[r].ctrs.forEach((c) => touched.add(c.d));
    F.ns[r].mats.forEach((m) => touched.add(m.d));
  }
  // a caller's annotations name the callee's old types: it is elaborated again
  calls.filter((c) => sig.has(c.g!)).forEach((c) => touched.add(c.d));
  const book = { ...FL.book, tlds: Object.assign(Object.create(null),
    FL.book.tlds) };
  const out: Record<Name, Bend.Def> = {};
  for (const d of touched) {
    const tld = tld_of(d) as Bend.Def;
    const s = sig.get(d);
    if (!tld.e || tld.x > 0 || def_foreign(tld)) {
      return;
    }
    const ds = doms(d);
    if (ds.some(([, , A]) => !drop_closed(A))) {
      return;
    }
    // the new type, over the old one's binders
    const ty = (t: HTerm, j: number): HTerm => {
      if (j === ds.length) {
        return s?.ty.get("r") ?? t;
      }
      const a = ty_all(t);
      return s?.drop.has(j) ? ty(a.B(DUMMY), j + 1)
        : Bend.All(a.q, a.k, 0, s?.ty.get(j) ?? a.A, (x: HTerm) => ty(a.B(x), j + 1));
    };
    const T = ty(tld.T, 0);
    const e = flow_lt(es.get(d), ds.length, s?.drop ?? new Set(), ctrAt,
      matAt, sig);
    if (e === null) {
      return;
    }
    out[d] = { ...tld, T, n: tld.n - (s?.drop.size ?? 0),
      v: Bend.term_higher(lits_open(e)), e };
    book.tlds[d] = out[d];
  }
  for (const d of Object.keys(out)) {
    const def = { ...out[d] };
    try {
      def.e = lits_rows(Bend.def_check(book, d, def));
    } catch {
      return;
    }
    book.tlds[d] = def;
  }
  FL.book = book;
  book_facts();
}

const FLOWED = new WeakSet<object>();

// Whether a type names no variable (a parameter's type that names an earlier
// parameter is left as it is).
function drop_closed(T: HTerm): boolean {
  return !/"\$":"Var","k":"[^"]*","i":[0-9]/.test(JSON.stringify(
    Bend.term_lower(T, 1 << 29), (j, v) => j === "s" || j === "c" ? undefined
      : v));
}

// A def's stripped term rewritten: the erased parameters' binders and
// arguments gone, the one-field flows' constructors their field and their
// matches lambdas. Null if a dropped binder is still read (checked in its
// own scope: a binder's index is its depth, which other arms reuse).
function flow_lt(e: any, n: number, drop: Set<number>,
  ctrAt: Map<any, [Name, number]>, matAt: Map<any, [Name, number]>,
  sig: Map<Name, { drop: Set<number> }>): any {
  let bad = false;
  // the term comes out unannotated, for def_check to elaborate again
  const go = (t: any): any => {
    if (t === null || typeof t !== "object") {
      return t;
    }
    if (Array.isArray(t)) {
      return t.map(go);
    }
    if (t.$ === "Ann") {
      return go(t.x);
    }
    if (ctrAt.has(t)) {
      return go(t.x[ctr_live_at(t.k, ctrAt.get(t)![1])]);
    }
    if (t.$ === "App" || t.$ === "Ref") {
      const [h, xs] = lt_spine(t);
      const dr = h.$ === "Ref" ? sig.get(h.k)?.drop : undefined;
      if (dr && dr.size > 0) {
        return xs.filter((_, j) => !dr.has(j)).reduce((f: any, x) =>
          ({ $: "App", f, x: go(x) }), h);
      }
    }
    const o: any = {};
    for (const k in t) {
      if (k !== "s" && k !== "c") {
        o[k] = go(t[k]);
      }
    }
    return o;
  };
  // the case tree: pend holds, per binder still to come, its parameter's
  // index (null for a field)
  const walk = (t: any, pend: (number | null)[]): any => {
    if (pend.length === 0) {
      return go(t);
    }
    if (t.$ === "Ann") {
      return walk(t.x, pend);
    }
    if (t.$ === "Lam") {
      if (pend[0] !== null && drop.has(pend[0])) {
        const b = walk(t.f, pend.slice(1));
        bad ||= lt_reads(b, new Set([t.i]));
        return b;
      }
      return { ...t, f: walk(t.f, pend.slice(1)) };
    }
    if (t.$ === "Mat") {
      const at = matAt.get(t);
      if (at && t.k !== at[0]) {
        return walk(t.m, pend);
      }
      if (at) {
        const drops = new Set<number>();
        const l = flow_arm(t.h, FL.book.ctrs[t.k].n, at[1], drops);
        if (l.$ !== "Lam") {
          bad = true;
          return l;
        }
        const b = walk(l.f, pend.slice(1));
        bad ||= lt_reads(b, drops);
        return { ...l, f: b };
      }
      const k = FL.book.ctrs[t.k]?.n ?? 0;
      return { ...t, h: walk(t.h, [...Array(k).fill(null), ...pend.slice(1)]),
        m: walk(t.m, pend) };
    }
    return go(t);
  };
  const body = walk(e, [...Array(n).keys()]);
  return bad ? null : body;
}

// The arm of a one-field match as a lambda of the field alone.
function flow_arm(h: any, n: number, i: number, gone: Set<number>): any {
  const binders: any[] = [];
  let b = h;
  for (let j = 0; j < n; j++) {
    while (b?.$ === "Ann") {
      b = b.x;
    }
    if (b?.$ !== "Lam") {
      return { $: "Efq" };
    }
    binders.push(b);
    b = b.f;
  }
  binders.forEach((l, j) => j !== i && gone.add(l.i));
  return { ...binders[i], f: b };
}

function ctr_live_at(k: Name, i: number): number {
  const ds = ctr_tail(FL.book.ctrs[k]);
  let live = -1;
  for (let j = 0; j < ds.length; j++) {
    if (!ds[j] || dom_live(ds[j])) {
      live++;
    }
    if (live === i) {
      return j;
    }
  }
  return i;
}

function lt_reads(t: any, vs: Set<number>): boolean {
  if (vs.size === 0 || t === null || typeof t !== "object") {
    return false;
  }
  if (Array.isArray(t)) {
    return t.some((x) => lt_reads(x, vs));
  }
  if (t.$ === "Var" && vs.has(t.i)) {
    return true;
  }
  for (const k in t) {
    if (k !== "T" && k !== "s" && k !== "c" && lt_reads(t[k], vs)) {
      return true;
    }
  }
  return false;
}

// a call's head and arguments, through annotations
function lt_spine(t: any): [any, any[]] {
  const xs: any[] = [];
  while (t.$ === "App" || t.$ === "Ann") {
    if (t.$ === "App") {
      xs.unshift(t.x);
    }
    t = t.$ === "App" ? t.f : t.x;
  }
  return [t, xs];
}

// Before any def is opened, once a file (file_book may run again for the
// defs a pass made): each type whose default drops, and the book with its
// one constructor and its rewritten defs; then the caches a layout or a body
// went into are emptied.
const DROPPED = new WeakSet<object>();

function drop_book(roots: Name[]): void {
  if (FL.js || DROPPED.has(FL)) {
    return;
  }
  DROPPED.add(FL);
  const reach = drop_reach(roots);
  const book = FL.book;
  for (const T in FL.book.tlds) {
    const got = drop_try(T, reach);
    if (got !== null) {
      FL.book = got[1];
    }
  }
  if (FL.book !== book) {
    book_facts();
  }
}

// Io
// ==

function io_base(book: Bend.Book, t: HTerm, mod = false): HTerm | null {
  const io = book.tlds.IO;
  if (io?.$ !== "Def" || !io.b) {
    return null;
  }
  book = { ...book, tlds:
    Object.assign(Object.create(book.tlds), { IO: { ...io, v: null } }) };
  const ret = mod ? Bend.tele_unbind(book, t).ret : Bend.term_wnf(book, t);
  return ret.$ === "App"
    && ret.f.$ === "Ref" && ret.f.k === "IO" ? ret.x : null;
}

export function io_type(book: Bend.Book): HTerm | null {
  const main = book.tlds.main;
  const type = main?.$ === "Def" ? io_base(book, main.T) : null;
  if (type && def_foreign(main)) {
    die("main must be a filled def: a foreign main cannot anchor IO");
  }
  return type;
}

export function io_run(book: Bend.Book, args: string[]): number {
  const src = `${js_lib(book)}\n${RUNTIME_MAIN}\ncli_args = ${
    JSON.stringify(args)};\nreturn io_run(${name_id("$", "main")});`;
  return new Function("require", src)(import.meta.require);
}

// File
// ====

function arg_key(k: Name, i: number): string {
  return k + "~" + i;
}

// A full collection, where the host has one (Bun's; the node hook has none):
// it frees what only an old-generation sweep would, and what the compiler
// computes does not hang on it. A heap under GC_MIN has nothing to gain (the
// collection takes 4 ms of a small program's emit).
const GC_MIN = 1 << 26;

function gc_full(): void {
  if (typeof Bun !== "undefined" && process.memoryUsage().heapUsed > GC_MIN) {
    Bun.gc(true);
  }
}

// The same between two phases, on a heap over GC_BIG, without the memos the
// next phase would only fill again. JSC's own collections free there too, but
// give no page back while the compiler runs: it does so between two events.
const GC_BIG = 1 << 29;

function gc_big(min = GC_BIG): void {
  if (typeof Bun !== "undefined" && process.memoryUsage().heapUsed > min) {
    [FL.ground, FL.uses, FL.spines].forEach((m: Map<HTerm, unknown>) =>
      m.clear());
    Bun.gc(true);
  }
}

// A unit's emission builds terms (instantiated arms, arm_self's copies) that
// die with it, but a memo keyed by a term keeps them: the memos whose values
// hold terms or probes are weak, and the pure ones over MEMO_MAX entries
// (ground, uses, spines; as WeakMaps, millions of entries slow each GC) are
// cleared when a unit starts.
const MEMO_MAX = 1 << 18;

function file_new(book: Bend.Book, js: boolean) {
  PROBES.length = 1;
  return {
    book,
    js,
    bangs: new Set<Name>(),
    lows: new WeakMap<HTerm, Bend.LTerm>(),
    lms: new WeakMap<HTerm, boolean>(),
    sites: new Map<Name, number>(),
    // the def of each site of a def (the closure pass's copies of one def
    // name the def they copy)
    froms: new Map<Name, Name[]>(),
    srcs: new Map<Name, Set<Name> | null>(),
    loops: new Map<Name, Name[]>(),
    flats: new Map<Name, boolean>(),
    inner: new Set<Name>(),
    nests: new Map<Name, number>(),
    bigs: new Map<Name, boolean>(),
    copies: new Map<Name, boolean>(),
    hot1: new Set<string>(),
    made: Object.create(null) as Record<Name, Bend.Def>,
    cfk: new Map<string, Name | null>(),
    cffuel: CF_ALL,
    cfn: new Map<Bend.Def, number>(),
    cfb: new Map<Name, boolean>(),
    cfd: new Map<any, boolean>(),
    cfl: new Map<any, any>(),
    cfno: new Map<string, number>(),
    cfok: undefined as boolean | undefined,
    cfh: new Map<Name, HTerm>(),
    clos: new Map<Name, Map<string, Name | null>>(),
    clo_of: new Map<Name, { src: Name; n: number; from: Name }>(),
    csize: new WeakMap<object, number>(),
    ccost: new Map<Name, number>(),
    cuses: new Map<Name, number[]>(),
    cfree: new Map<Name, number>(),
    trees: new Map<Name, boolean>(),
    counts: new Map<Name, number[]>(),
    idioms: new Map<Name, Intr | undefined>(),
    funs: new Map<Name, Fun>(),
    fusable: new Map<Name, Bend.Def | null>(),
    hits: new Map<string, boolean>(),
    fuses: new Map<string, Name | null>(),
    nodes: new Map<Name, Lay>(),
    packs: new Map<Name, { n: number; at: number[][] } | null>(),
    fixed: new Set<Name>(),
    lays: new Map<string, Lay>(),
    teles: new WeakMap<HTerm, { doms: Dom[]; ret: HTerm }>(),
    keys: new WeakMap<HTerm, string>(),
    ids: new Map<string, string>(),
    taken: new Set("FID_EXIT FID_ENTER FID_T CID_T $pc".split(" ")),
    locals: new Map<string, Name>(),
    names: new Map<number, string>(),
    facts: new Set<string>(js ? ["deep "] : []),
    thaws: new Set<Name>(),
    slots: new Set<string>(),
    probe: false,
    mprobe: false,
    cand: new Map<Name, Set<string>>(),
    rets: new Map<Name, number>(),
    ix: null as Ix | null,
    nv: null as NvBook | null,
    heat: new Set<string>(),
    when: new Map<string, (() => void)[]>(),
    units: new Map<string, Unit>(),
    asks: [] as string[],
    nats: new Map<string, Unit>(),
    // natives emitted once (ptd), what each allocates (alc: a heuristic,
    // closed over the natives that call it, alcby): kept over rounds, not
    // facts, so they add no round, unless a call was offered no spare of a
    // class its callee was found to allocate later in the round (amiss)
    pts: new Map<string, number>(),
    ptd: new Set<string>(),
    npts: new Set<string>(),
    alcs: new Set<string>(),
    alcby: new Map<string, Set<string>>(),
    sps: new Map<string, number>(),
    unit: null as Unit | null,
    tabs: new Map<string, number>(),
    lits: new Map<string, number>(),
    pkls: new Map<string, string>(),
    pkcs: new Map<string, { k: Name; c: number; tl: string }>(),
    consts: new Map<Lay, WeakMap<HTerm, Val>>(),
    img: [] as string[],
    tails: new Map<Name, Set<Name>>(),
    entries: new Set<Name>(),
    opens: new WeakMap<Of<"Lam"> | Of<"Let">, Open>(),
    uses: new Map<HTerm, Bend.PMap<number>>(),
    folds: new Map<HTerm, HTerm | null>(),
    deeps: new Map<HTerm, HTerm | null>(),
    calls: new Map<Name, Set<Name>>(),
    reaches: new Map<string, boolean>(),
    spent: new Set<Name>(),
    spines: new Map<HTerm, Spine>(),
    shapes: new Map<Name, Shape>(),
    ground: new Map<HTerm, boolean>(),
    steps: new Map<string, HTerm>(),
    ty_opens: new Map<string, boolean>(),
    holds: new Map<string, Lay>(),
    fids: new Set<Name>(),
    effs: new Map<string, [string, string]>(),
    plain: false,
    hold: new Map<string, boolean>(),
    defs: new Map<Of<"Var">, HTerm>(),
    params: new Map<Of<"Var">, [Name, number]>(),
    heads: new Map<Name, HTerm>(),
    pfix: new Map<Of<"Var">, boolean>(),
    cnts: new Map<Name, number[]>(),
    scc: new Map<Name, Set<Name>>(),
    grpof: new Map<Name, Name>(),
    grpcyc: new Map<Name, number>(),
    grps: new Map<Name, { gs: Slot[]; cls: number }>(),
    grpq: new Map<HTerm[], Of<"Var">>(),
    grpw: new Set<string>(),
    cols: new WeakMap<HTerm, Map<string, Cols>>(),
    etas: new WeakMap<HTerm, [HTerm, HTerm | null][]>(),
    dead: new WeakMap<HTerm, boolean>(),
    wlits: new WeakMap<HTerm, Map<Name, [HTerm, number, number, number][]>>(),
    selfs: new WeakMap<HTerm, { n: number; ps: Of<"Var">[]; bks: [number, HTerm][];
      b: HTerm; on: boolean[] }[]>(),
    dst: false,
    sames: new Map<Name, Same | null>(),
    raws: new Map<Name, HTerm>(),
    passes: new Map<Name, { i: number; key: string } | null>(),
    dsts: new Map<Name, boolean>(),
    bares: new Map<Name, boolean>(),
    drops: new Map<Name, boolean>(),
    forms: new Map<Name, Ix["forms"]>(),
    // every spin's lanes, for lane_check once all are emitted
    lanes: [] as Lane[],
    picks: new Map<Name, boolean>(),
    outs: new WeakMap<Val, { fl: boolean[]; step?: boolean }>(),
    brts: new WeakMap<HTerm, Set<Of<"Var">>>(),
    crcs: new Set<number>(),
  };
}

// A scope is where the emitter writes (an arm, closure or fork copies it).
function scope_new(): Scope {
  return {
    seg: seg_new("", BOX, []),
    fresh: new Map(),
    spares: [],
    uses: new Map(),
    rest: [],
    def: "",
    fuel: { n: FOLD_FUEL },
  };
}

function file_owned(): void {
  for (const k of OWNED) {
    if (tld_of(k) && !tld_of(k).b) {
      die(Bend.name_key(k)
        + " is a name the compiler encodes itself: name yours apart");
    }
  }
}

function file_book(roots: Name[]): void {
  file_owned();
  for (const [k, tld] of Object.entries(FL.book.tlds)) {
    if (def_foreign(tld) && k in FL.book.ctrs) {
      die(Bend.name_key(k)
        + " names both a constructor and a foreign def: name one apart");
    }
  }
  drop_book(roots);
  flow_book(roots);
  roots.forEach(src_add);
  const own = new Set<Name>();
  for (const d of FL.srcs.keys()) {
    const tld = tld_of(d);
    // ty_srcs only finds ADTs, and only the C lane reads those
    if (!FL.js) {
      for (const x of tld?.$ === "ADT" ? tld.c : tld ? [tld] : []) {
        ty_srcs(x.T);
      }
    }
    if (def_foreign(tld)) {
      effect_src(d, tld);
    }
    if (!done_live(tld)) {
      continue;
    }
    share_def(d);
    if (!FL.mprobe) {
      acc_def(d);
    }
    const deps = new Set<Name>();
    let flat = true;
    term_any(fun_of(d).h!, (s, tail) => {
      if (s.$ === "Ref") {
        if (s.b) {
          FL.bangs.add(s.k);
        }
        if (!intr_of(s.k)) {
          src_add(s.k);
          [s.k, d + " " + s.k].forEach((k) =>
            FL.sites.set(k, (FL.sites.get(k) ?? 0) + 1));
          const ds = FL.froms.get(s.k);
          ds ? ds.push(d) : FL.froms.set(s.k, [d]);
        }
      }
      // a match applied in a tail is the body's case tree, no closure
      const ck = tail && mat_applied(s) ? { k: null, b: false }
        : term_spine(s);
      if (ck.k !== null) {
        (ck.k === d ? own : deps).add(ck.k);
      }
      flat &&= !((s.$ === "Let" && s.k.length >= 2)
        || (ck.k !== null && (ck.b || (ck.k === d && !tail))));
      return false;
    });
    FL.srcs.set(d, flat ? deps : null);
  }
  if (!FL.mprobe && [...own].filter(def_fix).length > 0) {
    [FL.sites, FL.froms, FL.loops, FL.flats, FL.inner, FL.nests].forEach((m) =>
      m.clear());
    file_book(roots);
  }
}

function fact(kind: string, k = ""): boolean {
  return has(FL.facts, kind + " " + k);
}

// Whether s has k: a unit that finds k missing keeps it, as c_units emits a
// unit again only once something it found missing is there.
function has(s: Has, k: string): boolean {
  const got = s.has(k);
  const m = got ? undefined : FL.unit?.miss;
  const ks = m?.get(s);
  if (ks) {
    ks.add(k);
  } else if (m) {
    m.set(s, new Set([k]));
  }
  return got;
}

// The value at k in m (shown as JSON) as a unit leaves or reads it: once
// another unit changes it, the unit is emitted again.
function seen<T>(m: Map<Name, T>, k: Name): T | undefined {
  const show = (v: unknown) => String(JSON.stringify(v, (_, x) =>
    x instanceof Set || x instanceof Map ? [...x] : x));
  const s = memo(SEERS, m, () => ({ has: (x: string) => {
    const i = x.indexOf("\n");
    return show(m.get(x.slice(0, i))) !== x.slice(i + 1);
  } }));
  has(s, k + "\n" + show(m.get(k)));
  return m.get(k);
}

function fact_add(kind: string, k = ""): boolean {
  const key = kind + " " + k;
  if (FL.facts.has(key) || (FL.probe && /own$/.test(kind))) {
    return false;
  }
  FL.facts.add(key);
  FL.when.get(key)?.splice(0).forEach((f) => f());
  return true;
}

function fact_when(kind: string, k: string, f: () => void): void {
  if (fact(kind, k)) {
    f();
  } else {
    memo(FL.when, kind + " " + k, () => []).push(f);
  }
}

function facts_hot(def: Name, B: HTerm | null, force: boolean,
  local = false): void {
  const key = [def, force, local, B && ty_key(B)].join(" ");
  if (FL.heat.has(key)) {
    return;
  }
  FL.heat.add(key);
  const w = ty_wnf(B);
  if (w?.$ === "Lam") {
    return facts_hot(def, w.f(DUMMY), force, local);
  }
  if (w?.$ !== "ADT") {
    if (!force) {
      return;
    }
    const hot = (x: HTerm) => facts_hot(def, x, true, local);
    const m = w?.$ === "App" && term_spine(w);
    const fam = m && done_live(m.tld) && term_strip(Bend.term_unapply(
      m.all.reduce((b, x) => Bend.term_apply(b, x), m.tld.v!))[0]);
    if (m && fam && fam.$ === "Mat") {
      m.all.forEach(hot);
      if (fact_add("fam", (m.t as Of<"Ref">).k)) {
        hot(fam);
      }
      return;
    }
    if (w?.$ === "Mat") {
      return term_kids(w).forEach(hot);
    }
    const dom = w?.$ === "Var" && !local
      && tele_unbind(tld_of(def).T).doms[w.i];
    if (dom && dom[1] === w.k && !dom_live(dom)) {
      fact_add("arg", arg_key(def, w.i));
    } else if (ty_tag(w, "All Var App")) {
      fact_add("open");
    } else if (!ty_tag(w, "Typ Qnt Qua Min Eql Rfl Lit Ctr Efq Ref")) {
      die(`a type the C facts cannot read (${w?.$ ?? "no type"})`);
    }
    return;
  }
  w.x.forEach((x) => facts_hot(def, x, force, local));
  if (!force) {
    return;
  }
  if (!fact_add("type", w.k)) {
    return;
  }
  const tld = tld_of(w.k);
  if (tld?.$ === "ADT") {
    for (const c of tld.c) {
      fact_add("ctr", c.k);
      facts_ctr(def, c, w.x);
    }
  }
}

function facts_ctr(def: Name, c: Bend.Ctr, xs: HTerm[]): void {
  const ds = ctr_tail(c, xs);
  const local = !ds.every(dom_live);
  ds.filter(dom_live).forEach(([, , A]) => facts_hot(def, A, true, local));
}

function file_push(sc: Scope, ...lines: string[]): void {
  for (const l of lines) {
    const m = /^(_\w+) = /.exec(l);
    if (m) {
      (sc.seg.reas ??= new Set()).add(m[1]);
    }
  }
  sc.seg.lines.push(...seg_text(lines, sc.seg.tab));
}

function block(sc: Scope, open: string, go: () => void): void {
  file_push(sc, open);
  sc.seg.tab++;
  go();
  sc.seg.tab--;
  file_push(sc, "}");
}

// Cls
// ===

function cls_fit(words: number): number {
  return words > 1 ? 32 - Math.clz32(words - 1) : 0;
}

// Spare
// =====

function spare_free(sc: Scope, s: Spare): void {
  if (s.cand) {
    s.cand.frees += 1;
  }
  file_push(sc, `${s.taken ? "spare_free" : "heap_free"}(e, ${s.cls}, ${
    s.name});${s.cand ? `/*@sf${s.cand.tok}*/` : ""}`);
}

// A native call is offered a spare the caller holds, of a class the callee
// (or a native it calls) allocates, if the callee does not loop: a call to a
// copy of the callee that takes the spare's cell in place of one alloc, told
// which of its parameter words the cell already holds (for ctr_build's
// keep). A taken spare (a shared or static node's: a cell only when the
// node was the heap's last reference) is passed as taken, the copy
// allocating when it holds no cell. Whether the call takes it is settled when the unit ends: only if
// every path after the call frees the spare unused (those frees go).
function spare_cand(sc: Scope, k: Name, name: string, lend: boolean[],
  ws: string[], mine: boolean[] = []): Cand | null {
  const at = FL.js || loop_of(k).length > 0 ? -1 : sc.spares.findIndex((s) =>
    !s.cand && has(FL.alcs, name + " " + s.cls));
  if (at < 0) {
    FL.js || loop_of(k).length > 0 || sc.spares.forEach((s) =>
      s.cand || FL.unit!.amiss.add(name + " " + s.cls));
    return null;
  }
  const s = sc.spares[at];
  const map = s.ws?.map((w) => w === null || sc.seg.reas?.has(w) ? -1
    : ws.indexOf(w));
  const cand: Cand = { tok: FL.unit!.cands.length, used: false, frees: 0,
    pass: () => [emit_native(sc, k, undefined, lend, false,
      { cls: s.cls, k: s.k, map }, mine), s.name] };
  FL.unit!.cands.push(cand);
  sc.spares[at] = { ...s, cand };
  return cand;
}

// A native allocates what the natives it calls do, whichever is emitted
// first.
function alc_add(fid: string, c: number): void {
  if (!FL.alcs.has(fid + " " + c)) {
    FL.alcs.add(fid + " " + c);
    FL.alcby.get(fid)?.forEach((f) => alc_add(f, c));
  }
}

function spare_settle(u: Unit): void {
  if (u.cands.length === 0) {
    return;
  }
  const go = u.cands.map((c) => !c.used && c.frees > 0 ? c.pass() : null);
  const tok = /(\w+)\/\*@sp(\d+)\*\/|\/\*@s([af])(\d+)\*\//g;
  u.segs.forEach((seg) => {
    seg.lines = seg.lines.flatMap((l) => {
      if (!l.includes("/*@s")) {
        return [l];
      }
      let drop = false;
      const x = l.replace(tok, (_, f, p, c, q) => {
        const g = go[Number(p ?? q)];
        if (p !== undefined) {
          return g ? g[0] : f;
        }
        drop ||= c === "f" && !!g;
        return c === "a" && g ? ", " + g[1] : "";
      });
      return drop ? [] : [x];
    });
  });
}

function spare_flush(sc: Scope): void {
  sc.spares.splice(0).reverse().forEach((s) => spare_free(sc, s));
}

// Seg
// ===

function seg_new(name: string, ret: Lay, vals: Val[],
  frame: Seg["frame"] = null): Seg {
  return { fid: name && seg_fid(name), def: name, ret, lines: [],
    params: vals.flatMap((v) => v.ws), ks: vals.flatMap((v) => v.lay.ks),
    own: vals.flatMap((v) => v.rs.map((r) => r === null)),
    frame, refs: new Set(), tab: 0, spin: false, fork: false, native: false,
    als: new Map(), st: [], pre: [] };
}

function seg_fid(k: Name): string {
  return name_id("FID_", k);
}

function seg_take(seg: Seg): string[] {
  const { pop, at } = seg.frame ?? { pop: 0, at: [] };
  return [...pop > 0 ? [`WL_POPN(${pop});`] : [], ...seg.params.map((p, i) =>
    `${lay_c(seg.ks[i])} ${p} = ${i < at.length ? `STK(${at[i]})`
      : `r${i - at.length}`};`)];
}

function seg_text(lines: string[], tab: number): string[] {
  return lines.map((l) => "  ".repeat(tab) + l);
}

// Whether the lines that ran to reach here only tested and named words (the
// arms left behind are skipped): the segment may then start over.
function seg_pure(seg: Seg): boolean {
  let lv = seg.tab;
  let skip = false;
  for (const l of seg.lines.toReversed()) {
    const t = l.trimStart();
    const d = (l.length - t.length) / 2;
    if (d > lv && skip) {
      continue;
    }
    if (d > lv || !PURE.test(t)) {
      return false;
    }
    skip = d < lv ? t[0] === "}" : skip && t[0] === "}";
    lv = d;
  }
  return true;
}

function seg_ref(sc: Scope, fid: string): string {
  sc.seg.refs.add(fid);
  return fid;
}

function seg_clo(sc: Scope, fid: string, words: string[]): string {
  FL.unit!.clos.add(fid);
  return `term_clo(${seg_ref(sc, fid)}, ${words.length === 0 ? 0 : node_fill(
    sc, "nd", `heap_alloc(e, ${cls_fit(words.length)})`, words)})`;
}

function seg_name(stem: string): string {
  return FL.unit!.name + "$" + stem + FL.unit!.n++;
}

function seg_open(sc: Scope, name: string, ret: Lay, frame: Seg["frame"],
  live: [Of<"Var">, Bind][], res: Val, rest: HTerm[]): Scope {
  const vals = live.map(([, b]) => val_new(b.val.ws.map((w) =>
    name_local(sc, FL.locals.get(w)!)), b.val.lay, b.val.rs));
  live.forEach(([, b], i) => b.val.ws.forEach((w, j) =>
    FL.unit!.arrs.has(w) && arr_mark(vals[i].ws[j], FL.unit!.arrs.get(w)!)));
  const seg = seg_new(name, ret, [...vals, res], frame);
  FL.unit!.segs.push(seg);
  sc = { ...sc, seg, spares: [], uses: new Map() };
  // a node's owner after the variables that read off it (bind_set)
  [...live.keys()].sort((i, j) => Number(live[i][1].val.lay.free !== undefined)
    - Number(live[j][1].val.lay.free !== undefined)).forEach((i) =>
    bind_uses(sc, live[i][0], vals[i], rest, live[i][1].A));
  return sc;
}

// Node
// ====

function node_fill(sc: Scope, k: string, alloc: string,
  exprs: string[], keep: boolean[] = []): string {
  const nd = name_local(sc, k);
  arr_event(sc, exprs);
  file_push(sc, `u64 ${nd} = ${alloc};`, ...exprs.flatMap((w, j) => w
    && !keep[j] ? [`e.mem[${nd} + ${j}] = ${w};`] : []));
  return nd;
}

function popcount(m: number): number {
  return m ? (m & 1) + popcount(m >>> 1) : 0;
}

// the words of k's node a seal walk reads (all, past 32)
function node_bm(k: Name): number {
  const ks = lay_node(k).ks, pk = node_pack(k);
  return ks.flatMap((x, j) => x === "box" ? [pk ? pk.at[j][0] : j] : [])
    .reduce((m, j) => j > 31 ? ~0 : m | 1 << j, 0) >>> 0;
}

// Field word j of a node of k, from the word at(q) of its slot q: a word
// that shares its slot (node_pack) is shifted out.
function node_word(k: Name, j: number, at: (q: number) => string): string {
  const [q, s, b] = node_pack(k)?.at[j] ?? [j, 0, 64];
  const w = `(u32)(${at(q)} >> ${s})`;
  return b > 32 ? at(q) : b < 32 ? `(${w} & ${2 ** b - 1}u)` : w;
}

function node_fields(sc: Scope, t: string, r: string | null, k: Name,
  tail = false): Val[] {
  const node = lay_node(k);
  const pk = node_pack(k);
  const n = pk?.n ?? node.ks.length;
  if (lay_packed(node)) {
    return val_arm(val_new(node.ks.map(() => `term_loc(${t})`), node));
  }
  if (r === null) {
    node_thaw(k);
  } else if (FL.unit) {
    if (FL.unit.kept || FL.rets.has(unit_def())) {
      node_thaw(k);
    }
    FL.unit.brd.add(k);
  }
  // Only a hot constructor's node can be counted: a static one is read in
  // place, its cell no spare. A String may be packed: its owner takes it, a
  // borrower views it.
  const lp = pk_of(k);
  const hot = r === null && fact("ctr", k);
  const taken = hot || r === null && (!!lp || fact("stat", k));
  const sp = name_local(sc, "sp");
  const fb = hot || lp ? name_local(sc, "fb") : "";
  if (hot || lp) {
    file_push(sc, `Term ${fb}[${n}];`);
  }
  const shape = lp ? `${lp.w}, ${lp.ti}, ${cid_mac(lp.nil)}, ${lp.l}` : "";
  file_push(sc, `u64 ${sp} = ${lp ? r === null
    ? `pk_take(e, ${t}, ${fb}, ${shape})`
    : `(pk_view(e, ${t}, ${fb}, ${shape}), 0)`
    : hot ? pk?.raw ? `ctr_take_r(e, ${t}, ${n}, ${n - pk.raw}, ${fb})`
    : `ctr_take(e, ${t}, ${n}, ${fb})`
    : r === null ? `term_loc(${t})` : `term_peek(e.mem, ${t})`};`);
  const ws = emit_hold(sc, node.ks.map((_, j) => lp ? `${fb}[${j}]`
    : node_word(k, j, (q) => hot ? `${fb}[${q}]` : `e.mem[${sp} + ${q}]`)),
    "f", node.ks);
  const spare: Spare = { cls: cls_fit(n), name: sp, taken,
    ...!taken && { k, ws } };
  if (r === null && tail) {
    sc.spares.push(spare);
  } else if (r === null) {
    spare_free(sc, spare);
  }
  return val_arm(val_new(ws, node, node.ks.map(() => r)));
}

// Val
// ===

// A box rooted in a borrowed parameter (rs) is not owned; a non-box word has
// no root. val_own is the gate: at an owned position a rooted word owns its
// root; lent at `at`, a rooted word passes its lend on and an unheld owned
// box owns `at`.

function val_new(ws: string[], lay: Lay, rs: (string | null)[] = [],
  stat = false): Val {
  return { ws, lay, stat,
    rs: ws.map((_, j) => lay.ks[j] === "box" && rs[j] || null) };
}

function val_arm(v: Val, k = Object.keys(v.lay.arms!)[0]): Val[] {
  let at = Number(Object.keys(v.lay.arms!).length > 1);
  return v.lay.arms![k].map((lay) => val_new(v.ws.slice(at,
    at + lay.ks.length), lay, v.rs.slice(at, at += lay.ks.length)));
}

function val_hold(sc: Scope, v: Val, k: string): Val {
  return nv_keep(val_new(v.ws.map((w, j) => emit_alias(sc, w, k,
    v.lay.ks[j])), v.lay, v.rs), v);
}

// Base's Nat.div or Nat.mod by a variable whose bounds keep it off zero is
// the bare division: no test for the zero divisor.
function nv_div(sc: Scope, m: Spine): Val | null {
  const k = m.t.$ === "Ref" ? m.t.k : "";
  const b = m.args.length === 2 ? term_strip(m.args[1]) : null;
  const lo = b?.$ === "Var" ? sc.uses.get(probe_of(b))?.val.nv?.[0] : undefined;
  if (FL.js || (k !== "Nat.div" && k !== "Nat.mod")
    || !(m.tld as Bend.Def)?.b || lo === undefined || lo < 1) {
    return null;
  }
  const args = emit_each(sc, m.args, [W64, W64]);
  const [p, q] = args.map((v, i) => val_own(val_to(sc, v, W64))[0])
    .map((w, i) => op_bare(m.args[i]) ? w : emit_alias(sc, w, "a"));
  const got = nv_op(k, args.map((v) => v.nv));
  return { ...val_new([`(${p} ${k === "Nat.div" ? "/" : "%"} ${q})`], W64),
    ...got && { nv: got } };
}

// What a call of k on vals answers.
function nv_res(out: Val, k: Name, vals: Val[]): void {
  const got = out.ws.length === 1 && !FL.js
    ? nv_call(k, vals.map((v) => v.nv)) : undefined;
  if (got) {
    out.nv = got;
  }
}

// A native's parameters take every value its def's calls pass.
function nv_params(k: Name, vals: Val[]): void {
  const P = FL.nv?.P.get(k);
  const doms = tele_unbind(tld_of(k).T).doms;
  const at = P?.flatMap((_, j) => j < doms.length && !dom_live(doms[j]) ? []
    : [j]) ?? [];
  vals.forEach((v, i) => {
    const got = P?.[at[i]];
    if (got && v.ws.length === 1 && at.length === vals.length) {
      v.nv = got;
    }
  });
}

// out holds the value v does: so its bounds
function nv_keep(out: Val, v: Val): Val {
  if (v.nv && out.ws.length === 1 && v.ws.length === 1) {
    out.nv = v.nv;
  }
  return out;
}

// A borrowed parameter whose part a tail call hands on to another
// parameter (fact hand): an owned copy of its def would give that part up
// there, as the other def's own.
function val_hand(v: Val, at: string): void {
  v.rs.forEach((r) => r !== null && r !== at && r[0] !== "+"
    && fact_add("hand", r));
}

function val_own(v: Val, at: string | null = null, held = false): string[] {
  return v.ws.map((w, j) => {
    const r = v.rs[j];
    if (r !== null && at !== null) {
      FL.unit!.lends.push([at, r]);
    } else if (r?.[0] === "+") {
      if (FL.unit && v.lay.ks[j] === "box") {
        FL.unit.kept = true;
        FL.unit.brd.forEach(node_thaw);
      }
      return `term_keep(e, ${w}, 1)`;
    } else if (r !== null || (at !== null && !held && v.lay.ks[j] === "box")) {
      fact_add("own", r ?? at!);
    }
    return w;
  });
}

function val_owned(v: Val): string[] {
  return v.ws.filter((_, j) => v.lay.ks[j] === "box" && v.rs[j] === null);
}

function val_sink(sc: Scope, v: Val): void {
  arr_event(sc, v.ws, [], true);
  val_owned(v).forEach((w) => file_push(sc, `term_sink(e, ${w});`));
}

function lay_lazy(v: Val, lay: Lay): boolean {
  return v.lay === BOX && lay.ks.length > 1 && !lay.ks.includes("box");
}

function val_to(sc: Scope, v: Val, lay: Lay): Val {
  return lay_eq(v.lay, lay) ? v : nv_keep(lay === BOX
    ? val_new([val_box(sc, v)], BOX) : v.lay === BOX ? val_unbox(sc, v, lay)
    : val_arms(sc, lay, v.ws[0], (k) => val_arm(v, k)), v);
}

function val_arms(sc: Scope, lay: Lay, sel: string, read: (k: Name) => Val[],
  box = false): Val {
  const arms = Object.keys(lay.arms!);
  const vs = (al: Scope, k: Name) => read(k).map((f, j) =>
    val_to(al, f, lay.arms![k][j]));
  if (arms.length <= 1) {
    const fs = arms.flatMap((k) => vs(sc, k));
    return val_new(fs.flatMap((f) => f.ws), lay, fs.flatMap((f) => f.rs));
  }
  const out = emit_hold(sc, lay.ks.map(() => "0"), "o", lay.ks);
  const t = emit_alias(sc, sel, "t");
  const cs = arms.map((k, i) => box ? `term_aux(${t}) == ${cid_mac(k)}`
    : `${t} == ${i}`);
  const at = sc.seg.lines.length;
  emit_chain(sc, arms.map((k, i) => [cs[i], () => {
    file_push(sc, `${out[0]} = ${i};`);
    vs({ ...sc, spares: [] }, k).flatMap((f) => val_own(f)).forEach((w, n) =>
      file_push(sc, `${out[1 + n]} = ${w};`));
  }]));
  chain_select(sc, at, cs, out);
  return val_new(out, lay);
}

// A chain from at whose arms only put words, each read off a name without a
// load or a call that keeps, is a select per word: clang would sink a load
// before the chain that only an arm reads into that arm, which then cannot
// be a select (a mispredicted branch on an unpredictable tag).
function chain_select(sc: Scope, at: number, cs: string[], out: string[]):
  void {
  if (FL.js) {
    return;
  }
  const ls = sc.seg.lines;
  const tab = "  ".repeat(sc.seg.tab);
  const sets: Map<string, string>[] = [];
  for (const l of ls.slice(at).map((l) => l.slice(tab.length))) {
    const m = /^ {2}(\w+) = ([^=[]*);$/.exec(l);
    if (/^(\} else (if \(.*\) )?|if \(.*\) )\{$/.test(l)) {
      sets.push(new Map());
    } else if (m && out.includes(m[1]) && sets.length > 0
      && [...m[2].matchAll(/(\w+)\s*\(/g)].every((c) =>
        c[1] === "term_aux" || c[1] === "term_loc")) {
      sets.at(-1)!.set(m[1], m[2]);
    } else if (l !== "}") {
      return;
    }
  }
  if (sets.length !== cs.length) {
    return;
  }
  const word = (o: string) => sets.reduceRight((e, s, i) => {
    const w = s.get(o) ?? "0";
    return i === cs.length - 1 || w === e ? w
      : `${cs[i]} ? ${/^\w+$/.test(w) ? w : `(${w})`} : ${e}`;
  }, "0");
  ls.splice(at, ls.length - at, ...out.flatMap((o) => word(o) === "0" ? []
    : [`${tab}${o} = ${word(o)};`]));
}

function val_box(sc: Scope, v: Val): string {
  if (v.lay.arms === null) {
    return val_own(v)[0];
  }
  const arms = Object.keys(v.lay.arms);
  const build = (bl: Scope, k: Name) => ctr_build(bl, k, val_arm(v, k).flatMap(
    (f, j) => val_own(val_to(bl, f, lay_node(k).arms![k][j]))));
  if (arms.length <= 1) {
    return arms.length === 0 ? "0" : build(sc, arms[0]);
  }
  const out = emit_hold(sc, ["0"], "b")[0];
  const tag = emit_alias(sc, v.ws[0], "t");
  emit_chain(sc, arms.map((k, i) => [`${tag} == ${i}`, () =>
    file_push(sc, `${out} = ${build({ ...sc, spares: [] }, k)};`)]));
  return out;
}

function val_unbox(sc: Scope, v: Val, lay: Lay): Val {
  if (lay.arms === null) {
    return val_new(v.ws, lay);
  }
  const t = emit_alias(sc, v.ws[0], "u");
  return val_arms(sc, lay, t, (k) => node_fields(sc, t, v.rs[0], k), true);
}

// Arr
// ===

function arr_cells(sc: Scope, l: string, at: string, el: Lay,
  box: string, H = "e.mem"): Val {
  return val_new(emit_hold(sc, el.ks.map((k, j) => k === "box"
    ? box.replaceAll("$", `${l} + ${at} + ${j}`)
    : `blk_read(${H}, ${lay_arr(el).arr}, ${l}, ${at} + ${j})`), "c",
  el.ks), el);
}

function arr_new(sc: Scope, d: string, v: Val, el: Lay): string {
  const { arr, lgs } = lay_arr(el);
  const ws = val_own(val_to(sc, v, el));
  const fv = name_local(sc, "fv");
  file_push(sc, `Term ${fv}[${ws.length || 1}];`,
    ...ws.map((w, j) => `${fv}[${j}] = ${w};`));
  return `blk_new(e, ${arr}, ${d}, ${lgs}, ${ws.length}, ${fv})`;
}

function arr_q(k: Kind): boolean {
  return k === "box" && fact("type", "Array");
}

// A returned handle tests the words in order, as a state keeps them.
function arr_loc(sc: Scope, a: string): string {
  const p = sc.seg.params.indexOf(a);
  return sc.seg.ks.reduceRight((s, k, i) => sc.seg.native
    && arr_q(k) && (p < 0 || p === i)
    ? `${a} == h${i} ? q${i} : ${s}` : s, `blk_loc(e.mem, ${a})`);
}

function arr_op(sc: Scope, k: string, el: Lay, args: Val[], T: HTerm,
  steal = false, bare = false, via?: number): Val {
  const { arr, lgs } = lay_arr(el);
  if (k === "Array.new") {
    return val_new([arr_new(sc, args[0].ws[0], args[1], el)], BOX);
  }
  const a = emit_alias(sc, val_own(args[0])[0], "a");
  if (a !== args[0].ws[0] && FL.unit!.arrs.has(args[0].ws[0])) {
    arr_mark(a, FL.unit!.arrs.get(args[0].ws[0])!);
  }
  if (k === "Array.size") {
    return val_new([a, `(1ull << (blk_cls(${a}) - ${lgs}))`],
      lay_pack([["Tuple", [BOX, W32]]]));
  }
  const raw = bare || k === "Array.get_unchecked";
  const get = k.startsWith("Array.get");
  // a loop array of words apart from the others (via): through its own base
  const H = via === undefined ? "e.mem" : "B" + via;
  const [l, at] = emit_hold(sc, [via === undefined ? arr_loc(sc, a) : "0",
    raw ? `((u32)${args[1].ws[0]} << ${lgs})`
      : `blk_at(${a}, ${args[1].ws[0]}, ${lgs})`], "at");
  const key = sc.def + "@" + FL.unit!.n++;
  const lend = get && !fact("type", "Array") && !fact("own", key);
  const got = arr_cells(sc, l, at, el, get && !lend
    ? `blk_keep(e, $, blk_shr(${a}))` : "e.mem[$]", H);
  const old = lend ? val_new(got.ws, el, el.ks.map(() => key)) : got;
  if (lend) {
    FL.unit!.lent.add(key);
    FL.slots.add(key);
    arr_mark(a, [key]);
    FL.unit!.places.set(key, [a, args[1].ws[0], ...got.ws]);
  } else if (get && el.ks.includes("box")) {
    facts_hot(sc.def, T, true);
    arr_mark(a, ["*"]);
  }
  if (!get) {
    arr_event(sc, [a]);
    // a shared array's cells stay sealed (rfc_wrap)
    val_own(val_to(sc, args[2], el)).forEach((w, j) => file_push(sc,
      `blk_write(${H}, ${arr}, ${l}, ${at} + ${j}, ${arr_q(el.ks[j])
        ? `blk_shr(${a}) ? rfc_seal(e, ${w}) : ${w}` : w});`));
    if (k !== "Array.swap") {
      if (!steal) {
        val_sink(sc, old);
      }
      return val_new([a], BOX);
    }
  }
  return val_new([a, ...old.ws], lay_pack([["Tuple", [BOX, el]]]),
    [null, ...old.rs]);
}

function arr_leaf(sc: Scope, s: string, el: Lay): Val {
  const got = arr_cells(sc, arr_loc(sc, s), "0", el,
    `blk_shr(${s}) ? blk_keep(e, $, 1) : e.mem[$]`);
  file_push(sc, `blk_free(e, ${s});`);
  return got;
}

// Bind
// ====

// A binding counts its uses: the last takes the value, others share it; a
// frame slot of a shared word takes the wrapped one. A lazy record stays
// boxed: a read that needs its words peeks them, as a borrowed root would.

function bind_pop(sc: Scope, x: HTerm, at: Lay | null): Val {
  const p = probe_of(x);
  const b = sc.uses.get(p)!;
  if (b.val.lay.grp) {
    // read before the binding goes: its node may go with it
    const v = val_hold(sc, grp_read(sc, b.val), p.k);
    v.ws.forEach((w) => FL.grpw.add(w));
    bind_set(sc, p, b, b.n - 1);
    return v;
  }
  if (b.n <= 1) {
    sc.uses.delete(p);
    return b.val;
  }
  bind_set(sc, p, b, b.n - 1);
  const lay = lay_at(b.A, b.val);
  if (at !== BOX && lay_lazy(b.val, lay)) {
    return nv_keep(val_unbox(sc, { ...b.val, rs: [p.k] }, lay), b.val);
  }
  bind_keep(sc, b, "term_keep(e, $, 1)");
  return b.val;
}

function bind_keep(sc: Scope, b: Bind, op: string): void {
  const fr = sc.seg.frame;
  const owned = val_owned(b.val);
  file_push(sc, ...owned.map((w) => {
    const s = fr?.pop === 0 ? fr.at[sc.seg.params.indexOf(w)] : undefined;
    const to = s === undefined ? "" : `STK(${s}) = `;
    return `${to}${w} = ${op.replace("$", w)};`;
  }));
  if (owned.length > 0) {
    facts_hot(sc.def, b.A, true);
  }
}

function bind_uses(sc: Scope, p: Of<"Var">, v: Val, rest: HTerm[],
  A: HTerm): void {
  const n = rest_use(rest, p);
  facts_hot(sc.def, A, fact("open"));
  bind_set(sc, p, { val: v, n, A }, n);
}

function bind_set(sc: Scope, p: Of<"Var">, b: Bind, n: number): void {
  const grp = b.val.lay.grp?.ptr;
  if (p.k === GRP_PTR) {
    // the node's word, borrowed, lives on with the copy's body
    sc.uses.set(p, { ...b, n: 1 });
  } else if (n > 0) {
    sc.uses.set(p, { ...b, n });
  } else if (b.val.lay.free !== undefined) {
    // a node's owner lives while a variable reads off the node (a join run
    // in sequence is handed 0 for a node only its tasks built)
    if ([...sc.uses.values()].some((y) => y.val.lay.grp?.ptr === p)) {
      sc.uses.set(p, { ...b, n: 1 });
    } else {
      sc.uses.delete(p);
      file_push(sc, `spare_free(e, ${b.val.lay.free}, ${b.val.ws[0]});`);
    }
  } else if (grp) {
    sc.uses.delete(p);
    const o = sc.uses.get(grp);
    o && o.val.lay.free !== undefined && bind_set(sc, grp, o, 0);
  } else {
    sc.uses.delete(p);
    val_sink(sc, b.val);
  }
}

function bind_dead(sc: Scope, rest: HTerm[], ps = [...sc.uses.keys()]): void {
  for (const p of ps) {
    const b = sc.uses.get(p);
    if (b) {
      bind_set(sc, p, b, Math.min(b.n, rest_use(rest, p)));
    }
  }
}

// Die
// ===

function die(m: string): never {
  throw new Error(m);
}

// Memo
// ====

function memo<K, V>(m: { get(k: K): V | undefined; set(k: K, v: V): void },
  k: K, f: (k: K) => V): V {
  let v = m.get(k);
  if (v === undefined) {
    m.set(k, v = f(k));
  }
  return v;
}

// Unit
// ====

function unit_new(name: string, emit: () => void): Unit {
  // unit_emit fills the rest
  const u = { name, emit } as Unit;
  FL.units.set(name, u);
  return u;
}

// A def is a unit once something names it: a root, a call, a foreign def's
// closure. c_units starts from the defs main's calls reach as written; a
// call the emitter makes to any other def (a copy it turns to) adds its unit.
function unit_need(k: Name): void {
  const tld = tld_of(k);
  if (FL.srcs.has(k) && fun_runs(tld) && !FL.units.has(k)) {
    unit_new(k, () => FL.js ? js_def(k, tld) : c_def(k, tld));
  }
}

function unit_emit(u: Unit): void {
  [FL.ground, FL.uses, FL.spines].forEach((m: Map<HTerm, unknown>) =>
    m.size > MEMO_MAX && m.clear());
  FL.folds.clear();
  FL.deeps.clear();
  FL.spent.clear();
  FL.unit = Object.assign(u, { segs: [], n: 0, lent: new Set(), lends: [],
    arrs: new Map(), places: new Map(), clos: new Set(),
    brd: new Set<Name>(), kept: false, cands: [], miss: new Map(),
    amiss: new Set() });
  u.emit();
  spare_settle(u);
  FL.unit = null;
}

// Show
// ====

function main_pure(book: Bend.Book, whole = false): Bend.Book {
  const main = book.tlds.main;
  FL = file_new(book, whole);
  file_owned();
  if (!book.tlds.IO) {
    die("a build needs import Base");
  }
  if (!fun_runs(main)) {
    die("no main to run");
  }
  if (io_type(book) !== null) {
    return book;
  }
  const ks = Object.keys({ ...book.tlds, ...book.ctrs });
  const fresh = (p: string): string =>
    ks.some((k) => k.includes(p)) ? fresh(p + "_") : p;
  const pre = fresh("main.show"), al = fresh("_ns");
  const MARK = 1 << 30;
  // the source names an imported type or constructor through an alias
  const file = { str: "", ns: "", al: Object.fromEntries([
    ...new Set(ks.map((k) => k.split(":").slice(0, -1)[0]))].map((ns, i) =>
      [al + i, ns])) };
  const fields = new Map<number, Dom>();
  const defs = new Map<string, [Name, HTerm]>();
  const src: string[] = [];
  const free = (t: HTerm, ms = new Set<number>()) => {
    JSON.stringify(Bend.term_lower(t), (k, v) => k === "s" ? undefined
      : v?.$ === "Var" && v.i >= MARK && !ms.has(v.i) ? (ms.add(v.i),
        free(fields.get(v.i)![2], ms), v) : v);
    return [...ms].sort((a, b) => a - b);
  };
  const v = (m: number) => "v" + (m - MARK);
  const sub = (t: HTerm, env: Bend.List<HTerm>) =>
    Bend.term_higher(Bend.term_lower(t), env);
  const words: Record<Name, string> = Object.setPrototypeOf({
    U32: "U32.show($)", F32: "F32.show.dot(F32.show($))",
    Nat: 'Nat.show($) ++ "n"', Char: `"'" ++ Char.quote(39, $) ++ "'"`,
    String: "String.quote($)" }, null);
  // C prints the value as it walks it; JS builds the text, then prints it
  const io = ty_all(book.tlds["IO.print"].T);
  const ret = whole ? io.A : io.B(DUMMY);
  const seq = (ps: (string | [string, boolean] | null)[]): string => {
    const xs: [string, boolean][] = [];
    for (const p of ps.filter((p) => p !== null)) {
      const [s, io] = typeof p === "string" ? [JSON.stringify(p), false] : p;
      const l = xs.at(-1);
      if (l && !l[1] && !io) {
        l[0] += " ++ " + s;
      } else {
        xs.push([s, io]);
      }
    }
    const ys = xs.map(([s, io]) => io || whole ? s : `IO.write(${s})`);
    return ys.length < 2 ? ys[0] ?? seq([""]) : "do IO<Unit>:" + ys.map(
      (x, i) => "\n        " + (ys[i + 1] ? "Unit <- " : "") + x).join("");
  };
  const piece = (cs: number[], t: HTerm, o: string, xs: string[]):
    [string, boolean] => {
    const u = ty_wnf(t)!;
    const w = u.$ === "Eql" ? '"{==}"' : words[ty_adt(u)?.k!];
    return w ? [w.replaceAll("$", xs.at(-1)!), false]
      : [`${show(cs, t, o)}(${xs.join(", ")})`, !whole];
  };
  const show = (ms: number[], t: HTerm, o: string) => {
    const T = ms.reduceRight((B: (env: Bend.List<HTerm>) => HTerm, m) =>
      (env) => Bend.All(Bend.None(), fields.get(m)![1], 0,
        sub(fields.get(m)![2], env), (y) => B(Bend.list_set(env, m, y))),
    (env) => Bend.All(Bend.Lone(), "x", 0, sub(t, env), () => ret))(null);
    const key = ty_key(T) + o;
    if (defs.has(key)) {
      return defs.get(key)![0];
    }
    const name = pre + defs.size;
    defs.set(key, [name, T]);
    const adt = ty_adt(t);
    const tld = adt && book.tlds[adt.k];
    const E = adt?.k === "Array" ? adt.x[0] : null;
    const arms = tld?.$ === "ADT" && adt?.k !== "IO.OP" && !E
      ? tld.c.map((c) => {
        const fs: number[] = [];
        let tel = tele_fill(c.T, adt!.x);
        for (let a = Bend.tele_open(book, tel); a;
          a = Bend.tele_open(book, tel)) {
          const m = MARK + fields.size;
          fs.push(m);
          fields.set(m, [a.q, a.k, a.A]);
          tel = a.B(Bend.Var(a.k, m));
        }
        const b = c.k === "Tuple" ? "(" : c.k === "Con" || c.k === "Nil"
          ? "[" : "{";
        return `    case ${Bend.name_show(file, c.k)}{${fs.slice(-c.n).map(
          v).join(", ")}}:\n      ` + seq([b === "{" ? Bend.name_key(c.k) + "{"
          : o === b ? null : b, ...fs.slice(-c.n).flatMap((m, j) => {
          const d = fields.get(m)!;
          const cs = free(d[2]);
          return [(b === "[" ? j === 0 && o === b : j > 0) ? ", " : null,
            dom_live(d) ? piece(cs, d[2], j === 1 && b !== "{" ? b : "",
              [...cs, m].map(v)) : refuse()];
        }), b === "{" || o !== b ? "}])"["{[(".indexOf(b)] : null]);
      }) : null;
    // an Array of Data is read in place by index; another becomes a List
    const e = E && Bend.term_show(Bend.term_lower(E), -1, [], file);
    let data = E !== null;
    try {
      data &&= !!Bend.term_check_kind(book, { t: E!, n: 0, def: name,
        qs: [] }, E!, Bend.Many(), "", Bend.ctx_nil(), 0);
    } catch (x) {
      if ((x as Bend.Err)?.$ !== "Err") throw x;
      data = false;
    }
    if (data) {
      src.push(`def ${name}e(s: String, y: ${e}) -> ${whole ? "String"
        : "IO(Unit)"}:\n  ` + seq([["s", false], piece([], E!, "", ["y"])]));
    }
    src.push(`def ${name}(${ms.map((m) => `-${v(m)}: Unit, `).join("")
      }x: Unit) -> IO(Unit):\n  ` + (data ? `Array.${whole ? "show" : "write"
      }(~${e}, ~${name}e, x)` : E ? `${show([],
      ty_all(ty_all(book.tlds["Array.to_list"].T).B(E)).B(DUMMY), "")
      }(Array.to_list(~${e}, x))` : arms ? "match x:\n" + arms.join("\n")
      : refuse()));
    return name;
  };
  const refuse = () => die("main's type " + Bend.term_show(
    Bend.term_lower(main.T)) + " cannot be printed (a function, a Type, an"
    + " erased or dependent field)");
  const top = seq([piece([], main.T, "", [pre + "main()"]), "\n"]);
  const b: Bend.Book = { ...book, order: book.order.map((k) =>
    k === "main" ? pre + "main" : k),
  tlds: Object.assign(Object.create(null), book.tlds, { [pre + "main"]: main }),
  ctrs: Object.assign(Object.create(null), book.ctrs),
  tmps: Object.assign(Object.create(null), ...Object.entries(book.tmps).map(
    ([k, m]) => ({ [k]: new Map(m) }))) };
  delete b.tlds.main;
  const done = b.order.length;
  Bend.parse_book(b, "", [...src, "def main() -> IO(Unit):\n  "
    + (whole ? `IO.write(${top})` : top)].join("\n\n"), "", file.al);
  for (const [name, T] of defs.values()) {
    (b.tlds[name] as Bend.Def).T = T;
  }
  Bend.book_valid(b, done);
  return b;
}

// Unbuilt
// =======

// A constructor that no def main reaches builds (in Bend or in a foreign
// def's C) is never a value, so a datatype that enters itself only through
// such constructors (Box{v: T} beside a BoxRec{b: Box<T>} nothing builds)
// is a plain record, laid out flat. Each such type loses them, and each
// reached def that matches one is written again without its arm and
// elaborated by bend.ts' def_check against the type; if one is refused, the
// type stays. The runtime's types (OWNED), a type a foreign def's or main's
// type names, and one with a dropped constructor a def's type names, stay.
// C only.

// The defs the roots reach by the names their checked terms call, the
// constructors those terms build, and their calls of generic defs
// (inst_lead), each with the def it is in. One walk a book: the passes ask
// in turn.
type Reach = { ks: Name[]; built: Set<Name>; gens: [Name, any][] };

const REACH = new WeakMap<Bend.Book, Map<string, Reach>>();

function book_reach(roots: Name[]): Reach {
  return memo(memo(REACH, FL.book, () => new Map()), roots.join(), () => {
    const seen = new Set<Name>();
    const built = new Set<Name>();
    const gens: [Name, any][] = [];
    let at = "";
    const leads = new Map<Name, number>();
    const todo = [...roots];
    const scan = (x: any): void => {
      if (x === null || typeof x !== "object") {
        return;
      }
      if (Array.isArray(x)) {
        return x.forEach(scan);
      }
      if (x.$ === "Ref") {
        seen.has(x.k) || todo.push(x.k);
      } else if (x.$ === "Ctr") {
        built.add(x.k);
      } else if (x.$ === "App") {
        let h = x;
        for (; h.$ === "App" || h.$ === "Ann"; h = h.$ === "App" ? h.f : h.x);
        h.$ === "Ref" && memo(leads, h.k, () => inst_lead(h.k)) > 0
          && gens.push([at, x]);
      }
      // a variable's v is its type; a let's v are its values
      for (const k in x) {
        if (k !== "s" && k !== "T" && k !== "c"
          && (k !== "v" || x.$ === "Let")) {
          scan(x[k]);
        }
      }
    };
    while (todo.length > 0) {
      const k = todo.pop()!;
      if (!seen.has(k)) {
        seen.add(k);
        const tld = FL.book.tlds[at = k];
        scan(tld?.$ === "Def" ? tld.e : null);
      }
    }
    return { ks: [...seen], built, gens };
  });
}

// Adds the constructors a foreign def's C builds, or answers false: no C.
function unbuilt_ids(tld: Bend.TLD | undefined, built: Set<Name>): boolean {
  if (def_foreign(tld)) {
    const path = tld.i.find((x) => x.endsWith(".c"));
    if (path === undefined) {
      return false;
    }
    c_ids(fs.readFileSync(fs.realpathSync(path), "utf8"), tld.m ?? "",
      (p, q) => p === "CID" && built.add(q));
  }
  return true;
}

function unbuilt_book(): void {
  // most programs build all or none of each such type: they stop here
  const { ks, built: made } = book_reach(["main", ...RUNTIME_ADTS]);
  const has = new Set(made);
  if (!ks.every((k) => unbuilt_ids(tld_of(k), has))) {
    return;
  }
  let some = false;
  for (const T in FL.book.tlds) {
    const adt = FL.book.tlds[T];
    some ||= adt.$ === "ADT" && !adt.b && !OWNED.includes(T)
      && adt.c.some((c) => has.has(c.k)) && !adt.c.every((c) => has.has(c.k))
      && adt_self(T);
  }
  if (!some) {
    return;
  }
  const reach = new Set<Name>();
  const built = new Set<Name>();
  const todo: Name[] = ["main"];
  const scan = (x: unknown, seen: Set<unknown>): void => {
    if (x === null || typeof x !== "object" || seen.has(x)) {
      return;
    }
    seen.add(x);
    const t = x as { $?: string; k?: Name };
    if (t.$ === "Ref" && !reach.has(t.k!)) {
      todo.push(t.k!);
    } else if (t.$ === "Ctr") {
      built.add(t.k!);
    }
    for (const k of Object.keys(x)) {
      if (k !== "s") {
        scan((x as Record<string, unknown>)[k], seen);
      }
    }
  };
  while (todo.length > 0) {
    const k = todo.pop()!;
    const tld = tld_of(k);
    if (reach.has(k) || tld?.$ !== "Def") {
      continue;
    }
    reach.add(k);
    scan(Bend.term_lower(tld.T), new Set());
    scan(tld.e ?? null, new Set());
    if (!unbuilt_ids(tld, built)) {
      return;
    }
  }
  for (const T in FL.book.tlds) {
    const adt = FL.book.tlds[T];
    if (adt.$ !== "ADT" || adt.b || OWNED.includes(T)) {
      continue;
    }
    const dead = adt.c.filter((c) => !built.has(c.k)).map((c) => c.k);
    if (dead.length === 0 || dead.length === adt.c.length || !adt_self(T)) {
      continue;
    }
    const defs = cut_defs(T, dead, [...reach]);
    FL.book = defs && cut_book(T, dead, defs, null) || FL.book;
    FL.hold.clear();
  }
}

// Cut
// ===

// Constructors ks of T go from the book: those nothing builds (unbuilt_book),
// or a default that acts as another constructor at zeros (drop_book).

const CUT_KS = new WeakMap<Bend.Def, [Set<Name>, Set<Name>]>();

// The defs among reach that name one, or null if a type does, or if main's
// type or a foreign def's names T (the printer or C would see it).
function cut_defs(T: Name, ks: Name[], reach: Name[]): Name[] | null {
  const out: Name[] = [];
  for (const k of reach) {
    const tld = tld_of(k);
    if (tld?.$ !== "Def") {
      continue;
    }
    const [tT, te] = memo(CUT_KS, tld, () => [lt_ks(Bend.term_lower(tld.T)),
      lt_ks(tld.e ?? null)]);
    if (ks.some((c) => tT.has(c))
      || tT.has(T) && (k === "main" || def_foreign(tld))) {
      return null;
    }
    ks.some((c) => te.has(c)) && out.push(k);
  }
  return out;
}

// The book without them: each def of defs written again without their arms
// (a default built as dr says) and elaborated; null if one is refused, or
// if T holds itself still, where it was cut to be a record.
function cut_book(T: Name, ks: Name[], defs: Name[],
  dr: Drop | null): Bend.Book | null {
  // over the book's own (a book may inherit its defs: lits_book, io_base)
  const old = FL.book;
  const adt = old.tlds[T] as Bend.ADT;
  const book = { ...old, ctrs: Object.create(null),
    tlds: Object.create(old.tlds) };
  for (const k in old.ctrs) {
    if (!ks.includes(k)) {
      book.ctrs[k] = old.ctrs[k];
    }
  }
  book.tlds[T] = { ...adt, c: adt.c.filter((c) => !ks.includes(c.k)) };
  FL.book = book;
  FL.hold.clear();
  const ok = !adt_self(T) && defs.every((k) => {
    const tld = old.tlds[k] as Bend.Def;
    return tld.x === 0 && def_again(book, k, { ...tld, v:
      Bend.term_higher(lits_open(lt_unarm(tld.e, ks, dr))) });
  });
  FL.book = old;
  return ok ? book : null;
}

function adt_self(T: Name): boolean {
  return (tld_of(T) as Bend.ADT).c.some((c) =>
    ctr_doms(c).some((F) => ty_holds(F, T)));
}

// def elaborated as k in book, and whether bend.ts took it
function def_again(book: Bend.Book, k: Name, def: Bend.Def): boolean {
  try {
    book.tlds[k] = { ...def, v: null };
    def.e = lits_rows(Bend.def_check(book, k, def));
    book.tlds[k] = def;
    return true;
  } catch {
    delete book.tlds[k];
    return false;
  }
}

// An unannotated lowered term without the arms of the constructors ks, one
// built as dr's P{0, ..}.
function lt_unarm(t: any, ks: Name[], dr: Drop | null): any {
  if (t === null || typeof t !== "object") {
    return t;
  }
  if (Array.isArray(t)) {
    return t.map((x) => lt_unarm(x, ks, dr));
  }
  if (t.$ === "Ann") {
    return lt_unarm(t.x, ks, dr);
  }
  if (dr && t.$ === "Ctr" && t.k === dr.D) {
    return Bend.Ctr(dr.P, dr.zs);
  }
  if (t.$ === "Mat" && ks.includes(t.k)) {
    return lt_unarm(t.m, ks, dr);
  }
  const o: any = {};
  for (const k in t) {
    if (k !== "s" && k !== "c") {
      o[k] = lt_unarm(t[k], ks, dr);
    }
  }
  return o;
}

// Inst
// ====

// A flat generic def called with closed erased leading arguments at which
// its parameters or result take other layouts (a record or a word where the
// generic def takes a box) gets a copy per instance, those arguments
// applied, and the call names the copy; the copy's own calls at the same
// arguments name it, so a loop stays one. The copy's spin takes and returns
// the instance's words (#1588, lost in #1817: bendlang/bend#2375). Past WIDE
// words fun_of boxes the parameters as for any def. Runs before the passes,
// which then run once, over the book with the copies and the calls written
// again: whether a def is flat is asked of a file of its own, which holds
// only the generic defs such calls name and what those reach.

// How many leading arguments of k a copy would fix: its erased ones.
function inst_lead(k: Name): number {
  const tld = tld_of(k);
  if (!done_live(tld) || def_foreign(tld) || tld.x !== 0 || !tld.e
    || tld.b && OPERATIONS[k]) {
    return 0;
  }
  // only among its own params: an eta-short def's type binds more
  const doms = tele_unbind(tld.T).doms.slice(0, tld.n);
  return Math.max(doms.findIndex(dom_live), 0);
}

function inst_book(roots: Name[]): void {
  const copies = new Map<string, Name | null>();
  // over the book's own (a book may inherit its defs: lits_book, io_base)
  const old = FL.book;
  const tlds: Record<Name, Bend.TLD> = Object.create(old.tlds);
  // copies of copies stop at INST_GEN (a call that grows its erased
  // argument, as polymorphic recursion does, would copy without end)
  const gen = new Map<Name, number>();
  let at = 0;
  // a call's head and its arguments, through annotations
  const call = (t: any): [any, any[]] | null => {
    const xs: any[] = [];
    for (; t.$ === "App" || t.$ === "Ann"; t = t.$ === "App" ? t.f : t.x) {
      if (t.$ === "App") {
        xs.unshift(t.x);
      }
    }
    return t.$ === "Ref" ? [t, xs] : null;
  };
  // k's type at the arguments xs, if records go other ways there: a word
  // goes in one register either way
  const gain = (k: Name, xs: Bend.LTerm[]): HTerm | null => {
    const lays = (U: HTerm) => {
      const { doms, ret } = tele_unbind(U);
      return [...doms.filter(dom_live).map(([, , A]) => lay_of(A)),
        lay_of(ret)];
    };
    const G = (tld_of(k) as Bend.Def).T;
    const T = xs.reduce((T: HTerm, x) => ty_all(T).B(Bend.term_higher(
      lt_bare(x))), G);
    const [ls, gs] = [lays(T), lays(G)];
    return ls.length === gs.length && ls.every((l, i) => lay_eq(l, gs[i])
      || l.arms === null && l.ks.length === 1) ? null : T;
  };
  const text = (k: Name, xs: Bend.LTerm[]) =>
    k + "\0" + xs.map((x) => lt_text(lt_bare(x))).join("\0");
  // the generic defs called where records gain, flat or not
  const gens = new Set<Name>();
  const gains = new Map<string, boolean>();
  const leads = new Map<Name, number>();
  const lead = (k: Name) => memo(leads, k, () => inst_lead(k));
  const on = new Set<Name>();
  for (const [d, t] of book_reach(roots).gens) {
    const [h, as] = call(t)!;
    const xs = as.slice(0, lead(h.k));
    if (xs.length === lead(h.k) && xs.every((x) => term_shut(x))
      && memo(gains, text(h.k, xs), () => gain(h.k, xs) !== null)) {
      gens.add(h.k);
      on.add(d);
    }
  }
  if (gens.size === 0) {
    return;
  }
  FL = file_new({ ...old, tlds }, false);
  FLOWED.add(FL);
  DROPPED.add(FL);
  clo_book([...gens]);
  cf_book([...gens]);
  file_book([...gens]);
  // the defs that hold such a call, then the copies
  const todo = [...on].filter((d) => done_live(tlds[d]));
  const copy = (k: Name, xs: Bend.LTerm[]): Name | null => {
    const key = text(k, xs);
    if (!copies.has(key) && at >= INST_GEN) {
      return null;
    }
    return memo(copies, key, () => {
      const T = flat_of(k) ? gain(k, xs) : null;
      if (T === null) {
        return null;
      }
      const tld = tld_of(k) as Bend.Def;
      const as = xs.map((x) => Bend.term_higher(lt_bare(x)));
      let n = copies.size;
      while (tlds[k + "~at" + n]) {
        n++;
      }
      const k2 = k + "~at" + n;
      // the body applied, elaborated again at the instance's type
      const def: Bend.Def = { ...tld, n: tld.n - xs.length, T,
        v: as.reduce((v, a) => Bend.term_apply(v, a),
          Bend.term_higher(lits_open(lt_bare(tld.e)))) };
      if (!def_again(FL.book, k2, def)) {
        return null;
      }
      todo.push(k2);
      gen.set(k2, at + 1);
      return k2;
    });
  };
  const go = (t: any): any => {
    if (t === null || typeof t !== "object") {
      return t;
    }
    if (Array.isArray(t)) {
      const ys = t.map(go);
      return ys.some((y, i) => y !== t[i]) ? ys : t;
    }
    if (t.$ === "App") {
      const c = call(t);
      const m = c ? lead(c[0].k) : 0;
      if (c && m > 0 && c[1].length >= m
        && c[1].slice(0, m).every((x) => term_shut(x))) {
        const k2 = copy(c[0].k, c[1].slice(0, m));
        if (k2 !== null) {
          return c[1].slice(m).reduce((f, x) => ({ $: "App", f, x: go(x) }),
            { ...c[0], k: k2 });
        }
      }
    }
    // a variable's v is its type or value, an annotation's T a type
    let o: any = null;
    for (const k in t) {
      const v = k === "s" || k === "c" || (k === "T" && t.$ === "Ann")
        || (k === "v" && t.$ === "Var") ? t[k] : go(t[k]);
      if (v !== t[k]) {
        o ??= { ...t };
        o[k] = v;
      }
    }
    return o ?? t;
  };
  for (let d = todo.pop(); d !== undefined; d = todo.pop()) {
    const tld = tlds[d] as Bend.Def;
    at = gen.get(d) ?? 0;
    const e = go(tld.e);
    if (e !== tld.e) {
      tlds[d] = { ...tld, e };
    }
  }
  FL = file_new([...copies.values()].some((k) => k !== null) ? FL.book : old,
    false);
}

// Whether a lowered term names no variable (a closed type argument): a
// solved hole's variable is its value.
function term_shut(t: unknown, seen = new Set<unknown>()): boolean {
  if (t === null || typeof t !== "object" || seen.has(t)) {
    return true;
  }
  seen.add(t);
  const x = t as { $?: string; i?: number; v?: unknown };
  return x.$ === "Var" ? x.i! < 0 && x.v !== undefined && term_shut(x.v, seen)
    : Object.entries(t).every(([k, v]) => k === "s" || term_shut(v, seen));
}

// A lowered term without annotations, solved holes read as their values
// (a value's free variables are levels of the term's own scope).
function lt_bare(t: any): any {
  if (t === null || typeof t !== "object") {
    return t;
  }
  if (Array.isArray(t)) {
    return t.map(lt_bare);
  }
  if (t.$ === "Ann") {
    return lt_bare(t.x);
  }
  if (t.$ === "Var" && t.i < 0 && t.v !== undefined) {
    return lt_bare(Bend.term_lower(t.v));
  }
  const o: any = {};
  for (const k in t) {
    if (k !== "s" && k !== "c") {
      o[k] = lt_bare(t[k]);
    }
  }
  return o;
}

// The names a lowered term's text (lt_text) spells as a "k": every string
// field k, at any depth, past the spans. A node met again adds nothing.
function lt_ks(t: unknown): Set<Name> {
  const ks = new Set<Name>();
  const seen = new Set<object>();
  const go = (x: any): void => {
    if (x === null || typeof x !== "object" || seen.has(x)) {
      return;
    }
    seen.add(x);
    if (Array.isArray(x)) {
      x.forEach(go);
      return;
    }
    for (const j of Object.keys(x)) {
      if (j === "k" && typeof x[j] === "string") {
        ks.add(x[j]);
      } else if (j !== "s") {
        go(x[j]);
      }
    }
  };
  go(t);
  return ks;
}

function lt_text(t: unknown): string {
  return JSON.stringify(t, (k, v) => k === "s" ? undefined : v);
}

// ANF
// ===

// A statement in normal form is a fork, a cut, a let of a value, or a tail.
// A live over-application cuts its call prefix. A call among arguments is
// cut, a flat one too: it runs before the constructors around it, so what
// it reads is still theirs (lent, not kept for it). In a fork a flat call
// stays in its branch (cut, its result would wait for every call forked), and
// in a partial application it runs when that is applied, if it ever is.

function anf(t: HTerm, ty: HTerm | null = null): HTerm {
  const binds: [Of<"Var">, HTerm][] = [];
  let stay = false;
  const cut = (r: HTerm, T: HTerm | null) => {
    if (term_spine(r).k === null || stay && flat_call(r) || proj_q(r)) {
      return r;
    }
    const p = probe("h");
    binds.push([p, Bend.Ann(r, T!)]);
    return Bend.Ann(p, T!);
  };
  const ann = (a: Of<"Ann">, x: HTerm) => x === a.x ? a : Bend.Ann(x, a.T, a.s);
  const go = (u: HTerm, top: boolean, T: HTerm | null): HTerm => {
    const s = term_force(u);
    if (term_const(s)) {
      return s;
    }
    switch (s.$) {
      case "Ann": {
        return ann(s, go(s.x, top, s.T));
      }
      case "Rwt": {
        return go(s.f, top, T);
      }
      case "Ctr": {
        const on = ctr_flds(s);
        const xs = s.x.map((x) => on.includes(x) ? go(x, false, null) : x);
        return xs.every((x, j) => x === s.x[j]) ? s : Bend.Ctr(s.k, xs, s.s);
      }
      case "Ref":
      case "App": {
        const m = term_spine(s);
        const spine = (v: HTerm): HTerm => {
          const f = term_force(v);
          if (f.$ === "Ann") {
            return ann(f, spine(f.x));
          }
          if (f.$ !== "App") {
            return f;
          }
          const on = m.args.includes(f.x);
          const g = on ? cut(spine(f.f), ty_ann(f.f)) : spine(f.f);
          const x = on ? go(f.x, false, null) : f.x;
          return g === f.f && x === f.x ? f : Bend.App(g, x, f.s);
        };
        const was = stay;
        stay ||= call_eta(s) !== null;
        const r = spine(s);
        stay = was;
        return top ? r : cut(r, T);
      }
      case "Let": {
        const o = term_open(s);
        const on = let_live(s);
        for (const [j, v] of s.v.entries()) {
          if (on[j]) {
            binds.push([o.ps[j], go(v, true, null)]);
          }
        }
        return go(o.b, top, T);
      }
      case "Lam": {
        const all = T && Bend.tele_open(FL.book, T);
        if (all?.q.$ !== "None") {
          return s;
        }
        const B = all.B(DUMMY);
        return Bend.Ann(go(s.f(DUMMY), top, B), B);
      }
      default: {
        return s;
      }
    }
  };
  const wrap = (b: HTerm) =>
    binds.reduceRight((b2, [p, v]) => let_open([p], [v], b2), b);
  const x = term_force(t);
  if (x.$ !== "Let") {
    const b = go(x, true, ty);
    return wrap(binds.length === 0 || ty === null ? b : Bend.Ann(b, ty));
  }
  const o = term_open(x);
  const on = let_live(x);
  const ps = o.ps.filter((_, j) => on[j]);
  const vs = x.v.filter((_, j) => on[j]);
  if (ps.length === 0) {
    return o.b;
  }
  if (ps.length >= 2 && vs.some((v) => term_spine(v).k === null)) {
    return anf(ps.reduceRight((b, p, j) => let_open([p], [vs[j]], b), o.b));
  }
  stay = ps.length >= 2;
  const ws = vs.map((v) => go(v, true, null));
  return wrap(on.every(Boolean) && ws.every((w, j) => w === x.v[j]) ? x
    : let_open(ps, ws, o.b));
}

// A let of U32 operations (total) moves below the next call that pushes a
// frame and does not read it, when what it reads is read after the call: the
// frame keeps the operands, not the result.
function let_sink(x: Of<"Let">, ty: HTerm | null): HTerm | null {
  const o = term_open(x);
  const vs: Of<"Var">[] = [];
  const pure = (t: HTerm): boolean => {
    const s = term_strip(t);
    const m = term_spine(s);
    return s.$ === "Var" ? !!vs.push(s) : term_const(s)
      || m.t.$ === "Ref" && m.t.k.startsWith("U32.") && !!intr_of(m.t.k)
      && call_eta(s) === null && m.args.every(pure);
  };
  if (o.ps.length !== 1 || !pure(x.v[0])) {
    return null;
  }
  const b = term_strip(o.b);
  const sb = b.$ === "Let" ? let_sink(b, ty) : null;
  const n = sb ?? (b.$ === "Let" ? b : anf(o.b, ty));
  const m = n.$ === "Let" && term_open(n);
  const at = (t: HTerm) => ty === null ? t : Bend.Ann(t, ty);
  return m && n.k.length === 1 && term_spine(n.v[0]).k !== null
    && !flat_call(n.v[0]) && rest_use([n.v[0]], o.ps[0]) === 0
    && vs.every((p) => rest_use([m.b], p) > 0)
    ? let_open(m.ps, n.v, at(let_open(o.ps, x.v, m.b)))
    : sb && let_open(o.ps, x.v, at(sb));
}

// Emit
// ====

// A call emits its nested arguments, pops the owned ones, then reads the
// borrowed ones (a read asks a lend). A closure moves its captures into a
// node. A jump's returns agree or are one word, else it is a cut. A fork
// runs a join task and a task per call; in sequence one frame serves each
// step. A self-jump reads its parameters back, typed in the device's loop.
// A foreign def short of its continuation is an IO action. A C table's F32
// row is its bits (no JS number has a NaN payload).

function emit_hold(sc: Scope, exprs: string[], k: string,
  ks?: Kind[]): string[] {
  return exprs.map((ex, i) => {
    const al = name_local(sc, k);
    file_push(sc, `${FL.js ? "const" : lay_c(ks?.[i] ?? "w64")} ${al} = ${ex};`);
    sc.seg.als.set(al, ex);
    FL.ix && sc.seg.native && ix_note(sc, al, ix_word(sc, ex));
    return al;
  });
}

function emit_alias(sc: Scope, e: string, k: string, kd?: Kind): string {
  return has(FL.locals, e) ? e : emit_hold(sc, [e], k, kd && [kd])[0];
}

function emit_task(sc: Scope, fid: string, rem: number,
  words: string[]): string {
  return node_fill(sc, "t", `task_send(e, ${seg_ref(sc, fid)}, sp, ${rem})`,
    words);
}

function emit_jump(sc: Scope, args: string[], k: Name, bang = false,
  base: string[] = []): void {
  const fid = seg_fid(k);
  unit_need(k);
  if (!k.includes("$") && k !== unit_def()) {
    FL.probe ? memo(FL.cand, unit_def(), () => new Set<string>()).add("call")
      : FL.rets.has(k) && fact_add("rown", k);
  }
  sc.seg.fork ||= bang;
  const send = (on: string, ws: string[]) => block(sc, `if (${on}) {`, () =>
    file_push(sc, `return term_tsk(${fid}, ${emit_task(sc, fid, 0, ws)});`));
  bang && send("!seq", args);
  file_push(sc, ...args.map((a, i) => `r${i} = ${a};`), ...base);
  if (sc.seg.def !== k) {
    // below base, whose arms answer or push the frame a hand-off takes along
    bang || send(`!DEVICE && !WL_SEQ(${sc.seg.fid}) && fid_nofk(${fid})`,
      args.map((_, i) => `r${i}`));
    return file_push(sc, `WL_JMP(${seg_ref(sc, fid)});`);
  }
  sc.seg.spin = true;
  sc.seg.params.forEach((p, i) => sc.seg.st[i] |= args[i] === p ? 1
    : sc.seg.als.get(args[i]) === `(${p} - 1)` ? 2 : 4);
  file_push(sc, ...sc.seg.params.map((p, i) => `${p} = r${i};`),
    `WL_AGAIN(${sc.seg.fid});`);
}

// A def that is a projection, of a variable or of another: read in place
// (view), it is not worth a name.
function proj_q(t: HTerm): boolean {
  const m = term_spine(t);
  if (!flat_call(t) || m.xs.length !== 1 || m.tld?.$ !== "Def" || !m.tld.e) {
    return false;
  }
  let b = Bend.term_strip(m.tld.e);
  while (b.$ === "Lam" || b.$ === "Mat"
    && Bend.term_strip(b.m).$ === "Efq") {
    b = Bend.term_strip(b.$ === "Lam" ? b.f : b.h);
  }
  const x = term_strip(m.xs[0]);
  return b.$ === "Var" && (x.$ === "Var" || proj_q(x));
}

// What a getter, or a getter of a getter, reads: its root variable, and the
// place in it. A call that borrows is lent the place, with no copy of the
// records between. Only binders and matches of one arm are followed, never a
// computation or a branch.
function view(sc: Scope, x: HTerm): [Of<"Var">, Val] | null {
  if (x.$ === "Var") {
    const p = probe_of(x), v = sc.uses.get(p)?.val;
    return v && !v.lay.grp ? [p, v] : null;
  }
  const m = term_spine(x);
  if (!flat_call(x) || m.xs.length !== 1 || m.tld?.$ !== "Def"
    || !m.tld.e) {
    return null;
  }
  const src = view(sc, term_strip(m.xs[0]));
  if (!src) {
    return null;
  }
  const args = m.live.map((on) => on ? src[1] : undefined).reverse();
  const env: (Val | undefined)[] = [];
  let t = Bend.term_strip(m.tld.e);
  while (args.length > 0) {
    const v = args.pop();
    if (t.$ === "Lam") {
      env[t.i] = v;
      t = Bend.term_strip(t.f);
    } else if (t.$ === "Mat" && v?.lay.arms?.[t.k]
      && Object.keys(v.lay.arms).length === 1) {
      const fs = val_arm(v);
      for (const d of ctr_tail(FL.book.ctrs[t.k]).reverse()) {
        args.push(dom_live(d) ? fs.pop() : undefined);
      }
      t = Bend.term_strip(t.h);
    } else {
      return null;
    }
  }
  const v = t.$ === "Var" && env[t.i];
  return v ? [src[0], v] : null;
}

function emit_args(sc: Scope, ck: Spine, jump = false, fork = false,
  inl = false, lend: boolean[] | null = null,
  mine: boolean[] | null = null): Val[] {
  const k = ck.k!;
  const { lays, live } = fun_of(k);
  const xs = ck.xs.map(term_strip);
  const slot = xs.map((_, i) => slot_q(k, i));
  const brw = brw_of(k).map((b, i) => b && !(slot[i] && xs[i].$ === "Var"
    && (fact_add("own", arg_key(k, i)), true)));
  // a borrowed copy's self jump passes its borrowed parameter on as it is
  if (jump && sc.seg.def === k && sc.seg.kept !== undefined) {
    brw[sc.seg.kept] = true;
  }
  // an owned copy's self jump passes its owned parameters on owned
  if (jump && sc.seg.def === k) {
    sc.seg.mine?.forEach((m, i) => m && (brw[i] = false));
  }
  ck.all.forEach((a, q) =>
    fact("arg", arg_key(k, q)) && facts_hot(sc.def, a, true));
  const fields = xs.map((x, i) => brw[i] && !slot[i]
    && !FL.grps.has(k) && x.$ === "App" ? view(sc, x) : null);
  fields.forEach((r, i) => r && (xs[i] = r[0]));
  const vars = xs.filter((x) => x.$ === "Var");
  const g = FL.grps.get(k);
  const at = (i: number) => g?.gs.find((y) => y.i === i)?.lay ?? lays[i];
  const vs = ck.xs.map((a, i) => xs[i].$ === "Var" ? null
    : emit_expr({ ...sc, rest: [...xs.slice(i + 1).filter((x) =>
      x.$ !== "Var"), ...vars, ...sc.rest] }, a, null, at(i)));
  const gout = g ? grp_args(sc, ck, vs) : new Map<number, Val>();
  // A flat def that does not loop is lent an owned box its caller still
  // uses: the def keeps it where it owns it.
  xs.forEach((x, i) => gout.has(i) || (vs[i] ??= brw[i] || lend
    && (lend[i] = !!live[i]
    && lays[i] === BOX && sc.uses.get(probe_of(x))!.val.lay === BOX
    && (ty_adt(live[i][2])?.k ?? "Array") !== "Array"
    && loop_of(k).length === 0 && rest_use(sc.rest, probe_of(x)) > 0
    && val_owned(sc.uses.get(probe_of(x))!.val).length > 0) ? null
    : bind_pop(sc, x, lays[i])));
  const out = xs.map((x, i) => {
    if (gout.has(i)) {
      return gout.get(i)!;
    }
    const at = arg_key(k, i);
    let b = vs[i];
    if (b === null) {
      const p = probe_of(x);
      const bd = sc.uses.get(p)!;
      const twin = vars.filter((y) => probe_of(y) === p).length > 1;
      const dead = rest_use(sc.rest, p) === 0;
      // A box the caller owns whole and lets go at a call that borrows it
      // and walks it (fact walk) goes to a copy of the callee that owns
      // it (k~oi), which frees it as it reads it: the caller would sink it
      // after the call, a second walk. Lent sites keep the def borrowing,
      // so neither the def's convention nor this site's cost depends on
      // the def's other sites. One such parameter a site: a copy per
      // parameter set would multiply. Not where a result is rooted in a
      // parameter (rets), a slot or a group, nor where the def hands a part
      // of it on to another def in a tail call (fact hand): the copy would
      // give that def an owned box, and the own fact it takes there would
      // make every other site of it keep what it lends. Nor a packed list,
      // which is sunk whole, with no walk.
      const a = ty_adt(live[i]?.[2])?.k ?? "Array";
      const d = tld_of(a);
      if (mine && !mine.some(Boolean) && brw[i] && !fields[i] && dead
        && !twin && !fork && lays[i] === BOX && !slot[i] && !g
        && !FL.rets.has(k) && fact("walk", at) && !fact("stop", at)
        && !fact("hand", at) && bd.val.ws.length > 0
        && val_owned(bd.val).length === bd.val.ws.length
        && a !== "Array" && d?.$ === "ADT" && !d.c.some((c) => pk_of(c.k))) {
        mine[i] = true;
        sc.uses.delete(p);
        const v = val_to(sc, bd.val, lays[i]);
        return { ...v, ws: val_own(v), rs: v.rs.map(() => null) };
      }
      if (!dead || (!jump && twin)) {
        FL.unit!.lent.add(at);
      } else {
        val_own(bd.val, at, !jump);
        jump && val_hand(bd.val, at);
      }
      if (dead && !twin && val_owned(bd.val).length === 0) {
        sc.uses.delete(p);
      } else if (!fork) {
        bind_set(sc, p, bd, Math.max(bd.n - 1, 1));
      }
      b = fields[i]?.[1] ?? bd.val;
      if (lend?.[i]) {
        bind_keep(sc, bd, "rfc_seal(e, $)");
        return b;
      }
    }
    const v = val_to(sc, b, lays[i]);
    if (!brw[i]) {
      if (!inl) {
        return { ...v, ws: val_own(v), rs: v.rs.map(() => null) };
      }
    } else if (slot[i]) {
      val_own(val_new(v.ws.slice(1), { ks: v.lay.ks.slice(1), arms: null },
        v.rs.slice(1)), at);
    } else if (!(vs[i] === null && v === b) && !ctr_packed(x)) {
      val_own(v, at);
      jump && val_hand(v, at);
    }
    return v;
  });
  const ri = k === unit_def() ? FL.rets.get(k) ?? -1 : -1;
  if (ri >= 0 && out[ri].rs[0] !== arg_key(k, ri)) {
    fact_add("rown", k);
  }
  if (!inl) {
    arr_event(sc, out.flatMap((v) => v.ws), out.filter((_, i) => !slot[i]));
    return out;
  }
  // inlined: a borrowed parameter is rooted in the callee's own key
  return out.map((v, i) => {
    const at = arg_key(k, i);
    if (!brw_of(k)[i]) {
      return v;
    }
    v.rs.forEach((r) => {
      const pl = r === null ? undefined : FL.unit!.places.get(r);
      if (pl !== undefined) {
        FL.unit!.places.set(at, pl);
      }
    });
    FL.slots.add(at);
    if (slot[i]) {
      arr_mark(v.ws[0], [at]);
    }
    return val_new(v.ws, v.lay, v.lay.ks.map((_, j) =>
      j === 0 && slot[i] ? null : at));
  });
}

// A flat def that takes a value read from an Array, and calls itself
// nowhere, is emitted where it is called: the read, its uses and the write
// back share one scope (place_take).
function inl_q(sc: Scope, m: Spine): boolean {
  return !FL.js && loop_of(m.k!).length === 0 && !FL.rets.has(m.k!)
    && m.xs.some((a) => {
    const x = term_strip(a);
    const g = term_spine(x);
    return x.$ === "Var" ? sc.uses.get(probe_of(x))?.val.rs.some((r) =>
      r !== null && has(FL.slots, r))
      : g.t.$ === "Ref" && /^Array\.get/.test(g.t.k)
        && lay_el(g.all[0]).ks.includes("box");
  });
}

function emit_inl(sc: Scope, m: Spine): Val {
  const k = m.k!;
  const { h, ret } = fun_of(k);
  const vals = ix_args(sc, m, emit_args(sc, m, false, false, true));
  const out = val_new(emit_hold(sc, ret.ks.map(() => "0"), "o", ret.ks), ret);
  const il = { ...sc, def: k, uses: new Map(), spares: [], rest: [],
    inl: true };
  nv_res(out, k, vals);
  block(sc, "{", () => emit_body(il, h!, tld_of(k).T, vals, out));
  bind_dead(sc, sc.rest,
    m.xs.map(term_strip).filter((x) => x.$ === "Var").map(probe_of));
  return out;
}

function emit_each(sc: Scope, xs: HTerm[], ats: Lay[] = [],
  tys: HTerm[] = []): Val[] {
  return xs.map((x, i) => emit_expr({ ...sc, rest: [...xs.slice(i + 1),
    ...sc.rest] }, x, tys[i] ?? null, ats[i] ?? null));
}

function emit_put(sc: Scope, dst: Val | null, v: Val): void {
  // an owned copy that returns where it took its parameter apart, not at
  // its end, drops a rest there (fact stop): its def's sites keep the
  // borrowed walk and one sink after it, which costs less
  if (sc.peel && (sc.hole !== undefined || dst === null
    || dst.ws.every((w) => /^o\[\d+\]$/.test(w)))) {
    sc.peel.forEach((r) => fact_add("stop", r));
  }
  sc.seg.params.forEach((p, i) => sc.zr?.includes(p) || (sc.seg.st[i] |= 8));
  if (sc.seg.lane && sc.seg.lane !== sc.seg.def) {
    fact_add("lane", sc.seg.def);
  }
  bind_dead(sc, []);
  if (sc.hole !== undefined) {
    spare_flush(sc);
    const w = val_own(val_to(sc, v, BOX))[0];
    const [, j] = sc.hole.split(", ");
    const nd = /^term_ctr\(\w+, (\w+)\)$/.exec(w)?.[1];
    if (nd && sc.seg.lines.some((l) =>
      l.trim() === `e.mem[${nd} + ${j}] = TERM_HOLE;`)) {
      file_push(sc, `DST_PUT(hl, ${w});`,
        `hl = ${nd} + ${j};`);
    } else if (w !== "TERM_HOLE") {
      file_push(sc, `DST_NEXT(hl, ${w}, ${j}, 0);`);
    }
    return (sc.then ?? dst_ret)(sc);
  }
  if (dst === null) {
    spare_flush(sc);
  }
  const u = unit_def();
  const w = val_to(sc, v, dst?.lay ?? sc.seg.ret);
  const lent = !sc.inl && w.lay.ks.join() === "box" && (FL.probe
    ? memo(FL.cand, u, () => new Set<string>()).add(w.rs[0] ?? "own")
    : ret_at(u) >= 0 && w.rs[0] === arg_key(u, ret_at(u)));
  if (!lent && !FL.probe && !sc.inl) {
    FL.rets.has(u) && fact_add("rown", u);
  }
  const ws = lent ? w.ws : val_own(w);
  // a word already in place (a select's branch put it) is no line, and
  // any index (as its temp was)
  if (dst && FL.ix) {
    ws.forEach((x, j) => ix_out(sc, dst.ws[j], x === dst.ws[j] ? "" : x));
  }
  file_push(sc, ...ws.flatMap((w, j) => dst?.ws[j] === w ? []
    : [`${dst?.ws[j] ?? "r" + j} = ${w};`]));
  const puts = sc.seg.puts;
  ws.forEach((w, j) => puts && dst?.ws[j] === `o[${j}]` && puts.set(j,
    puts.has(j) && puts.get(j) !== w ? null : w));
  if (dst === null) {
    file_push(sc, `WL_RETN(${ws.length});`);
  }
}

// CRC
// ---

// A def r(n, c) whose zero arm is c and whose successor arm is r(p, step(c)),
// step being one reflected CRC bit step, c >> 1 xor the polynomial when c's
// low bit is set, written c >> 1 ^ (0 - (c & 1)) & P or as a Bool match on
// c's low bit (directly or through defs that unfold to one), is CRC-32 over
// n / 8 zero bytes: crc_def says which polynomial, the IEEE or Castagnoli
// one (those the ARM CRC32 instructions take). A call with n = 8, 16 or 32
// is then one instruction (crc_call), and r(32n, r(32n, x) ^ y) one over
// both words; elsewhere a slicing table does the steps.

// The spellings of a step of c by each polynomial.
const CRC_KEYS = (() => {
  const n = (k: number) => sx("#" + k, []);
  const c = sx("c", []);
  const [half, low] = [sx(">>1", [c]), sx("&", [c, n(1)])];
  return new Map([0xedb88320, 0x82f63b78].flatMap((p) => {
    const on = sx("^", [half, n(p)]);
    return [sx("^", [half, sx("&", [sx("-", [n(0), low]), n(p)])]),
      sx("?", [sx("=", [low, n(1)]), on, half]),
      sx("?", [sx("~", [low, n(0)]), on, half]),
      sx("?", [sx("=", [low, n(0)]), half, on]),
      sx("?", [sx("~", [low, n(1)]), half, on])].map((x): [string, number] =>
      [x.key, p]);
  }));
})();

const CRC_DEFS = new WeakMap<HTerm, number | null>();

function crc_def(k: Name): number | null {
  const h = fun_of(k).h;
  const tld = tld_of(k);
  if (h === null || tld?.$ !== "Def" || tld.n !== 2) {
    return null;
  }
  if (CRC_DEFS.has(h)) {
    return CRC_DEFS.get(h)!;
  }
  const got = ((): number | null => {
    const z = Bend.term_strip(h);
    if (z.$ !== "Mat" || z.k !== "Zero") {
      return null;
    }
    const base = Bend.term_strip(z.h), sm = Bend.term_strip(z.m);
    if (base.$ !== "Lam" || sm.$ !== "Mat" || sm.k !== "Succ"
      || Bend.term_strip(sm.m).$ !== "Efq") {
      return null;
    }
    const id = term_open(base);
    const same = (v: HTerm, x: Of<"Var">) => {
      const w = Bend.term_strip(v);
      return w.$ === "Var" && w.i === x.i && w.k === x.k;
    };
    const ps = Bend.term_strip(sm.h);
    if (!same(id.b, id.ps[0]) || ps.$ !== "Lam") {
      return null;
    }
    const pred = term_open(ps);
    const pc = Bend.term_strip(pred.b);
    if (pc.$ !== "Lam") {
      return null;
    }
    const { ps: [r], b } = term_open(pc);
    const m = term_spine(Bend.term_strip(b));
    if (m.t.$ !== "Ref" || m.t.k !== k || m.t.b || m.all.length !== 2
      || !same(m.all[0], pred.ps[0])) {
      return null;
    }
    return CRC_KEYS.get(sx_of(m.all[1], new Map([[r.i, sx("c", [])]]),
      { n: 64 })?.key ?? "") ?? null;
  })();
  CRC_DEFS.set(h, got);
  return got;
}

// a call that is n / 8 bytes of CRC for n = 8, 16 or 32: [poly, n, register]
function crc_call(m: Spine): [number, number, HTerm] | null {
  if (m.k === null || m.b || m.all.length !== 2 || m.args.length !== 2) {
    return null;
  }
  const [rest, n] = nat_peel(m.all[0]);
  if (rest !== null || ![8, 16, 32].includes(n)) {
    return null;
  }
  const p = crc_def(m.k);
  return p === null ? null : [p, n, m.all[1]];
}

function crc_name(p: number, n: number | "d"): string {
  return `crc_${p.toString(16)}_${n}`;
}

function emit_crc(sc: Scope, m: Spine): Val | null {
  const c = FL.js ? null : crc_call(m);
  if (c === null) {
    return null;
  }
  const [p, n, x] = c;
  FL.crcs.add(p);
  const own = (vs: Val[]) => vs.map((v) => val_own(val_to(sc, v, W32))[0]);
  const xm = term_spine(Bend.term_strip(x));
  if (n === 32 && xm.t.$ === "Ref" && xm.t.k === "U32.xor"
    && xm.all.length === 2) {
    // a word in, then 32 more steps: both words in one instruction
    const ins = xm.all.map((y) => crc_call(term_spine(Bend.term_strip(y))));
    const i = ins.findIndex((q) => q !== null && q[0] === p && q[1] === 32);
    if (i >= 0) {
      const ys = i === 0 ? [ins[0]![2], xm.all[1]] : [xm.all[0], ins[1]![2]];
      const [a, b] = own(emit_each(sc, ys, [W32, W32]));
      const [lo, hi] = i === 0 ? [a, b] : [b, a];
      return val_new([`(u64)${crc_name(p, "d")}(${lo}, ${hi})`], W32);
    }
  }
  const [w] = own([emit_expr(sc, x, null, W32)]);
  return val_new([`(u64)${crc_name(p, n)}(${w})`], W32);
}

// the instructions where the target has them, a slicing-by-8 table elsewhere
function crc_c(ps: number[]): string {
  const out = ["#if !DEVICE && defined(__aarch64__) && defined(__ARM_FEATURE_CRC32)",
    "#include <arm_acle.h>", "#define CRC_HW 1", "#else", "#define CRC_HW 0",
    "#endif"];
  for (const p of ps) {
    const t: number[] = [];
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c >>> 1) ^ (c & 1 ? p : 0);
      }
      t.push(c >>> 0);
    }
    for (let i = 256; i < 2048; i++) {
      const v = t[i - 256];
      t.push(((v >>> 8) ^ t[v & 255]) >>> 0);
    }
    const tb = `CRC_T_${p.toString(16)}`;
    const ieee = p === 0xedb88320;
    const hw = (w: string, a: string) => `__crc32${ieee ? "" : "c"}${w}(${a})`;
    // T(k)[i] is 8(k + 1) steps of i: the table at 256k
    const at = (k: number, x: string) => `${tb}[${256 * k} + (${x})]`;
    const w4 = (x: string, k: number) => [`${at(k + 3, `${x} & 255`)}`,
      at(k + 2, `${x} >> 8 & 255`), at(k + 1, `${x} >> 16 & 255`),
      at(k, `${x} >> 24`)].join(" ^ ");
    const fn = (n: number | "d", ps: string, h: string, sw: string) => [
      `INLINE u32 ${crc_name(p, n)}(${ps}) {`, "#if CRC_HW", `  return ${h};`,
      "#else", `  return ${sw};`, "#endif", "}"];
    out.push("#if !CRC_HW", `CONSTV u32 ${tb}[2048] = { ${t.join(", ")} };`,
      "#endif",
      ...fn(8, "u32 x", hw("b", "x, 0"), `x >> 8 ^ ${at(0, "x & 255")}`),
      ...fn(16, "u32 x", hw("h", "x, 0"),
        `x >> 16 ^ ${at(1, "x & 255")} ^ ${at(0, "x >> 8 & 255")}`),
      ...fn(32, "u32 x", hw("w", "0, x"), w4("x", 0)),
      ...fn("d", "u32 x, u32 y", hw("d", "x, (u64)y << 32"),
        `${w4("x", 4)} ^ ${w4("y", 0)}`));
  }
  return out.join("\n");
}

// Whether a def's sites are each in their own def, all copies of one (or
// that one): read at every site of a spin, kept with the def's list of sites
// (FL.froms, whole once file_book ends; the closure pass, which makes the
// copies, has run by then).
const ONE_SRC = new WeakMap<Name[], boolean>();

function emit_spin(sc: Scope, ck: Spine): Val {
  const k = ck.k!;
  const { h, lays, ret } = fun_of(k);
  const ivs = ix_inl(sc, k) ? ck.xs.map((x) => iv(sc, x)) : null;
  const at = sc.seg.lines.length;
  // a spin emitted in place has no lent copy: it owns as it always has
  const lend: boolean[] | null = ivs ? null : [];
  const mine: boolean[] | null = ivs ? null : [];
  const vs = emit_args(sc, ck, false, false, false, lend, mine);
  const ws = vs.flatMap((v) => v.ws);
  // clang runtime-unrolls a loop of an unknown count only: a known count it
  // cannot unroll fully is hidden, if no other loop is in its cycle
  const hid = loop_of(k).includes(sc.seg.def) ? []
    : loop_count(k).map((q) => ck.live.slice(0, q).filter(Boolean).length)
      .filter((i) => Number(/^(\d+)ull$/.exec(vs[i].ws[0])?.[1] ?? -1)
        * loop_size(k) > HIDE_BIG)
      .map((i) => vs.slice(0, i).reduce((n, v) => n + v.ws.length, 0));
  const ls = sc.seg.lines.slice(at);
  const o = ivs ? "" : name_local(sc, "o");
  const out = val_new(ivs ? emit_hold(sc, ret.ks.map(() => "0"), "o", ret.ks)
    : ret.ks.map((kd, j) => `${kd === "w32" ? "(u32)" : ""}${o}[${j}]`), ret,
  ivs ? [] : ret_root(k, vs));
  nv_res(out, k, vs);
  if (ivs) {
    // in place: the callee's body over its arguments, rooted as its own,
    // and its result no result of the unit
    block(sc, "{", () => emit_body({ ...sc, def: k, uses: new Map(),
      spares: [], rest: [], fuel: { n: FOLD_FUEL }, inl: true }, h!,
    tld_of(k).T, def_vals(k, vs.map((v) => v.ws)).map((v, i) =>
      ({ ...v, iv: ivs[i] })), out));
  } else {
    const name = emit_native(sc, k, undefined, lend!, false, undefined, mine!);
    out.ws.forEach((w) => FL.locals.set(w, "o"));
    file_push(sc, `Term ${o}[${out.ws.length}];`);
    const ks = lays.flatMap((l) => l.ks);
    // a result word the callee returns as its parameter word i, unchanged on
    // every path, is the argument's own local
    ret.ks.forEach((kd, j) => {
      const key = name + " " + j;
      const i = has(FL.pts, key) ? FL.pts.get(key)! : -1;
      if (!FL.js && kd !== "box" && i >= 0 && ks[i] === kd
        && has(FL.ptd, name) && !has(FL.npts, key) && has(FL.locals, ws[i])) {
        out.ws[j] = ws[i];
      }
    });
    const cand = spare_cand(sc, k, name, lend!, ws, mine!);
    const xs = ws.flatMap((w, i) => !arr_q(ks[i])
      ? [hid.includes(i) ? `NAT_HIDE(${w})` : w]
      : [w = emit_alias(sc, w, "a"), arr_loc(sc, w)]);
    let n = 0;
    const big = (d: Name): boolean => term_any(fun_of(d).h!, (y) =>
      ++n > HOT_SIZE || y.$ === "Ref" && y.k !== d && !intr_of(y.k)
        && flat_of(y.k) && big(y.k));
    // a spin of one site before the closure pass copied its caller, one
    // site per copy now: clang inlined it there (bitonic's warp_zip under
    // the copies of warp, called out of line: +23% instructions)
    const ds = FL.froms.get(k) ?? [];
    // a spin called once in the source (but from its own loop) is called
    // from a def and its copy too (grp_defs); clang inlines one with one site
    const hot = loop_of(sc.def).length > 0 && loop_of(k).length === 0
      && FL.sites.get(k)! > 1 && memo(FL.bigs, k, () => big(k))
      || ds.length > 1 && memo(ONE_SRC, ds, () => new Set(ds).size
        === ds.length && new Set(ds.map((d) => FL.clo_of.get(d)?.src ?? d))
        .size === 1)
      || nest_of(k) === 1 && !wide(k)
      && (loop_of(sc.def).length > 0 || inner_of().has(sc.def))
      || FL.sites.get(k)!
      - [...new Set([k, ...loop_of(k)])].reduce((n, d) =>
        n + (FL.sites.get(d + " " + k) ?? 0), 0) === 1
      && FL.grpof.has(tld_name(sc.seg.def)) ? "HOT "
      // hot_cap counts none of these: clang inlined them before
      : FL.sites.get(k) === 1 && !wide(k) && copied(sc.def)
      && (sc.seg.native || !over(k, HOT_MAX)) ? (FL.hot1.add(name), "HOT ")
      : "";
    // a loop that takes words read off a group is told nothing of where
    // they came from, so clang keeps them in place as it would parameters
    // (quickhull's leaf loop ran 1.5% more instructions otherwise; a call
    // that is not a loop keeps the reads where clang sinks them)
    if (loop_of(k).length > 0) {
      // the most turns this call gives it, a constant (NaN: not known): one
      // of up to IX_KEEP turns clang unrolls whole ("ixk")
      const c = sc.seg.native && FL.ix ? cnt_of(k) : -1;
      const n = c < 0 ? NaN : Number(/^(\d+)ull$/.exec(
        ix_word(sc, ws[c]).hi)?.[1] ?? NaN);
      n >= IX_RUN && n <= IX_KEEP && fact_add("ixk", name);
      if (sc.seg.native && FL.ix) {
        FL.ix.far = Math.max(FL.ix.far, c < 0 || n >= 0
          || fact("ixs", name) || ix_read(sc, ws[c]) ? 1 : 2);
      }
      file_push(sc, ...xs.filter((w) => has(FL.grpw, w)).map((w) =>
        `GRP_KEEP(${w});`));
    }
    emit_lanes(sc, k, ws, ls, o);
    const t = cand === null ? "" : String(cand.tok);
    const call = (f: string) => `if (${f}${t && `/*@sp${t}*/`}(${["e",
      o + (t && `/*@sa${t}*/`), ...xs].join(", ")}) == 0) {`;
    const stop = () => file_push(sc, "return 0;");
    // a loop run by lanes keeps its own checks
    const ok = cand === null && !sc.seg.lines.at(-1)?.endsWith("#endif")
      ? ix_over(sc, k, name, ks, ws) : null;
    if (ok) {
      const f = seg_ref(sc, ix_name(name));
      FL.hot1.has(name) && FL.hot1.add(f);
      block(sc, `if (${ok}) {`, () => block(sc, hot + call(f), stop));
    }
    const by = memo(FL.alcby, name, () => new Set<string>());
    if (sc.seg.native && !by.has(sc.seg.fid)) {
      by.add(sc.seg.fid);
      for (let c = 0; c < 16; c++) {
        FL.alcs.has(name + " " + c) && alc_add(sc.seg.fid, c);
      }
    }
    // the masked call stays as hot as it was: where the hoisted check fails,
    // a call out of line cost more than the copy gained (gsm_dec's lattice
    // filter: 1.22x the time)
    const last = () => block(sc, hot + call(name), stop);
    ok ? block(sc, `if (!${ok}) {`, last) : last();
    // a result that is an array it was passed
    for (const [j, i] of FL.ix ? ret.ks.flatMap((kd, j) => kd !== "box" ? []
      : ks.flatMap((k, i) => k === "box" ? [[j, i]] : [])) : []) {
      // (ix_asks tells them all after the first round)
      if (FL.facts.has(`ixr ${name} ${j} ${i}`)
        || FL.facts.has("deep ") && fact("ixr", `${name} ${j} ${i}`)) {
        FL.ix!.outs.set(out.ws[j], ix_word(sc, ws[i]));
      }
    }
  }
  bind_dead(sc, sc.rest,
    ck.xs.map(term_strip).filter((x) => x.$ === "Var").map(probe_of));
  return out;
}

// A HOT call has clang inline its spin with the spin's own HOT calls, so
// nested sites multiply: kostya/json's number parser grew to 47M lines,
// past clang's memory. Each segment keeps its HOT calls, in order, while
// its lines with theirs inlined stay within HOT_MAX (a cycle inlines none).
// Next to a big enough callee a call costs nothing, so two kinds stay calls:
// - A spin whose own body passes HOT_OWN lines, copied or given copies:
//   clang takes far more than its share on one. With the three-lane CRC
//   (4,137 lines of straight code) copied, bend2-libs' pgunzip took clang
//   191 s and 5.8 GB, and 30 s with only its small loops inlined in it,
//   against 2.5 s.
// - A loop grown past HOT_LOOP lines: it is called once a run, and its
//   registers fare worse in the caller's frame (inflate's loop, 10,337
//   lines: tar -tzf 1.11x the time inlined).
// The bounds are each segment's own: one for the whole program slowed tar's
// loops when an unrelated part grew. A call HOT by the one-site rule
// (copied) adds no copy and counts nothing: counted, it cost deflate's match
// loop its HOT calls (tar create 1.14x the time).
// - In a worklist segment, a spin grown past HOT_LOOP lines with all its HOT
//   calls, one-site ones too: the segment runs once a call of its def, and
//   a body that big dwarfs the call. Inlined, tar's gzip start and refill
//   (14,582 and 18,966 lines, in 5 segments, and the like) cost clang 2.8 of
//   its 17.7 s and 12% of the binary for no time; in a spin such a call can
//   pay (richards' scheduler: 1.13x the time called), and below HOT_LOOP in
//   a segment too (mpeg2's 2,295-line search: 1.05x).
function hot_cap(segs: Seg[]): void {
  const by = new Map(segs.map((s) => [s.fid, s]));
  const own = new Map(segs.map((s) => [s.fid, s.lines.reduce((n, x) =>
    n + x.split("\n").length, 0)]));
  const size = new Map<string, number>();
  const grow = (s: Seg): number => memo(size, s.fid, () => {
    size.set(s.fid, Infinity);
    let n = 0;
    s.lines = s.lines.map((x) => {
      const c = hot_of(x);
      const k = c === undefined || FL.hot1.has(c) ? 0
        : by.has(c) ? grow(by.get(c)!) : 0;
      const keep = n + k <= HOT_MAX && (c === undefined
        || Math.max(own.get(s.fid)!, own.get(c) ?? 0) <= HOT_OWN
        && (k <= HOT_LOOP || loop_of(by.get(c)!.def).length === 0));
      n += x.split("\n").length + (keep ? k : 0);
      return keep ? x : x.replace("HOT ", "");
    });
    return n;
  });
  segs.forEach(grow);
  // (a loop's mask-free copy, in it or apart, is one of two ways to run it:
  // it counts once, masked)
  const full = new Map<string, number>();
  const all = (c = ""): number => !by.has(c) || c.endsWith("_ix") ? 0
    : memo(full, c, () => (full.set(c, Infinity), by.get(c)!.lines
      .reduce((n, x, i) => i > 0 && i <= (by.get(c)!.ix ?? 0) ? n
        : n + x.split("\n").length + all(hot_of(x)), 0)));
  segs.filter((s) => !s.native).forEach((s) => s.lines = s.lines.map((x) =>
    all(hot_of(x)) > HOT_LOOP ? x.replace("HOT ", "") : x));
  hot_same(segs, by, own);
}

// Copies that cost clang more than a call costs the run. A call of a spin of
// up to HOT_FEW words is cheap beside a body that big, or the third loop of
// a row of them; one of many words goes through memory (richards' scheduler:
// 1.2x the time called). So these stay calls, whole being a spin's lines
// with every call clang inlines in it, HOT or its one site:
// - a spin of several sites whose whole passes HOT_MAX, however many words;
// - one of few words that a body calls again, its calls' wholes together
//   past HOT_LOOP (kostya/json's ten digit arms took a 539-line loop each);
// - one of few words that would leave a body over HOT_SAME copies of some
//   spin, and over HOT_COPY lines of them.
// And a run of over HOT_LINKS spins of one site, each most of its caller, is
// HOT: clang inlined it from the inside out, and simplified the whole again
// at each link (pm's 16 links took 3 of its 4 parts of clang's time).
function hot_same(segs: Seg[], by: Map<string, Seg>,
  own: Map<string, number>): void {
  const call = (x: string): string => /^\s*(?:HOT )?if \((spin_\w+)\(/
    .exec(x)?.[1] ?? "";
  const count = (cs: string[]): Map<string, number> => cs.reduce((m, c) =>
    m.set(c, (m.get(c) ?? 0) + 1), new Map());
  const sites = count(segs.flatMap((s) => s.lines.map(call)));
  const few = (c: string) => words_of(by.get(c)!.def) <= HOT_FEW;
  const cut = (s: Seg, f: (c: string) => boolean): string[] =>
    s.lines = s.lines.map((x) => by.has(hot_of(x) ?? "") && f(hot_of(x)!)
      ? x.replace("HOT ", "") : x);
  const sum = new Map<string, number>();
  const whole = (c: string): number => memo(sum, c, () => (sum.set(c, 0),
    (by.get(c)?.lines ?? []).reduce((n, x) => n + x.split("\n").length
      + (hot_of(x) || sites.get(call(x)) === 1 ? whole(call(x)) : 0), 0)));
  segs.forEach((s) => {
    const at = count(s.lines.map((x) => hot_of(x) ?? ""));
    cut(s, (c) => at.get(c)! > 1 && at.get(c)! * whole(c) > HOT_LOOP
      && few(c));
  });
  sum.clear();
  segs.forEach((s) => cut(s, (c) => sites.get(c)! > 1 && whole(c) > HOT_MAX));
  const held = new Map<string, Map<string, number>>();
  const hold = (s: Seg): Map<string, number> => memo(held, s.fid, () => {
    const at = new Map<string, number>();
    held.set(s.fid, at);
    cut(s, (c) => {
      const add = new Map(hold(by.get(c)!));
      add.set(c, (add.get(c) ?? 0) + 1);
      const over = few(c) && [...add].some(([k, n]) => at.has(k)
        && n + at.get(k)! > HOT_SAME && (n + at.get(k)!) * own.get(k)!
        > HOT_COPY);
      over || add.forEach((n, k) => at.set(k, n + (at.get(k) ?? 0)));
      return over;
    });
    return at;
  });
  segs.forEach(hold);
  sum.clear();
  const most = new Map<string, string>();
  segs.forEach((s) => s.lines.forEach((x) => {
    const [c, n] = [by.get(call(x)), whole(call(x))];
    c && !hot_of(x) && sites.get(c.fid) === 1 && !wide(c.def)
      && n > 2 * HOT_COPY && 4 * n > 3 * whole(s.fid)
      && !(c.spin && /\bf32_(?:unbox|rewrap)\(/.test(c.lines.join("\n")))
      && most.set(s.fid, c.fid);
  }));
  const low = new Set(most.values());
  for (const top of [...most.keys()].filter((k) => !low.has(k))) {
    const run = [top];
    for (let k; (k = most.get(run.at(-1)!)); run.push(k));
    run.length > HOT_LINKS && run.slice(0, -1).forEach((k) => {
      const s = by.get(k)!;
      s.lines = s.lines.map((x) => call(x) === most.get(k)
        ? x.replace("if (", "HOT if (") : x);
    });
  }
}

// A spin walking its String parameters by cursor. When each one it reads is
// packed, a turn reads the next char at the cursor and moves the cursor
// alone: the term p stays behind, and its rest is what is left at q. Only a
// line that needs the rest as a term writes it (pk_sync for an owner,
// pk_rest for a borrower); dropping it drops p, and a turn that hands every
// rest on goes on by cursor. A parameter at its end is a cursor at the mark,
// so an owner's empty arm lets the block go first (pk_done). A turn that
// hands on anything else, or reads no char, starts over from the terms. A
// line that puts the chars just read back on an owner's rest steps the cursor
// back instead (a parser's peek: the String goes on as it came). A
// body that is no loop goes by cursor when it reads two chars of one String
// (a match on literals). A body of over PK_LINES lines is not worth its copy.
function pk_loop(seg: Seg): string[] {
  const words = new Map<string, RegExp>(), uses = word_uses(seg.lines);
  const ls = seg.lines, sp = (l: string) => l.length - l.trimStart().length;
  const word = (w: string) => memo(words, w, () =>
    new RegExp(`\\b${w}\\b`, "g"));
  const has = (l: string, w: string) => l.search(word(w)) >= 0;
  // (reads of Strings alone: BEND_PACK=all has other lists')
  const read = /\bpk_(take|view)(?=\(e, ([^,]+), \w+, 1, 1, \w+, 1\))/;
  const ps = seg.params.flatMap((p, i) => ls.some((l) =>
    l.match(read)?.[2] === p) ? [{ p, own: seg.own[i] }] : []);
  let ok = ps.length > 0 && ls.length <= PK_LINES
    && !ls.some((l) => /\n|\b(WL_RUNS|WL_SPIN|for \(|while \()/.test(l));
  const spent = new Set<string>();
  const reads = ps.map(() => 0);
  let deep = false;
  // (an owner's block may be gone after either: the cursor goes with the term)
  const step = (k: number, fn: string) => `${ps[k].p} = ${fn});${ps[k].own
    ? ` _pk_q${k} = pk_ptr(e.mem, ${ps[k].p});` : ""}`;
  const sync = (k: number) => step(k, `${ps[k].own ? "pk_sync(e"
    : "pk_rest(e.mem"}, ${ps[k].p}, _pk_q${k}`);
  const done = (k: number) => step(k, `pk_done(e, ${ps[k].p}`);
  // b's lines by cursor: as[k] names what is left of parameter k ("" once an
  // arm before may have read it), at[k] says its term stands there, on
  // that the turn has read a char, cs[k] the chars read off k (each a name or
  // the constant an arm found it to be)
  const go = (b: string[], as: string[], at: boolean[], on: boolean,
    cs: string[][]) => {
    const out: string[] = [];
    [as, at, cs] = [[...as], [...at], cs.map((c) => [...c])];
    const name = (l: string) => as.reduce((l, a, k) =>
      a ? l.replace(word(a), ps[k].p) : l, l);
    // the cursor is past the rest as[k]: no line after may name it (one kept
    // for two uses is a term of its own)
    const past = (k: number, after: string[]) => {
      ok &&= !as[k] || as[k] === ps[k].p || !after.some((l) => has(l, as[k]));
    };
    // l, its tests for an end read at the cursor (but of a synced owner: its
  // block may be gone), the terms it needs synced
    const put = (l: string, first = true) => {
      const pad = " ".repeat(sp(l)), t = l.trim();
      l = l.replace(/term_aux\((\w+)\) == CID_(\w+)/g, (s, a, c) => {
        const k = as.indexOf(a);
        ok &&= k < 0 || !ps[k].own
          || /^(} else )?if \(term_aux\(\w+\) == \w+\) \{$/.test(t);
        return k < 0 || at[k] && ps[k].own ? s : `*_pk_q${k} ${c === "SCon" ? "!=" : "=="} 0xFF`;
      });
      as.forEach((a, k) => {
        for (let m; a && !at[k] && ps[k].own && cs[k].length > 0
          && (m = l.match(new RegExp(`pk_cons2\\(e, \\w+, 1, \\w+, 1, ${
            cs[k].at(-1)}, ${a}\\)`)));) {
          l = l.replace(m[0], a);
          out.push(`${pad}_pk_q${k} -= utf8_size(${cs[k].pop()});`);
        }
        ok &&= a === ps[k].p || !has(l, ps[k].p);
        if (a && !at[k] && has(l, a) && t !== `term_sink(e, ${a});`) {
          ok &&= first;
          out.push(pad + sync(k));
          at[k] = true;
        }
      });
      out.push(name(l));
    };
    for (let i = 0; ok && i < b.length; i++) {
      const l = b[i], t = l.trim(), pad = " ".repeat(sp(l));
      const tk = b[i + 1]?.match(
        /^ *u64 (\w+) = \(?pk_(take|view)\(e, (\w+), \w+, 1, 1, \w+, 1\)/);
      const k = /^Term \w+\[2\];$/.test(t) && tk ? as.indexOf(tk[3]) : -1;
      if (k >= 0) {
        const f = b[i + 2].trim().split(" ")[1], q = `_pk_q${k}`;
        ok = ps[k].own === (tk![2] === "take");
        deep ||= as[k] !== ps[k].p;
        out.push(...[`u32 ${f} = *${q};`, `if (${f} < 0x80) {`, `  ${q} += 1;`,
          "} else {", `  u64 _pk_d = pk_dec(${q});`, `  ${f} = (u32)_pk_d;`,
          `  ${q} += _pk_d >> 32;`, "}"].map((x) => pad + x));
        uses.get(tk![1])! > 1 && out.push(`${pad}u64 ${tk![1]} = 0;`);
        spent.add(`spare_free(e, 1, ${tk![1]});`);
        past(k, b.slice(i + 4));
        as[k] = b[i + 3].trim().split(" ")[1];
        cs[k].push(f);
        reads[k]++;
        [at[k], on, i] = [false, true, i + 3];
      } else if (t.endsWith("{")) {
        // a chain: in the arm of an owner's test for its end, or past its
        // test for a cons, the block goes
        const was = [...reads], fell: string[] = [];
        let end = -1, last = "";
        for (;;) {
          let j = i + 1;
          while (sp(b[j]) !== sp(l) || !b[j].trim().startsWith("}")) {
            j++;
          }
          const m = b[i].match(/if \(term_aux\((\w+)\) == CID_(\w+)\) \{$/);
          const c = m ? as.indexOf(m[1]) : -1;
          const e = c >= 0 && m![2] !== "SCon" ? c : end;
          put(b[i], b[i] === l);
          const own = e >= 0 && ps[e].own && !at[e];
          own && out.push(`${pad}  ${done(e)}`);
          const is = b[i].match(/if \((\w+) == (\d+)\) \{$/);
          const arm = go(b.slice(i + 1, j), as, at.map((x, k) =>
            x || own && k === e), on, cs.map((c) =>
            c.map((x) => x === is?.[1] ? is[2] + "ull" : x)));
          out.push(...arm);
          /^(return|break|continue|WL_(RETN|JMP))\b/.test(arm.at(-1)?.trim()
            ?? "") || fell.push(...own ? [done(e)] : [], ...arm);
          end = c >= 0 && m![2] === "SCon" ? c : end;
          [last, i] = [b[i].trim(), j];
          if (b[j].trim() === "}") {
            break;
          }
        }
        if (end >= 0 && ps[end].own && last !== "} else {") {
          out.push(`${pad}} else {`, `${pad}  ${done(end)}`);
          fell.push(done(end));
        }
        out.push(`${pad}}`);
        reads.forEach((n, k) => n > was[k] && past(k, b.slice(i + 1)));
        as = as.map((a, k) => reads[k] === was[k] ? a : "");
        // (a term an arm went on with may have a new block: no char is before
        // it; a cursor it stepped back is not at the rest)
        cs = cs.map((c, k) => fell.some((x) =>
          x.trim().startsWith(ps[k].p + " = pk_")) ? [] : c);
        ps.forEach((_, k) => fell.some((x) => x.includes(`_pk_q${k} -= `))
          && past(k, b.slice(i + 1)));
      } else if (/^r\d+ = /.test(t) && b[b.length - 1].includes("WL_AGAIN(")
        && !b.slice(i).some((x) => x.endsWith("{"))) {
        const run = b.slice(i, -1).filter((x) => !spent.has(x.trim()));
        const set = new Map(run.map((x) =>
          x.trim().slice(0, -1).split(" = ") as [string, string]));
        const kept = on && ps.every((x, k) =>
          set.get(set.get(x.p) ?? "") === as[k]);
        const at0 = out.length;
        run.forEach((x) => seg.params.some((p) => x.trim().startsWith(p + " ="))
          ? out.push(x) : kept && ps.some((y, k) => x.trim()
            === `${set.get(y.p)} = ${as[k]};`) ? out.push(name(x)) : put(x));
        // (a segment's return passes its bank on, set or not: clang drops the
        // first turn's when a turn before may have set it, so no turn does)
        if (kept && !seg.native) {
          out.splice(at0, out.length, ...out.slice(at0).map((x) =>
            x.replace(/^( *)(r\d+ = )/, "$1Term $2")));
        }
        out.push(...kept ? [`${pad}continue;`]
          : [`${pad}_pk_e = 0;`, `${pad}break;`]);
        break;
      } else if (!spent.has(t)) {
        put(l);
      }
    }
    return out;
  };
  const body = go(ls, ps.map((x) => x.p), ps.map(() => false), false,
    ps.map(() => []));
  return !ok || !deep && !body.some((l) => l.trim() === "continue;")
    ? pk_reuse(ls) : [
    `if (${ps.map((x) => `term_tag(${x.p}) != TAG_CTR`).join(" && ")}) {`,
    "  u32 _pk_e = 1;", ...ps.map((x, k) =>
      `  DEV u8* _pk_q${k} = pk_ptr(e.mem, ${x.p});`), "  for (;;) {",
    ...seg_text(body.map((l) => ps.some((x) => l.trim()
      === `term_sink(e, ${x.p});`) ? l.replace("term", "pk") : l), 2),
    "    break;", "  }", "  PK_OUT(_pk_e)",
    `  WL_AGAIN(${seg.fid});`, "}", ...pk_reuse(ls).map((l) =>
      l.replace(read, "pk_$1_far"))];
}

// The spin a line calls HOT, if it does
function hot_of(x: string): string | undefined {
  return /^\s*HOT if \((\w+)\(/.exec(x)?.[1];
}

// Whether k, or a def it calls, loops (1) or does F32 math (2: SLP
// misjudges it inlined).
function nest_of(k: Name): number {
  return memo(FL.nests, k, () => {
    let m = FL.nests.set(k, 0) && loop_of(k).length > 0 ? 1 : 0;
    term_any(fun_of(k).h!, (y) => (y.$ === "Ref" && (m |= y.k.startsWith("F32.")
      ? 2 : !intr_of(y.k) && flat_of(y.k) ? nest_of(y.k) : 0), false));
    return m;
  });
}

// Whether HOT calls copy d: a def a loop reaches that loops or calls a loop
// (nest_of), or the one site of a def a copy holds. clang inlines a spin into
// its one caller; copies of that caller would leave it called out of line,
// so its call is HOT too (hamming's make, inlined twice, called step and
// then step.of out of line: 1.4x the instructions).
function copied(d: Name): boolean {
  return memo(FL.copies, d, () => {
    FL.copies.set(d, false);
    return inner_of().has(d) && !wide(d) && (nest_of(d) === 1
      || FL.sites.get(d) === 1
      && [...FL.srcs].some(([c, xs]) => xs?.has(d) && copied(c)));
  });
}

// Whether d with the spins it calls, each once, is over max terms. clang
// leaves such a callee out of line even at its one site in the worklist
// switch, so the one-site rule leaves it there (lift's loop.cmd, 27k terms,
// inlined into it: +20% cycles); into a spin it pays (where lift's ctrl_loop
// is one, 1.50G cycles against 2.61G).
function over(d: Name, max: number): boolean {
  const seen = new Set([d]);
  let n = 0;
  const go = (d: Name): boolean => term_any(fun_of(d).h!, (y) => ++n > max
    || y.$ === "Ref" && !seen.has(y.k) && !intr_of(y.k) && flat_of(y.k)
    && (seen.add(y.k), go(y.k)));
  return go(d);
}

// Whether d takes over HOT_WIDE words: no HOT call copies it.
function wide(d: Name): boolean {
  return words_of(d) > HOT_WIDE;
}

function words_of(d: Name): number {
  return fun_of(d).lays.flatMap((l) => l.ks).length;
}

// The defs a loop calls, their callees included ("" once built).
function inner_of(): Set<Name> {
  if (!FL.inner.has("")) {
    FL.inner.add("");
    const go = (d: Name) => FL.srcs.get(d)?.forEach((x) =>
      FL.inner.has(x) || (FL.inner.add(x), go(x)));
    [...FL.srcs.keys()].filter((d) => loop_of(d).length > 0).forEach(go);
  }
  return FL.inner;
}

// The index of a native's countdown: a Nat every self-jump passes the
// predecessor of, whose zero row holds every result.
function cnt_of(k: Name): number {
  return seen(FL.cnts, k)?.indexOf(2) ?? -1;
}

// The countdown loop a call to k runs last: k itself, or the one def every
// tail of k calls.
function lane_to(k: Name): Name | null {
  if (cnt_of(k) >= 0) {
    return k;
  }
  const ts = new Set<Name>();
  term_any(fun_of(k).h!, (s, tail) => {
    const d = tail ? term_spine(s).k : null;
    d !== null && ts.add(d);
    return false;
  });
  const [b] = ts;
  return ts.size === 1 && cnt_of(b) >= 0 && !fact("lane", k) ? b : null;
}

// A countdown loop (the native being emitted) calls k at the top of its
// nonzero row, on words fixed for the loop but the predecessor, and k ends in
// a countdown loop b over words: the host runs the calls of the next LANES
// turns side by side. Each lane enters b (k's lane variant stores b's
// arguments instead of calling it); while the lanes count the same, b's lane
// variant steps them a round at a time, which clang vectorises; b ends each
// lane. A turn then reads its result by its predecessor. The first turn's
// count decides before the loop: one clang knows, or one under LANE_MIN,
// leaves the loop as it was (there clang unrolls b, and the core overlaps
// the turns by itself).
function emit_lanes(sc: Scope, k: Name, ws: string[], ls: string[],
  o: string): void {
  const seg = sc.seg;
  const st = seen(FL.cnts, seg.def) ?? [];
  const p = seg.params[st.indexOf(2)];
  const b = FL.js || !seg.native || seg.lane || sc.def !== seg.def
    || seg.tab !== 1 || !sc.nz?.includes(p) ? null : lane_to(k);
  if (b == null) {
    return;
  }
  const fk = fun_of(k), fb = fun_of(b);
  const kb = fb.lays.flatMap((l) => l.ks);
  const names = ls.map((l) => l.match(/^ *(?:Term|u32) (\w+) = [^;]*;$/)?.[1]);
  const preds = [...seg.als].filter(([, ex]) => ex === `(${p} - 1)`)
    .map(([al]) => al);
  // In the mask-free copy (forms known): a counter every self call steps by
  // the same constant is that much further on each later turn, and an array
  // the loop hands b, which b only reads and the loop does not write (the
  // copy's own check, lane_arrs), is the same array on each later turn.
  const ix = FL.ix?.roles && k === b && !fact("type", "Array") ? FL.ix : null;
  const ctrs = new Map(ix ? seg.params.flatMap((q, i) => {
    const fs = [...ix.forms.get(i) ?? []];
    const c = fs.length === 1 && seg.ks[i] === "w32"
      && /^\+(\d+)$|^@(\d+)$/.exec(fs[0]);
    return !c ? [] : c[1] ? [[q, `${c[1]}u`] as [string, string]]
      : ix.roles![Number(c[2])] === "same" && seg.ks[Number(c[2])] === "w32"
        ? [[q, seg.params[Number(c[2])]] as [string, string]] : [];
  }) : []);
  const arrs = kb.flatMap((kd, j) => kd === "box" ? [j] : []);
  const arr_ok = arrs.length === 0 || ix !== null && arrs.every((j) =>
    seg.params.includes(ws[j]) && seg.ks[seg.params.indexOf(ws[j])] === "box");
  const ok = new Set([...names, ...preds, ...seg.params.filter((_, i) =>
    !(st[i] & 6) && seg.ks[i] !== "box"), ...ctrs.keys(),
  ...arr_ok ? arrs.map((j) => ws[j]) : []]);
  const text = [...ls, ...ws.filter((_, j) => !arrs.includes(j))].join(" ");
  if ((arrs.length > 0 ? !arr_ok || k !== b
    : [...fk.lays.flatMap((l) => l.ks), ...fk.ret.ks].includes("box"))
    || kb.length > 32 || !lay_eq(fk.ret, fb.ret) || fact("lane", b)
    || /\be\b/.test(text)
    || (text.match(/\b_\w+/g) ?? []).some((id) => !ok.has(id))) {
    return;
  }
  const u = name_local(sc, "l");
  const c = cnt_of(b);
  const q = (f: (j: number) => string) => kb.map((_, j) => f(j));
  const each = (...lines: string[]) =>
    block(sc, `for (u32 l = 0; l < ${LANES}; l++) {`, () =>
      file_push(sc, ...lines));
  const hit = `${u}n && ${u}b - (${p} - 1) < ${LANES}${arrs.map((j) =>
    ` && ${ws[j]} == ${u}a${j}`).join("")}`;
  const used = [...ctrs.keys()].filter((q) => new RegExp(`\\b${q}\\b`)
    .test(text));
  const enter = (l: string, to: (j: number) => string) => [...preds.map(
    (al) => `Term ${al} = ${p} - 1 - ${l};`), ...l === "0" ? []
    : used.map((q) =>
      `u32 ${q} = (u32)(${u}k_${q} + ${ctrs.get(q)} * ${l});`),
  ...ls.map((x) => x.trim()),
    ...k === b ? q((j) => `${to(j).slice(1)} = ${ws[j]};`)
      : [`${emit_native(sc, k, b)}(${["e", u + "d", ...ws, ...q(to)]
        .join(", ")});`]];
  // over arrays, the rounds step b's mask-free copy (lanex_) once lanein_
  // finds each lane's turns in its arrays: clang reads the lanes' cells side
  // by side then (doitgen 0.33x the cycles). b's spin first: the lane
  // variants read its forms.
  const end = emit_native(sc, b), step = emit_native(sc, b, b);
  const [sx, inb] = arrs.length > 0 ? ["lanex_", "lanein_"].map((x) =>
    seg_ref(sc, name_id(x, b))) : [];
  const rn = fk.ret.ks.length;
  // an array's lanes run once the loop's copy (lane_arrs) and b (lane_check)
  // pass their checks: until then the gate reads 0
  const gate = arrs.length > 0 ? `/*lanes ${u}*/` : "";
  // there a word every lane enters with (it names no turn's own word) steps
  // as one word for all lanes once lane_check sees b hand it on as it is
  const own = new RegExp(`\\b(?:${[...preds, ...used, ...names.filter(
    (x): x is string => !!x), "l"].join("|")})\\b`);
  const uni = gate ? kb.flatMap((_, j) => j !== c && !arrs.includes(j)
    && !own.test(ws[j]) ? [j] : []) : [];
  if (gate) {
    FL.ix!.lanes.push({ u, arrs: arrs.map((j) => ws[j]), end, step,
      aj: arrs, uni,
      rets: fb.ret.ks.flatMap((kd, j) => kd === "box" ? [`${o}[${j}]`] : []) });
  }
  seg.pre.push("#if !DEVICE", `Term ${u}n = 0, ${u}b = 0, ${u}o[${LANES}][${
    rn}], ${u}d[${rn}];`, ...q((j) => `${lay_c(kb[j])} ${u}q${j}[${LANES}];`),
    ...arrs.map((j) => `Term ${u}a${j} = 0;`),
    `u32 ${u}w = 0;`, `if (${p} >= ${LANES}) {`,
    ...seg_text([...q((j) => `${lay_c(kb[j])} ${u}s${j};`),
      ...enter("0", (j) => `&${u}s${j}`), `${u}w = ${gate ? `${gate}1 && ` : ""
      }!__builtin_constant_p(${u}s${c}) && ${u}s${c} >= ${LANE_MIN};`], 1),
    "}", "#endif");
  file_push(sc, "#if !DEVICE");
  block(sc, `if (${u}w && !(${hit}) && ${p} >= ${LANES}) {`, () => {
    file_push(sc, `u32 ${u}e = 1;`,
      ...used.map((q) => `u32 ${u}k_${q} = ${q};`),
      ...arrs.map((j) => `${u}a${j} = ${ws[j]};`));
    each(...enter("l", (j) => `&${u}q${j}[l]`),
      `${u}e &= ${u}q${c}[l] == ${u}q${c}[0];`);
    file_push(sc, ...uni.map((j) =>
      `${lay_c(kb[j])} ${u}u${j} = ${u}q${j}[0];`));
    const round = (f: string) => block(sc,
      `for (Term n = ${u}e ? ${u}q${c}[0] : 0; n != 0; n--) {`, () =>
      each(`${f}(${["e", u + "d", ...q((j) => j === c ? "n"
        : arrs.includes(j) ? `${u}a${j}` : uni.includes(j)
          ? `/*uni ${u} ${j}*/${u}q${j}[l]` : `${u}q${j}[l]`),
      ...q((j) => `&${u}q${j}[l]`)].join(", ")});`));
    if (!inb) {
      round(step);
    } else {
      // A lane that would leave its arrays: over one, the rounds step
      // masked; over more, clang reads masked lanes one by one (doitgen
      // 2.2x), and each lane runs alone below. Without the masked rounds,
      // cholesky ran 1.05x the cycles of with, which never ran.
      file_push(sc, `u32 ${u}x = 1;`);
      each(`${u}x &= ${inb}(${["e", ...q((j) => arrs.includes(j)
        ? `${u}a${j}` : `${u}q${j}[l]`)].join(", ")});`);
      block(sc, `if (${u}x) {`, () => round(sx!));
      arrs.length === 1 && block(sc, `if (!${u}x) {`, () => round(step));
    }
    each(`if (${end}(${["e", u + "o[l]", ...q((j) => `${u}q${j}[l]`)]
      .join(", ")}) == 0) {`, "  return 0;", "}");
    file_push(sc, `${u}b = ${p} - 1;`, `${u}n = 1;`);
  });
  block(sc, `if (${hit}) {`, () => file_push(sc, ...fk.ret.ks.map((_, j) =>
    `${o}[${j}] = ${u}o[${u}b - (${p} - 1)][${j}];`)));
  seg.lines.push(seg.lines.pop() + " else");
  file_push(sc, "#endif");
}

// The lanes over an array run only when nothing but b touches the array
// in the loop's copy: each line naming it (or b's result word that holds it,
// or a copy of either) copies it, calls b, takes its location for a read, or
// is the lanes' own; no write goes through such a location.
function lane_arrs(seg: Seg, l: Lane): boolean {
  const lines = [...seg.pre, ...seg.lines];
  const al = new Set([...l.arrs, ...l.rets]);
  const copy = /^\s*(?:Term |u32 |u64 )?([\w[\]]+) = ([\w[\]]+);$/;
  for (let n = -1; n !== al.size;) {
    n = al.size;
    lines.forEach((x) => {
      const m = copy.exec(x);
      m && al.has(m[2]) && al.add(m[1]);
    });
  }
  const esc = (w: string) => w.replace(/[[\]]/g, "\\$&");
  const names = new RegExp(`(?<![\\w])(?:${[...al].map(esc).join("|")
    })(?![\\w[])`);
  const own = new RegExp(`\\b${l.u}\\w*`);
  const locs = new Set<string>();
  return lines.every((x) => {
    if (!names.test(x) || copy.test(x) || own.test(x)
      || x.includes(`${l.end}(e, `)) {
      return true;
    }
    const m = /^\s*Term (\w+) = blk_loc\(e\.mem, [\w[\]]+\);$/.exec(x);
    return m !== null && locs.add(m[1]) !== null;
  }) && !lines.some((x) => locs.has(/blk_write\(e\.mem, \w+, (\w+),/
    .exec(x)?.[1] ?? ""));
}

function lane_shut(lines: string[], u: string): void {
  lines.forEach((x, i) => lines[i] = x.replace(`/*lanes ${u}*/1`,
    `/*lanes ${u}*/0`));
}

// b's side, once every spin is emitted: its spin and lane variant (and the
// spins they call) read arrays and compute words, and call nothing else.
function lane_check(spins: Seg[]): void {
  const by = new Map(spins.map((s) => [s.fid, s]));
  const pure = (f: string, seen: Set<string>): boolean => {
    const s = by.get(f);
    if (seen.has(f)) {
      return true;
    }
    seen.add(f);
    return s !== undefined && [...s.lines.slice(1).join("\n")
      .matchAll(/\b([A-Za-z_]\w*)\s*\(/g)].every(([, c]) =>
      /^(?:ixin_\w+|blk_(?:loc|read|at|cls)|[fu]32_\w+|U32_BIN|WL_\w+|clz)$/
        .test(c) || /^(?:if|for|while|switch|return|HOT|sizeof)$/.test(c)
        || /^(?:spin|lane)_\w+$/.test(c) && pure(c, seen));
  };
  // the lane step's j-th word out is its j-th word in, through copies
  const same = (f: string, j: number): boolean => {
    const lines = by.get(f)?.lines ?? [];
    const set = new Map<string, Set<string>>();
    lines.forEach((x) => {
      const m = /^\s*(?:Term |u32 |u64 )?(\*?\w+) = (\w+);$/.exec(x);
      m && m[2] !== "0" && memo(set, m[1], () => new Set()).add(m[2]);
    });
    const from = (w: string, n: number): boolean => w === `r${j}` || n > 0
      && (set.get(w)?.size ?? 0) > 0 && [...set.get(w)!].every((y) =>
        from(y, n - 1));
    return from(`*lq${j}`, 16);
  };
  for (const l of FL.lanes) {
    const s = by.get(l.fid!);
    if (s && l.ok && (fact("type", "Array") || !pure(l.end, new Set())
      || !pure(l.step, new Set()) || !l.aj.every((j) => same(l.step, j)))) {
      lane_shut(s.lines, l.u);
    }
    for (const j of s && l.ok ? l.uni.filter((j) => same(l.step, j)) : []) {
      const w = `/*uni ${l.u} ${j}*/${l.u}q${j}[l]`;
      s!.lines = s!.lines.map((x) => x.split(w).join(`${l.u}u${j}`));
    }
  }
}

// A foreign def's last parameter, past its live ones, is its continuation k.
function emit_open(k: Name, lend: boolean[] = [],
  mine: boolean[] = []): [Scope, Val[]] {
  const sc = scope_new();
  const { live, lays, ret } = fun_of(k);
  const vals = def_vals(k, lays.map((l, i) => l.ks.map(() =>
    name_local(sc, live[i]?.[1] ?? "k"))), lend, mine);
  return [{ ...sc, seg: seg_new(k, ret, vals), def: k },
    grp_vals(sc, k, vals)];
}

// Def k's parameters over the words ws, as k holds them: a borrowed one is
// rooted in its own key, but for a slot's array word, which is k's; a lent
// one, in a lent copy, is "+".
function def_vals(k: Name, ws: string[][], lend: boolean[] = [],
  mine: boolean[] = []): Val[] {
  const brw = brw_of(k).map((b, i) => b && !mine[i]);
  const vals = fun_of(k).lays.map((l, i) => val_new(ws[i], l, l.ks.map((_, j) =>
    lend[i] ? "+" : brw[i] && !(j === 0 && slot_q(k, i)) ? arg_key(k, i)
      : null)));
  vals.forEach((v, i) => brw[i] && slot_q(k, i)
    && (FL.slots.add(arg_key(k, i)), arr_mark(v.ws[0], [arg_key(k, i)])));
  return vals;
}

// kept: a loop's borrowed copy, entered where its lent parameter is shared
// (emit_match); its self jumps keep the parameter borrowed (emit_args)
// How many of the lines name each word, but to free a spare (a free marked
// for a call that may be handed the spare names it).
function word_uses(ls: string[]): Map<string, number> {
  const n = new Map<string, number>();
  ls.forEach((l) => /^ *spare_free\([^/]*$/.test(l)
    || new Set(l.match(/\b[_a-z]\w*/g)).forEach((w) =>
      n.set(w, (n.get(w) ?? 0) + 1)));
  return n;
}

// A cons beside the free of a node taken has the node (pk_cons_in), which a
// list of nodes goes on in: the last one's, or a map's.
function pk_reuse(ls: string[]): string[] {
  const out: (string | null)[] = [...ls];
  const sp = (l: string) => l.length - l.trimStart().length;
  // the line a step from j that always runs with it, past a call's error exit
  const next = (j: number, by: number) => {
    j += by;
    if (by < 0 && ls[j]?.trim() === "}" && ls[j - 1].trim() === "return 0;") {
      j -= 2;
    }
    return /^ *((HOT )?if \(spin_|[^{}]*$)/.test(ls[j] ?? "}")
      && !/\b(return|WL_\w+)\b/.test(ls[j]) ? j : -1;
  };
  ls.forEach((l, i) => {
    const m = l.match(/^ *spare_free\(e, 1, (\w+)\);$/);
    for (const by of m ? [-1, 1] : []) {
      for (let j = next(i, by); out[i] && ls[j] && sp(ls[j]) === sp(l);
        j = by > 0 && ls[j].endsWith("{") ? -1 : next(j, by)) {
        const at = out[j]?.lastIndexOf("pk_cons2(e, CID_") ?? -1;
        if (at >= 0) {
          const x = out[j]!;
          let k = at + 9;
          for (let n = 1; n > 0; n += x[k] === "(" ? 1 : x[k] === ")" ? -1 : 0) {
            k++;
          }
          out[j] = `${x.slice(0, at)}pk_cons_in(${x.slice(at + 9, k)}, ${
            m![1]})${x.slice(k + 1)}`;
          out[i] = null;
        }
      }
    }
  });
  return out.filter((l) => l !== null);
}

// A segment's lines, its loop over Strings by cursor; elsewhere a take or a
// view whose rest is dropped at once or never read reads the char alone.
function pk_lines(seg: Seg): string[] {
  const ls = pk_loop(seg), out: string[] = [];
  const uses = word_uses(ls), gone = new Set<string>();
  const free = (w: string) => `spare_free(e, 1, ${w});`;
  for (let i = 0; i < ls.length; i++) {
    const m = ls[i + 1]?.match(
      /^( *)u64 (\w+) = \(?pk_(take|view)\w*\(e, (\w+), \w+, 1, 1, \w+, 1\)/);
    const own = m?.[3] === "take";
    const g = m && ls[i + 3].trim().split(" ")[1];
    if (m && uses.get(m[2]) === 1
      && uses.get(g!) === (own ? 2 : 1)
      && (!own || ls[i + 4].trim() === `term_sink(e, ${g});`)) {
      out.push(`${m[1]}u32 ${ls[i + 2].trim().split(" ")[1]} = pk_char(e.mem, ${
        m[4]});`, ...own ? [`${m[1]}pk_sink(e, ${m[4]});`] : []);
      gone.add(free(m[2]));
      i += own ? 4 : 3;
    } else {
      out.push(ls[i]);
    }
  }
  return gone.size > 0 ? out.filter((l) => !gone.has(l.trim())) : out;
}

// A callee of one site is clang's to inline; a cursor loop makes it two, so
// there its call is HOT, and so are the calls of one site in it. (A near
// loop's sites are its far one's, whose two copies, as a segment's, count as
// one.)
function pk_hot(segs: Seg[]): void {
  const two = (s: Seg) => s.lines.findIndex((l) => l.includes("PK_OUT("));
  const near = (s: Seg) => two(s) < 0
    && s.lines.some((l) => l.includes("DEV u8* _pk_q0"));
  const n = new Map<string, number>();
  for (const s of segs.filter((s) => !near(s))) {
    const one = two(s) < 0 ? 2 : 1;
    s.lines.forEach((l) => [...l.matchAll(/\b(spin_\w+)\(e,/g)].forEach((m) =>
      n.set(m[1], (n.get(m[1]) ?? 0) + one)));
  }
  const todo = segs.filter((s) => near(s) || two(s) >= 0 && !s.native);
  const by = new Map(segs.filter((s) => s.native).map((s) => [s.fid, s]));
  for (const s of todo) {
    const end = two(s) < 0 ? s.lines.length : two(s);
    s.lines = s.lines.map((l, i) => i >= end ? l : l.replace(
      /^( *)(if \((spin_\w+)\(e,)/, (x, pad, c, f) => {
        const g = by.get(f);
        if (n.get(f) !== 2) {
          return x;
        }
        g && !todo.includes(g) && todo.push(g);
        return `${pad}HOT ${c}`;
      }));
  }
  // Clang's time grows faster than the conses inline in one function: a match
  // on many Strings with 2,600 took it 76 s, and 2 s as calls. So one with over
  // 128, those of its callees of one site too, calls them all. (The benchmarks
  // have 107 at most; past the limit a cons is a call, and nothing else.)
  const cons = /\bpk_cons(?=(?:2|_in)\()/g;
  const size = new Map<Seg, number>(), far = new Set<Seg>();
  const subs = (s: Seg) => s.lines.flatMap((l) =>
    [...l.matchAll(/\b(spin_\w+)\(e,/g)].flatMap((m) =>
      n.get(m[1]) === 2 ? by.get(m[1]) ?? [] : []));
  const count = (s: Seg): number => size.get(s) ?? (size.set(s, 0),
    size.set(s, subs(s).reduce((z, c) => z + count(c),
      s.lines.join().match(cons)?.length ?? 0)), size.get(s)!);
  const call = (s: Seg): void => {
    if (!far.has(s)) {
      far.add(s);
      subs(s).forEach(call);
      s.lines = s.lines.map((l) => l.replace(cons, "pk_far"));
    }
  };
  segs.filter((s) => count(s) > 128).forEach(call);
}

// A native spin with a cursor loop is that loop alone, short enough to
// inline, and calls the whole (all) for a list of nodes or a turn that
// starts over.
function pk_near(seg: Seg, name: Name, all: Seg): Seg[] {
  const ls = seg.ks.some(arr_q) ? [] : pk_lines(seg);
  const n = ls.indexOf("}") - 2;
  if (n < 0 || ls[n] !== "  PK_OUT(_pk_e)") {
    return [all];
  }
  const far = name_id("", name + " far");
  const sig = (x: string, y: string) => all.head!
    .replace(/^.*? Term \w+/, `${x} Term ${y}`);
  return [{ ...all, fid: far, head: sig("SLOW", far),
    lines: [sig("SLOW", far) + " {", ...all.lines.slice(1)] },
  { ...all, head: sig("INLINE", name), refs: new Set([...all.refs, far]),
    lines: [sig("INLINE", name) + " {",
    ...seg_text([...seg_take(seg), ...ls.slice(0, n), "  if (_pk_e) {",
      "    return 1;", "  }", "}",
      `return ${far}(${["e", "o", ...seg.params].join(", ")});`], 1), "}"] }];
}

function emit_native(sc: Scope, k: Name, to?: Name,
  lend: boolean[] = [], kept = false,
  sp?: { cls: number; k?: Name; map?: number[] },
  mine: boolean[] = []): string {
  const base = k + lend.map((l, i) => l ? "~" + i : "").join("")
    + mine.map((m, i) => m ? "~o" + i : "").join("")
    + (kept ? "~kept" : "");
  const at = sp ? `@${sp.cls}.${sp.k}.${sp.map?.join(".")}` : "";
  const key = base + at;
  const name = name_id(to ? "lane_" : "spin_", at ? base + "_s"
    + memo(FL.sps, key, () => FL.sps.size) : key);
  memo(FL.units, (to ? "lane " : "spin ") + key, (n) => FL.nats.set(name,
    unit_new(n, () => {
    const go = (first = false) => {
      // a pass names its words as the last did: what those lent is not its
      FL.unit!.arrs.clear();
      const [sl, vals] = emit_open(k, lend, mine);
      nv_params(k, vals);
      const seg = Object.assign(sl.seg, { fid: name, native: true, lane: to,
        kept: kept ? lend.indexOf(true) : undefined, puts: new Map(),
        mine: mine.some(Boolean) ? mine : undefined });
      const pw = vals.flatMap((v) => v.ws);
      if (sp) {
        sl.spares.push({ cls: sp.cls, name: "r_sp", taken: !sp.map, k: sp.k,
          ws: sp.map?.map((i) => i < 0 ? null : pw[i]) });
      }
      emit_body(sl, fun_of(k).h!, tld_of(k).T, vals,
        val_new(seg.ret.ks.map((_, j) => `o[${j}]`), seg.ret));
      // a native's returns keep its spares (each arm of a match frees its
      // own): the cell it was handed and used on no path is freed last
      if (sp) {
        spare_flush(sl);
      }
      if (sp && seg.spin) {
        die("a spare passed to a native that loops: " + k);
      }
      // result word j is parameter word i on every return (pts); a pass that
      // finds otherwise, or another i, rules j out for good (npts), and is a
      // fact (another round) if a caller may have read it
      // the first pass tells: the others say the same
      FL.ptd.add(name);
      first && seg.ret.ks.forEach((_, j) => {
        const w = seg.puts.get(j), key = name + " " + j;
        const i = w && !seg.reas?.has(w) ? pw.indexOf(w) : -1;
        const at = FL.pts.get(key);
        if (seg.spin || to || i < 0 || (at !== undefined && at !== i)) {
          if (at !== undefined && !FL.npts.has(key)) {
            fact_add("npt", key);
          }
          FL.npts.add(key);
        } else if (!FL.npts.has(key)) {
          FL.pts.set(key, i);
        }
      });
      return seg;
    };
    // a lane variant makes no self call: its forms are its spin's
    const ix: Ix = FL.ix = { forms: new Map(to ? seen(FL.forms, k) : []),
      roles: null, info: new Map(), conds: [], tmps: new Map(),
      exs: new Map(), outs: new Map(), inl: 0, seen: false, lanes: [],
      over: new Map(), far: 0 };
    const first = go(true);
    // with helpers, the forms are read again off a pass that opens them
    const pass = () => {
      ix.conds = [];
      ix.far = 0;
      ix.vary = false;
      ix.info.clear();
      ix.outs.clear();
      ix.over.clear();
      ix.lanes = [];
      ix.inl = ix.seen ? IX_INL : 0;
      return go();
    };
    // a lane variant steps once: its helpers are emitted in place
    const seg = to && !FL.js && ix.seen ? pass() : first;
    // a loop calls it with every bound of the whole loop checked (ix_over);
    // one of over IX_SMALL lines that does not loop gets no such copy, and
    // a loop past IX_BIG lines, its helpers in place, none (powerwindow's
    // 3,000-line step: 1.36x the time). Copies start in the second round, once
    // each callee came before.
    const loops = seg.lines.some((x) => x.includes("WL_AGAIN"));
    !to && seg.lines.length > (loops ? IX_BIG : IX_SMALL)
      && fact_add("ixz", name);
    const wish = !FL.js && !to && fact("ixw", name)
      && !FL.facts.has("ixz " + name);
    const cd = !FL.js && (seg.spin || to || wish)
      && !FL.facts.has("ixz " + name) && (ix_roles(ix, seg) || wish)
      && fact("deep");
    let open = seg;
    if (cd && seg.spin && ix.seen) {
      ix.forms.clear();
      ix.roles = null;
      open = pass();
      ix_roles(ix, seg);
    }
    const { wide, srch } = cd && seg.spin ? ix_turns(open, ix)
      : { wide: false, srch: false };
    srch && fact_add("ixs", name);
    // a long loop makes no checks for its callees: its copy for them costs
    // more than their masks (cubic's 776-line run loop: 1.17x the time)
    ix.hold = open.lines.length > IX_SMALL;
    let bare = cd && open.lines.length <= IX_BIG ? pass() : seg;
    if (ix.over.size > 0 && bare.lines.length > IX_SMALL) {
      ix.hold = true;
      bare = pass();
    }
    const drop = () => {
      bare = seg;
      ix.conds.splice(0);
      ix.over.clear();
    };
    // a loop that writes and reads two arrays or more (a block never
    // moves, shared or not) emits its mask-free copy once more, each array
    // of words through its own base: clang tells one base's cells from
    // another's (and from the heap's) once told they are apart; not with a
    // read along a stride, which clang would gather (syrk 1.15x the cycles)
    // Nor where the loop hands one of those arrays to a call: the callee
    // reads it through the heap, beside the base (ocaml-game-of-life's row
    // loop, its neighbour count in place: 1.18x the time).
    const lent = (s: Seg) => [...s.lines.join("\n").matchAll(
      /\b(?:spin|lane)_\w+\([^\n]*/g)].some((m) => [...ix.arrs ?? []]
      .some((a) => m[0].includes(`== h${a} ? q${a}`)));
    const route = bare !== seg && seg.spin && ix.wr
      && (ix.arrs?.size ?? 0) > 1 && !ix.stride && !lent(bare);
    if (route) {
      ix.rt = true;
      bare = pass();
    }
    // (lanes over an array may need its base: spectral-norm's rows)
    const laned = (l: Lane) => ix.conds.length > 0 && lane_arrs(bare, l);
    const lanes = ix.lanes.some(laned);
    // A loop gets a copy for a reason, or none: clang can run its turns side
    // by side (wide) or whole, unrolled (a literal count); it reads arrays
    // through their own bases, runs lanes, checks once for calls it makes, or
    // drops IX_MANY masks a turn. Else each turn waits on the last, and its
    // masks run beside that for free (ocaml-nbody's pair loop, with a root
    // and a division a turn: 1.14x the time with the copy). The last three
    // want most of the turn's masks gone: with more helpers left as calls
    // (IX_INL) than checks, they stay (petrinet's 30 firings, 11 in place:
    // 1.06x the time); and a loop of a few turns, a constant count, wants an
    // index that varies: the mask of a constant one runs before the loop, for
    // less than the checks (ndes' rounds, 16 a call: 1.06x the time).
    // Nor does a loop that checks nothing for its callees and calls,
    // unchecked, a loop with a copy of its own: the inner copy holds the
    // gain, and both in one function cost more (nbody's pair loop in its
    // body loop: 2.27x the time). (A call whose countdown is a literal under
    // IX_RUN runs no copy.)
    const inner = () => bare.lines.some((x) => [...x.matchAll(
      /(?:^|\n)\s*(?:HOT )?if \((spin_\w+)\(e,/g)].some((m) => {
      const d = [...Array(8).keys()].find((i) =>
        fact("ixb", m[1] + " " + i));
      return m[1] !== name && d !== undefined && !(Number(/^(\d+)ull$/.exec(
        call_args(x, m.index + m[0].length)[1 + d] ?? "")?.[1]) < IX_RUN);
    }));
    if (bare !== seg && seg.spin && (!wish && ix.over.size === 0 && !lanes
      && inner()
      || !(wide || lanes || ix.over.size > 0 || !srch
        && ix.far < 2 && ix.inl + ix.conds.length >= 0
        && (fact("ixk", name) ? ix.vary : route
          || ix.conds.length >= IX_MANY)))) {
      drop();
    }
    // the callees it would check for are asked for their copies ("ixw")
    ix.wants?.forEach((n) => fact_add("ixw", n) && FL.asks.push(n));
    // (one too long is dropped for good: "ixz" tells its callers)
    if (wish && bare.lines.length > (loops ? IX_BIG : IX_SMALL)) {
      fact_add("ixz", name);
      drop();
    }
    const want = wish && bare !== seg;
    seg.spin && seen(FL.forms.set(k, ix.forms), k);
    FL.ix = null;
    // a result word that is an array parameter, the same for the whole loop
    for (const j of FL.js || to ? [] : seg.ret.ks.keys()) {
      const got = ix.outs.get(`o[${j}]`);
      if (got?.p !== undefined && got.add === 0 && seg.ks[got.p] === "box"
        && (!seg.spin || ix.roles?.[got.p] === "same")) {
        fact_add("ixr", `${name} ${j} ${got.p}`);
      }
    }
    for (const l of bare === seg ? [] : ix.lanes) {
      l.fid = name;
      l.ok = laned(l);
      FL.lanes.push(l);
      l.ok || lane_shut(bare.pre, l.u);
    }
    bare.refs.forEach((r) => seg.refs.add(r));
    // each copy opens with its own lanes (pre)
    const loop = (s: Seg, tab: number) => [...seg_text([...s.pre,
      s.spin ? "WL_RUNS" : "for (;;) {"], tab), ...seg_text(pk_lines(s), tab + 1),
    ...seg_text(["break;", s.spin ? "WL_RAN" : "}"], tab)];
    const top = seg_text([...seg.ks.flatMap((kd, i) =>
      arr_q(kd) ? [`Term h${i} = r${i};`] : []), ...seg_take(seg)], 1);
    // the routed copy runs when every two of its arrays' words are apart
    // (a fork's handles are not): their bases are separate storage then
    const rs = ix.rt ? [...ix.arrs!] : [];
    const ps = rs.flatMap((x, i) => rs.slice(i + 1).map((y) => [x, y]));
    ix.conds.length > 0 && ps.forEach(([x, y]) =>
      ix.conds.push(`blk_apart(e.mem, r${x}, r${y})`));
    const apart = [...rs.map((x) => `DEV u64* B${x} = blk_base(e.mem, r${x});`),
      ...ps.map(([x, y]) => `BLK_APART(B${x}, B${y});`)];
    // at the entry a word's bounds are the word
    const entry = (x: string) => x.replace(/\bR(\d+)\b/g, "r$1");
    const [tmps, all, more, over] = ix_text(ix, [ix.conds,
      [...ix.over.values()]], entry);
    const ok = !to && bare !== seg && all.length + over.length > 0;
    ok && fact_add("ixb", name);
    ok && loops && fact_add("ixb", name + " " + ix.roles!.indexOf("down"));
    const overs = [...more, ...over.map((x, i) => `u32 x${i} = ${x};`)];
    // the device runs the masked copy alone: its length is the spin's
    const masked = [...top, ...loop(seg, 1), "  return 1;", "}"];
    const text = masked.join("\n");
    const far = text.length + 1 >= SPIN_FAR;
    const q = to || !far ? "INLINE"
      : seg.spin && /\bf32_(?:unbox|rewrap)\(/.test(text) ? "FAR" : "DFAR";
    const sig = (q: string, n: string) => `${q} Term ${n}(Env e, THR Term* o${
      sp ? ", u64 r_sp" : ""}${seg.ks.map((kd, i) => `, ${lay_c(kd)} r${i}`
        + (arr_q(kd) ? `, u64 q${i}` : "")).join("")}${
      to ? fun_of(to).lays.flatMap((l) => l.ks).map((kd, i) =>
        `, THR ${lay_c(kd)}* lq${i}`).join("") : ""})`;
    const head = sig(q, name);
    let body = masked;
    if (to) {
      // the lane step mask-free (lanex_), and lanein_: every bound of every
      // turn from these words under its array's size; with no bound, it
      // never holds
      const ok = all.length > 0 && bare !== seg;
      const [x, c] = [name_id("lanex_", k), name_id("lanein_", k)];
      const hc = `INLINE u32 ${c}(Env e${seg.ks.map((kd, i) =>
        `, ${lay_c(kd)} r${i}`).join("")})`;
      FL.unit!.segs.push({ ...seg, fid: x, head: sig("INLINE", x), ix: 0,
        lines: [sig("INLINE", x) + " {", ...top, ...loop(ok ? bare : seg, 1),
          "  return 1;", "}"] }, { ...seg, fid: c, head: hc, ix: 0, lines: [
        hc + " {", ...seg_text(ok ? tmps : [], 1),
        `  return ${ok ? all.join("\n    & ") : 0};`, "}"] });
    } else if (want && (ok || fact("ixh", name))) {
      fact_add("ixh", name);
      // spin_g_ix is g's copy alone, run where ixin_g finds g's checks hold
      // for every call of the loop calling it, over the bounds of the words
      // it passes; spin_g runs it once they hold for this one. A g that
      // does not loop has its callees' checks in ixin_g too: its copy runs
      // once per call, too short to pay for checks of its own.
      const n = ix_name(name), into = ix_name(name, "ixin_");
      const down = ix.roles!.indexOf("down");
      const [, , os, xs] = ix_text(ix, [[], [...ix.over.values()]], entry);
      FL.unit!.segs.push({ ...seg, fid: n, head: sig(q, n), ix: 0, lines: [
        sig(q, n) + " {", ...seg_text(loops ? [...os, ...xs.map((x, i) =>
          `u32 x${i} = ${x};`)] : xs.map((_, i) => `u32 x${i} = 1;`), 1),
        ...top, ...seg_text(apart, 1), ...loop(bare, 1), "  return 1;",
        "}"] });
      const [ts, cs] = ix_text(ix, [loops ? ix.conds : [...ix.conds,
        ...ix.over.values()]], (x) => x
        .replace(/\(u64\)R(\d+)\b/g, "h$1").replace(/\(u64\)r(\d+)\b/g, "l$1")
        .replace(/\br(\d+)\b/g, "l$1"));
      // the words these checks need bounds of, and the arrays ("ixu")
      const used = [...new Set([...ts, ...cs].join("\n").match(
        /\b[lh]\d+\b/g) ?? [])].filter((x) =>
        (x[0] === "l") === (seg.ks[+x.slice(1)] === "box"));
      used.forEach((x) => fact_add("ixu", `${name} ${x.slice(1)}`));
      const held = used.filter((x) => x[0] === "l").map((x) => x + " && ");
      const hc = `INLINE u32 ${into}(Env e${seg.ks.map((kd, i) => kd === "box"
        ? `, Term l${i}` : `, u64 l${i}, u64 h${i}`).join("")})`;
      FL.unit!.segs.push({ ...seg, fid: into, head: hc, ix: 0, lines: [
        hc + " {", ...seg_text(ok ? ts : [], 1),
        `  return ${ok ? [...held, cs.length > 1 ? "("
          + cs.join("\n    & ") + ")" : cs[0] ?? 1].join("") : 0};`, "}"] });
      // a loop keeps its own copy in place too: a call to its copy apart
      // runs slower (wordcount's merge on #61 alone: 1.5x the time)
      if (seg.spin && down >= 0) {
        body = [`  if (!DEVICE && r${down} >= ${IX_RUN}) {`,
          ...seg_text(tmps, 2), `    if (${all.join("\n      & ") || 1}) {`,
          ...seg_text(overs, 3), ...seg_text(top, 2), ...seg_text(apart, 3),
          ...loop(bare, 3),
          "      return 1;", "    }", "  }", ...masked];
      }
    } else if (all.length + over.length > 0) {
      // The mask-free copy runs when the countdown allows IX_RUN steps and
      // every check holds; its checks are computed there, so a short loop
      // pays one test. One test of all the checks: a chain of && reads to
      // clang as a copy that runs once in 2^n, too cold to inline into.
      body = [`  if (!DEVICE && r${ix.roles!.indexOf("down")} >= ${IX_RUN}) {`,
        ...seg_text(tmps, 2), `    if (${all.join("\n      & ") || 1}) {`,
        ...seg_text(overs, 3), ...seg_text(top, 2), ...seg_text(apart, 3),
        ...loop(bare, 3),
        "      return 1;", "    }", "  }", ...masked];
    }
    // a spin short enough to inline masked stays inlined with its copy
    // (ALWAYS): clang called it once the copy grew it, and lost what its
    // caller knew (linearrec's bump: 1.41x the time)
    const keep = q === "INLINE" && body !== masked
      && text.split("\n").length <= IX_KEEP;
    const hd = keep ? sig("ALWAYS", name) : head;
    const whole = { ...seg, head: hd, lines: [hd + " {", ...body],
      ix: body.length - top.length - loop(seg, 1).length - 2 };
    FL.unit!.segs.push(...to || sp || body !== masked ? [whole]
      : pk_near(seg, name, whole));
    const st = [...seg.st].map((x) => x ?? 0);
    if (to) {
      far && fact_add("lane", k);
    } else if (seg.spin && st.includes(2) || FL.cnts.has(k)) {
      seen(FL.cnts.set(k, seg.spin ? st : []), k);
      fact_add("cnt", k + " " + st);
    }
  })).get(name)!);
  return seg_ref(sc, name);
}

// Array.set(a, i, v) where v holds the value lent from a[i], which nothing
// uses after: the value moves out of the slot, so the set drops nothing.
function place_take(sc: Scope, [a, i, v]: HTerm[]): boolean {
  if (a.$ !== "Var" || i.$ !== "Var") {
    return false;
  }
  const at = [a, i].map((x) => sc.uses.get(probe_of(x))?.val.ws[0]);
  const got = [...sc.uses].filter(([p, b]) => b.val.rs.some((r) => {
    const pl = r === null ? undefined : FL.unit!.places.get(r);
    return pl !== undefined && pl[0] === at[0] && pl[1] === at[1]
      && has(FL.locals, pl[1]) && b.val.ws.includes(pl[2])
      && FL.unit!.arrs.get(pl[0])!.every((q) =>
        FL.unit!.places.get(q)?.[2] === pl[2]);
  }) && rest_use([v], p) >= b.n && rest_use(sc.rest, p) === 0);
  got.forEach(([p, b]) =>
    sc.uses.set(p, { ...b, val: val_new(b.val.ws, b.val.lay) }));
  return got.length === 1;
}

// Ix
// ==

// An Array index wraps: blk_at masks it by the block's size, which keeps
// clang from reading and writing a loop's cells side by side. A spin whose
// index has a bound that is fixed for the loop (iv, by the operator) is
// emitted twice: once without the masks, entered when every bound is under
// its array's size, and once as before.

const IX_MAX = "0xFFFFFFFFull";

const IX_RUN = 16;

const IX_ANY: Iv = { lo: "0ull", hi: IX_MAX };

const IX_INL = 32;

const IX_HOST = 8192;

// A native that does not loop gets a copy for loops that call it only up to
// IX_SMALL lines: past that its own masks cost little, and its copy costs
// clang (tacle/lift's 1,800-line command step).
const IX_SMALL = 256;

// A spin of up to IX_KEEP lines masked is inlined with its copy (ALWAYS).
const IX_KEEP = 64;

// A loop gets a copy up to IX_BIG lines, its helpers in place (statemate's
// 100-step loop, 8,000 lines with its step, took its state machine's call out
// of line: 10x the time).
const IX_BIG = 2048;

// Masks a turn that pay for a copy on their own.
const IX_MANY = 5;

// A spin inlined with its copy (ALWAYS) stays so only where a native calls
// it: a plain function's call runs once, and the spin in it costs it its
// registers (bsort's runs, called by its work loop: 4x the time). One of up
// to IX_SMALL lines, where two calls do: a lone one clang inlines anyway,
// after it simplified the spin on its own (complex_updates' offset, forced
// before: 1.05x the time). A longer one, where each call passes a constant
// for a word the loop keeps, which makes it a shorter loop (palindrome's
// fold, on odd or even: 0.63x the time); else it only costs its caller's
// loop registers (seam-carve-index's row: 1.12x).
function ix_keep(segs: Seg[]): void {
  // each one's lines and the spins it calls, HOT or not
  const of = new Map(segs.map((s) => [s.fid, s]));
  const has = new Map(segs.map((s) => {
    const text = s.lines.join("\n");
    return [s, { n: text.split("\n").length, cs: [...text.matchAll(
      /(HOT if \()?\b(spin_\w+)\(e,/g)].filter((m) => of.has(m[2])).map((m) =>
      ({ hot: !!m[1], to: of.get(m[2])! })) }];
  }));
  const at = new Map<Seg, Seg[]>();
  has.forEach(({ cs }, s) => cs.forEach(({ to }) =>
    memo(at, to, () => []).push(s)));
  const call = (s: Seg) => {
    s.head = s.head!.replace(/^ALWAYS /, "INLINE ");
    s.lines[0] = s.lines[0].replace(/^ALWAYS /, "INLINE ");
  };
  // whether each call passes a constant as word i, or a function that does
  // not loop hands one on
  const known = (s: Seg, i: number): boolean => {
    const xs = [...new Set(at.get(s) ?? [])].flatMap((c) => [...c.lines
      .join("\n").matchAll(new RegExp(`\\b${s.fid}\\(e,`, "g"))].map((m) =>
      [c, ix_arg(s, call_args(m.input, m.index + m[0].length).slice(1), i)
      ] as const));
    return xs.length > 0 && xs.every(([c, x]) => /^\d+(?:ull)?$/.test(x)
      || !c.spin && c.params.includes(x) && known(c, c.params.indexOf(x)));
  };
  for (const s of segs.filter((s) => s.head?.startsWith("ALWAYS "))) {
    const by = (at.get(s) ?? []).filter((c) => c !== s);
    const n = has.get(s)!.n;
    if (!by.some((c) => c.native) || (n > IX_SMALL ? !s.params.some((p, i) =>
      s.ks[i] !== "box" && !s.lines.some((x) =>
        x.includes(` r${i} = `) && !x.includes(` r${i} = ${p};`))
      && known(s, i)) : by.length === 1)) {
      call(s);
    }
  }
  // and a function with the spins it inlines stays under IX_HOST lines: its
  // biggest ALWAYS spin is called instead (quicksort's vector load, 151 lines
  // in 31 calls, grew one to 16,052: clang took 4.9x the time)
  const ins = (s: Seg) => has.get(s)!.cs.filter(({ hot, to }) => hot
    || to.head!.startsWith("ALWAYS ")).map(({ to }) => to);
  const size = new Map<Seg, number>();
  const grow = (s: Seg): number => memo(size, s, () => (size.set(s, 0),
    ins(s).reduce((n, c) => n + grow(c), has.get(s)!.n)));
  for (const top of segs) {
    while (grow(top) > IX_HOST) {
      const all = new Set<Seg>();
      const mark = (s: Seg): void => ins(s).forEach((c) =>
        all.has(c) || (all.add(c), mark(c)));
      mark(top);
      const big = [...all].filter((s) => s.head!.startsWith("ALWAYS "))
        .sort((x, y) => grow(y) - grow(x))[0];
      if (!big) {
        break;
      }
      call(big);
      size.clear();
    }
  }
  size.clear();
}

// A copy whose countdown is under IX_RUN at every call never runs: it goes
// (tacle/ludcmp's updates of a row of 5: 1.10x the time with their copies).
// The most a native's word may be comes from the words its calls pass, read
// off the C.
function ix_most(segs: Seg[]): void {
  type R = [number, number];
  const ANY: R = [0, Infinity], W = 0xFFFFFFFF;
  const calls = new Map<string, [Seg, string[]][]>();
  const text = new Map(segs.map((s) => [s, s.lines.join("\n")]));
  text.forEach((x, s) => {
    for (const m of x.matchAll(/\b((?:spin|lane)_\w+)(?:\/\*\S*\*\/)?\(e,/g)) {
      memo(calls, m[1], () => []).push([s, call_args(x, m.index + m[0].length)
        .slice(1)]);
    }
  });
  const sets = new Map<Seg, Map<string, Set<string>>>();
  const defs = (s: Seg, v: string) => [...memo(sets, s, () => {
    const out = new Map<string, Set<string>>();
    for (const [, w, x] of text.get(s)!.matchAll(
      /\b(\w+) = ([^;]*);/g)) {
      memo(out, w, () => new Set()).add(x);
    }
    return out;
  }).get(v) ?? []];
  const join = (rs: R[]): R => rs.length === 0 ? ANY
    : [Math.min(...rs.map((r) => r[0])), Math.max(...rs.map((r) => r[1]))];
  const got = new Map<string, R>();
  // a word's range, while it is asked for, is any: a loop's own steps
  const once = (key: string, f: () => R): R => {
    if (!got.has(key)) {
      got.set(key, ANY);
      got.set(key, f());
    }
    return got.get(key)!;
  };
  const range = (s: Seg, x: string): R => {
    const n = /^(\d+)(?:ull)?$/.exec(x);
    const c = /^\((u32|u64|Term)\)(.*)$/.exec(x) ?? /^(\()(.*)\)$/.exec(x);
    const m = /^U32_BIN\((\w+), (\S+), (\w+)\)$/.exec(x);
    const d = /^\((\w+) - (\d+)\)$/.exec(x);
    if (n) {
      return [Number(n[1]), Number(n[1])];
    }
    if (d) {
      const [lo, hi] = range(s, d[1]);
      return [Math.max(lo - Number(d[2]), 0), Math.max(hi - Number(d[2]), 0)];
    }
    if (m) {
      const [a, b] = [range(s, m[1]), range(s, m[3])];
      const r: R = m[2] === "+" ? [a[0] + b[0], a[1] + b[1]]
        : m[2] === "-" ? [a[0] - b[1], a[1] - b[0]]
        : m[2] === "*" ? [a[0] * b[0], a[1] * b[1]]
        : m[2] === "&" ? [0, Math.min(a[1], b[1])]
        : /^(?:>>|\/)$/.test(m[2]) ? [0, a[1]] : ANY;
      return r[0] >= 0 && r[1] <= W ? r : ANY;
    }
    if (c) {
      const r = range(s, c[2]);
      return c[1] !== "u32" || r[1] <= W ? r : ANY;
    }
    const i = s.native ? s.params.indexOf(x) : -1;
    return i >= 0 ? word(s, i) : s.params.includes(x) || !/^_\w+$/.test(x) ? ANY
      : once(s.fid + " " + x, () => join(defs(s, x).map((y) => range(s, y))));
  };
  // parameter word i of s: what its calls pass, and what its loop leaves:
  // itself, less some, or up by a constant a turn
  const word = (s: Seg, i: number): R => once(s.fid + " " + s.params[i],
    () => {
      const p = s.params[i];
      let [lo, hi] = join((calls.get(s.fid) ?? []).filter(([c]) => c !== s)
        .map(([c, xs]) => range(c, ix_arg(s, xs, i))));
      for (const x of defs(s, "r" + i)) {
        const ys = defs(s, x), y = ys.length === 1 ? ys[0] : x;
        const up = /^U32_BIN\((\w+), \+, (\d+)ull\)$/.exec(y);
        if (y.startsWith(`(${p} - `)) {
          lo = 0;
        } else if (up?.[1] === p) {
          hi += Number(up[2]) * Math.min(...s.params.map((_, j) =>
            down(s, j) ? word(s, j)[1] : Infinity));
        } else if (x !== p) {
          return ANY;
        }
      }
      return hi <= W ? [lo, hi] : ANY;
    });
  // whether word j is a countdown: each turn takes some off it
  const down = (s: Seg, j: number): boolean => {
    const xs = defs(s, "r" + j).map((x) => defs(s, x).join());
    return xs.length > 0 && xs.every((x) => x.startsWith(`(${s.params[j]} - `));
  };
  for (const s of segs) {
    const d = /^  if \(!DEVICE && r(\d+) >= /.exec(s.lines[1] ?? "");
    if (s.ix && d && word(s, Number(d[1]))[1] < IX_RUN) {
      s.lines.splice(1, s.ix);
      s.ix = 0;
      s.refs = new Set([...s.refs].filter((r) =>
        s.lines.some((x) => x.includes(r + "("))));
    }
  }
}

// What a loop's lines, masked, its helpers in place, say of its turns.
// wide: clang can run them side by side once its indexes are bare: no word
// depends on its own last value but by a reduction (one operator, read
// nowhere else), one path goes round, no loop runs within, and it is no
// search. srch: it can stop before its countdown runs out on what it read: a
// result written outside the countdown's zero arm, under a test of a word an
// array read, a boxed word or a call given one made, or one set under such
// a test (or a parameter whose next value is one).
function ix_turns(seg: Seg, ix: Ix): { wide: boolean; srch: boolean } {
  const d = ix.roles!.indexOf("down");
  const ls = seg.lines.flatMap((x) => x.split("\n"));
  if (d < 0) {
    return { wide: false, srch: false };
  }
  const ids = (x: string) => (x.match(/\b(?:_\w+|r\d+)\b/g) ?? []);
  const deps = new Map<string, string[]>();
  const sets = new Map<string, string[]>();
  const data = new Set(seg.params.filter((_, i) => seg.ks[i] === "box"));
  // the words of the tests a line is under: one set there is made of them
  const under: string[][] = [];
  const add = (v: string, x: string) => {
    memo(sets, v, () => []).push(x);
    memo(deps, v, () => []).push(...ids(x), ...under.flat());
    /\bblk_(?:read|at|loc)\(/.test(x) && data.add(v);
  };
  for (const x of ls.map((x) => x.trim())) {
    const was = x.startsWith("}") ? under.pop() ?? [] : [];
    x.endsWith("{") && under.push([...x.startsWith("} else") ? was : [],
      ...ids(x).filter((w) => w !== seg.params[d])]);
    const c = /^(?:HOT )?if \(\w+\(e, (\w+)\S*, (.*)\) == 0\) \{$/.exec(x);
    const m = c ? null : /^(?:\w+ )?(\w+) = (.*);$/.exec(x);
    c ? add(c[1], `call ${c[2]})`) : m && add(m[1], m[2]);
  }
  for (let n = -1; n !== data.size;) {
    n = data.size;
    deps.forEach((ws, v) => ws.some((w) => data.has(w)) && data.add(v));
  }
  // each exit's tests, up its blocks; a chain's arm is under the tests of
  // the arms before it
  const zero = `if (${seg.params[d]} == 0) {`;
  const tab = (x: string) => x.length - x.trimStart().length;
  const srch = ls.some((x, i) => {
    if (!/^\s*o\[0\] = /.test(x)) {
      return false;
    }
    const tests: string[] = [];
    for (let c = tab(x), q = i; q > 0;) {
      const s = ls[--q].trim();
      if (!s || tab(ls[q]) >= c) {
        continue;
      }
      c = tab(ls[q]);
      if (s === zero) {
        return false;
      }
      if (s.startsWith("} else")) {
        const head = (y: string) => tab(y) === c && /^if \(/.test(y.trim());
        for (; q > 0 && !head(ls[q]); q--) {
          tab(ls[q]) === c && ls[q].trim().startsWith("} else if (")
            && tests.push(ls[q]);
        }
        ls[q].trim() !== zero && tests.push(ls[q]);
      } else if (/^if \(/.test(s)) {
        tests.push(s);
      }
    }
    return tests.some((s) => ids(s).some((w) => w !== seg.params[d]
      && data.has(w)));
  });
  if (srch || ix.far > 0 || ls.length > IX_SMALL
    || ls.filter((x) => x.includes("WL_AGAIN")).length !== 1) {
    return { srch, wide: false };
  }
  // the words a turn may change some other way than by a fixed step
  const at = new Map(seg.params.flatMap((p, i): [string, string][] =>
    ix.roles![i] === "" ? [[p, "r" + i]] : []));
  const reads = (x: string, got = new Set<string>()): Set<string> => {
    ids(x).forEach((w) => got.has(w) || (got.add(w), at.has(w)
      || sets.get(w)?.forEach((y) => reads(y, got))));
    return got;
  };
  const red = (p: string, x0: string, got = new Set<string>()): boolean => {
    const x = /^(?:\(u32\))?(_\w+)(?:\[\d+\])?$/.exec(x0)?.[1] ?? x0;
    const own = got.has(x) ? undefined : sets.get(x);
    got.add(x);
    const m = /^U32_BIN\((\w+), [-+^|&], (.*)\)$/.exec(x)
      ?? /^f32_rewrap\(f32_unbox\((\w+)\) [-+] f32_unbox\((.*)\)\)$/.exec(x);
    const of = m ? m.slice(1) : x.startsWith("call ") ? call_args(x, 5) : [];
    const on = of.filter((y) => reads(y).has(p));
    return x === p || !!own && !at.has(x) && own.every((y) =>
      /^0(?:ull)?$/.test(y) || red(p, y, got))
      || on.length === 1 && red(p, on[0], got);
  };
  const next = new Map([...at].map(([p, r]) => [p,
    (sets.get(r) ?? []).filter((x) => x !== p && !red(p, x))]));
  const loops = [...next.keys()].some((p) => {
    const seen = new Set<string>();
    const go = (q: string): boolean => next.get(q)!.some((x) =>
      [...reads(x)].some((w) => w === p || at.has(w) && !seen.has(w)
        && (seen.add(w), go(w))));
    return go(p);
  });
  // a reduction's word read besides, but where it is only moved
  const twice = [...at.keys()].some((p) => {
    const [has, move] = [`\\b${p}\\b`, `= ${p};$|\\b${p} = r\\d+;$`]
      .map((x) => new RegExp(x));
    return next.get(p)!.length === 0
      && ls.filter((x) => has.test(x) && !move.test(x)).length > 1;
  });
  return { srch, wide: !loops && !twice };
}

// What s is passed for its word i, by a call with the arguments xs, counted
// from the last: a cell it was handed may come first.
function ix_arg(s: Seg, xs: string[], i: number): string {
  return xs.at(-s.ks.slice(i).reduce((n, k) => n + (arr_q(k) ? 2 : 1), 0))
    ?? "";
}

// Once the first round has emitted every native, before the copies start:
// which result word of each is which of its array words ("ixr"), and which
// natives a loop may ask for their copies ("ixw", as ix_over does), read off
// the C, so that the next round knows both.
function ix_asks(): void {
  const segs = [...FL.units.values()].flatMap((u) => u.segs).filter((s) =>
    s.native && !s.lane && s.ks.includes("box"));
  const by = new Map(segs.map((s) => [s.fid, s]));
  const ops = segs.map((s) => s.lines.flatMap((l) => l.split("\n")).flatMap(
    (x): { to: string; w?: string; g?: Seg; xs?: string[] }[] => {
      const m = /^\s*(?:Term )?([\w[\]]+) = (\w+(?:\[\d+\])?);$/.exec(x);
      const c = m ? null : /\b(spin_\w+)\(e, (_\w+)[^ ]*, (.*)\) == 0/.exec(x);
      const g = c && by.get(c[1]);
      return m && !/^\d/.test(m[2]) ? [{ to: m[1], w: m[2] }]
        : g ? [{ to: c![2], g, xs: call_args(c![3] + ")", 0) }] : [];
    }));
  const res = new Map<string, number[]>();
  // the array word of s each of its words is, if one (-1: none)
  const words = (s: Seg, i: number): Map<string, number> => {
    const at = new Map<string, number>(s.ks.flatMap((k, j) =>
      k === "box" ? [["r" + j, j]] : []));
    const put = (to: string, p: number) =>
      at.set(to, (at.get(to) ?? p) === p ? p : -1);
    for (const { to, w, g, xs } of ops[i]) {
      g ? res.get(g.fid)?.forEach((q, j) => q >= 0
        && put(`${to}[${j}]`, at.get(ix_arg(g, xs!, q)) ?? -1))
        : (at.has(w!) || at.has(to)) && put(to, at.get(w!) ?? -1);
    }
    return at;
  };
  // callees come late in the first round: from the last, then whoever calls
  // one with news
  const all: Map<string, number>[] = [];
  const by_g = new Map<Seg, Set<number>>();
  ops.forEach((o, i) => o.forEach(({ g }) =>
    g && memo(by_g, g, () => new Set()).add(i)));
  const todo = segs.map((_, i) => i);
  while (todo.length > 0) {
    const i = todo.pop()!, s = segs[i], at = all[i] = words(s, i);
    // a word its loop changes is none
    const got = s.ret.ks.map((_, j) => at.get(`o[${j}]`) ?? -1)
      .map((q) => q >= 0 && at.get("r" + q) === q ? q : -1);
    if (got.some((q, j) => q !== (res.get(s.fid)?.[j] ?? -1))) {
      res.set(s.fid, got);
      by_g.get(s)?.forEach((c) => todo.includes(c) || todo.push(c));
    }
  }
  res.forEach((qs, f) => qs.forEach((q, j) => q >= 0
    && fact_add("ixr", `${f} ${j} ${q}`)));
  const no = (f: string) => FL.facts.has("ixz " + f);
  const to = segs.flatMap((s, i) => no(s.fid) || s.lines.length > IX_SMALL ? []
    : ops[i].filter(({ g, xs }) => g && g !== s && !no(g.fid) && g.ks.some(
      (k, j) => k === "box" && all[i].get(ix_arg(g, xs!, j))! >= 0))
      .map(({ g }) => [s.fid, g!.fid]));
  const use = graph_close(new Set(segs.filter((s) => s.lines.some((x) =>
    x.includes("blk_at("))).map((s) => s.fid)), to.map(([f, g]) => [g, f]));
  const on = to.filter(([, g]) => use.has(g));
  const from = graph_close(new Set(segs.filter((s) => s.spin
    && [...FL.forms.get(s.def)?.values() ?? []].some((fs) =>
      [...fs].every((f) => f[0] === "-"))).map((s) => s.fid)), on);
  // (one that does not loop is emitted in place, mostly: ix_inl)
  on.forEach(([f, g]) => from.has(f) && loop_of(by.get(g)!.def).length > 0
    && fact_add("ixw", g));
}

// The arguments of the call whose list opens at x[at], split at its own
// commas.
function call_args(x: string, at: number): string[] {
  const out: string[] = [];
  let depth = 0, from = at;
  for (let i = at; i < x.length; i++) {
    const c = x[i];
    if (c === "(") {
      depth++;
    } else if (c === ")" && depth-- === 0) {
      return [...out, x.slice(from, i).trim()];
    } else if (c === "," && depth === 0) {
      out.push(x.slice(from, i).trim());
      from = i + 1;
    }
  }
  return out;
}

// The C of the groups of checks xs, each after the temporaries it reads and
// no group before it did; leaf writes the entry words: (u64)rP the least
// word P may be, (u64)RP the most.
function ix_text(ix: Ix, xs: string[][], leaf: (x: string) => string):
  string[][] {
  const to = new Map<string, string>(), exs = new Map<string, string>();
  let out: string[] = [];
  const text = (x: string): string => leaf(x).replace(/\bb\d+\b/g, (b) =>
    memo(to, b, () => {
      const ex = text(ix.tmps.get(b)!);
      return memo(exs, ex, () => {
        const n = "b" + exs.size;
        out.push(`u64 ${n} = ${ex};`);
        return n;
      });
    }));
  return xs.flatMap((cs) => {
    out = [];
    const got = [...new Set(cs)].map((c) => `(${text(c)})`);
    return [out, [...new Set(got)]];
  });
}

function ix_name(name: string, pre = "spin_"): string {
  return name_id(pre, name.replace(/^spin_/, "") + "_ix");
}

// A native called in a loop's mask-free copy, on arrays fixed for the loop:
// its checks hold for every call if they do over the bounds each word it is
// passed keeps in the loop, tested once at the loop's entry (ixin_). The
// flag it is called with, or null.
function ix_over(sc: Scope, k: Name, name: string, ks: Kind[],
  ws: string[]): string | null {
  const ix = sc.seg.native && !sc.seg.lane ? FL.ix : null;
  if (!ix?.roles || ix.hold) {
    return null;
  }
  // a loop of many turns checks for itself, once a call: a check around it
  // gains nothing (lu's scale, whose never held: 1.02x). So its count is a
  // small constant here, or may be any, where checks that need it are refused
  // below
  const d = cnt_of(k), most = d < 0 ? IX_MAX : ix_word(sc, ws[d]).hi;
  if (most !== IX_MAX && !(Number(/^(\d+)ull$/.exec(most)?.[1]) <= IX_KEEP)) {
    return null;
  }
  // 0: not a word of the loop's that stays as it is
  const args = ks.map((kd, i) => {
    const g = ix_word(sc, ws[i]);
    return kd !== "box" ? `${g.lo}, ${g.hi}` : g.p !== undefined && g.add === 0
      && ix.roles![g.p] === "same" ? "r" + g.p : "0";
  });
  if (!args.some((x) => /^r/.test(x))) {
    return null;
  }
  // asked for, then given once the native turns out to have a copy
  FL.facts.has("ixz " + name) || (ix.wants ??= new Set()).add(name);
  if (!fact("ixh", name) || fact("ixz", name)) {
    return null;
  }
  // a check on a word that may be any, or on an array this loop does not
  // keep, never holds: the callee's copy would not run (lu's row loop reads
  // its row's index off an array: 1.08x the time)
  if (ks.some((kd, i) => FL.facts.has(`ixu ${name} ${i}`)
    && (kd === "box" ? args[i] === "0" : ix_word(sc, ws[i]).hi === IX_MAX))) {
    return null;
  }
  const ex = `${seg_ref(sc, ix_name(name, "ixin_"))}(e, ${args.join(", ")})`;
  ix.over.has(ex) || ix.over.set(ex, ex);
  return "x" + [...ix.over.keys()].indexOf(ex);
}

function ix_tmp(ex: string): string {
  const ix = FL.ix!;
  return memo(ix.exs, ex, () => {
    const name = "b" + ix.tmps.size;
    ix.tmps.set(name, ex);
    return name;
  });
}

function ix_sat(ex: string): string {
  const t = ix_tmp(ex);
  return ix_tmp(`(${t} > ${IX_MAX} ? ${IX_MAX} : ${t})`);
}

// Whether the word w is made of words this body read from an array: as a
// count (a row's cells, a token's length), it is short.
function ix_read(sc: Scope, w: string, seen = new Set<string>()): boolean {
  return (w.match(/\b_\w+\b/g) ?? []).some((v) => {
    if (seen.has(v)) {
      return false;
    }
    seen.add(v);
    const m = sc.seg.lines.map((x) => /^ *(?:u32|Term) (\w+) = (.*);$/.exec(x))
      .filter((m) => m?.[1] === v).at(-1)?.[2];
    return m !== undefined && (m.startsWith("blk_read(")
      || ix_read(sc, m, seen));
  });
}

// Parameter word p now: fixed (its entry value), a countdown (a Nat every
// self call passes a predecessor of), or a counter (stepped by c on some
// self calls, as many times at most as the countdown's entry value). A
// bound of 2^32 - 1 is no bound (a Nat may be past it), and stays none
// whatever is taken off it. sub is the successors a match took off the
// word: the value is that much under it, and so are its bounds.
function ix_word(sc: Scope, w: string, sub = 0): Iv {
  const ix = FL.ix!;
  const p = sc.seg.native ? sc.seg.params.indexOf(w) : -1;
  const role = ix.roles?.[p] ?? "";
  const down = ix.roles?.indexOf("down") ?? -1;
  const less = (x: string, k: number) => k === 0 ? x : ix_tmp(
    `(${x} == ${IX_MAX} ? ${IX_MAX} : ${x} > ${k} ? ${x} - ${k} : 0)`);
  const under = (g: Iv): Iv => sub === 0 ? g : { ds: g.ds, p: g.p,
    add: g.add === undefined ? undefined : g.add - sub, hi: less(g.hi, sub),
    lo: ix_tmp(`(${g.lo} > ${sub} ? ${g.lo} - ${sub} : 0)`) };
  if (p < 0) {
    const n = /^(\d+)ull$/.exec(w)?.[1];
    const m = /^\((\w+) - (\d+)\)$/.exec(w);
    const got = n ? { lo: w, hi: w, ds: "0" } : ix.outs.get(w)
      ?? (m && ix_word(sc, m[1], Number(m[2])));
    return got ? under(got) : IX_ANY;
  }
  if (role === "" || (role !== "down" && role !== "same" && down < 0)) {
    return { ...IX_ANY, p, add: -sub };
  }
  // the least and the most the word may be at the entry (ix_text)
  const [from, at] = ["r", "R"].map((x) => ix_sat(`(u64)${x}${p}`));
  let [lo, hi] = [role === "down" ? "0ull" : from, at];
  if (role !== "down" && role !== "same") {
    // under an arm that took low successors off the countdown, that many
    // of its steps are still to come
    const r = role.replace(/^~/, "");
    const step = r[0] === "@" ? ix_sat(`(u64)R${r.slice(1)}`) : `${r}ull`;
    const n = less(ix_sat(`(u64)R${down}`), sc.low ?? 0);
    if (role[0] === "~") {
      // down by step: under at by step times the steps to come, or wrapped
      const raw = ix_tmp(`${step} * ${n}`);
      [lo, hi] = [ix_tmp(`(${raw} > ${from} ? 0 : ${from} - ${raw})`),
        ix_tmp(`(${raw} > ${from} ? ${IX_MAX} : ${at})`)];
    } else {
      const raw = ix_tmp(`${at} + ${step} * ${n}`);
      [lo, hi] = [ix_tmp(`(${raw} > ${IX_MAX} ? 0 : ${from})`), ix_sat(raw)];
    }
  }
  return under({ lo, hi, p, add: 0,
    ds: role === "same" ? "0" : /@/.test(role) ? "w" : "c" });
}

function ix_bind(sc: Scope, p: Of<"Var">, v: Val, from: Val): void {
  const ix = FL.ix;
  if (!ix || v.ws.length !== 1) {
    return;
  }
  const pred = /^\((\w+) - (\d+)\)$/.exec(from.ws[0] ?? "");
  const lent = from.ws.length === 1 && from.iv !== IX_ANY ? from.iv : undefined;
  const got = lent ?? (pred ? ix_word(sc, pred[1], Number(pred[2]))
    : ix_word(sc, v.ws[0]));
  if (pred && !lent && got.p !== undefined
    && got.p === ix.roles?.indexOf("down")) {
    sc.low = -got.add!;
  }
  ix.info.set(p.i, got);
  ix_note(sc, v.ws[0], got);
}

// The arguments a def emitted in place takes keep their bounds.
function ix_args(sc: Scope, ck: Spine, vals: Val[]): Val[] {
  return !FL.ix || !sc.seg.native ? vals : vals.map((v, i) =>
    v.ws.length === 1 ? { ...v, iv: iv(sc, ck.xs[i]) } : v);
}

// A local a value was put in keeps its bounds: a helper's parameter, or a
// field of a record, is read by its word's name (no two locals of a native
// share one).
function ix_note(sc: Scope, w: string, got: Iv): void {
  const outs = FL.ix!.outs;
  if (got !== IX_ANY && !/^(\d+ull)?$/.test(w) && !outs.has(w)
    && !sc.seg.params.includes(w)) {
    outs.set(w, got);
  }
}

// A flat def that takes an Array and calls itself nowhere is a helper: the
// analysis and the mask-free copy emit its body in place of the call, so
// its accesses are the spin's own.
function ix_inl(sc: Scope, k: Name): boolean {
  const ix = FL.ix;
  if (!ix || !sc.seg.native || loop_of(k).length > 0 || FL.rets.has(k)
    || !fun_of(k).live.some(([, , A]) => ty_holds(A, "Array"))) {
    return false;
  }
  ix.seen = true;
  return ix.inl-- > 0;
}

// A helper's result word `to` takes w: it is what every w it takes is.
function ix_out(sc: Scope, to: string, w: string): void {
  const outs = FL.ix!.outs;
  const got = ix_word(sc, w);
  const old = outs.get(to) ?? got;
  outs.set(to, old.p === got.p && old.add === got.add
    ? { ...old.hi === got.hi && old.lo === got.lo ? got : IX_ANY,
      p: got.p, add: got.add } : IX_ANY);
}

function iv(sc: Scope, tm: HTerm): Iv {
  const s = term_strip(tm);
  if (s.$ === "Var") {
    // a parameter as it is: its bound where it is read, not where bound
    const got = FL.ix!.info.get(s.i) ?? IX_ANY;
    return got.add === 0 && sc.low ? ix_word(sc, sc.seg.params[got.p!]) : got;
  }
  if (term_const(s)) {
    const n = Bend.u32_from_term(s) ?? nat_peel(s)[1];
    const c = Math.min(n, 0xFFFFFFFF) + "ull";
    return { lo: c, hi: c, ds: "0" };
  }
  return iv_op(sc, term_spine(s));
}

// The bounds of an operator on bounded values.
function iv_op(sc: Scope, m: Spine): Iv {
  // an operator is Base's def of that name, not a file's own
  const k = m.t.$ === "Ref" && m.tld?.$ === "Def" && m.tld.b ? m.t.k : "";
  const [a, b] = [0, 1].map((i) => m.args[i] ? iv(sc, m.args[i]) : IX_ANY);
  const one = { lo: "1ull", hi: "1ull" };
  const wrap = (raw: string, lo: string): Iv =>
    ({ lo: ix_tmp(`(${raw} > ${IX_MAX} ? 0 : ${lo})`), hi: ix_sat(raw) });
  const sum = (x: Iv, y: Iv, o: string): Iv => x.hi === IX_MAX
    || y.hi === IX_MAX ? IX_ANY : wrap(
      ix_tmp(`${x.hi} ${o} ${y.hi}`), ix_sat(`${x.lo} ${o} ${y.lo}`));
  const pick = (o: string): Iv => ({
    lo: ix_tmp(`(${a.lo} ${o} ${b.lo} ? ${a.lo} : ${b.lo})`),
    hi: ix_tmp(`(${a.hi} ${o} ${b.hi} ? ${a.hi} : ${b.hi})`) });
  const top = (hi: string): Iv => ({ lo: "0ull", hi: ix_tmp(hi) });
  // the step of a sum, and of x times y fixed: a constant y scales x's, a
  // word makes it a word's
  const plus = a.ds && b.ds && (a.ds === "w" || b.ds === "w" ? "w"
    : a.ds === "c" || b.ds === "c" ? "c" : "0");
  const scale = (x: Iv, y: Iv) => y.ds !== "0" ? undefined
    : /^\d+ull$/.test(y.hi) || x.ds === "0" ? x.ds : x.ds && "w";
  // a word down by a constant or by another word
  const c = /^(\d+)ull$/.exec(b.hi);
  const down = k !== "U32.sub" || a.p === undefined || a.add !== 0 ? {}
    : c && b.lo === b.hi ? { sp: a.p, st: "~" + c[1] }
    : b.p !== undefined && b.add === 0 ? { sp: a.p, st: "~@" + b.p } : {};
  // no bound in, none out: a check that cannot hold asks for no copy
  if ((a.hi === IX_MAX || m.args[1] && b.hi === IX_MAX)
    && /\.(sub|x?or|max|shln|shr)$/.test(k)) {
    return { ...IX_ANY, ...down };
  }
  switch (k) {
    case "U32.add":
    case "Nat.add": {
      const by = k === "U32.add" && !c && a.p !== undefined && a.add === 0
        && b.p !== undefined && b.add === 0 ? { sp: a.p, st: "@" + b.p } : {};
      return { ...sum(a, b, "+"), ...a.p !== undefined && c
        && b.lo === b.hi && a.add! >= 0
        ? { p: a.p, add: a.add! + Number(c[1]) } : by, ds: plus };
    }
    case "U32.inc": {
      return { ...sum(a, one, "+"), ...a.p !== undefined && a.add! >= 0
        ? { p: a.p, add: a.add! + 1 } : {}, ds: a.ds };
    }
    case "U32.mul":
    case "Nat.mul": {
      return { ...sum(a, b, "*"), ds: scale(a, b) ?? scale(b, a) };
    }
    case "U32.shl":
    case "Nat.double": {
      return { ...sum(a, { lo: "2ull", hi: "2ull" }, "*"), ds: a.ds };
    }
    case "U32.sub": {
      const ok = ix_tmp(`${a.lo} >= ${b.hi}`);
      return { lo: ix_tmp(`(${ok} ? ${a.lo} - ${b.hi} : 0)`),
        hi: ix_tmp(`(${ok} ? ${a.hi} - ${b.lo} : ${IX_MAX})`), ...down,
        ds: plus };
    }
    case "Nat.sub": {
      return { lo: ix_tmp(`(${a.lo} > ${b.hi} ? ${a.lo} - ${b.hi} : 0)`),
        hi: ix_tmp(`(${a.hi} == ${IX_MAX} ? ${IX_MAX}`
          + ` : ${a.hi} > ${b.lo} ? ${a.hi} - ${b.lo} : 0)`), ds: plus };
    }
    case "U32.and": {
      return top(`(${a.hi} < ${b.hi} ? ${a.hi} : ${b.hi})`);
    }
    case "U32.or":
    case "U32.xor": {
      const hi = pick(">").hi;
      return top(`(${IX_MAX} >> clz((u32)${hi} | 1))`);
    }
    case "U32.shr": {
      return { lo: ix_tmp(`${a.lo} >> 1`), hi: ix_tmp(`${a.hi} >> 1`) };
    }
    case "U32.shln": {
      const t = ix_tmp(`(${b.hi} >= 32 ? ${IX_MAX} : ${a.hi} << ${b.hi})`);
      return { lo: "0ull", hi: ix_sat(t), ds: scale(a, b) };
    }
    case "U32.shrn": {
      return top(`(${b.lo} >= 32 ? 0 : ${a.hi} >> ${b.lo})`);
    }
    case "U32.div": {
      return top(`(${b.lo} ? ${a.hi} / ${b.lo} : ${a.hi})`);
    }
    case "U32.mod": {
      return top(`(${b.lo} && ${b.hi} - 1 < ${a.hi} ? ${b.hi} - 1 : ${a.hi})`);
    }
    case "U32.min":
    case "Nat.min": {
      return pick("<");
    }
    case "U32.max":
    case "Nat.max": {
      return pick(">");
    }
    case "U32.to_nat": {
      return { lo: a.lo, hi: a.hi, ds: a.ds };
    }
    case "U32.from_nat": {
      return { lo: ix_tmp(`(${a.hi} == ${IX_MAX} ? 0 : ${a.lo})`), hi: a.hi,
        ds: a.ds };
    }
    case "Array.get":
    case "Array.set":
    case "Array.swap": {
      // the array these answer is the array they take
      const arr = iv(sc, m.args[0]);
      return { ...IX_ANY, p: arr.p, add: arr.add };
    }
    default: {
      return /^(U32|Nat)\.is_/.test(k) ? { lo: "0ull", hi: "1ull" } : IX_ANY;
    }
  }
}

// What a self call passes for each parameter word: "0" itself, "+c" itself
// plus c, "-n" its n-th predecessor, "?" anything else.
function ix_forms(sc: Scope, ck: Spine, vals: Val[]): void {
  let w = 0;
  ck.xs.forEach((x, i) => {
    const got = iv(sc, x);
    vals[i].ws.forEach((word, j) => {
      // a word of a record, or of a helper's result, is read by its name
      const g = j === 0 && got.p !== undefined ? got : ix_word(sc, word);
      // itself stepped by another word, or down by a constant
      const st = j === 0 && got.sp === w ? got.st : undefined;
      memo(FL.ix!.forms, w, () => new Set()).add(st ?? (g.p !== w ? "?"
        : g.add! > 0 ? "+" + g.add : String(g.add)));
      w++;
    });
  });
}

function ix_roles(ix: Ix, seg: Seg): boolean {
  // fixed ("same"), a countdown ("down"), or one step besides itself: up by
  // c ("c") or by word k ("@k"), down by c ("~c") or by word k ("~@k")
  ix.roles = seg.params.map((_, p) => {
    const fs = [...ix.forms.get(p) ?? ["?"]];
    const st = [...new Set(fs.filter((f) => f !== "0"))];
    return st.length === 0 ? "same"
      : fs.every((f) => f[0] === "-") && seg.ks[p] === "w64" ? "down"
      : st.length === 1 && seg.ks[p] === "w32"
        && /^(?:\+|~|~?@)\d+$/.test(st[0]) ? st[0].replace(/^\+/, "") : "";
  });
  // a native that does not loop keeps every word (a lane variant has its
  // spin's forms)
  seg.spin || ix.forms.size > 0 || (ix.roles = ix.roles.map(() => "same"));
  // a counter stepped by another word needs that word fixed for the loop
  ix.roles = ix.roles.map((r) => /@/.test(r)
    && ix.roles![Number(r.replace(/^~?@/, ""))] !== "same" ? "" : r);
  ix.info.clear();
  return ix.roles.includes("down");
}

// The index of an access to a fixed array has a bound: the mask-free copy
// needs it under the array's size, and reads the index as it is (bare). The
// routed copy reads a fixed array of words through its own base (via).
function ix_site(sc: Scope, k: Name, m: Spine, args: Val[]): {
  bare: boolean; via?: number } {
  const ix = sc.seg.native ? FL.ix : null;
  ix && /^Array\.(set|swap)$/.test(k) && (ix.wr = true);
  if (!ix?.roles || !/^Array\.(get|set|swap)/.test(k)) {
    return { bare: false };
  }
  // what an expression is, or the word it left
  const [arr, at] = [0, 1].map((i): Iv => {
    const got = m.args[i] ? iv(sc, m.args[i]) : IX_ANY;
    return got.p === undefined && got.hi === IX_MAX
      ? ix_word(sc, args[i]?.ws[0] ?? "") : got;
  });
  const fixed = arr.p !== undefined && ix.roles[arr.p] === "same";
  fixed && (ix.arrs ??= new Set()).add(arr.p!);
  const el = lay_el(m.all[0]);
  const via = ix.rt && fixed && !el.ks.includes("box") ? arr.p : undefined;
  if (!/^Array\.(get|set|swap)$/.test(k)) {
    return { bare: false, via };
  }
  // in a loop that writes, an access along a word's stride stays masked:
  // bare, syrk's column read beside its row update ran 1.2x the cycles (an
  // extra op on the address gives the masked speed back) and deriche's
  // filters 1.1x the instructions (clang keeps their F32 coefficients in
  // integer registers once the loop has two copies); and clang versions a
  // loop on such a stride being 1, the others run one access a turn, not
  // unrolled (primes-blocked's sieve, a[m * p], 1.10x the cycles)
  const stride = ix.wr && at.ds === "w";
  ix.stride ||= stride;
  if (!fixed || at.hi === IX_MAX || stride) {
    return { bare: false, via };
  }
  // an array holds one cell at least: index 0 needs no check
  if (/^0(?:ull)?$/.test(at.hi)) {
    return { bare: true, via };
  }
  ix.vary ||= at.ds !== "0";
  ix.conds.push(`${at.hi} < (1ull << (blk_cls(r${arr.p}) - ${
    lay_arr(el).lgs}))`);
  return { bare: true, via };
}

// Nv
// ==

// A Nat's bounds over a whole run (lo, hi), from literals, matches, calls
// and the ops. nv_book reads them off every def before C is emitted: a
// parameter is what all its def's calls pass (anything, if the def is named
// anywhere but as the head of a full call), a result what all its arms
// answer. Every Nat is at most NAT_MAX, so an add, a mul or a successor
// whose bounds stay under it cannot pass the limit and is emitted with no
// test; the emitter carries a word's bounds on its Val (nv).
// A loop's self-calls that each step one parameter down (a predecessor, or
// a positive one divided by 2 or more) bound its turns by that parameter's
// bound on entry; a parameter every self-call passes as it is or grown by a
// bounded amount is then under its entry bound plus the turns times that
// amount. A Bool parameter that every call passes as a comparison of two of
// the others (or of one and a constant) bounds them in the arms of a match
// on it.

type Nv = [number, number];

// a parameter p of the def walked, stepped: down by c, divided by c, or
// grown by up to c ("same": passed as it is)
type NvStep = { p: number; c: number; how: "down" | "div" | "grow" };

type NvArg = { v: Nv | null; x: HTerm | null; d?: NvStep };

type NvSide = { p: number } | { c: number };

type NvRel = { op: string; a: NvSide; b: NvSide };

type NvCx = { k: Name; ps: Map<number, number>; pv: number[];
  steps: Map<number, NvStep>; selfs: (NvStep | "same" | null)[][];
  vs: (Nv | null)[][]; clo: boolean; env: Map<number, Nv>; split?: boolean };

type NvBook = { P: Map<Name, (Nv | null)[]>; E: Map<Name, (Nv | null)[]>;
  R: Map<Name, Nv | null>; top: Set<Name>; rel: Map<Name, (NvRel | null)[]>;
  sites: Map<Name, Map<HTerm, NvRel[][]>>; rels: boolean; moved: boolean;
  walks: Map<Name, number>; calls: Map<Name, Set<Name>>; queue: Name[];
  queued: Set<Name>; erased: Map<HTerm, [HTerm, HTerm]> };

const NAT_MAX = 2 ** 48 - 1;

const NV_TOP: Nv = [0, NAT_MAX];

const NV_ROUNDS = 64;

const NV_BARE: Record<Name, string> = { "Nat.add": "($0 + $1)",
  "Nat.double": "($0 + $0)", "Nat.mul": "($0 * $1)" };

const NV_CMPS: Record<string, string> = { "Nat.is_lt": "lt", "Nat.is_le": "le",
  "Nat.is_gt": "gt", "Nat.is_ge": "ge", "Nat.is_eq": "eq" };

function nv_cap(lo: number, hi: number): Nv {
  return [Math.min(lo, NAT_MAX), Math.min(hi, NAT_MAX)];
}

function nv_join(a: Nv | null, b: Nv | null): Nv | null {
  return a === null ? b : b === null ? a
    : [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
}

// old joined with got, after n walks: a bound that keeps moving goes to
// its end after NV_ROUNDS (a Newton step takes a walk per bit to settle).
function nv_widen(old: Nv | null, got: Nv | null, n: number): Nv | null {
  const v = nv_join(old, got);
  return old === null || v === null || n <= NV_ROUNDS ? v
    : [v[0] < old[0] ? 0 : v[0], v[1] > old[1] ? NAT_MAX : v[1]];
}

function nv_same(a: Nv | null, b: Nv | null): boolean {
  return a === b || (a !== null && b !== null && a[0] === b[0]
    && a[1] === b[1]);
}

// An op of Base's on bounds as, or undefined: the add, mul and successor
// keep NAT_MAX (past it is a failure), a division by zero answers 0 and a
// remainder by zero its dividend.
function nv_op(k: Name, as: (Nv | null | undefined)[]): Nv | undefined {
  const [a, b] = [as[0] ?? NV_TOP, as[1] ?? NV_TOP];
  switch (k) {
    case "Nat.add":
      return nv_cap(a[0] + b[0], a[1] + b[1]);
    case "Nat.double":
      return nv_cap(2 * a[0], 2 * a[1]);
    case "Nat.mul":
      return nv_cap(a[0] * b[0], a[1] * b[1]);
    case "Nat.sub":
      return [Math.max(a[0] - b[1], 0), Math.max(a[1] - b[0], 0)];
    case "Nat.min":
      return [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
    case "Nat.max":
      return [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
    case "Nat.div":
      return b[1] === 0 ? [0, 0] : [b[0] === 0 ? 0 : Math.floor(a[0] / b[1]),
        Math.floor(a[1] / Math.max(b[0], 1))];
    case "Nat.mod":
      return b[1] === 0 || a[1] < b[0] ? a : [0, b[0] === 0 ? a[1]
        : Math.min(a[1], b[1] - 1)];
    case "U32.to_nat":
      return [a[0], Math.min(a[1], 0xFFFFFFFF)];
    default:
      return undefined;
  }
}

// Whether op k on bounds as stays under the limit: its test can go.
function nv_safe(k: Name, as: (Nv | null | undefined)[]): boolean {
  const [a, b] = [as[0] ?? NV_TOP, as[1] ?? NV_TOP];
  return k === "Nat.add" ? a[1] + b[1] <= NAT_MAX
    : k === "Nat.double" ? 2 * a[1] <= NAT_MAX
    : k === "Nat.mul" && a[1] * b[1] <= NAT_MAX;
}

// What a call of def k answers: an op of Base's by its bounds, else k's.
function nv_call(k: Name, as: (Nv | null | undefined)[]): Nv | undefined {
  const tld = tld_of(k);
  const op = tld?.$ === "Def" && tld.b ? nv_op(k, as) : undefined;
  return op ?? FL.nv?.R.get(k) ?? undefined;
}

function nv_book(): void {
  const st: NvBook = FL.nv = { P: new Map(), E: new Map(), R: new Map(),
    top: new Set(), rel: new Map(), sites: new Map(), rels: false,
    moved: false, walks: new Map(), calls: new Map(),
    queue: [], queued: new Set(), erased: new Map() };
  const defs = done_defs().map(([k]) => k).filter((k) => fun_of(k).h !== null
    && !def_foreign(tld_of(k)));
  for (const k of defs) {
    st.E.set(k, Array(fun_of(k).n).fill(null));
    st.P.set(k, Array(fun_of(k).n).fill(null));
    st.R.set(k, null);
  }
  ["main", ...FL.fids].forEach((k) => nv_escape(k));
  // the relations first, read off calls alone, until no walk changes one;
  // such a walk reads no state but the def's own relations, so one whose
  // relations are as its last walk found them is not walked again
  st.rels = true;
  const saw = new Map<Name, (NvRel | null)[] | undefined>();
  for (let n = 0; ; n++) {
    st.moved = false;
    defs.forEach((k) => {
      if (!saw.has(k) || saw.get(k) !== st.rel.get(k)) {
        saw.set(k, st.rel.get(k));
        nv_def(k);
      }
    });
    if (!st.moved) {
      break;
    }
    if (n === 8) {
      st.rel.clear();
      break;
    }
  }
  st.rels = false;
  st.queue = [];
  st.queued.clear();
  st.walks.clear();
  defs.forEach((k) => nv_push(k));
  while (st.queue.length > 0) {
    const k = st.queue.shift()!;
    st.queued.delete(k);
    nv_def(k);
  }
}

function nv_push(k: Name): void {
  const st = FL.nv!;
  if (st.P.has(k) && !st.queued.has(k)) {
    st.queued.add(k);
    st.queue.push(k);
  }
}

// k is named where its parameters may take anything
function nv_escape(k: Name): void {
  const st = FL.nv!;
  if (st.P.has(k) && !st.top.has(k)) {
    st.top.add(k);
    st.rel.set(k, Array(fun_of(k).n).fill(null));
    st.E.set(k, Array(fun_of(k).n).fill(NV_TOP));
    nv_push(k);
  }
}

// The comparisons a Bool parameter of k is on every call: each call
// site's own (its walk's latest), and k's those they all state.
function nv_rel_site(k: Name, at: HTerm, as: NvArg[], cx: NvCx): void {
  const st = FL.nv!;
  const doms = tele_unbind(tld_of(k).T).doms;
  const xs = as.map((a) => a.x);
  const site = as.map((a, j) => a.x === null || ty_adt(doms[j]?.[2] ?? null)?.k
    !== "Bool" ? [] : nv_rel_of(a.x, xs, doms, cx));
  memo(st.sites, k, () => new Map()).set(at, site);
  const old = st.rel.get(k);
  const all = [...st.sites.get(k)!.values()];
  const rel = st.top.has(k) ? site.map(() => null) : site.map((_, j) =>
    all[0][j].find((r) => all.every((rs) => rs[j].some((q) =>
      nv_rel_eq(q, r)))) ?? null);
  if (!old || rel.some((r, j) => (r === null) !== (old[j] === null)
    || (r !== null && !nv_rel_eq(r, old[j]!)))) {
    st.rel.set(k, rel);
    st.moved = true;
  }
}

function nv_rel_eq(a: NvRel, b: NvRel): boolean {
  const side = (x: NvSide, y: NvSide) => "p" in x ? "p" in y && x.p === y.p
    : "c" in y && x.c === y.c;
  return a.op === b.op && side(a.a, b.a) && side(a.b, b.b);
}

// The relations x states between the other arguments xs of its call: a
// comparison, or a parameter of the def walked that its relation holds of.
function nv_rel_of(x: HTerm, xs: (HTerm | null)[], doms: Dom[],
  cx: NvCx): NvRel[] {
  const v = term_strip(x);
  const q = v.$ === "Var" ? cx.ps.get(v.i) : undefined;
  const r = q === undefined ? null : FL.nv!.rel.get(cx.k)?.[q] ?? null;
  if (r !== null) {
    // the parameters it relates, as the call passes them on
    const to = (s: NvSide): NvSide[] => "c" in s ? [s] : xs.flatMap((y, i) => {
      const w = y && term_strip(y);
      return w?.$ === "Var" && cx.ps.get(w.i) === s.p
        && ty_adt(doms[i]?.[2] ?? null)?.k === "Nat" ? [{ p: i }] : [];
    });
    return to(r.a).flatMap((a) => to(r.b).map((b) => ({ op: r.op, a, b })));
  }
  const m = term_spine(v);
  const op = m.t.$ === "Ref" && (tld_of(m.t.k) as Bend.Def)?.b
    && NV_CMPS[m.t.k];
  if (!op || m.args.length !== 2) {
    return [];
  }
  const sides = (a: HTerm): NvSide[] => {
    const c = nv_const(a);
    return [...c !== null ? [{ c }] : [], ...xs.flatMap((y, i) => y !== null
      && y !== x && ty_adt(doms[i]?.[2] ?? null)?.k === "Nat"
      && term_same(a, y) ? [{ p: i }] : [])];
  };
  return sides(m.args[0]).flatMap((a) => sides(m.args[1]).map((b) =>
    ({ op, a, b })));
}

function nv_const(t: HTerm): number | null {
  const s = Bend.term_strip(t);
  if (!term_const(s) && s.$ !== "Lit") {
    const m = term_spine(s);
    return m.t.$ === "Ref" && m.t.k === "U32.to_nat" && m.args.length === 1
      ? nv_const(m.args[0]) : null;
  }
  if (s.$ === "Lit") {
    return s.k === "Nat" || s.k === "U32" ? s.v : null;
  }
  if (s.$ === "Ctr" && (s.k === "Succ" || s.k === "Zero")) {
    const [b, n] = nat_peel(s);
    return b === null ? n : null;
  }
  return Bend.u32_from_term(s);
}

function nv_def(k: Name): void {
  const st = FL.nv!;
  const f = fun_of(k);
  const E = st.rels ? Array(f.n).fill(NV_TOP) : st.E.get(k)!;
  if (f.n > 0 && E.some((v) => v === null)) {
    return;
  }
  const P = st.P.get(k)!;
  const walks = (st.walks.get(k) ?? 0) + 1;
  st.walks.set(k, walks);
  const cx: NvCx = { k, ps: new Map(), pv: [], steps: new Map(), selfs: [],
    vs: [], clo: false, env: new Map() };
  // the body's lambdas take the live parameters, as emit_body's do
  const doms = tele_unbind(tld_of(k).T).doms;
  const pend = P.flatMap((v, j) => j < doms.length && !dom_live(doms[j]) ? []
    : [{ v: nv_join(v, E[j]), x: null, p: j }]);
  const r = nv_ev(f.h!, tld_of(k).T, pend, cx);
  if (st.rels) {
    return;
  }
  const R2 = nv_widen(st.R.get(k)!, r, walks);
  if (!nv_same(R2, st.R.get(k)!)) {
    st.R.set(k, R2);
    st.calls.get(k)?.forEach(nv_push);
  }
  // the turns of the loop the self-calls make, if a parameter steps down
  let T = cx.selfs.length === 0 ? 0 : Infinity;
  const down = new Set<number>();
  for (let j = 0; j < f.n; j++) {
    const ss = cx.selfs.map((s) => s[j]);
    const hi = E[j]![1];
    if (cx.selfs.length > 0 && ss.every((s) => s !== null && s !== "same"
      && s.p === j && s.how !== "grow")) {
      down.add(j);
      T = Math.min(T, ss.every((s) => (s as NvStep).how === "div")
        ? (hi >= 1 ? Math.floor(Math.log2(hi)) + 1 : 0) : hi);
    }
  }
  const P2 = P.map((old, j) => {
    const ss = cx.selfs.map((s) => s[j]);
    const grow = ss.every((s) => s === "same" || (s !== null
      && s.how === "grow" && s.p === j));
    const B = grow ? Math.max(0, ...ss.map((s) => s === "same" ? 0 : s!.c))
      : 0;
    const got = T < Infinity && grow
      ? nv_cap(E[j]![0], E[j]![1] + T * B)
      : cx.vs.reduce((a, vs) => nv_join(a, vs[j]), E[j]);
    // a parameter the loop steps down goes down to 0
    return nv_widen(old, got && down.has(j) ? [0, got[1]] : got, walks);
  });
  if (P2.some((v, j) => !nv_same(v, P[j]))) {
    st.P.set(k, P2);
    nv_push(k);
  }
}

// Every def named in t takes anything: a part the walk does not read.
function nv_scan(t: HTerm): Nv {
  term_any(t, (s) => (s.$ === "Ref" && nv_escape(s.k), false));
  return NV_TOP;
}

// The bounds of t applied to pend, null where no run gets: a call records
// its arguments for its def (or the walked def's self-call, with how each
// steps a parameter).
function nv_ev(t: HTerm, ty0: HTerm | null, pend: (NvArg & { p?: number })[],
  cx: NvCx): Nv | null {
  const st = FL.nv!;
  const env = cx.env;
  const raw = Bend.term_strip(t);
  if (raw.$ === "Lit" && pend.length === 0) {
    return raw.k === "Nat" || raw.k === "U32" ? nv_cap(raw.v, raw.v) : NV_TOP;
  }
  const [x, ty] = ty_peel(t, ty0);
  switch (x.$) {
    case "Var": {
      return pend.length > 0 ? NV_TOP : env.get(x.i) ?? NV_TOP;
    }
    case "Ctr": {
      if (pend.length > 0) {
        return nv_scan(x);
      }
      if (x.k === "Succ" || x.k === "Zero") {
        const [b, n] = nat_peel(x);
        const v = b === null ? [0, 0] as Nv : nv_ev(b, null, [], cx);
        return v && nv_cap(v[0] + n, v[1] + n);
      }
      x.x.forEach((y) => nv_ev(y, null, [], cx));
      return NV_TOP;
    }
    case "Lam": {
      const all = ty === null ? null : Bend.tele_open(FL.book, ty);
      if (all === null && pend.length > 0) {
        return nv_scan(x);
      }
      if (all?.q.$ === "None") {
        const [b, B] = memo(st.erased, x, () => {
          const v: HTerm = Bend.Var(x.k, x.i);
          return [x.f(v), all.B(v)];
        });
        return nv_ev(b, B, pend, cx);
      }
      const o = term_open(x);
      const p = o.ps[0].i;
      if (pend.length === 0) {
        // a closure: called from anywhere, with anything
        const clo = cx.clo;
        cx.clo = true;
        env.set(p, NV_TOP);
        nv_ev(o.b, all?.B(DUMMY) ?? null, [], cx);
        cx.clo = clo;
        return NV_TOP;
      }
      const a = pend[0];
      env.set(p, a.v ?? NV_TOP);
      if (a.p !== undefined && !cx.clo) {
        cx.ps.set(p, a.p);
        cx.pv[a.p] = p;
      }
      if (a.d) {
        cx.steps.set(p, a.d);
      }
      return nv_ev(o.b, all!.B(DUMMY), pend.slice(1), cx);
    }
    case "Let": {
      const o = term_open(x);
      x.v.forEach((v, j) => {
        const p = o.ps[j].i;
        env.set(p, nv_ev(v, null, [], cx) ?? NV_TOP);
        const d = nv_step(v, cx);
        if (d && d !== "same") {
          cx.steps.set(p, d);
        } else if (d === "same") {
          const q = cx.ps.get((term_strip(v) as Of<"Var">).i);
          q !== undefined && cx.ps.set(p, q);
        }
      });
      return nv_ev(o.b, ty, pend, cx);
    }
    case "Mat": {
      const all = ty === null ? null : Bend.tele_open(FL.book, ty);
      const adt = all && ty_adt(all.A);
      if (pend.length === 0 || adt === null) {
        return nv_scan(x);
      }
      const [s, rest] = [pend[0], pend.slice(1)];
      const sv = s.v ?? NV_TOP;
      const sx = s.x && term_strip(s.x);
      const at = sx?.$ === "Var" ? sx.i : -1;
      // the parameter it is, if one: matched as it comes, or by its probe
      const q = cx.clo ? undefined : s.p ?? (at >= 0 ? cx.ps.get(at)
        : undefined);
      // what an arm knows: the scrutinee's bounds, and a Bool's relation's
      const arm = (h: HTerm, args: NvArg[], fix: [number, Nv][]): Nv | null => {
        if (fix.some(([, v]) => v[0] > v[1])) {
          return null;
        }
        const old = fix.map(([p]) => [p, env.get(p)] as const);
        fix.forEach(([p, v]) => env.set(p, v));
        const r = nv_ev(h, null, [...args, ...rest], cx);
        old.forEach(([p, v]) => v === undefined ? env.delete(p)
          : env.set(p, v));
        return r;
      };
      const { arms, end } = mat_arms(x);
      let out: Nv | null = null;
      for (const [c, h] of arms) {
        if (adt.k === "Nat" && c === "Zero") {
          out = nv_join(out, arm(h, [], at < 0 ? [[-1, [0, sv[0] > 0 ? -1 : 0]]]
            : [[at, [0, sv[0] > 0 ? -1 : 0]]]));
        } else if (adt.k === "Nat" && c === "Succ") {
          const lo = Math.max(sv[0], 1);
          const ds = at >= 0 ? cx.steps.get(at) : undefined;
          const d: NvStep | undefined = q !== undefined
            ? { p: q, c: 1, how: "down" } : ds?.how === "down"
            ? { p: ds.p, c: ds.c + 1, how: "down" } : undefined;
          out = nv_join(out, arm(h, [{ v: [lo - 1, sv[1] - 1], x: null, d }],
            at < 0 ? [[-1, [lo, sv[1]]]] : [[at, [lo, sv[1]]]]));
        } else if (adt.k === "Bool") {
          out = nv_join(out, arm(h, [], nv_rel_fix(cx, q, c === "True")));
        } else {
          const ctr = FL.book.ctrs[c];
          const n = ctr ? ctr_tail(ctr).filter(dom_live).length : 0;
          out = nv_join(out, arm(h, Array(n).fill({ v: NV_TOP, x: null }),
            []));
        }
      }
      if (term_strip(end).$ !== "Efq") {
        out = nv_join(out, nv_ev(end, null, pend, cx));
      }
      return out;
    }
    case "Efq": {
      return null;
    }
    case "Ref":
    case "App": {
      const m = term_spine(x);
      const as: NvArg[] = [...m.all.map((a, i) => ({ x: a, v: m.live[i]
        ? nv_ev(a, null, [], cx) : NV_TOP })), ...pend];
      if (m.t.$ !== "Ref") {
        return nv_ev(m.t, null, as.filter((_, i) => i >= m.all.length
          || m.live[i]), cx);
      }
      if (as.some((a) => a.v === null)) {
        return null;
      }
      const k = m.t.k;
      if (intr_of(k)) {
        return nv_split(x, m, cx) ?? nv_op(k, as.map((a) => a.v)) ?? NV_TOP;
      }
      if (!st.P.has(k)) {
        return NV_TOP;
      }
      if (as.length !== fun_of(k).n) {
        nv_escape(k);
        return NV_TOP;
      }
      if (st.rels) {
        nv_rel_site(k, x, as, cx);
        return NV_TOP;
      }
      memo(st.calls, k, () => new Set()).add(cx.k);
      if (k === cx.k && !cx.clo) {
        cx.selfs.push(as.map((a, j) => a.x && nv_step(a.x, cx, 0, j)));
        cx.vs.push(as.map((a) => a.v));
      } else {
        const E = st.E.get(k)!;
        const E2 = E.map((v, j) => nv_widen(v, as[j].v,
          st.walks.get(k) ?? 0));
        if (E2.some((v, j) => !nv_same(v, E[j]))) {
          st.E.set(k, E2);
          nv_push(k);
        }
      }
      const R = (tld_of(k) as Bend.Def).b ? nv_op(k, as.map((a) => a.v))
        : undefined;
      return R ?? st.R.get(k)!;
    }
    default: {
      return nv_scan(x);
    }
  }
}

// An add whose two operands read one variable (y + n / y) is bounded apart
// at that variable's least value and above it.
function nv_split(x: HTerm, m: Spine, cx: NvCx): Nv | null | undefined {
  if (cx.split || m.t.$ !== "Ref" || m.t.k !== "Nat.add" || m.args.length !== 2
    || FL.nv!.rels) {
    return undefined;
  }
  const vs = (t: HTerm) => {
    const out = new Set<number>();
    term_any(t, (w) => (w.$ === "Var" && cx.env.has(w.i) && out.add(w.i),
      false));
    return out;
  };
  const b = vs(m.args[1]);
  const v = [...vs(m.args[0])].find((i) => b.has(i)
    && cx.env.get(i)![0] < cx.env.get(i)![1]);
  if (v === undefined) {
    return undefined;
  }
  const old = cx.env.get(v)!;
  cx.split = true;
  cx.env.set(v, [old[0], old[0]]);
  const lo = nv_ev(x, null, [], cx);
  cx.env.set(v, [old[0] + 1, old[1]]);
  const hi = nv_ev(x, null, [], cx);
  cx.env.set(v, old);
  cx.split = false;
  return nv_join(lo, hi);
}

// How argument x steps a parameter of the def walked.
function nv_step(x: HTerm, cx: NvCx, deep = 0,
  want?: number): NvStep | "same" | null {
  if (cx.clo || deep > 8) {
    return null;
  }
  const s = term_strip(x);
  if (s.$ === "Var") {
    const p = cx.ps.get(s.i);
    return p !== undefined ? "same" : cx.steps.get(s.i) ?? null;
  }
  // a successor of a parameter grows it
  const [b, n] = s.$ === "Ctr" && s.k === "Succ" ? nat_peel(s) : [null, 0];
  if (b !== null) {
    const g = nv_step(b, cx, deep + 1);
    return g === "same" ? { p: (cx.ps.get((term_strip(b) as Of<"Var">).i))!,
      c: n, how: "grow" } : g?.how === "grow" ? { ...g, c: g.c + n } : null;
  }
  const m = term_spine(s);
  const k = m.t.$ === "Ref" && (tld_of(m.t.k) as Bend.Def)?.b ? m.t.k : "";
  if (m.args.length !== 2 || (k !== "Nat.add" && k !== "Nat.div")) {
    return null;
  }
  const [a, c] = m.args;
  if (k === "Nat.div") {
    const p = term_strip(a);
    const q = p.$ === "Var" ? cx.ps.get(p.i) : undefined;
    const by = nv_const(c);
    return q !== undefined && by !== null && by >= 2
      && (cx.env.get(p.i as number) ?? NV_TOP)[0] >= 1
      ? { p: q, c: by, how: "div" } : null;
  }
  for (const [y, z] of [[a, c], [c, a]]) {
    const g = nv_step(y, cx, deep + 1);
    const v = g === null ? null : nv_ev(z, null, [], cx);
    const p = g === "same" ? cx.ps.get((term_strip(y) as Of<"Var">).i)!
      : g?.how === "grow" ? g.p : undefined;
    // the amount grown reads nothing p steps to
    if (p !== undefined && (want === undefined || p === want) && v !== null
      && !term_any(z, (w) => w.$ === "Var"
      && (cx.ps.get(w.i) === p || cx.steps.get(w.i)?.p === p))) {
      return { p, c: (g === "same" ? 0 : (g as NvStep).c) + v[1],
        how: "grow" };
    }
  }
  return null;
}

// The bounds the arm of a match on Bool probe at fixes, from its relation.
function nv_rel_fix(cx: NvCx, j: number | undefined,
  yes: boolean): [number, Nv][] {
  const r = j === undefined ? null : FL.nv!.rel.get(cx.k)?.[j] ?? null;
  if (r === null) {
    return [];
  }
  const get = (s: NvSide): [number, Nv] => "c" in s ? [-1, [s.c, s.c]]
    : [cx.pv[s.p] ?? -1, cx.env.get(cx.pv[s.p] ?? -1) ?? NV_TOP];
  let [[pa, a], [pb, b]] = [get(r.a), get(r.b)];
  // a < b, a <= b, a == b, or (no) b <= a, b < a, a != b
  let op = r.op === "gt" ? "lt" : r.op === "ge" ? "le" : r.op;
  if (r.op === "gt" || r.op === "ge") {
    [[pa, a], [pb, b]] = [[pb, b], [pa, a]];
  }
  if (!yes) {
    if (op === "eq") {
      return [];
    }
    [[pa, a], [pb, b]] = [[pb, b], [pa, a]];
    op = op === "lt" ? "le" : "lt";
  }
  const d = op === "lt" ? 1 : 0;
  const na: Nv = op === "eq" ? [Math.max(a[0], b[0]), Math.min(a[1], b[1])]
    : [a[0], Math.min(a[1], b[1] - d)];
  const nb: Nv = op === "eq" ? na : [Math.max(b[0], a[0] + d), b[1]];
  return [[pa, na], [pb, nb]].filter(([p]) => p >= 0) as [number, Nv][];
}

// Array.sets nested on an array of one-word cells, of variables or
// constants, at one variable plus constants (or constants) at most 31
// apart: below the end they go through one pointer, unmasked, so clang
// merges them.
function set_run(sc: Scope, m: Spine): Val | null {
  const its: Spine[] = [];
  for (let c = m; c.t.$ === "Ref" && c.t.k === "Array.set";
    c = term_spine(term_strip(c.args[0]))) {
    its.unshift(c);
  }
  // an index is a variable plus a constant, or a constant (base -1)
  const at = its.map(({ args: [, i, v] }): [number, number] | null => {
    const g = term_spine(term_strip(i));
    const [x, c] = g.t.$ === "Ref" && g.t.k === "U32.add"
      ? g.args.map(term_strip) : [term_strip(i)];
    const n = (t: HTerm) => term_const(t) ? Bend.u32_from_term(t) : null;
    return term_strip(v).$ !== "Var" && !term_const(v) ? null
      : x.$ === "Var" && (!c || n(c) !== null) ? [x.i, c ? n(c)! : 0]
      : !c && n(x) !== null ? [-1, n(x)!] : null;
  });
  const lo = Math.min(...at.map((o) => o?.[1] ?? 0));
  if (its.length < 4 || !sc.seg.native || lay_el(m.all[0]).ks.join() !== "w32"
    || at.some((o) => !o || o[0] !== at[0]![0] || o[1] - lo > 31)) {
    return null;
  }
  const vs = emit_each(sc, [its[0].args[0], ...its.flatMap((c) =>
    c.args.slice(1))]).map((v) => val_own(v)[0]);
  const a = emit_alias(sc, vs[0], "a");
  const [l, b] = emit_hold(sc, [arr_loc(sc, a), `(u32)${vs[1 + 2 * at
    .findIndex((o) => o![1] === lo)]} & (u32)(blk_size(${a}) - 1)`], "b");
  arr_event(sc, [a]);
  file_push(sc, `if (${b} + 31 < blk_size(${a})) {`, ...at.map((o, j) =>
    `  blk_ptr(e.mem, ${l}, ${b})[${o![1] - lo}] = (u32)${vs[2 + 2 * j]};`),
  "} else {", ...at.map((_, j) => `  blk_write(e.mem, 0, ${l}, blk_at(${a}, ${
    vs[1 + 2 * j]}, 0), ${vs[2 + 2 * j]});`), "}");
  return val_new([a], BOX);
}

// A funnel, (lo >> s) | ((hi << 1) << (31 - s)) or with the << 1 outside,
// and s and 31 - s both maybe & 31: [lo, hi, both amounts]
function funnel(m: Spine): HTerm[] | null {
  const sp = (t: HTerm, k: string) => {
    const q = term_spine(term_strip(t));
    return q.t.$ === "Ref" && q.t.k === k ? q.args : null;
  };
  const lit = (t: HTerm, v: number) => Bend.u32_from_term(term_strip(t)) === v;
  const by1 = (t: HTerm) => {
    const a = sp(t, "U32.shln");
    return a && nat_peel(a[1]).join() === ",1" ? a[0] : null;
  };
  const un = (t: HTerm): [HTerm, boolean] => {
    const a = sp(t, "U32.and");
    return a && lit(a[1], 31) ? [term_strip(a[0]), true]
      : [term_strip(t), false];
  };
  for (const [a, b] of [m.args, [...m.args].reverse()]) {
    const A = sp(a, "U32.shrn");
    const B = sp(b, "U32.shln");
    const h = B && by1(B[0]);
    const x = by1(b);
    for (const [hi, t] of [h ? [h, B![1]] : [], x && sp(x, "U32.shln") || []]) {
      const s = A && sp(A[1], "U32.to_nat");
      const d = t ? sp(t, "U32.to_nat") : null;
      if (!s || !d) continue;
      const [v, mv] = un(s[0]);
      const [w, mw] = un(d[0]);
      const D = sp(w, "U32.sub");
      const r = D && term_strip(D[1]);
      if (v.$ === "Var" && mv === mw && D && lit(D[0], 31)
        && r?.$ === "Var" && r.k === v.k && r.i === v.i) {
        return [A![0], hi, A![1], t];
      }
    }
  }
  return null;
}

function emit_intr(sc: Scope, k: Name, m: Spine, ty: HTerm | null): Val {
  const run = k === "Array.set" ? set_run(sc, m) : null;
  if (run) {
    return run;
  }
  const fun = k === "U32.or" && !FL.js ? funnel(m) : null;
  if (fun) {
    // the second amount holds the same s: emitted for its use only
    const as = emit_each(sc, fun).slice(0, 3).map((v, i) => {
      const w = val_own(val_to(sc, v,
        fun_of(i < 2 ? "U32.or" : "U32.shrn").lays[i ? 1 : 0]))[0];
      return op_bare(fun[i]) ? w : emit_alias(sc, w, "a");
    });
    return val_new([`U32_FUN(${as.join(", ")})`], lay_of(ty));
  }
  const steal = k === "Array.set" && place_take(sc, m.args.map(term_strip));
  const args = emit_each(sc, m.args);
  const { bare, via } = ix_site(sc, k, m, args);
  const nvs = args.map((v) => v.nv);
  const C = !FL.js && nv_safe(k, nvs) ? NV_BARE[k] : intr_of(k)!.C!;
  if (/^Array\.(new|clone)$/.test(k)
    && lay_el(m.all[0]).ks.includes("box")
    && !(k === "Array.new" && ctr_packed(m.all[2]))) {
    facts_hot(sc.def, m.all[0], true);
  }
  if (C === null) {
    return arr_op(sc, k, lay_el(m.all[0]), args, m.all[0], steal, bare, via);
  }
  const lays = fun_of(k).lays;
  const as = args.map((v, i) => val_own(val_to(sc, v, lays[i]))[0])
    .map((w, i) => op_bare(m.args[i]) && !w.startsWith("term_keep") ? w
      : emit_alias(sc, w, "a"));
  const lay = lay_of(ty);
  const got = nv_op(k, nvs);
  if (Array.isArray(C)) {
    return val_new(C.map((p) => emit_alias(sc, tpl(p, as), "a")), lay);
  }
  const w = tpl(C, as);
  FL.ix && sc.seg.native && ix_note(sc, w, iv_op(sc, m));
  return { ...val_new([w], lay.ks.length === 1 ? lay : BOX),
    ...got && { nv: got } };
}

// Pick
// ====

// A pick is a match on an enumeration (constructors with no live field,
// as Bool), as a def's body or in a tail, whose arms are picks or leaves:
// a variable, a constant, a pick def's call or up to PICK_FUEL cheap word
// ops (PICK_OPS: one instruction each, no fault, no Nat, no read). A pick
// def called on words is inlined, so as to know its type there (Bool.pick's
// A) and what it picks among; pick_form says how its words are put.

const PICK_OPS = new Set(["U32.not", "U32.is_zero", "U32.to_f32",
  "U32.to_nat", "U32.from_nat",
  "F32.bits", "F32.neg", "F32.abs", "Bool.or", "Bool.xor",
  ..."add sub mul and or xor inc shl shr shln shrn".split(" ")
    .map((o) => "U32." + o),
  ..."add sub mul".split(" ").map((o) => "F32." + o),
  ...["U32.", "F32."].flatMap((t) => CMPS.split(" ")
    .map((o) => t + o.split(":")[0]))]);

const PICK_FUEL = { ops: 4, leaves: 8 };

// The constructors of k's datatype if it is an enumeration, else none.
function enum_cs(k: Name) {
  const f = FL.book.ctrs[k]?.f;
  const tld = f ? tld_of(f) : null;
  const cs = tld?.$ === "ADT" && tld.c.length > 1 && !WORDS[f] ? tld.c : [];
  return cs.some((c) => ctr_live(c).length > 0) ? [] : cs;
}

function pick_tree(t: HTerm, fuel: typeof PICK_FUEL): boolean {
  const s = term_strip(t);
  if (s.$ === "Lam") {
    return pick_tree(term_open(s).b, fuel);
  }
  if (s.$ === "Mat") {
    const { arms, end } = mat_arms(s);
    const n = enum_cs(arms[0][0]).length;
    return n > 0 && arms.every(([, h]) => pick_tree(h, fuel))
      && (arms.length >= n || pick_tree(end, fuel));
  }
  if (s.$ === "Var" || term_const(s)) {
    return --fuel.leaves >= 0;
  }
  const m = term_spine(s);
  const k = m.t.$ === "Ref" ? m.t.k : "";
  return (PICK_OPS.has(k) && intr_of(k) !== undefined || m.k !== null
    && !m.b && pick_def(m.k)) && --fuel.ops >= 0
    && m.args.every((a) => pick_tree(a, fuel));
}

function pick_def(k: Name): boolean {
  return memo(FL.picks, k, () => {
    FL.picks.set(k, false);
    let s = term_strip(fun_of(k).h ?? Bend.Efq());
    while (s.$ === "Lam") {
      s = term_strip(term_open(s).b);
    }
    return s.$ === "Mat" && pick_tree(s, { ...PICK_FUEL });
  });
}

// The words of a value of type T that are F32s.
function ty_floats(T: HTerm | null, lay: Lay): boolean[] {
  const t = ty_adt(T);
  const tld = t && tld_of(t.k);
  const fs = t?.k === "F32" ? [true] : tld?.$ === "ADT" && tld.c.length === 1
    && !WORDS[t!.k] ? ctr_doms(tld.c[0], t!.x).flatMap((F) =>
      ty_floats(F, lay_of(F))) : [];
  return fs.length === lay.ks.length ? fs : lay.ks.map(() => false);
}

// How a pick def's call puts its words, null for the call as it is.
// - [op, args]: an int's operation (pick_int).
// - "step": branches the host is told to keep (PICK), if it picks a loop's
//   next index or state on a predictable test (pick_step): a select would
//   make each step wait on the last one's read.
// - null, if it tests what a step of the same loop tests too: as a select,
//   clang made the step's branch one as well (csv's end of field 1.6x the
//   cycles, logs' atoi 1.05x), and plain branches it made a select.
// - "select": every other one (emit_select).
function pick_form(sc: Scope, m: Spine): [string, HTerm[]] | "step" | "select" | null {
  const ts: HTerm[] = [];
  const vs: HTerm[] = [];
  return FL.js || m.k === null || m.b || !pick_def(m.k)
    || !pick_leaves(fun_of(m.k).h!, m.all, ts, vs) ? null
    : pick_int(ts, vs) ?? (pick_step(ts, vs) ? "step"
    : pick_vars(ts).some((v) => step_tests(sc.seg.def).has(v)) ? null
    : "select");
}

// An int's operation on U32s, written as a pick on a sign: only operations
// are matched, through the user's own defs and lets. clang makes one one
// instruction or not by the shape of the code around, and a select of the
// two arms costs both (tacle/fft 1.17x the cycles, cosf 1.24x).
// - U32_ASR: a >> n for every n, as ~(~a >> n) if a's top bit is set (a &
//   2^31 != 0 or a >= 2^31), else a >> n. With the bit clear, a >> n fills
//   with 0s, as the int's shift does. With it set, ~a's is clear, so ~a >> n
//   fills with 0s and its complement with 1s. From n = 32 on U32.shrn is 0,
//   so the pick is 0 or all 1s: the int's shift by 31, where U32_ASR stops n
//   (C has no shift by 32).
// - f32_to_int: C's (int)x for every x, as 0 - F32.to_u32(-x) if x < 0, else
//   F32.to_u32(x). F32.to_u32 is 0 from 2^32 on and for a NaN, so the pick
//   is 0 there and from -2^32 down; between, it is x cut toward 0, mod 2^32.
function pick_int(ts: HTerm[], vs: HTerm[]): [string, HTerm[]] | null {
  const op = (t: HTerm | null | undefined, k: string): HTerm[] | null => {
    const m = t && term_spine(term_strip(t));
    return m && m.t.$ === "Ref" && m.t.k === k ? m.args : null;
  };
  // a test's comparison, out of a def's body or a let
  const open = (t: HTerm, n: number): HTerm => {
    const s = term_strip(t);
    const m = term_spine(s);
    let b = s.$ === "Var" ? FL.defs.get(probe_of(s))
      : m.k === null ? undefined : fun_of(m.k).h;
    for (const x of s.$ === "Var" ? [] : m.all) {
      const w = b && term_strip(b);
      b = w?.$ === "Lam" ? w.f(x) : null;
    }
    return b && n > 0 ? open(b, n - 1) : s;
  };
  if (ts.length !== 1 || vs.length !== 2) {
    return null;
  }
  const t = open(ts[0], 4);
  const lit = (x: HTerm, v: number, k?: "F32") => term_const(x)
    && Bend.u32_from_term(term_strip(x), k) === v;
  const [pos, neg] = vs; // Bool's False, then its True
  const ne = op(t, "U32.is_ne");
  const top = ne && lit(ne[1], 0) ? op(ne[0], "U32.and")
    : op(t, "U32.is_ge");
  const y = op(pos, "U32.shrn");
  const x = op(op(neg, "U32.not")?.[0], "U32.shrn");
  const a = op(x?.[0], "U32.not");
  if (top && lit(top[1], 2 ** 31) && y && x && a && term_same(top[0], y[0])
    && term_same(a[0], y[0]) && term_same(x[1], y[1])) {
    return ["U32_ASR", y];
  }
  const lt = op(t, "F32.is_lt");
  const f = op(pos, "F32.to_u32");
  const s = op(neg, "U32.sub");
  const g = op(op(s?.[1], "F32.to_u32")?.[0], "F32.neg");
  return lt && lit(lt[1], 0, "F32") && f && s && lit(s[0], 0) && g
    && term_same(lt[0], f[0]) && term_same(g[0], f[0]) ? ["f32_to_int", f]
    : null;
}

// A match is a select if it is a pick of words that reads no box.
function pick_words(sc: Scope, x: Of<"Mat">, args: Val[],
  dst: Val | null): boolean {
  const vs = [...args, ...[...sc.uses].flatMap(([p, b]) =>
    rest_use([x], p) > 0 ? [b.val] : [])];
  return !FL.js && ![dst?.lay ?? sc.seg.ret, ...vs.map((v) => v.lay)]
    .some((l) => l.ks.includes("box") || l.grp) && pick_tree(x, { ...PICK_FUEL });
}

// A pick def's call on words is its body inlined, its type's leading
// erased arguments put in.
function emit_pick(sc: Scope, m: Spine): Val | null {
  const form = pick_form(sc, m);
  if (m.k === null || form === null) {
    return null;
  }
  if (Array.isArray(form)) {
    sc.uses.forEach((bd, p) => bind_set(sc, p, bd,
      bd.n - rest_use(m.args, p) + rest_use(form[1], p)));
    const as = emit_each(sc, form[1], fun_of(form[1].length > 1 ? "U32.shrn"
      : "F32.to_u32").lays).map((v) => pick_hold(sc, v).ws[0]);
    return val_new([`${form[0]}(${as.join(", ")})`], W32);
  }
  let h = fun_of(m.k).h!;
  let T = m.tld!.T;
  let U: HTerm | null = null;
  const lays: Lay[] = [];
  m.all.forEach((a, i) => {
    const all = ty_all(T);
    const s = term_strip(h);
    if (U === null && all.q.$ === "None" && s.$ === "Lam") {
      h = s.f(a);
    } else {
      U ??= T;
    }
    if (m.live[i]) {
      lays.push(lay_of(all.A));
    }
    T = all.B(a);
  });
  const ret = lay_of(T);
  if ([...lays, ret].some((l) => l.ks.includes("box"))) {
    return null;
  }
  const vs = emit_each(sc, m.args, lays).map((v, i) =>
    pick_hold(sc, val_to(sc, v.lay.grp ? grp_read(sc, v) : v, lays[i])));
  const dst = val_new(emit_hold(sc, ret.ks.map(() => "0"), "k", ret.ks), ret);
  FL.outs.set(dst, { fl: ty_floats(T, ret), step: form === "step" });
  nv_res(dst, m.k, vs);
  // its puts fill dst, not the loop's result: no row is told it returns
  // (emit_put, a countdown's zero row for emit_lanes)
  emit_body({ ...sc, def: m.k, uses: new Map(), rest: [], spares: [],
    fuel: { n: FOLD_FUEL }, inl: true, hole: undefined, then: undefined,
    zr: sc.seg.params }, h, U ?? T, vs, dst);
  return dst;
}

// A pick's argument is held once, as each arm may read it, unless its
// words are literals: a pick's lines count as a call's (HOT's and Ix's
// caps on a function's lines, with its HOT calls inlined).
function pick_hold(sc: Scope, v: Val): Val {
  return v.ws.every((w) => /^\d+u?l*$/.test(w)) ? v : val_hold(sc, v, "a");
}

// A select of a pick's arms' words, each arm emitted in turn: what no arm
// reads is dropped first, and what an arm reads is words.
function emit_select(sc: Scope, x: Of<"Mat">, ty: HTerm | null,
  args: Val[], dst: Val | null,
  lv: [string, HTerm, (al: Scope) => Val[]][]): void {
  const lay = dst?.lay ?? sc.seg.ret;
  bind_dead(sc, [x]);
  const fl = (dst && FL.outs.get(dst)?.fl) ?? ty_floats(args.reduce(
    (T: HTerm | null) => (T && ty_all(T)?.B(DUMMY)) ?? null, ty), lay);
  const rest = args.slice(1).map((v) => pick_hold(sc, v));
  // which words each arm puts as literals, directly or through a name it
  // binds to one
  const lits: boolean[][] = [];
  const outs = lv.map(([, h, fs], i) => {
    const o = val_new(emit_hold(sc, lay.ks.map(() => "0"), "k", lay.ks), lay);
    const al = { ...sc, uses: new Map(sc.uses), spares: [], hole: undefined,
      then: undefined, zr: sc.seg.params };
    FL.outs.set(o, { fl });
    // an arm that only puts names (variables, literals) is those names; an
    // expression keeps its temp (x >> 1 put in the select ran closures/cps
    // 1.30x the cycles: clang laid the loop out differently)
    const at = sc.seg.lines.length - o.ws.length;
    emit_body(al, h, null, [...fs(al), ...rest], o);
    const xs = sc.seg.lines.slice(at + o.ws.length);
    const ws = o.ws.map((w, j) => new RegExp(`^\\s*${w} = (.*);$`)
      .exec(xs[j] ?? "")?.[1]);
    const put = (w: string) => xs.map((x) => new RegExp(`^\\s*(?:\\w+ )?${w}`
      + ` = (\\w+);$`).exec(x)?.[1]).findLast((v) => v !== undefined);
    const lit = (v: string | undefined, n: number): boolean => v !== undefined
      && (/^\d+u?l*$/.test(v) || n > 0 && lit(put(v), n - 1));
    lits[i] = o.ws.map((w) => lit(w, 2));
    if (xs.length !== o.ws.length || ws.some((w) => !/^\w+$/.test(w ?? ""))) {
      return o;
    }
    sc.seg.lines.length = at;
    return val_new(ws as string[], lay);
  });
  // a word's select of no literal is a branch in C: clang makes it a select
  // itself once inlining shows its operands, but canonicalizes a ternary
  // before, and missed gsm_dec's I32.asr (on a's sign, ~(~a >> n) or a >> n)
  // as one ashr: 1.55x the instructions. A literal arm keeps the ternary,
  // which clang folds to arithmetic (lift's stim, b | l | t | d of picks
  // between a word and 0, ran 1.04x the instructions as branches), and so
  // does an F32 (a float register). The branch puts a local word of the
  // pick itself, one line as the ternary: caps count a function's lines, and
  // a temp and its copy per word took HOT off deflate's match loop on the
  // integration (tar create 1.25x the time). No test or arm reads that word:
  // each dst is made for the one body put in it, and named by a variable
  // only after.
  // A word of the result (o[j]) keeps a temp: clang holds a store per branch
  // as blocks until late, and inlined awfy/json's vec_new less (1.21x)
  const ws = lay.ks.map((kd, j) => {
    if (!fl[j] && !lits.some((l) => l[j])) {
      const at = dst?.ws[j] ?? "";
      const own = /^\w+$/.test(at);
      const t = own ? at : name_local(sc, "k");
      file_push(sc, (own ? "" : `${lay_c(kd)} ${t} = 0; `) + outs.map((o, i) =>
        `${i === 0 ? "" : "} else "}${i < outs.length - 1
          ? `if (${lv[i][0]}) ` : ""}{ ${t} = ${o.ws[j]};`).join(" ") + " }");
      return t;
    }
    const w = (o: Val) => fl[j] ? `f32_unbox(${o.ws[j]})` : o.ws[j];
    const e = outs.slice(0, -1).reduceRight((r, o, i) =>
      `${lv[i][0]} ? ${w(o)} : ${r}`, w(outs.at(-1)!));
    return fl[j] ? `f32_rewrap(${e})` : `(${e})`;
  });
  emit_put(sc, dst, val_new(ws, lay));
}

// A pick def's call whose values are all one U32 index moved by constants
// (a scan's next index), or all an enumeration's constructors (a state
// machine's next state), is its body inlined as branches on the host
// (PICK: __builtin_expect), when each match tests a loop invariant or a
// condition that tests values only against constants, loop invariants or
// the index itself (a byte against a delimiter or a class, the index
// against its end): as a select, a scan that picks its next index on the
// byte it just read waits on that read every step, and such tests come out
// the same way for runs of bytes. A condition that compares two loaded
// values (a merge's keys), or that comes from a call or a match, stays a
// select: a branch on it mispredicts.
// The values are one index (ix) or constructors, each test of the kind
// pick_test takes. A value that is a pick itself is neither: as branches,
// csv's end-of-field pick over its comma pick ran 1.4x the cycles, with or
// without the state's own branch.
function pick_step(ts: HTerm[], vs: HTerm[]): boolean {
  // each value's index ("" for a constructor), null for neither
  const at = vs.map((v): Of<"Var"> | "" | null => {
    const s = term_strip(v);
    const g = term_spine(s);
    const k = g.t.$ === "Ref" ? g.t.k : "";
    if (s.$ === "Ctr") {
      return enum_cs(s.k).length > 0 ? "" : null;
    }
    const [x, c] = /^U32\.(add|sub)$/.test(k) ? g.args.map(term_strip) : [s];
    const y = c && term_const(x) && k === "U32.add" ? [c, x] : [x, c];
    return y[0].$ === "Var" && (y[1] === undefined || term_const(y[1])
      && Bend.u32_from_term(y[1]) !== null) ? probe_of(y[0]) : null;
  });
  const ix = at[0];
  return ix !== null && at.every((p) => p === ix)
    && ts.every((t) => pick_test(t, ix || null, 8))
    && (ix === "" || vs.some((v) => term_strip(v).$ !== "Var"));
}

// The variables a pick's tests test, through Bool.and/or/not.
function pick_vars(ts: HTerm[]): Of<"Var">[] {
  const out: Of<"Var">[] = [];
  const go = (t: HTerm, n: number): void => {
    const s = term_strip(t);
    const g = term_spine(s);
    s.$ === "Var" ? out.push(probe_of(s)) : n > 0 && g.t.$ === "Ref"
      && /^Bool\.(and|or|not)$/.test(g.t.k)
      && g.args.forEach((x) => go(x, n - 1));
  };
  ts.forEach((t) => go(t, 8));
  return out;
}

// The variables the steps of def k's body (as being emitted) test.
function step_tests(k: Name): Set<Of<"Var">> {
  const h = FL.heads.get(k);
  return h === undefined ? new Set() : memo(FL.brts, h, () => {
    const out = new Set<Of<"Var">>();
    term_any(h, (s) => {
      const m = term_spine(s);
      const ts: HTerm[] = [];
      const vs: HTerm[] = [];
      m.k !== null && !m.b && pick_def(m.k)
        && pick_leaves(fun_of(m.k).h!, m.all, ts, vs) && pick_step(ts, vs)
        && pick_vars(ts).forEach((v) => out.add(v));
      return false;
    });
    return out;
  });
}

// The tests and the values of a pick def's body on the arguments xs, each
// match's in its constructors' order.
function pick_leaves(b: HTerm, xs: HTerm[], ts: HTerm[], vs: HTerm[]): boolean {
  let s = term_strip(b);
  for (; s.$ === "Lam" && xs.length > 0; xs = xs.slice(1)) {
    s = term_strip(s.f(xs[0]));
  }
  if (s.$ !== "Mat" || xs.length === 0) {
    return s.$ !== "Mat" && xs.length === 0 && vs.push(s) > 0;
  }
  const { arms, end } = mat_arms(s);
  const of = new Map(arms);
  ts.push(xs[0]);
  return enum_cs(arms[0][0]).every(({ k }) => of.has(k)
    ? pick_leaves(of.get(k)!, xs.slice(1), ts, vs)
    : pick_leaves(end, xs, ts, vs));
}

// t is a loop invariant, or Bool.and/or/not over comparisons with a
// constant, a loop invariant or ix on one side.
function pick_test(t: HTerm, ix: Of<"Var"> | null, n: number): boolean {
  const s = term_strip(t);
  if (s.$ === "Var") {
    const v = FL.defs.get(probe_of(s));
    return v === undefined ? param_fixed(probe_of(s))
      : n > 0 && pick_test(v, ix, n - 1);
  }
  const m = term_spine(s);
  const f = m.t.$ === "Ref" ? m.t.k : "";
  const free = (x: HTerm) => {
    const y = term_strip(x);
    return term_const(y) || y.$ === "Var"
      && (probe_of(y) === ix || param_fixed(probe_of(y)));
  };
  return /^Bool\.(and|or|not)$/.test(f) && n > 0
    ? m.args.every((x) => pick_test(x, ix, n - 1))
    : /\.is_(eq|ne|lt|le|gt|ge)$/.test(f) && m.args.length === 2
      && m.args.some(free);
}

// p is a parameter of the def being emitted that each call of the def to
// itself passes back as it is.
function param_fixed(p: Of<"Var">): boolean {
  const at = FL.params.get(p);
  return at !== undefined && memo(FL.pfix, p, () => !term_any(
    FL.heads.get(at[0])!, (s) => {
      const m = term_spine(s);
      const x = m.args[at[1]];
      const y = m.k === at[0] && x ? term_strip(x) : null;
      return m.k === at[0] && !(y?.$ === "Var" && probe_of(y) === p);
    }));
}

// A closure or a call's frame takes its live words as its segment's
// parameters, at most WIDE of them: past that, the widest flat records it
// keeps go as nodes. A record under WIDE words stays flat, but two of them,
// or one beside a call's wide result, may not fit one segment.
function live_fit(sc: Scope, ps: Of<"Var">[], more: number): void {
  let n = more + ps.reduce((a, p) => a + sc.uses.get(p)!.val.ws.length, 0);
  const flat = ps.filter((p) => sc.uses.get(p)!.val.lay.arms !== null
    && !sc.uses.get(p)!.val.lay.grp)
    .sort((p, q) => sc.uses.get(q)!.val.ws.length
      - sc.uses.get(p)!.val.ws.length);
  for (const p of flat) {
    if (n <= WIDE) {
      return;
    }
    const b = sc.uses.get(p)!;
    n -= b.val.ws.length - 1;
    sc.uses.set(p, { ...b, val: val_new([emit_alias(sc, val_box(sc, b.val),
      p.k, "box")], BOX) });
  }
}

function emit_clo(sc: Scope, x: HTerm, ty: HTerm | null): Val {
  // it may outlive a group's node: it takes the words
  [...sc.uses].forEach(([p, b]) => b.val.lay.grp && rest_use([x], p) > 0
    && sc.uses.set(p, { ...b, val: val_hold(sc, grp_read(sc, b.val), p.k) }));
  live_fit(sc, [...sc.uses.keys()].filter((p) => rest_use([x], p) > 0), 1);
  const live = [...sc.uses].filter(([p]) => rest_use([x], p) > 0);
  live.forEach(([p, b]) => {
    sc.uses.set(p, { ...b, n: b.n - rest_use([x], p) + 1 });
    bind_pop(sc, p, BOX);
  });
  const words = live.flatMap(([, b]) => val_own(b.val));
  const name = seg_name("c");
  const clo = seg_clo(sc, seg_fid(name), words);
  const arg = val_new([name_local(sc, "x")], BOX);
  // a lent word is kept as it is captured: the closure owns it
  const held = live.map(([p, b]): [Of<"Var">, Bind] => [p, { ...b, val: {
    ...b.val, rs: b.val.rs.map((r) => r === "+" ? null : r) } }]);
  emit_body(seg_open(sc, name, BOX, null, held, arg, [x]), x, ty, [arg], null);
  return val_new([clo], BOX);
}

function emit_ctr(sc: Scope, x: Of<"Ctr">, ty: HTerm | null,
  at: Lay | null): Val {
  const [adt, u] = ctr_adt(x, ty);
  if (u !== null) {
    return { ...val_new([`${u}ull`], W32, [], true), nv: [u, u] };
  }
  const flds = ctr_flds(x);
  const ctr = FL.book.ctrs[x.k];
  const word = WORDS[adt.k];
  if (word || adt.k === "Array") {
    if (adt.k === "Nat") {
      const [b, n] = nat_peel(x, (s) => emit_refold(sc, s));
      if (b === null) {
        return { ...val_new([`${n}ull`], word, [], true), nv: [n, n] };
      }
      const v = emit_expr(sc, b, adt, null);
      const nv = v.nv && nv_cap(v.nv[0] + n, v.nv[1] + n);
      return { ...val_new([v.nv && v.nv[1] + n <= NAT_MAX
        ? `(${v.ws[0]} + ${n})` : `nat_chk(e, ${v.ws[0]} + ${n})`], word),
      ...nv && { nv } };
    }
    const vs = emit_each(sc, flds, [], ctr_doms(ctr, adt.x));
    return val_new([adt.k === "Array" ? x.k === "ALeaf"
      ? arr_new(sc, "0", vs[0], lay_el(adt.x[0]))
      : `blk_node(e, ${val_own(vs[0])[0]}, ${val_own(vs[1])[0]})`
      : vs[0].ws.length > 1
      ? `(${vs[0].ws.map((w, i) => `((u64)${w} << ${i})`).join(" | ")})`
      : `term_word(e, ${vs[0].ws[0]})`], word ?? BOX);
  }
  const pos = at ?? lay_of(adt);
  const seen = memo(FL.consts, pos, () => new WeakMap<HTerm, Val>());
  if (seen.has(x)) {
    return seen.get(x)!;
  }
  const lay = pos === BOX ? lay_node(x.k) : pos;
  const arms = Object.keys(lay.arms!);
  const vs = emit_each(sc, flds, lay.arms![x.k], ctr_doms(ctr, adt.x));
  const fs = vs.map((f, j) => val_to(sc, f, lay.arms![x.k][j]));
  const tag = arms.length > 1 ? [String(arms.indexOf(x.k))] : [];
  const ws = [...tag, ...fs.flatMap((f) => f.ws)];
  const v = val_new(lay.ks.map((_, j) => ws[j] ?? "0"), lay,
    [...tag.map(() => null), ...fs.flatMap((f) => f.rs)],
    vs.every((f) => f.stat));
  const out = lay === pos ? v
    : val_new([ctr_build(sc, x.k, val_own(v), v.stat)], BOX, [], v.stat);
  if (out.stat) {
    seen.set(x, out);
  }
  return out;
}

function emit_fold(sc: Scope, t: HTerm, deep = false): HTerm | null {
  const s = term_strip(t);
  const folds = deep ? FL.deeps : FL.folds;
  const r = memo(folds, s, () => {
    if (term_const(s)) {
      return s;
    }
    const m = term_spine(s);
    if (m.t.$ !== "Ref" || !intr_of(m.t.k)) {
      const c = FL.js ? null : crc_call(m);
      if (c !== null && !term_const(c[2])) {
        return s;
      }
      const b = emit_unfold(sc, m, deep);
      return b === null || (!deep && fold_all(sc, b, null)) ? null : b;
    }
    const as = emit_fold_args(sc, m, deep);
    const x = as.every((a, i) => a === m.all[i]) ? s
      : as.reduce((f, a) => Bend.App(f, a), m.t);
    const v = deep && as.length === fun_of(m.t.k).n
      && as.every((a, i) => !m.live[i] || term_const(a))
      ? row_val(sc, x, null) : null;
    return typeof v === "boolean" ? Bend.Ctr(v ? "True" : "False", [])
      : v !== null && ty_adt(tele_fill(m.tld!.T, m.all))?.k === "U32"
      ? Bend.Lit("U32", v) : x;
  });
  if (r === null && sc.fuel.n < 0) {
    folds.delete(s);
  }
  const T = ty_ann(t);
  return r === s ? t : r === null || T === null ? r : Bend.Ann(r, T);
}

// Folds every call under b, a unit of fuel a term: whether the fuel ran out.
// Where a statement unfolds def k, also whether b forks or bangs (its segment
// would too) or keeps a call that leads back to k: the constants must carry
// a recursion to its end, or it would only be peeled.
function fold_all(sc: Scope, b: HTerm, k: Name | null): boolean {
  return term_any(b, (y) => {
    sc.fuel.n--;
    const got = y.$ === "App" || y.$ === "Ref"
      ? emit_fold(sc, y, k !== null) : y;
    return sc.fuel.n < 0 || (k !== null && ((y.$ === "Ref" && !!y.b)
      || (y.$ === "Let" && y.k.length >= 2)
      || (got === null && far_call(y) && def_reach(term_spine(y).k!, k))));
  });
}

// Whether def d is k or calls its way to it. A search keeps the calls of
// each def it meets (FL.calls), so what it walked stays as it found it: a
// path it found is there again, and a search that found none met every def
// d reaches. So the answer is kept for the pair (FL.reaches).
function def_reach(d: Name, k: Name): boolean {
  return memo(FL.reaches, d + "\0" + k, () => def_reach_in(d, k, new Set()));
}

function def_reach_in(d: Name, k: Name, seen: Set<Name>): boolean {
  if (d === k || seen.has(d)) {
    return d === k;
  }
  seen.add(d);
  return [...def_calls(d)].some((c) => def_reach_in(c, k, seen));
}

// Whether def d calls its way back to itself.
function def_cyc(d: Name): boolean {
  return def_scc(d).size > 1 || def_calls(d).has(d);
}

// The defs that call their way to d and back (d's strongly connected
// component of the call graph), one Set shared by all of them: linear in
// the book, where a reach set per def grows with its square.
function def_scc(d: Name): Set<Name> {
  return memo(FL.scc, d, () => {
    // Tarjan, iterative, so a long call chain cannot overflow the stack
    const index = new Map<Name, number>(), low = new Map<Name, number>();
    const stack: Name[] = [], on = new Set<Name>();
    const work: [Name, Iterator<Name>][] = [];
    const open = (x: Name): void => {
      index.set(x, index.size);
      low.set(x, index.get(x)!);
      stack.push(x);
      on.add(x);
      work.push([x, def_calls(x).values()]);
    };
    open(d);
    while (work.length > 0) {
      const [x, it] = work[work.length - 1];
      const n = it.next();
      if (!n.done) {
        // a def an earlier search placed is in a component closed then
        if (!FL.scc.has(n.value)) {
          if (!index.has(n.value)) {
            open(n.value);
          } else if (on.has(n.value)) {
            low.set(x, Math.min(low.get(x)!, index.get(n.value)!));
          }
        }
        continue;
      }
      work.pop();
      if (work.length > 0) {
        const p = work[work.length - 1][0];
        low.set(p, Math.min(low.get(p)!, low.get(x)!));
      }
      if (low.get(x) === index.get(x)) {
        const all = new Set<Name>();
        let y: Name;
        do {
          y = stack.pop()!;
          on.delete(y);
          all.add(y);
        } while (y !== x);
        all.forEach((z) => FL.scc.set(z, all));
      }
    }
    return FL.scc.get(d)!;
  });
}

// k's component, k first and the rest in the order a search from k meets
// them: a path from k to a member runs only through members, so this is the
// order the defs k calls its way to would list them in.
function def_cyc_order(k: Name): Set<Name> {
  const all = def_scc(k), met = new Set<Name>();
  const go = (x: Name): void => def_calls(x).forEach((c) =>
    all.has(c) && !met.has(c) && (met.add(c), go(c)));
  go(k);
  return new Set([k, ...met]);
}

function def_calls(d: Name): Set<Name> {
  return memo(FL.calls, d, () => {
    const out = new Set<Name>();
    term_any(fun_of(d).h ?? DUMMY, (y) =>
      (y.$ === "Ref" && out.add(y.k), false));
    return out;
  });
}

// Where a def's body binds what it takes: a binder's place among the def's
// parameters, a Nat's predecessor in the Nat's place; and the first Nat it
// matches, with the arm of its successor. A match with fields ends it.
function def_places(d: Name) {
  const at = new Map<number, number>();
  let nat: [number, HTerm] | null = null;
  const go = (t: HTerm, i: number): void => {
    const s = term_strip(t);
    if (s.$ === "Lam") {
      const o = term_open(s);
      at.set(o.ps[0].i, i);
      return go(o.b, i + 1);
    }
    const { Zero, Succ } = Object.fromEntries(mat_arms(s).arms);
    const p = Succ && term_strip(Succ);
    Zero && go(Zero, i + 1);
    if (p?.$ === "Lam") {
      nat ??= [i, term_open(p).b];
      go(p, i);
    }
  };
  go(fun_of(d).h ?? DUMMY, 0);
  return { at, nat: nat as [number, HTerm] | null };
}

// The defs that take as many turns in one lane as in the next: each turn
// calls the def on its Nat's predecessor, whatever it matches, and the Nat it
// starts from is a constant or was handed down as it came from the bang.
function even_defs(ks: Name[]): Set<Name> {
  const pl = new Map(ks.map((k) => [k, def_places(k)]));
  const sites: [Name, Name, HTerm[]][] = [];
  ks.forEach((c) => term_any(fun_of(c).h ?? DUMMY, (y) => {
    const m = y.$ === "App" ? term_spine(y) : null;
    m?.t.$ === "Ref" && !m.t.b && sites.push([c, m.t.k, m.all]);
    return false;
  }));
  // place i of def k may differ from lane to lane
  const odd = new Set<string>();
  const from = (c: Name, x: HTerm): number | undefined => {
    const v = term_strip(x);
    return v.$ === "Var" ? pl.get(c)!.at.get(v.i) : undefined;
  };
  for (let n = -1; n < odd.size;) {
    n = odd.size;
    sites.forEach(([c, k, xs]) => xs.forEach((x, i) => {
      const j = from(c, x);
      term_const(x) || j !== undefined && !odd.has(c + " " + j)
        || odd.add(k + " " + i);
    }));
  }
  const turns = (k: Name, i: number, tm: HTerm): boolean => {
    const t = term_force(tm);
    const m = t.$ === "App" ? term_spine(t) : null;
    return t.$ === "Efq" || m?.t.$ === "Ref" && m.t.k === k
      && from(k, m.all[i] ?? DUMMY) === i || (t.$ === "Mat"
      ? term_kids(t).every((x) => turns(k, i, x))
      : term_kids(t).some((x) => turns(k, i, x)));
  };
  return new Set(ks.filter((k) => {
    const nat = pl.get(k)!.nat;
    return nat && !odd.has(k + " " + nat[0]) && turns(k, ...nat);
  }));
}

// The device's parts. Lanes in one switch that call a recursive def a
// different number of times drift apart and stay so, each turn running every
// case some lane is at; they leave a part together. So a def called from out
// of its cycle has a part of its own, unless its turns are the same in every
// lane (even_defs); any other goes with its first caller. A part takes up to
// 2 << PART segments, for Metal is superlinear in one switch, but a def of
// twice that goes whole.
function dev_parts(own: Seg[][]): Map<string, number> {
  const ks = new Set(FL.bangs);
  const by = new Map<Name, Name>();
  ks.forEach((k) => def_calls(k).forEach((c) => {
    ks.add(c);
    def_scc(c).has(k) || memo(by, [...def_scc(c)][0], () => k);
  }));
  const even = even_defs([...ks]);
  const homes = new Map<Name, Name>();
  const home = (d: Name): Name => memo(homes, d, () => {
    const k = tld_name(d);
    const all = [...def_scc(k)];
    const cut = def_cyc(k) && !all.every((x) => even.has(x));
    // a copy calls only copies: a cycle of its own, that the def enters
    if (d !== k) {
      return cut ? all[0] + "~grp" : home(k);
    }
    const up = by.get(all[0]);
    return up === undefined ? "" : cut ? all[0] : home(up);
  });
  // in this order a def's first caller is placed before it
  ks.forEach(home);
  const out = new Map<string, number>();
  const now = new Map<Name, [number, number]>();
  let g = 0;
  own.forEach((ds) => {
    const at = memo(now, home(ds[0].def), () => [g++, 0]);
    const whole = ds.length <= 4 << PART;
    ds.forEach((s, i) => {
      const n = !whole ? 1 : i === 0 ? ds.length : 0;
      if (at[1] > 0 && n > 0 && at[1] + n > 2 << PART) {
        [at[0], at[1]] = [g++, 0];
      }
      at[1]++;
      out.set(s.fid, at[0]);
    });
  });
  return out;
}

function emit_refold(sc: Scope, x: HTerm): HTerm {
  const got = emit_fold(sc, x);
  if (got === null || got === x) {
    return x;
  }
  sc.uses.forEach((bd, p) => bind_set(sc, p, bd,
    bd.n - rest_use([x], p) + rest_use([got], p)));
  return got;
}

function emit_fold_args(sc: Scope, m: Spine, deep = false): HTerm[] {
  const fold = (a: HTerm): HTerm => {
    const g = deep && far_call(a) ? a : emit_fold(sc, a, deep) ?? a;
    return deep && g !== a ? fold(g) : g;
  };
  return m.all.map((a, i) => m.live[i] ? fold(a) : a);
}

function far_call(t: HTerm): boolean {
  return term_spine(t).k !== null && !flat_call(t);
}

// A statement's call with a constant argument unfolds past flat defs too, as
// ANF cuts the calls its residue makes: all of it within the fuel, or none
// (a try that fails gives its fuel back, and one that ran out is the unit's
// last into that def). There a flat argument folds to its end, an op on
// constants is its constant, a def with no match of its own unfolds if its
// body's call does, and an argument that calls a def not flat is bound
// first, so no later one is held across it. In C it waits for the facts to
// settle (c_units), so it is not tried again in every round.
function emit_deep(sc: Scope, x: HTerm): HTerm | null {
  const k = term_spine(x).k;
  if (!far_call(x) || !fact("deep") || FL.spent.has(k!)
    || !term_spine(x).args.some((a) => term_const(emit_fold(sc, a) ?? a))) {
    return null;
  }
  // its far calls are bound first and held across the rest: a recursion on
  // a literal count (ms(40n, i), a record a step) would widen each frame
  // after it, past WIDE
  let live = 0;
  sc.uses.forEach((bd) => live += bd.n > 0 ? bd.val.ws.length : 0);
  const n = sc.fuel.n;
  const got = n < 0 || live >= DEEP_WIDE ? null : emit_fold(sc, x, true);
  if (got === null || got === x) {
    sc.fuel.n < 0 && FL.spent.add(k!);
    sc.fuel.n = n;
    return null;
  }
  sc.uses.forEach((bd, p) => bind_set(sc, p, bd,
    bd.n - rest_use([x], p) + rest_use([got], p)));
  return got;
}

// Whether t has a lambda or a match on term_any's walk.
function term_lm(t: HTerm): boolean {
  const s = term_force(t);
  let got = FL.lms.get(s);
  if (got === undefined) {
    got = s.$ === "Lam" || mat_head(s) || term_kids(s).some(term_lm);
    FL.lms.set(s, got);
  }
  return got;
}

function emit_unfold(sc: Scope, m: Spine, deep = false): HTerm | null {
  if (m.t.$ !== "Ref") {
    return null;
  }
  const { h, n } = fun_of(m.t.k);
  if (h === null || m.all.length !== n
    || !(deep ? !m.t.b : flat_of(m.t.k))) {
    return null;
  }
  const fs = emit_fold_args(sc, m, deep);
  let T = m.tld!.T;
  const lets = fs.map((a, i) => {
    const f = ty_all(T);
    T = f.B(a);
    return !m.live[i] || term_const(a) || term_strip(a).$ === "Var" ? null
      : { p: probe("a"), v: deep ? a : Bend.Ann(a, f.A) };
  });
  const bad = (y: HTerm): boolean => y.$ === "Lam" || mat_head(y)
    || lets.some((l) => l?.p === y && term_any(l.v, bad));
  let xs = fs.map((a, i) => lets[i]?.p ?? a);
  let b = h;
  let hit = fs.every((a, i) => !m.live[i] || term_const(a));
  for (let w = term_strip(b); xs.length > 0; w = term_strip(b)) {
    if (w.$ === "Lam") {
      b = w.f(xs[0]);
      xs = xs.slice(1);
      continue;
    }
    const c = w.$ === "Mat" ? term_strip(xs[0]) : null;
    if (c?.$ !== "Ctr" || !term_const(c)) {
      return null;
    }
    const { arms, end } = mat_arms(w);
    const arm = mat_arm(arms, c);
    b = arm?.[0] ?? end;
    xs = arm ? [...arm[1] ? ctr_flds(c) : [], ...xs.slice(1)] : xs;
    hit = true;
  }
  const r = deep && term_spine(b).k !== null && --sc.fuel.n >= 0
    ? emit_fold(sc, b, true) : null;
  const to = r === null || r === b ? b : r;
  // as term_any(to, bad): a lambda or match anywhere (kept per node, as a
  // deep unfold's body holds the unfolds below it), else a let's probe
  // whose value has one
  if (!(hit || to !== b) || term_lm(to) || lets.some((l) => l
    && term_any(l.v, bad) && term_any(to, (y) => y === l.p))
    || (deep && fold_all(sc, b, m.t.k))) {
    return null;
  }
  // a statement's argument is typed by the arguments before it, as the
  // caller reads its uses
  let D = m.tld!.T;
  lets.forEach((l, i) => {
    const all = deep ? ty_all(D) : null;
    D = all?.B(fs[i]) ?? D;
    l && all && (l.v = Bend.Ann(l.v, all.A));
  });
  const far = (l: typeof lets[0]) => Number(deep && l && far_call(l.v));
  return [...lets].sort((x, y) => far(y) - far(x)).reduceRight((b2, l) =>
    l ? let_open([l.p], [l.v], b2, [Bend.Many()]) : b2, to);
}

function emit_expr(sc: Scope, tm: HTerm, ty0: HTerm | null,
  at: Lay | null): Val {
  const [x, ty] = ty_peel(tm, ty0);
  switch (x.$) {
    case "Var": {
      return bind_pop(sc, x, at);
    }
    case "Ref":
    case "App": {
      const got = emit_refold(sc, x);
      if (got !== x) {
        return emit_expr(sc, got, ty, at);
      }
      const m = term_spine(x);
      const crc = emit_crc(sc, m);
      if (crc !== null) {
        return crc;
      }
      const dv = nv_div(sc, m);
      if (dv !== null) {
        return dv;
      }
      const p = emit_pick(sc, m);
      if (p !== null) {
        return p;
      }
      if (flat_call(x)) {
        return inl_q(sc, m) ? emit_inl(sc, m) : emit_spin(sc, m);
      }
      const y = call_eta(x)
        ?? (m.t.$ !== "Ref" && m.args.length === 0 ? m.h : null);
      if (y !== null) {
        return emit_expr(sc, y, ty, at);
      }
      const g = m.t as Of<"Ref">;
      if (intr_of(g.k)) {
        return emit_intr(sc, g.k, m, ty);
      }
      if (m.tld?.$ === "ADT") {
        return emit_zero(ty);
      }
      if (!def_foreign(m.tld)) {
        die(`a live call into the law ${Bend.name_key(g.k)}`);
      }
      unit_need(g.k);
      return val_new([seg_clo(sc, seg_fid(g.k),
        emit_each(sc, m.args, m.args.map(() => BOX))
          .map((v) => val_box(sc, v)))], BOX);
    }
    case "Ctr": {
      return emit_ctr(sc, x, ty, at);
    }
    case "Let": {
      const o = term_open(x);
      if (let_live(x)[0]) {
        emit_let({ ...sc, rest: [o.b, ...sc.rest] }, x);
      }
      return emit_expr(sc, o.b, null, at);
    }
    case "Lam":
    case "Mat":
    case "Efq": {
      return x.$ === "Lam" && !fun_live(x, ty)
        ? emit_expr(sc, x.f(DUMMY), ty_all(ty).B(DUMMY), at)
        : emit_clo(sc, x, ty);
    }
    default: {
      return emit_zero(ty);
    }
  }
}

function emit_zero(ty: HTerm | null): Val {
  const lay = lay_of(ty);
  return val_new(lay.ks.map(() => "0ull"), lay);
}

function emit_let(sc: Scope, x: Of<"Let">): void {
  const o = term_open(x);
  FL.defs.set(o.ps[0], x.v[0]);
  const v = val_hold(sc, emit_expr(sc, x.v[0], null, null), x.k[0]);
  if (FL.ix) {
    const got = iv(sc, x.v[0]);
    const at = got.hi === IX_MAX && got.p === undefined
      && got.sp === undefined && v.ws.length === 1
      ? ix_word(sc, v.ws[0]) : got;
    FL.ix.info.set(o.ps[0].i, at);
    v.ws.length === 1 && ix_note(sc, v.ws[0], at);
  }
  bind_uses(sc, o.ps[0], v, [o.b], ty_ann(x.v[0])!);
}

// A match applied to variables (a split's arms): its head, type and
// arguments. In a body's tail emit_body takes it as a case tree, no closure.
function mat_applied(x: HTerm):
  { hd: HTerm; T: HTerm; xs: HTerm[] } | null {
  let hd = term_force(x);
  for (; hd.$ === "Ann"; hd = term_force(hd.x));
  if (hd.$ !== "App") {
    return null;
  }
  const xs: HTerm[] = [];
  let T: HTerm | null = null;
  for (; hd.$ === "App"; hd = term_force(hd.f)) {
    xs.unshift(hd.x);
  }
  for (; hd.$ === "Ann"; hd = term_force(hd.x)) {
    T = hd.T;
  }
  return mat_head(hd) && T && xs.every((a) => term_strip(a).$ === "Var")
    ? { hd, T, xs } : null;
}

function emit_body(sc: Scope, tm: HTerm, ty0: HTerm | null, args: Val[],
  dst: Val | null): void {
  const [x, ty] = ty_peel(tm, ty0);
  if (args.length === 0 && fun_live(x, ty)) {
    return emit_put(sc, dst, emit_clo(sc, x, ty));
  }
  // a match applied in place (a split's arms) takes its arguments as a
  // def's case tree does, before anf binds it to a closure
  const ma = args.length === 0 ? mat_applied(x) : null;
  if (ma) {
    const doms = tele_unbind(ma.T).doms;
    return emit_body(sc, ma.hd, ma.T, ma.xs.map((a, i) => emit_expr({ ...sc,
      rest: [] }, a, doms[i]?.[2] ?? null, null)), dst);
  }
  const l = (x.$ === "Let" && args.length === 0 ? let_sink(x, ty) : null)
    ?? (x.$ === "Let" || (args.length === 0 && x.$ !== "Lam")
    ? (args.length === 0 && emit_deep(sc, x)) || anf(x, ty) : x);
  if (l !== x) {
    return emit_body(sc, l, ty, args, dst);
  }
  switch (x.$) {
    case "Lam": {
      const all = ty_all(ty);
      if (all.q.$ === "None") {
        const t: HTerm = Bend.Var(x.k, x.i);
        return emit_body(sc, x.f(t), all.B(t), args, dst);
      }
      const o = term_open(x);
      if (sc.def === sc.seg.def) {
        FL.params.set(o.ps[0], [sc.def, fun_of(sc.def).lays.length - args.length]);
        FL.heads.set(sc.def, o.b);
      }
      const at = lay_at(all.A, args[0]);
      const lay = lay_lazy(args[0], at) ? BOX : at;
      const held = args[0].lay.grp ? args[0]
        : val_hold(sc, val_to(sc, args[0], lay), x.k);
      ix_bind(sc, o.ps[0], held, args[0]);
      bind_uses(sc, o.ps[0], held, [o.b], all.A);
      return emit_body(sc, o.b, all.B(DUMMY), args.slice(1), dst);
    }
    case "Mat":
    case "Efq": {
      return emit_match(sc, x, ty, args, dst);
    }
    case "Let": {
      const o = term_open(x), c = term_spine(x.v[0]);
      const got = x.k.length < 2 && emit_deep(sc, x.v[0]);
      if (got) {
        return emit_body(sc, let_open(o.ps, [got], o.b), ty, args, dst);
      }
      if (dst_call(sc, c)) {
        const ws = dst_args({ ...sc, rest: [o.b] }, c);
        bind_uses(sc, o.ps[0], val_new(["TERM_HOLE"], BOX), [o.b],
          ty_ann(x.v[0])!);
        const then = sc.then;
        return emit_body({ ...sc, then: (al) =>
          emit_dcall(al, c.k!, ws, then) }, o.b, null, [], null);
      }
      if (x.k.length >= 2 || (c.k !== null && !flat_call(x.v[0]))) {
        return emit_fork(sc, x, ty);
      }
      emit_let({ ...sc, rest: [o.b] }, x);
      bind_dead(sc, [o.b]);
      return emit_body(sc, o.b, ty, [], dst);
    }
    default: {
      const [hd, as] = sv_unapply(x);
      if (as.length > 0 && SV_CASES.has(term_strip(hd))) {
        return emit_body(sc, hd, null, [...emit_each(sc, as), ...args], dst);
      }
      if (args.length > 0) {
        return emit_body(sc, term_eta(x, ty!, 1), ty, args, dst);
      }
      sc = { ...sc, rest: [] };
      const c0 = term_spine(x);
      if (c0.k === null || crc_call(c0) !== null) {
        return emit_put(sc, dst, emit_expr(sc, x, ty, dst?.lay ?? sc.seg.ret));
      }
      if (dst_call(sc, c0)) {
        return emit_dcall(sc, c0.k!, dst_args(sc, c0), sc.then);
      }
      if (sc.seg.lane === c0.k) {
        const ws = emit_args(sc, c0, true).flatMap((v) => v.ws);
        spare_flush(sc);
        return file_push(sc, ...ws.map((w, i) => `*lq${i} = ${w};`),
          "return 2;");
      }
      const p = emit_pick(sc, c0);
      if (p !== null) {
        return emit_put(sc, dst, p);
      }
      const { h, ret } = fun_of(c0.k);
      const kept = sc.seg.def === c0.k ? sc.seg.kept : undefined;
      const a = kept === undefined ? null : term_strip(c0.xs[kept]);
      if (a && !(a.$ === "Var"
        && sc.uses.get(probe_of(a))?.val.rs[0] === "+")) {
        // the owning loop would enter this copy again where it is shared, a
        // frame at each: a loop whose turn owns that box has no such copy
        fact_add("made", arg_key(c0.k, kept!));
        return emit_put(sc, dst, emit_spin(sc, grp_route(sc, c0)));
      }
      const once = FL.sites.get(c0.k) === 1 && !c0.b && !def_foreign(c0.tld)
        && (ret !== BOX || sc.seg.ret === BOX);
      if (tld_name(sc.seg.def) !== c0.k
        && (flat_call(x) || (dst === null && once))) {
        // a body emitted in place is the copy's only if handed the boxes
        const ck = grp_route(sc, c0, false);
        return flat_of(ck.k) && !(dst && loop_head(sc.seg.def)
          && loop_of(ck.k).includes(sc.seg.def))
          ? emit_put(sc, dst, inl_q(sc, ck) ? emit_inl(sc, ck)
            : emit_spin(sc, ck))
          : emit_body({ ...sc, def: ck.k }, h!, ck.tld!.T,
            grp_vals(sc, ck.k!, ix_args(sc, ck, emit_args(sc, ck, true))),
            dst);
      }
      // a cut where the results' lays differ, or where a tail call would
      // leave the callee a group's node (grp_fresh)
      const ck = grp_route(sc, c0);
      if ((!lay_eq(sc.seg.ret, ret)
        && (sc.seg.ret.arms !== null || ret.arms !== null))
        || (ty !== null && grp_fresh(sc, ck, true))) {
        return emit_body(sc, Bend.Let(["r"], [0], [Bend.Ann(x, ty!)],
          (xs) => xs[0]), ty, args, dst);
      }
      const vals = emit_args(sc, ck, true);
      if (FL.ix && sc.seg.native && sc.seg.def === ck.k) {
        ix_forms(sc, ck, vals);
      }
      const cargs = vals.flatMap((v) => v.ws);
      spare_flush(sc);
      emit_jump(sc, cargs, ck.k, ck.b, !ck.b && sc.seg.def !== ck.k
        && memo(FL.trees, ck.k, (k) => term_calls(fun_of(k).h ?? DUMMY, k) > 1)
        ? [`//tail ${seg_fid(ck.k)}`] : []);
    }
  }
}

// The s segment, on the noted frame of a fork's first call: the second
// call's arguments as its first continuation reads them, into a task whose
// result goes to the future in r0; the frame's continuation becomes the w
// segment. The w segment, its return target: the first result as the first
// continuation keeps it, then the future's words as the second call's.
function fork_lazy(k1: [Scope, Seg["frame"], [Of<"Var">, Bind][], Val, HTerm[]],
  sname: string, c: Spine, after: HTerm, k2: string, n: number,
  p: Of<"Var">, A: HTerm): void {
  const [sc0, frame, held, rs, rest] = k1;
  const wname = seg_name("w");
  const fut = val_new([name_local(sc0, "fk")], W64);
  const ss = seg_open(sc0, sname, sc0.seg.ret, frame, held, fut, rest);
  const cargs = emit_args({ ...ss, rest: [after] }, c)
    .flatMap((v) => v.ws);
  spare_flush(ss);
  const fj = seg_fid(c.k!);
  file_push(ss, `STK(0) = ${seg_ref(ss, seg_fid(wname))};`,
    `return term_tsk(${seg_ref(ss, fj)}, ${node_fill(ss, "t",
      `task_node(e, ${fj}, ${fut.ws[0]}, 0, 0)`, cargs)});`);
  const wr = val_new(rs.ws.map(() => name_local(sc0, p.k)), rs.lay, rs.rs);
  const ws = seg_open(sc0, wname, sc0.seg.ret, frame, held, wr, rest);
  bind_uses(ws, p, wr, rest, A);
  const ls = [...ws.uses].filter(([q]) => q === p).flatMap(([, b]) =>
    b.val.ws);
  if (ls.length !== n) {
    die(`lazy fork: ${ls.length} words where the first continuation keeps ${n}`);
  }
  const rw = fun_of(c.k!).ret.ks.length;
  file_push(ws, ...n > 0 ? [`WL_ROOM(${n});`,
    ...ls.map((w, j) => `STK(${j}) = ${w};`), `WL_PUSHN(${n});`] : [],
    "{", `  DEV Term* fk_v = WL_FKWAIT;`,
    ...[...Array(rw).keys()].map((j) => `  r${j} = fk_v[${j}];`),
    "  WL_FKFREE(fk_v);", "}", `WL_JMP(${seg_ref(ws, k2)});`);
}

function emit_fork(sc: Scope, x: Of<"Let">, ty: HTerm | null): void {
  const o = term_open(x);
  const calls = x.v.map((v) => grp_route(sc, term_spine(v)));
  const fork = calls.length > 1;
  const via = fork ? null : call_hole(sc, calls[0], o.b, o.ps[0]);
  if (via) {
    const T = ty_ann(x.v[0])!;
    bind_uses(sc, o.ps[0], val_new(["TERM_HOLE"], BOX), [o.b], T);
    const ws = dst_args({ ...sc, rest: [x.v[0]] }, via);
    bind_dead(sc, [x.v[0]]);
    FL.dst = true;
    file_push(sc, `WL_DCALL(hl, ${dst_name(sc, via.k!, ws)});`);
    return emit_body(sc, x.v[0], T, [], null);
  }
  const name = seg_name("j");
  let hold = new Map<Of<"Var">, Bind>();
  if (fork) {
    spare_flush(sc);
    sc.seg.fork = true;
    const pl = { ...sc, uses: new Map(sc.uses) };
    block(pl, "if (!seq) {", () => {
      const margs = calls.map((c, j) => emit_args({ ...pl,
        rest: [...x.v.filter((_, i) => i !== j), o.b] }, c, false, true)
        .flatMap((v) => v.ws));
      hold = new Map([...pl.uses].filter(([p, b]) => p.k === GRP_OWN
        || p.k === GRP_PTR || val_owned(b.val).length > 0
        || rest_use([o.b], p) > 0));
      const caps = [...hold.values()].flatMap((b) => b.val.ws);
      const jn = emit_task(pl, seg_fid(name), calls.length, caps);
      const jt = `term_tsk(${seg_fid(name)}, ${jn})`;
      let idx = caps.length;
      calls.forEach((c, j) => {
        const fj = seg_ref(pl, seg_fid(c.k!));
        const a = node_fill(pl, "t",
          `task_node(e, ${fj}, ${jt}, ${idx}, 0)`, margs[j]);
        file_push(pl, `e.mem[${jn} + ${idx}] = term_tsk(${fj}, ${a});`);
        idx += fun_of(c.k!).ret.ks.length;
      });
      file_push(pl, `return ${jt};`);
    });
  }
  const chain = calls.map((_, i) =>
    let_open(o.ps.slice(i + 1), x.v.slice(i + 1), o.b));
  const pos = new Map<Of<"Var">, number>();
  let depth = 0;
  const hole = fork ? null : ctr_hole(sc, calls[0], o.b, o.ps[0]);
  // the dest takes the spare its node fits; the call's arguments the rest
  const fit = hole ? sc.spares.findIndex((s) => s.cls === hole.cls) : -1;
  const spares = fit < 0 ? [] : sc.spares.splice(fit, 1);
  // A two-call fork run in sequence notes its first frame on the thread's
  // fork list; a hungry pool turns the oldest noted frame's second call into
  // a task (the s segment, on that frame) and the frame's continuation into
  // the w segment, which waits for the task's result. A noted frame returns
  // through its d segment (pass), which drops the note: the continuation
  // itself tests nothing.
  const lazy = !FL.js && calls.length === 2 && !calls.some((c) => c.b
    || grp_fresh(sc, c));
  const sname = lazy ? seg_name("s") : "";
  let k1: [Scope, Seg["frame"], [Of<"Var">, Bind][], Val, HTerm[]] | null = null;
  calls.forEach((c, i) => {
    const before = new Set(sc.uses.keys());
    const cvs = emit_args({ ...sc, rest: [chain[i]] }, c, !!hole);
    const cargs = cvs.flatMap((v) => v.ws);
    const rr = ret_root(c.k!, cvs);
    const kn = seg_name("k");
    spare_flush(sc);
    const fresh = [...sc.uses.keys()].filter((p) => !i || p === o.ps[i - 1]
      || p.k === GRP_OWN && !before.has(p));
    live_fit(sc, fresh, fun_of(c.k!).ret.ks.length + [...sc.uses].filter(([p]) =>
      pos.has(p) && !fresh.includes(p)).reduce((a, [, b]) =>
      a + b.val.ws.length, 0));
    const ws = [...sc.uses].filter(([p]) => fresh.includes(p))
      .flatMap(([p, b]) => (pos.set(p, depth), depth += b.val.ws.length,
        b.val.ws));
    const kf = seg_fid(kn);
    // on the host the frame waits on the stack in turns too (task_send)
    const on = fork ? "1" : "WL_STACK";
    const base = !c.b && !hole && memo(FL.trees, c.k!, (k) =>
      term_calls(fun_of(k).h ?? DUMMY, tld_name(k)) > 1);
    if (lazy && i === 1) {
      fork_lazy(k1!, sname, c, chain[1], kf, ws.length, o.ps[0],
        ty_ann(x.v[0])!);
    }
    emit_chain(sc, [[on, () => {
      if (hole) {
        return emit_dest({ ...sc, uses: new Map(sc.uses),
          spares: spares.slice() }, x, hole.at);
      }
      const note = lazy && i === 0;
      const kd = note ? seg_new(seg_name("d"), sc.seg.ret, []) : null;
      if (kd) {
        kd.pass = kf;
        kd.lines = [`WL_FKPASS(${kf});`];
        kd.refs.add(kf);
        FL.unit!.segs.push(kd);
      }
      const fr = [...ws, kd ? `WL_FKID(${seg_ref(sc, kf)})` : seg_ref(sc, kf)];
      file_push(sc, ...kd ? [`u32 wl_fk = WL_FKNOTE(${ws.length}, ${
        seg_ref(sc, seg_fid(sname))}, ${kf}, ${seg_ref(sc, kd.fid)});`] : [],
        `WL_ROOM(${fr.length});`, ...fr.map((w, j) => `STK(${j}) = ${w};`),
        `WL_PUSHN(${fr.length});`);
    }], ...fork ? [] : [["", () => (spare_flush({ ...sc, spares }),
      file_push(sc, `STK(-3) = term_tsk(${kf}, ${emit_task(sc, kf, 1, ws)});`,
        `STK(-2) = ${ws.length};`))] as [string, () => void]]]);
    emit_jump(sc, cargs, c.k!, !fork && c.b, base
      ? [`//base ${seg_fid(c.k!)} ${kf} ${ws.length} ${on}`] : []);
    const top = i < calls.length - 1 ? depth : 0;
    const held = [...sc.uses].filter(([p]) => pos.has(p));
    const { ret } = fun_of(c.k!);
    const rest = [...hold.keys(), chain[i]];
    const rs = val_new(ret.ks.map(() => name_local(sc, o.ps[i].k)), ret, rr);
    const frame = { pop: depth - top, at: held.flatMap(([p, b]) =>
      b.val.ws.map((_, j) => pos.get(p)! + j - top)), of: c.k! };
    k1 = i === 0 ? [sc, frame, held, rs, rest] : k1;
    sc = seg_open(sc, kn, sc.seg.ret, frame, held, rs, rest);
    bind_uses(sc, o.ps[i], rs, rest, ty_ann(x.v[i])!);
  });
  if (fork) {
    const live = [...hold.keys(), ...o.ps].map((p): [Of<"Var">, Bind] =>
      [p, sc.uses.get(p) ?? hold.get(p)!]);
    emit_jump(sc, live.flatMap(([p, b]) => b.val.ws.map((w) =>
      sc.uses.has(p) ? w : "0")), name);
    sc = seg_open(sc, name, sc.seg.ret, null, live, val_new([], lay_pack([])),
      [o.b]);
  }
  emit_body(sc, o.b, ty, [], null);
}

// A constructor tail that boxes a call's result once is built before the
// call, which fills that field (tail recursion modulo cons): the node goes
// to the hole a Dst~put frame on top holds, else under a new one, and the
// hole moves to its field. ctr_hole gives the field's slot and whether the
// constructor is shared (its stores seal), and the node's size class. The
// other fields run first, so none shares an owned value with the call; the
// call leaves no frame, so it is not taken where it would be lent a value.
function ctr_hole(sc: Scope, c: Spine, b: HTerm, p: Of<"Var">):
  { at: string; cls: number } | null {
  const x = term_strip(b);
  if (FL.js || x.$ !== "Ctr" || c.b || grp_fresh(sc, c) || ret_at(c.k!) >= 0
    || rest_use([b], p) !== 1 || sc.seg.ret !== BOX
    || fun_of(c.k!).ret !== BOX || sc.seg.lane
    || ctr_flds(x).some(calls_far)) {
    return null;
  }
  // a call that takes what a call of this step gave, a call that may drop
  // nodes, keeps its frame: frames build the node once the chain unwinds, in
  // stack order; a hole builds it among the cells the other call just built
  // and freed (operf-micro sieve's `n <> again(filter(r))`: 1.5x the cycles;
  // nbody's `b <> pairs(against(t))` drops none, and its hole saves 6%)
  const fr = sc.seg.frame;
  const res = fr?.of && drops(fr.of) ? sc.seg.params.slice(fr.at.length) : [];
  if (c.xs.some((a) => (a = term_strip(a)).$ === "Var"
    && sc.uses.get(probe_of(a))?.val.ws.some((w) => res.includes(w)))) {
    return null;
  }
  const brw = brw_of(c.k!);
  const own = (q: Of<"Var">, d: Bind) => val_owned(d.val).length > 0
    && rest_use(c.xs, q) > 0 && (rest_use([b], q) > 0 || c.xs.some((a, i) =>
      brw[i] && term_strip(a).$ === "Var" && probe_of(term_strip(a)) === q));
  const j = ctr_flds(x).findIndex((f) => term_strip(f).$ === "Var"
    && probe_of(term_strip(f)) === p);
  const at = hole_at(x.k, j);
  if (at === null || [...sc.uses].some(([q, d]) => own(q, d))) {
    return null;
  }
  return { at: `${at}, 0`,
    cls: cls_fit(node_pack(x.k)?.n ?? lay_node(x.k).ks.length) };
}

// The word of a node of k whose field j can be a hole, filled later: a
// boxed field of a plain node. An Array's is no node; a packed list's
// nodes go into its block, which a hole would leave unpacked (lexer 1.59x,
// kostya/json 1.22x and 3x the memory).
function hole_at(k: Name, j: number): number | null {
  const ls = lay_node(k).arms?.[k];
  if (j < 0 || ls?.[j] !== BOX || Object.hasOwn(OPTIMIZED.Array, k)
    || pk_of(k)) {
    return null;
  }
  const w = ls.slice(0, j).flatMap((l) => l.ks).length;
  return node_pack(k)?.at[w][0] ?? w;
}

// A def passes a parameter through when every path returns it, a node with
// it in its one boxed field that holds it, or a call passing it through in
// turn, and nothing else uses it. pass_of gives its place among the call's
// arguments and the field that chains the nodes ("constructor, offset"):
// called with a hole there, the def gives a chain of such nodes ending in it.
function pass_of(k: Name): { i: number; key: string } | null {
  return memo(FL.passes, k, () => {
    FL.passes.set(k, null);
    const { n, h, ret } = fun_of(k);
    const ps = Array.from({ length: n }, () => probe("a"));
    for (let i = 0; h !== null && ret === BOX && !FL.js && i < n; i++) {
      const ks = pass_go(h, ps, ps[i], [k, i]);
      if (ks?.size === 1) {
        return { i, key: [...ks][0] };
      }
    }
    return null;
  });
}

// the fields that chain t (applied to as) to p, or null if it does not pass
// p through; self is the def being read and its parameter's place; st.bare:
// a path gives p back as it came (top: not under a node or a call)
function pass_go(t: HTerm, as: HTerm[], p: Of<"Var">, self: [Name, number],
  st: { n: number; ok: boolean; bare?: boolean } = { n: 0, ok: true },
  last = true, top = true): Set<string> | null {
  const x = term_strip(t);
  const no = (u: HTerm) => rest_use([u], p) === 0;
  const one = (us: HTerm[]) => us.filter((u) => !no(u)).length === 1
    ? us.findIndex((u) => !no(u)) : -1;
  const all = (ss: (Set<string> | null)[]) => ss.includes(null) ? null
    : new Set(ss.flatMap((s) => [...s!]));
  const ck = x.$ === "App" || x.$ === "Ref" ? term_spine(x) : null;
  const hd = ck && term_strip(ck.t);
  if (x.$ === "Lam" || x.$ === "Mat" || hd?.$ === "Lam" || hd?.$ === "Mat") {
    const [f, bs] = ck ? [hd!, [...ck.all, ...as]] : [x, as];
    if (bs.length === 0) {
      return null;
    }
    if (f.$ === "Lam") {
      return pass_go(f.f(bs[0]), bs.slice(1), p, self, st, last, top);
    }
    const { arms, end } = mat_arms(f);
    return !no(bs[0]) ? null : all([...arms.map(([k, h]) =>
      lit_bits(k) !== null || FL.book.ctrs[k] ? pass_go(h, [...Array.from({
        length: ctr_n(k) }, () => probe("f")), ...bs.slice(1)], p, self, st,
        last, top) : null), term_strip(end).$ === "Efq" ? new Set<string>()
      : pass_go(end, bs, p, self, st, last, top)]);
  }
  if (as.length > 0) {
    return null;
  }
  if (x.$ === "Var") {
    st.bare ||= top && probe_of(x) === p;
    return probe_of(x) === p ? new Set() : null;
  }
  if (x.$ === "Ctr") {
    const fs = ctr_flds(x), j = one(fs), at = hole_at(x.k, j);
    return at === null ? null : all([pass_go(fs[j], [], p, self, st, last,
      false),
      new Set([`${x.k}, ${at}`])]);
  }
  if (x.$ === "Let") {
    const o = term_open(x), j = one(x.v);
    return x.v.every(no) ? pass_go(o.b, [], p, self, st, last, top)
      : j < 0 || !no(o.b) ? null : all([pass_go(x.v[j], [], p, self, st, last,
        top), pass_go(o.b, [], o.ps[j], self, st, false, top)]);
  }
  const j = ck && ck.k !== null && !ck.b ? one(ck.all) : -1;
  const at = j < 0 || ck!.all.length !== fun_of(ck!.k!).n ? null
    : ck!.k === self[0] ? { i: self[1], key: null } : pass_of(ck!.k!);
  // a self call runs as a loop, so its chain is the last one; a call whose
  // head is not a def (a local's, or no call at all) is not one the twin
  // check counts (m counts Refs only)
  st.n += Number(ck?.k != null && (at?.key === null || !flat_of(ck.k)));
  st.ok &&= at?.key !== null || last && term_strip(ck!.all[j]).$ === "Var";
  st.bare ||= top && at?.i === j && at.key !== null && bare_of(ck!.k!);
  return at?.i !== j ? null : all([pass_go(ck!.all[j], [], p, self, st,
    last, false), new Set(at.key ? [at.key] : [])]);
}

// A def that passes a parameter through has a native twin (dst_ok) that
// takes, in place of it, a hole to fill, and gives the hole its chain ends
// in. Every call it makes is flat, a self call last, or a call to such a
// twin; it lends nothing (it would be lent past the chain the call fills).
function dst_ok(k: Name): boolean {
  return memo(FL.dsts, k, () => {
    FL.dsts.set(k, false);
    const pa = pass_of(k), { n, h } = fun_of(k);
    if (pa === null || ret_at(k) >= 0 || FL.grps.has(k)
      || brw_of(k).some((b, i) => b && i !== live_at(k, pa.i))) {
      return false;
    }
    let m = 0, ok = true;
    term_any(h!, (s) => {
      const d = s.$ === "Ref" && !intr_of(s.k) && fun_runs(tld_of(s.k));
      if (d && (s.k === k || !flat_of(s.k))) {
        m++;
        ok &&= !s.b && (s.k === k || dst_ok(s.k));
      }
      ok &&= s.$ !== "Let" || s.k.length < 2;
      return false;
    });
    const ps = Array.from({ length: n }, () => probe("a"));
    const st = { n: 0, ok };
    pass_go(h!, ps, ps[pa.i], [k, pa.i], st);
    return st.ok && st.n === m;
  });
}

// A def that does not recur and may give its hole back as it came (a filter's
// step): a loop through its twin would keep the nodes it does not drop in
// the cells it read, gaps between them, where frames freed every cell first
// and built the kept ones back in stack order, packed. Over repeated runs a
// LIFO heap so ordered stays in address order; the twin's leaves it
// shuffled (operf-micro sieve: 2.8x the cycles at 9% fewer instructions).
function bare_of(k: Name): boolean {
  return memo(FL.bares, k, () => {
    FL.bares.set(k, false);
    const pa = pass_of(k), { n, h } = fun_of(k);
    const ps = Array.from({ length: n }, () => probe("a"));
    const st = { n: 0, ok: true, bare: false };
    pa && pass_go(h!, ps, ps[pa.i], [k, pa.i], st);
    return st.bare && !term_any(h!, (y) => y.$ === "Ref" && y.k === k);
  });
}

// Whether k may drop a node: it, or a def it calls, gives a hole back as it
// came (bare_of).
function drops(k: Name): boolean {
  return memo(FL.drops, k, () => {
    FL.drops.set(k, false);
    const { h } = fun_of(k);
    return bare_of(k) || h !== null
      && term_any(h, (y) => y.$ === "Ref" && drops(y.k));
  });
}

function live_at(k: Name, i: number): number {
  const doms = tele_unbind(tld_of(k).T).doms.slice(0, i);
  return doms.filter(dom_live).length;
}

// Whether t has a call that is not flat: only a statement of its own can run
// it, so what holds one is not built before another call.
function calls_far(t: HTerm): boolean {
  return term_any(t, far_call);
}

// A call whose result goes, once, where a def with a twin passes it through
// runs after the twin fills the hole a Dst~put frame on top holds (else a
// new one's) with the def's chain (tail recursion modulo the def's result).
function call_hole(sc: Scope, c: Spine, b: HTerm, p: Of<"Var">):
  Spine | null {
  const ck = term_spine(b);
  const at = ck.k !== null && !ck.b && !c.b && c.k !== CLO_APPLY
    && !grp_fresh(sc, c) && ret_at(c.k!) < 0 && !sc.seg.lane
    && sc.seg.ret === BOX && fun_of(c.k!).ret === BOX && !sc.seg.native
    && rest_use([b], p) === 1 && dst_ok(ck.k) && !bare_of(ck.k)
    && !ck.args.some(calls_far)
    ? pass_of(ck.k) : null;
  const a = at && ck.all[at.i] && term_strip(ck.all[at.i]);
  return a?.$ === "Var" && probe_of(a) === p ? ck : null;
}

// In a twin, a call that passes the hole on fills it in turn (a self call
// loops), and the hole is what is left
function dst_call(sc: Scope, c: Spine): boolean {
  const pa = sc.hole !== undefined && c.k !== null && !c.b
    && (c.k === sc.seg.def || dst_ok(c.k)) ? pass_of(c.k) : null;
  const a = pa && c.all[pa.i] && term_strip(c.all[pa.i]);
  return a?.$ === "Var" && sc.uses.get(probe_of(a))?.val.ws[0] === "TERM_HOLE";
}

function dst_args(sc: Scope, c: Spine): string[] {
  const ks = fun_of(c.k!).lays.flatMap((l) => l.ks);
  return emit_args(sc, c).flatMap((v) => v.ws)
    .map((w, i) => emit_alias(sc, w, "a", ks[i]));
}

function dst_name(sc: Scope, k: Name, ws: string[]): string {
  const ks = fun_of(k).lays.flatMap((l) => l.ks);
  return `${emit_dnative(sc, k)}(${["e", "hl", ...ws.flatMap((w, i) =>
    !arr_q(ks[i]) ? [w] : [w, w === "TERM_HOLE" ? "0" : arr_loc(sc, w)])]
    .join(", ")})`;
}

function dst_ret(sc: Scope): void {
  file_push(sc, "return hl;");
}

function emit_dcall(sc: Scope, k: Name, ws: string[],
  then?: (sc: Scope) => void): void {
  spare_flush(sc);
  if (k === sc.seg.def && !then) {
    return emit_jump(sc, ws, k);
  }
  file_push(sc, `hl = ${dst_name(sc, k, ws)};`);
  block(sc, "if (hl == 0) {", () => file_push(sc, "return 0;"));
  (then ?? dst_ret)(sc);
}

function emit_dnative(sc: Scope, k: Name): string {
  const name = name_id("dst_", k);
  memo(FL.units, "dst " + k, (n) => unit_new(n, () => {
    const [sl, vals] = emit_open(k);
    const seg = Object.assign(sl.seg, { fid: name, native: true });
    FL.locals.set("TERM_HOLE", "h");
    vals[live_at(k, pass_of(k)!.i)] = val_new(["TERM_HOLE"], BOX);
    emit_body({ ...sl, hole: pass_of(k)!.key }, fun_of(k).h!,
      tld_of(k).T, vals, null);
    const body = [...seg_text([...seg.ks.flatMap((kd, i) =>
      arr_q(kd) ? [`Term h${i} = r${i};`] : []), ...seg_take(seg),
      seg.spin ? "WL_RUNS" : "for (;;) {"], 1), ...seg_text(seg.lines, 2),
      "  break;", seg.spin ? "  WL_RAN" : "  }", "  return 0;", "}"];
    const head = `INLINE u64 ${name}(Env e, u64 hl${seg.ks.map((kd, i) =>
      `, ${lay_c(kd)} r${i}` + (arr_q(kd) ? `, u64 q${i}` : "")).join("")})`;
    FL.unit!.segs.push({ ...seg, head, lines: [head + " {", ...body] });
  }));
  return seg_ref(sc, name);
}

function emit_dest(sc: Scope, x: Of<"Let">, at: string): void {
  const { ps, b } = term_open(x);
  ps.forEach((p, i) => bind_uses(sc, p, val_new([""], BOX), [b],
    ty_ann(x.v[i])!));
  const r = emit_alias(sc, val_own(emit_expr(sc, b, null, BOX))[0], "r");
  bind_dead(sc, []);
  spare_flush(sc);
  FL.dst = true;
  file_push(sc, `WL_DEST(${r}, ${at});`);
}

function emit_row(sc: Scope, t: HTerm, ty: HTerm): number | null {
  const k = ty_adt(ty)?.k ?? "";
  if (!WORDS[k]) {
    // a box is no word: folding t for it would only spend the unit's fuel
    const ks = FL.js ? [] : lay_of(ty).ks;
    const c = ks.length !== 1 || ks[0] === "box" ? null
      : term_strip(row_term(sc, t));
    if (c?.$ !== "Ctr" || FL.book.ctrs[c.k]?.f !== k) {
      return null;
    }
    const fs = ctr_flds(c);
    const tld = tld_of(k);
    const i = enum_cs(c.k).findIndex((d) => d.k === c.k);
    return i >= 0 ? i : tld.$ === "ADT" && tld.c.length === 1
      && fs.length === 1 ? emit_row(sc, fs[0], ctr_doms(FL.book.ctrs[c.k],
        ty_adt(ty)!.x)[0]) : null;
  }
  const s = row_term(sc, t);
  if (k === "F32" && term_const(s)) {
    return Bend.u32_from_term(s, "F32");
  }
  const v = row_val(sc, s, ty) as number | null;
  return v === null ? null : k === "F32" ? Bend.f32_to_bits(v) : v;
}

function row_term(sc: Scope, t: HTerm): HTerm {
  let s = term_strip(t);
  while (s.$ === "Lam") {
    s = term_strip(term_open(s).b);
  }
  return emit_fold(sc, s) ?? s;
}

function row_val(sc: Scope, s: HTerm, ty: HTerm | null): Cell | null {
  if (term_const(s)) {
    const c = term_strip(s) as Of<"Ctr">;
    const k = ty === null ? FL.book.ctrs[c.k].f : ty_adt(ty)?.k;
    const u = k === "U32" || k === "F32" ? Bend.u32_from_term(c, k) : null;
    return u !== null ? k === "F32" ? Bend.f32_from_bits(u) : u
      : k === "Nat" ? nat_peel(c)[1] : k === "Bool" ? c.k === "True" : null;
  }
  const m = term_spine(s);
  const js = m.t.$ === "Ref" ? intr_of(m.t.k)?.JS : undefined;
  const xs = m.args.map((a) => row_val(sc, row_term(sc, a), null));
  // an op's JS runs here if it calls nothing past EXACT
  return js === undefined || xs.includes(null)
    || /\b(?!fround\(|imul\()\w+\(/.test(js) ? null
    : memo(ROWS, js, () => Function("Math", "$0", "$1", "$2", "$3",
      `return ${js}`))(EXACT, ...xs);
}

function emit_tab(sc: Scope, cells: HTerm[] | null, ty: HTerm,
  s: string): string | null {
  const vs = cells?.map((t) => emit_row(sc, t, ty));
  if (!vs?.every((v): v is number => v !== null)) {
    return null;
  }
  const k = ty_adt(ty)!.k;
  const key = vs.map((v) => FL.js ? js_word(k, v) : v + "ull").join(", ");
  const tab = "TAB_" + memo(FL.tabs, key, () => FL.tabs.size);
  return FL.js ? `${tab}[Math.min(${s}, ${vs.length - 1})]`
    : `TAB_AT(${tab}, ${s}, ${vs.length - 1})`;
}

function emit_match(sc: Scope, x: Of<"Mat"> | Of<"Efq">,
  ty: HTerm | null, args: Val[], dst: Val | null): void {
  if (x.$ === "Efq") {
    spare_flush(sc);
    return file_push(sc, "err_post(e.mem, ERR_TAGS);", "return 0;");
  }
  if (args[0]?.lay.grp) {
    args = [grp_read(sc, args[0]), ...args.slice(1)];
  }
  const self = probe("s");
  const { adt, ret, rows, cells } = mat_rows(sc, x, ty, self);
  const word = WORDS[adt.k] === W32;
  const at = lay_at(adt, args[0]);
  const lay = word ? lay_node(adt.k) : lay_lazy(args[0], at) ? BOX : at;
  const lent = !val_owned(args[0]).length;
  const [s, eta, j, f, ps] = lay === BOX && !rows && adt.k !== "Array"
    && adt.k !== "IO.OP" ? mat_cols(x, ty, adt, args, lent) : [self];
  if (ps?.length) {
    const v = f! < 0 ? args[j!] : val_arm(args[j!])[f!];
    const w = emit_alias(sc, v.ws[0], "o");
    emit_chain(sc, ps.map((p, i) => [`${w} == ${i}`, () => {
      const al = { ...sc, uses: new Map(sc.uses), spares: sc.spares.slice() };
      bind_dead(al, [p]);
      emit_match(al, p, ty, args, dst);
      spare_flush(al);
    }]));
    return void sc.spares.splice(0);
  }
  const u = val_hold(sc, val_to(sc, args[0], word ? W32 : lay), "s");
  if (eta) {
    bind_uses(sc, s, u, [eta], adt);
    return emit_body(sc, eta, null, args.slice(1), dst);
  }
  if (rows !== null) {
    bind_uses(sc, self, u, rows.map(([a]) => a), adt);
  }
  const sw = u.ws[0];
  const d = sc.seg.def;
  const wi = sc.seg.params.indexOf(sw);
  let n = 0;
  const pi = fun_of(d).lays.findIndex((l) => (n += l.ks.length) > wi);
  if (rows === null && adt.k !== "Array" && sc.seg.native && !sc.seg.lane
    && sc.seg.kept === undefined && u.rs[0] === null && wi >= 0
    && !fact("made", arg_key(d, pi))
    && fun_of(d).lays[pi] === BOX && seg_pure(sc.seg)
    && mat_ctrs(x, adt).some(([c]) => fact("ctr", c))
    // a packed list's shared take already reads in place, a slice on
    && !mat_ctrs(x, adt).some(([c]) => pk_of(c))
    && term_any(fun_of(d).h!, (s, tail) => tail && term_spine(s).k === d)) {
    const xs = sc.seg.params.flatMap((w, j) =>
      arr_q(sc.seg.ks[j]) ? [w, arr_loc(sc, w)] : [w]);
    block(sc, `if (term_shr(e, ${sw})) {`, () => file_push(sc,
      `Term ok = ${emit_native(sc, d, undefined, fun_of(d).lays.map((_, i) =>
        i === pi), true, undefined, sc.seg.mine?.map((m, i) => m && i !== pi)
        ?? [])}(${["e", "o", ...xs].join(", ")});`,
      `term_sink(e, ${sw});`, "return ok;"));
  }
  const tab = rows === null && lay === BOX ? null
    : emit_tab(sc, cells, ret, sw);
  if (tab !== null) {
    return emit_put(sc, dst, val_new([tab], lay_of(ret)));
  }
  const is = (c: Name) => `term_aux(${sw}) == ${cid_mac(c)}`;
  const lv: [string, HTerm, (al: Scope) => Val[]][] = rows !== null
    ? rows.map(([h, j, n, f]) => [lits_cond(sw, j, n), h, () => {
      if (!word) {
        const lo = Math.max(u.nv?.[0] ?? 0, n);
        return [{ ...val_new([`(${sw} - ${n})`], lay), nv: [lo - n,
          Math.max((u.nv?.[1] ?? NAT_MAX) - n, 0)] as Nv }].slice(0, f);
      }
      let v = val_new(lay.ks.map((_, i) => `((${sw} >> ${i}) & 1)`),
        lay.arms![adt.k][0]);
      for (let i = 0; i < j; i++) {
        v = val_arm(v)[1];
      }
      return f === 1 ? [v] : val_arm(v).slice(0, f);
    }])
    : mat_ctrs(x, adt).flatMap(([k, h]): typeof lv => {
      if (k === "" || k === "_") {
        return [[k && mat_ops(is), h, () => [u]]];
      }
      if (adt.k === "Array") {
        const el = lay_el(adt.x[0]);
        const leaf = k === "ALeaf";
        return [[`blk_cls(${sw}) ${leaf ? "==" : "!="} ${lay_arr(el).lgs}`, h,
          () => {
            val_own(u);
            return leaf ? [arr_leaf(sc, sw, el)] : emit_hold(sc,
              [0, 1].map((hi) => `blk_half(e, ${sw}, ${hi})`), "h")
              .map((w) => val_new([w], BOX));
          }]];
      }
      if (lay !== BOX) {
        return [[`${sw} == ${Object.keys(lay.arms!).indexOf(k)}`, h,
          () => val_arm(u, k)]];
      }
      // An arm that re-forms its node on every path, its box fields used
      // for nothing else, keeps the node whole; a borrowed node is rebuilt,
      // as handing it on whole would have its parameter owned, and each
      // caller keep what it lent (kb's substitute: 1.75x instructions).
      const ctr = FL.book.ctrs[k], ds = ctr ? ctr_tail(ctr) : [];
      const lays = lay_node(k).arms![k];
      const arm = (cond: string, a: HTerm, skip: HTerm[]): typeof lv[0] => {
        const m = skip.length;
        const [c, g, free] = !ctr ? [a, -1, true] : arm_self(a, ctr.n - m,
          self, (ps) => Bend.Ctr(k, [...skip, ...ps]), (j) =>
          dom_live(ds[m + j]) && lays[ds.slice(0, m + j).filter(dom_live)
            .length].ks.includes("box"));
        // self, made here, is in c only where arm_self put it: else c
        // passes the test only if every path fails, whatever self is
        const [b, f] = u.rs[0] === null && (free ? memo(FL.dead, c, () =>
          path_pos(c, self)) : path_pos(c, self)) ? [c, g] : [a, -1];
        return [cond, b, (al) => {
          const mi = sc.seg.params.indexOf(sw);
          if (sc.seg.mine?.[mi] && lay_node(k).ks.length > 0) {
            al.peel = [...al.peel ?? [], arg_key(sc.seg.def, mi)];
          }
          const fs = node_fields(al, sw, f < 0 ? u.rs[0] : u.rs[0] ?? "s", k,
            true).slice(f ? m : lays.length);
          if (f >= 0) {
            bind_uses(al, self, u, [b], adt);
          }
          return fs;
        }];
      };
      const e0 = ds[0] && dom_live(ds[0]) && lays[0].ks.length === 1
        && term_strip(h).$ === "Mat" ? Object.keys(lays[0].arms ?? {}) : [];
      const inn = mat_arms(h);
      const split = e0.length < 2 ? [] : [...inn.arms.map(([c, a]) => arm(
        `${is(k)} && (u32)${node_word(k, 0, (q) => `e.mem[term_peek(e.mem, ${
          sw})${q ? ` + ${q}` : ""}]`)} == ${e0.indexOf(c)}`,
        a, [Bend.Ctr(c, [])])), ...inn.arms.length < e0.length
        ? [arm(is(k), inn.end, [])] : []];
      return split.some(([, b], i) => b !== (inn.arms[i]?.[1] ?? inn.end))
        ? split : [arm(is(k), h, [])];
    });
  const step = dst !== null && FL.outs.get(dst)?.step;
  if (!step && pick_words(sc, x, args, dst)) {
    return emit_select(sc, x, ty, args, dst, lv);
  }
  emit_chain(sc, lv.map(([c, h, fs], i) => [step ? `PICK(${c})` : c, () => {
    const [, bits, val] = adt.k === "Nat" ? rows![i] : [0, 64, 1];
    const al = { ...sc, uses: new Map(sc.uses), spares: sc.spares.slice(),
      nz: bits < 64 ? [...sc.nz ?? [], sw] : sc.nz,
      zr: bits + val === 64 ? [...sc.zr ?? [], sw] : sc.zr };
    bind_dead(al, [h]);
    emit_body(al, h, null, [...fs(al), ...args.slice(1)], dst);
    spare_flush(al);
  }]));
  sc.spares.splice(0);
}

// Per match, lent node and argument lays: the arms' one body if no arm
// needs the node open (mat_eta); else a later enumeration, alone (f < 0) or
// field f of argument j, tested first when for some value of it the match
// is then no match.
type Cols = [HTerm, HTerm | null, number?, number?, Of<"Mat">[]?];

function mat_cols(x: Of<"Mat">, ty: HTerm | null, adt: Of<"ADT">,
  args: Val[], lent: boolean): Cols {
  return memo(memo(FL.cols, x, () => new Map()), lent + args.map((a) =>
    a.lay.ks + Object.keys(a.lay.arms ?? {})).join(), () => {
    const [self, eta] = mat_eta(x, adt, lent);
    for (const [j, f, v] of eta ? [] : args.flatMap((a, i) =>
      (i && a.lay.arms ? Object.keys(a.lay.arms).length === 1 ? val_arm(a)
        : [a] : []).flatMap((v, f) => mat_enum(v.lay) ? [[i, f - +(v === a),
        v] as const] : []))) {
      const ps = Object.keys(v.lay.arms!).map((c) =>
        mat_pick(x, ty, j, c, f) as Of<"Mat">);
      if (ps.some((p) => mat_eta(p, adt, lent)[1])) {
        return [self, null, j, f, ps];
      }
    }
    return [self, eta];
  });
}

// An enumeration word: a Bool, a Cmp, any type of field-less constructors.
function mat_enum(lay: Lay): boolean {
  return !!lay.arms && lay.ks.join() === "w32"
    && Object.values(lay.arms).every((a) => !a.length);
}

// t with the test of argument pos (an enumeration, or field f of a record)
// known to take arm c. A constructor arm takes its live fields as
// arguments; a default the scrutinee. A path past a word, Array or IO.OP
// match keeps its tests.
function mat_pick(t: HTerm, ty: HTerm | null, pos: number, c: Name,
  f = -1): HTerm {
  const s = term_force(t);
  const re = (x: HTerm, y: HTerm, mk: (y: HTerm) => HTerm) => x === y ? s
    : mk(y);
  if (s.$ === "Ann" || s.$ === "Rwt") {
    return s.$ === "Ann" ? re(s.x, mat_pick(s.x, s.T, pos, c, f), (y) =>
      Bend.Ann(y, s.T, s.s)) : re(s.f, mat_pick(s.f, ty, pos, c, f), (y) =>
      Bend.Rwt(s.e, s.p, y, s.s));
  }
  if (s.$ === "Lam" && ty) {
    const all = ty_all(ty);
    const n = Number(all.q.$ !== "None");
    const o = term_open(s);
    return pos < n ? s : re(o.b, mat_pick(o.b, all.B(o.ps[0]), pos - n, c,
      f), (b) => {
      const l = Bend.Lam(s.k, s.i, (y: HTerm) => mat_pick(s.f(y), all.B(y),
        pos - n, c, f), s.s, s.q) as Of<"Lam">;
      FL.opens.set(l, { ps: o.ps, b });
      return l;
    });
  }
  const g = s.$ === "Mat" && FL.book.ctrs[s.k];
  if (s.$ !== "Mat" || !g) {
    return s;
  }
  const h = mat_arms(s).arms.find(([k]) => k === c)?.[1];
  const hm = (p: number, q: number, r: number) => {
    const [a, b] = [mat_pick(s.h, null, p, c, r), q < 0 ? s.m
      : mat_pick(s.m, ty, q, c, r)];
    return a === s.h && b === s.m ? s : Bend.Mat(s.k, a, b, s.s);
  };
  return pos === 0 ? f >= 0 ? hm(f, -1, -1)
    : g.f !== FL.book.ctrs[c].f ? s : !h ? mat_arms(s).end
    : ty ? Bend.Ann(Bend.Lam("_", 0, (_: HTerm) => h), ty) : s
    : WORDS[g.f] || g.f === "Array" || g.f === "IO.OP" ? s
    : hm(pos - 1 + ctr_live(g).length, pos, f);
}

// A match on a box whose every arm re-forms the node, its fields read for
// nothing else and the node used once on every path (at most once if lent),
// is no match: the arms' one body takes the node whole, untaken. An arm
// that opens with a match on its first field, an enumeration, is an arm per
// value.
function mat_eta(x: Of<"Mat">, adt: Of<"ADT">,
  lent: boolean): [HTerm, HTerm | null] {
  return memo(FL.etas, x, () => [])[+lent] ??= mat_eta1(x, adt, lent,
    probe("s"));
}

function mat_eta1(x: Of<"Mat">, adt: Of<"ADT">, lent: boolean,
  self: HTerm): [HTerm, HTerm | null] {
  const cs = FL.book.ctrs;
  const fs = mat_ctrs(x, adt).flatMap(([k, h]): [HTerm, number,
    (ps: HTerm[]) => HTerm][] => {
    const m = term_strip(h);
    const n = k ? cs[k].n : -1;
    const at = (pre: HTerm[]) => (ps: HTerm[]) => Bend.Ctr(k, [...pre, ...ps]);
    const { arms, end } = mat_arms(m);
    return n < 0 ? [[m.$ === "Lam" ? m.f(self) : m, n, at([])]]
      : n && arms.length && arms.every(([c]) => cs[c]?.n === 0)
        ? [...arms.map(([c, a]): [HTerm, number, (ps: HTerm[]) => HTerm] =>
          [a, n - 1, at([Bend.Ctr(c, [])])]), ...term_strip(end).$ === "Efq" ? []
        : [[end, n, at([])] as [HTerm, number, (ps: HTerm[]) => HTerm]]]
      : [[h, n, at([])]];
  });
  const [rt, rn, rb] = fs.find(([, n]) => n > 0) ?? [];
  const [b, e0] = rn ? arm_self(rt!, rn, self, rb!) : [self, 1];
  return e0 || rest_use([b], probe_of(self)) > 1
    || !lent && !path_pos(b, probe_of(self)) || !fs.every(([t, n, at]) => {
      const [g, e] = n > 0 ? arm_self(t, n, self, at) : [t, 0];
      return !e && term_same(g, n ? b : arm_self(rt!, rn!, at([]), rb!)[0]);
    }) ? [self, null] : [self, b];
}

// Arms that each open with their one alloc, of one class and in no inner
// block, share one allocation made first: their stores become selects.
function emit_chain(sc: Scope, arms: [string, () => void][]): void {
  if (arms.length === 1) {
    return arms[0][1]();
  }
  const ls = sc.seg.lines;
  const at = ls.length;
  const al = new Set(arms.map(([cond, body], i) => {
    file_push(sc, i === arms.length - 1 ? "} else {"
      : `${i === 0 ? "if" : "} else if"} (${cond}) {`);
    const n = ls.length;
    sc.seg.tab++;
    body();
    sc.seg.tab--;
    if (FL.js) {
      return;
    }
    return ls.slice(n).join("\n")
      .match(/^ *u64 \w+ = (heap_alloc\(e, \d+\));(?![^]*(heap_alloc|\{))/)?.[1];
  }));
  file_push(sc, "}");
  const [a] = al;
  if (al.size === 1 && a) {
    const nd = name_local(sc, "nd");
    ls.splice(at, ls.length, "  ".repeat(sc.seg.tab) + `u64 ${nd} = ${a};`,
      ...ls.slice(at).map((l) => l.replace(a, nd)));
  }
}

// Compile
// =======

// Hand-written C and JS name ids as CID(k) and FID(k): k in the source's
// namespace, else as is. effect_src first splices C backslash-newlines, as
// C does in comments, which end at a line break.

const ID_WORDS = /\/\/.*|\/\*[^]*?\*\/|"(?:\\[^]|[^"\\\n])*"|'(?:\\[^]|[^'\\\n])*'|`(?:\\[^]|[^`\\])*`|(?<![$\u200c\u200d\p{ID_Continue}])([CF]ID)\(([\w./~-]+)\)/gu;
const ID_C = RegExp(ID_WORDS.source.replace(".", "[^\\r\\n]"), "gu");

// In a C text with no block comment, no backtick and no line that holds a quote
// and ends in a backslash, no token crosses a line: only the lines that name
// an id are read (22 of the runtime's 2,800).
function c_ids(src: string, m = "", use?: (p: string, k: Name) => void): string {
  const lines = !FL.js && !/\/\*|`|["'].*\\\r?\n/.test(src);
  let out = "", from = 0;
  for (let i = lines ? src.indexOf("ID(") : -1; i >= 0;
    i = src.indexOf("ID(", from)) {
    const [a, b] = [src.lastIndexOf("\n", i) + 1, src.indexOf("\n", i)];
    const to = b < 0 ? src.length : b;
    out += src.slice(from, a) + ids_in(src.slice(a, to), m, use);
    from = to;
  }
  return lines ? out + src.slice(from) : ids_in(src, m, use);
}

function ids_in(src: string, m: string,
  use?: (p: string, k: Name) => void): string {
  return src.replace(FL.js ? ID_WORDS : ID_C, (t, p, k, at) => {
    // '#' starts a private JS name; C's ## may paste an ID macro.
    if (!p || (FL.js && src[at - 1] === "#")) {
      return t;
    }
    const q = [m === "" ? k : m + ":" + k, k].find((q) => q in FL.book.ctrs
      || q in FL.book.tlds || FL.ids.has(p + "_" + q));
    if (use) {
      if (q !== undefined) use(p, q);
      return t;
    }
    if (q === undefined) die(`${p}(${k}) names no constructor or def`);
    return FL.js ? JSON.stringify(p === "CID" && q in FL.book.ctrs
      ? js_tag(q) : q) : name_id(p + "_", q);
  });
}

function effect_src(k: Name, tld: Bend.Def & { i: string[] }): void {
  const miss = FL.js ? "a foreign def without a .js import: " : "no .c import: ";
  const path = fs.realpathSync(tld.i.find((x) =>
    x.endsWith(FL.js ? ".js" : ".c")) ?? die(miss + Bend.name_key(k)));
  const m = tld.m ?? "";
  const seen = FL.effs.get(path);
  ty_srcs(tld.T, ty_fix);
  if (seen && seen[0] !== m) {
    die(`${path} is imported from two namespaces, '${seen[0]}' and '${m}'`);
  }
  if (!seen) {
    const raw = fs.readFileSync(path, "utf8");
    const src = FL.js ? raw : raw.replace(/\\[ \t]*(\r\n?|\n)/g, "");
    FL.effs.set(path, [m, src]);
    if (!FL.js) c_ids(src, m, (p, q) => {
      if (p === "CID" && q in FL.book.ctrs) {
        src_add(FL.book.ctrs[q].f);
        ty_fix(FL.book.ctrs[q].f);
      }
      if (p === "FID" && fun_runs(tld_of(q))) {
        src_add(q);
        FL.fids.add(q);
      }
    });
  }
}

// an owned list as plain nodes, as foreign C from outside the runtime reads
// it (a String's nodes walked by hand): one with nothing packed goes as it is.
// Emitted only for a program whose foreign C needs it, which runs on the host.
const PK_PLAIN = String.raw`#if !DEVICE
OUTLINE Term pk_plain(Env e, Term t) {
  u32 cons = term_aux(t);
  Cid c = CID_T[cons];
  PK_SHAPE(cons)
  Term r = t;
  (void)W;
  while (term_aux(r) == cons && !pk_tag(r)) {
    r = e.mem[term_peek(e.mem, r) + TI];
  }
  if (term_aux(r) != cons) {
    return t;
  }
  Term s, fb[16];
  Term* hole = &s;
  while (term_aux(t) == cons) {
    spare_free(e, cls_fit(c.ar), pk_take_any(e, t, fb));
    u64 l = heap_alloc(e, cls_fit(c.ar));
    for (u32 j = 0; j < c.ar; j += 1) {
      e.mem[l + j] = fb[j];
    }
    Term n = term_ctr(cons, l);
    *hole = n;
    hole = &e.mem[l + TI];
    t = fb[TI];
  }
  *hole = t;
  return s;
}
#endif`;

// Foreign C from outside the runtime's own effs/ may walk a packed type's
// nodes itself, as bend2-libs posix-at walks a String's: its parameter i of
// such a type goes to it as plain nodes (pk_plain).
function eff_plain(k: Name, i: number): boolean {
  const tld = tld_of(k) as Bend.Def & { i: string[] };
  const A = fun_of(k).live[i]?.[2];
  const t = A === undefined ? null : ty_adt(A);
  const adt = t === null ? undefined : tld_of(t.k);
  const c = tld.i.find((x) => x.endsWith(".c"));
  const go = adt?.$ === "ADT" && adt.c.some((x) => pk_of(x.k) !== null)
    && c !== undefined && !fs.realpathSync(c)
      .startsWith(fs.realpathSync(Bend.BEND_DIR + "/effs") + "/");
  FL.plain ||= go;
  return go;
}

// C
// -

// A segment may fork if one it reaches does; Clo~apply reaches every
// closure. The device holds what bangs reach (every closure, if a bang may
// take one). rp pads slot 12 (rax: tail calls), rq slot 23 (arm64's x9: probe).
// WL_LOAD is a ladder: clang is O(n^2) on a fallthrough switch.

function c_def(k: Name, tld: Bend.Def): void {
  const [dl, vals] = emit_open(k);
  FL.unit!.segs.push(dl.seg);
  if (def_foreign(tld)) {
    const ps = dl.seg.params.map((p, i) => eff_plain(k, i)
      ? emit_hold(dl, [`pk_plain(e, ${p})`], "s")[0] : p);
    emit_put(dl, null, val_new([ctr_build(dl, k, ps)], BOX));
  } else {
    emit_body(dl, fun_of(k).h!, tld.T, vals, null);
  }
}

function c_units(): Unit[] {
  grp_defs();
  // the probe below needs its units beforehand, so the defs the roots reach
  // as written (and their copies) are units at once, in the order of old
  const need = new Set(["main", ...FL.bangs, ...FL.fids]);
  // what they call their way to, in one walk that visits each def once
  const todo = [...need];
  while (todo.length > 0) {
    def_calls(todo.pop()!).forEach((d) => need.has(d) || (need.add(d),
      todo.push(d)));
  }
  [...need].forEach((d) => need.add(FL.grpof.get(d) ?? d));
  [...done_defs().reverse(), ...done_defs(def_foreign)]
    .forEach(([k]) => need.has(k) && unit_need(k));
  FL.probe = true;
  FL.units.forEach((u) => ret_can(u.name) && unit_emit(u));
  FL.probe = false;
  // the probe's units are emitted again
  FL.units.forEach((u) => delete u.miss);
  FL.cand.forEach((rs, k) => {
    const i = Number([...rs][0].slice(k.length + 1));
    if (rs.size === 1 && [...rs][0] === arg_key(k, i)
      && fun_of(k).lays[i]?.ks.join() === "box") {
      FL.rets.set(k, i);
    }
  });
  // a unit whose reads (has) all answer as they did would come out the
  // same: it keeps its segments, lent, lends and misses
  const emit = (u: Unit): void => {
    if (!u.miss || [...u.miss].some(([s, ks]) =>
      [...ks].some((k) => s.has(k)))) {
      unit_emit(u);
      // the copies a loop asked its callees for (ix_over) come at once
      const asks = FL.asks.splice(0);
      asks.forEach((n) => emit(FL.nats.get(n)!));
      asks.length > 0 && emit(u);
    }
  };
  let was;
  do {
    was = FL.facts.size;
    // from the second round each unit comes after those it calls, whose
    // facts it reads
    const of = new Map([...FL.units.values()].flatMap((u) =>
      (u.segs ?? []).map((s): [string, Unit] => [s.fid, u])));
    const order = new Set<Unit>(), open = new Set<Unit>();
    const visit = (u: Unit): void => {
      if (!open.has(u)) {
        open.add(u);
        u.segs?.forEach((s) => s.refs.forEach((r) =>
          of.has(r) && visit(of.get(r)!)));
        order.add(u);
      }
    };
    fact("deep") && FL.units.forEach(visit);
    order.forEach(emit);
    FL.units.forEach(emit);
    const us = [...FL.units.values()];
    // a def and its copy (grp_defs) share their body, so a parameter one
    // of them is lent is lent to both
    const lent = graph_close(new Set(us.flatMap((u) => [...u.lent])),
      [...us.flatMap((u) => u.lends.map(([at, r]) => [r, at])),
        ...[...FL.grpof].flatMap(([d, dg]) => fun_of(d).lays.flatMap((_, i) =>
          [[arg_key(d, i), arg_key(dg, i)], [arg_key(dg, i), arg_key(d, i)]]))]);
    // a borrowed parameter walks if its def passes a part of it back to
    // itself there, or passes it on to one that walks
    const lends = us.flatMap((u) => u.lends);
    lends.forEach(([at, r]) => at === r && fact_add("walk", at));
    graph_close(new Set(lends.flatMap(([at]) => FL.facts.has("walk " + at)
      ? [at] : [])), lends).forEach((r) => fact_add("walk", r));
    // and stops early if one it passes it on to does
    graph_close(new Set(lends.flatMap(([at]) => FL.facts.has("stop " + at)
      ? [at] : [])), lends).forEach((r) => fact_add("stop", r));
    for (const [k] of done_defs()) {
      FL.units.has(k) && brw_of(k).forEach((b, i) => b
        && !lent.has(arg_key(k, i)) && fact_add("own", arg_key(k, i)));
    }
    // a call offered no spare of a class its callee allocates
    if (us.some((u) => [...u.amiss].some((k) => FL.alcs.has(k)))) {
      was = -1;
    }
    // statement unfolds start in the second round (the fact deep), once the
    // first has found most facts: one more round with them reaches the
    // fixed point
    fact_add("deep") && ix_asks();
  } while (was !== FL.facts.size);
  return [...FL.units.values()];
}

// A call that pushed its frame carries a //base line naming its callee and
// its continuation, if the callee calls itself twice on one path (a tree's
// calls mostly end at once; a list's test would run once per element for
// one hit). The line becomes the callee's tests down to each arm that
// returns at once, the other arms left empty, each jumping to that
// continuation in place of its return. Lines before a test are run again by
// the callee when no arm answers, so a test is kept only below lines that
// just name words. An arm stays in the callee if it pushes, jumps, leaves
// the loop, is past BASE_MAX lines or calls out of line: a spin (clang
// inlines a spin with one site) or a drop (the call gives the segment it is
// copied to a frame on every entry).
function seg_base(s: Seg): string[] | null {
  const ls = s.frame === null ? s.lines : [];
  const bad = (x: string) =>
    /WL_|STK\(|\b(seq|sp|goto|break|continue|return)\b|spin_|term_sink/.test(x);
  let i = 0;
  // the block of lines at depth d from line i: what of it returns at once
  const block = (d: number): string[] | null => {
    const tab = " ".repeat(d);
    const out: string[] = [];
    for (; ls[i]?.startsWith(tab); i++) {
      if (!ls[i].startsWith(tab + "if (")) {
        out.push(ls[i]);
        continue;
      }
      const pre = out.length;
      let n = 0;
      let ok = out.every((x) =>
        /^ *\w+ \w+ = ((?!\w\()[^;]|\b(term_loc|term_aux|term_peek|U32_BIN)\()*;$/.test(x));
      do {
        ok &&= !bad(ls[i]);
        out.push(ls[i++]);
        const arm = block(d + 2);
        if (arm) {
          out.push(...arm);
          n = out.length;
        }
      } while (ls[i]?.startsWith(tab + "} else"));
      while (ls[i]?.startsWith(tab)) {
        i++;
      }
      return ok && n > pre ? [...out.slice(0, n), tab + "}"] : null;
    }
    const end = out.pop() ?? "";
    return d > 0 && /^ *WL_RETN\(\d+\);$/.test(end) && out.length < BASE_MAX
      && !out.some(bad) ? [...out, end] : null;
  };
  const out = block(0);
  return out && [...seg_take(s), ...out];
}

// On the device (segments in dev) a frame is pushed, id and all, where the
// call is, before the callee's arguments: the answering arms are host-only,
// and a push below the arguments keeps them and the frame live at once there
// (GPU time +19% on respelled queens r3).
function segs_base(segs: Seg[], dev: Set<string>): void {
  const arms = new Map(segs.map((s) => [s.fid, seg_base(s)]));
  // continuations a copied arm jumps to: entered right after an answer, too
  const jumped = new Set<string>();
  for (const { fid, lines: ls } of segs) {
    const gpu = dev.has(fid);
    for (let i = ls.length; i-- > 0;) {
      const m = ls[i].match(/^( *)\/\/base (\S+) (\S+) (\d+) (.+)$/);
      const b = m && arms.get(m[2]);
      // the frame's id is stored below the arms, so an answered call
      // neither stores nor pops it; not in the callee's own entry, where
      // the call closes a loop that clang would then vectorise
      const own = m?.[2] === fid;
      // a short continuation that pops just this frame, pushes none and calls
      // no spin or drop (as an arm, above) runs after the arm that answers,
      // so the frame is pushed only when none does
      const n = Number(m?.[4]);
      const r = b && m[5] !== "1"
        ? ls.lastIndexOf(`${m[1]}  WL_ROOM(${n + 1});`, i) : -1;
      const k = r > 0 ? segs.find((s) => s.fid === m![3]) : undefined;
      if (k && !k.spin && k.frame?.pop === n && k.lines.length <= 48
        && !k.lines.some((x) => /WL_AGAIN|WL_PUSHN|spin_|term_sink|\b(goto|break|continue)\b/.test(x))) {
        // only the push moves: the device's task path stays, as the call's
        // own task below it reads the continuation it sets
        const e = ls.indexOf(m![1] + "} else {", r);
        const ws = ls.slice(r, e).map((x) => x.match(/^ *STK\((\d+)\) = (.+);$/))
          .filter((x) => x && +x[1] < n).map((x) => x![2]);
        const at = k.frame!.at;
        // the answer goes to wb_ words: written to the r words, it would
        // be a select on the path where no arm answers, which jumps with them
        const rs = k.params.slice(at.length).map((_, j) => `wb_r${j}`);
        ls.splice(i, 1, ...seg_text([`if (!DEVICE && ${m[5]}) {`,
          "  u32 wb_hit = 0;", ...rs.map((w) => `  Term ${w} = 0;`), "  do {",
          ...b!.map((x) => "    " + x.replace(/^( *)r(\d+) = /, "$1wb_r$2 = ")
            .replace(/WL_RETN\(\d+\);/, "wb_hit = 1; break;")),
          "  } while (0);", "  if (wb_hit) {",
          // the words are read before any parameter is declared: a
          // parameter named like a caller's variable it is given (the
          // continuation may be another def's) would read itself
          ...k.params.map((_, j) => `    ${lay_c(k.ks[j])} wb_a${j} = ${
            j < at.length ? ws[at[j]] : rs[j - at.length]};`),
          ...k.params.map((p, j) => `    ${lay_c(k.ks[j])} ${p} = wb_a${j};`),
          "    WL_OPEN",
          ...k.lines.map((x) => "    " + x.replace(/^ *\/\/tail \S+$/,
            "$& inl")),
          "  }}", "}"], m[1].length / 2),
          ...gpu ? ["#if !DEVICE"] : [], ...ls.slice(r - 1, e), m[1] + "}",
          ...gpu ? ["#endif"] : []);
        if (gpu) {
          ls.splice(e, 0, "#endif");
          ls.splice(r, 0, "#if DEVICE");
        } else {
          ls.splice(r, e - r);
        }
        i = r;
        continue;
      }
      // a lazy fork's first call: its frame's id is the note's (WL_FKID),
      // and an answer drops a note before the continuation (WL_FKARM)
      const id = m && ls.some((x) => x.trim() === `STK(${m[4]}) = WL_FKID(${
        m[3]});`) ? `WL_FKID(${m[3]})` : m?.[3];
      if (m) {
        b && jumped.add(m[3]);
        ls.splice(i, 1, ...b ? seg_text([`if (!DEVICE && ${m[5]}) {`,
          ...b.map((x) => "  " + x.replace(/WL_RETN\(\d+\);/,
            `${own ? "WL_POPN(1); " : ""}${id === m[3] ? "WL_JMP" : "WL_FKARM"
            }(${m[3]});`)), "}",
          ...own ? [] : [...gpu ? ["#if !DEVICE"] : [], `if (${m[5]}) {`,
            `  STK(0) = ${id};`, "  WL_PUSHN(1);", "}",
            ...gpu ? ["#endif"] : []]], m[1].length / 2) : []);
      }
      if (b && !own) {
        let at = i;
        while (ls[--at].trim() !== `STK(${m![4]}) = ${id};`);
        const host = ls[at + 1].replace(/\d+/, m![4]);
        ls.splice(at, 2, ...gpu
          ? ["#if DEVICE", ls[at], ls[at + 1], "#else", host, "#endif"] : [host]);
      }
    }
  }
  // A tail call into a tree runs the callee's answering arms itself (host
  // only): their return is the callee's, on the same stack, so the common
  // return of a continuation that resumes the recursion (ack_k1 into ack)
  // takes one branch, not two. Arms of at most 48 lines. A callee with one
  // answering arm: anywhere. With more, a miss runs a chain of tests the
  // callee runs again, so only where the jump they save is a call: not in a
  // continuation copied into the callee (its jump is the callee's own loop:
  // coins +25% cycles) nor one a copied arm jumps to (respelled pascal
  // +7%), and with the tests marked unlikely, so a miss falls through to
  // the jump (fib_acc_k1: a taken branch less; parallel-ml fib +5.5% to
  // -5.2%, coins -19%, runtime queens -3.7%).
  for (const { fid, lines: ls } of segs) {
    for (let i = ls.length; i-- > 0;) {
      const m = ls[i].match(/^( *)\/\/tail (\S+)( inl)?$/);
      const a = m && arms.get(m[2]);
      const one = a?.filter((x) => /WL_RETN/.test(x)).length === 1;
      const b = a && a.length <= 48 && (one || !m![3] && !jumped.has(fid))
        ? a : null;
      m && ls.splice(i, 1, ...b ? seg_text(["if (!DEVICE) {", ...b.map((x) =>
        "  " + (one ? x : x.replace(/^( *(\} else )?if )\((.*)\) \{$/,
          "$1(__builtin_expect($3, 0)) {"))), "}"], m[1].length / 2) : []);
    }
  }
}

// Segments with the same code are one segment, and a copy's id names the
// first of them: the copies a specializer, an inlined call or a template's
// instances make of a closure, a continuation or a def. The same code but
// for its locals' names (numbered as they come) and the segments it names:
// the classes start from that and split until the segments named are of one
// class too. A segment's code is read once, as a number, so a round
// compares that and the classes it names. The answer maps each id to its
// class's first. A continuation is none of an entry's class: task_send reads
// off its id how many words of its frame are on the stack.
function seg_fuse(segs: Seg[]): Map<string, string> {
  const codes = new Map<string, number>();
  const shape = segs.map((s) => {
    const fids: string[] = [];
    const ids = new Map<string, number>();
    const code = [FL.bangs.has(s.def), s.spin, s.pass, s.frame === null,
      s.ret.ks,
      ...seg_take(s), ...s.lines].join("\n").replace(/\b(_\w*_\d+|FID_\w+)\b/g, (m) =>
      m[0] === "_" ? "_" + memo(ids, m, () => ids.size)
        : m === s.fid ? "FID" : (fids.push(m), "FID_"));
    return { code: memo(codes, code, () => codes.size), fids };
  });
  let rep = new Map(segs.map((s) => [s.fid, ""]));
  for (let n = 0;;) {
    const ids = new Map<string, string>();
    const next = new Map(segs.map((s, i) => [s.fid, memo(ids, shape[i].code
      + " " + shape[i].fids.map((f) => rep.get(f) ?? f).join(" "),
    () => s.fid)]));
    if (ids.size === n) {
      return next;
    }
    n = ids.size;
    rep = next;
  }
}

function c_header(segs: Seg[], clos: string[]): string {
  const arg = val_new([""], W64);
  // Fk~fut: a split's future, as wide as any result
  const fut = Math.max(1, ...segs.map((s) => s.ret.ks.length));
  const entries = [...segs, seg_new("IO~emit", BOX, [arg]),
    seg_new(CLO_APPLY, BOX, [arg, arg]),
    ...FL.dst ? [seg_new("Dst~put", BOX, [arg, arg, arg],
      { pop: 2, at: [0, 1] })] : [],
    seg_new("Fk~fut", BOX, Array(fut).fill(arg))];
  const cids = new Map<Name, number[]>();
  const cid = (k: Name, n: number, d = 0, raw = 0) =>
    cids.set(k, [n > WIDE ? 240 + Math.log2(n) : n, d, raw]);
  for (const k of FL.srcs.keys()) {
    for (const c of (tld_of(k) as Bend.ADT).c ?? []) {
      const sh = ctr_shape(c.k);
      cid(c.k, sh.words, sh.spine, sh.raw);
    }
  }
  done_defs(def_foreign).forEach(([k]) => cid(k, fun_of(k).lays.length));
  const forky = graph_close(new Set(segs.filter((s) => s.fork)
    .map((s) => s.fid)), [...segs.flatMap((s) => [...s.refs].map((r) =>
    [r, s.fid])), ...clos.map((c) => [c, seg_fid(CLO_APPLY)])]);
  if (entries.some((s) => s.params.length > WIDE)
    || [...cids.values()].some(([n]) => n > 255)) {
    die("an arity over " + WIDE);
  }
  const defs = [[...cids.keys()].map(cid_mac),
    [...entries.map((s) => s.fid), "FID_EXIT", "FID_ENTER"]].flatMap((ms) =>
    ms.length > 65536 ? die("an id over 65535")
      : ms.map((m, i) => `#define ${m} ${i}`));
  // what a task enters (only a forky segment makes one past the first two)
  // and what a closure's call does: their widest words bound the ladders
  const made = new Set([seg_fid("main"), seg_fid(CLO_APPLY), ...segs.flatMap(
    (s) => forky.has(s.fid) ? [...s.refs] : [])]);
  const tasks = entries.filter((s) => made.has(s.fid));
  const applied = new Set([...clos, seg_fid("IO~emit"),
    ...[...FL.fids].map(seg_fid)]);
  const funs = entries.filter((s) => applied.has(s.fid));
  const wide = (ss: Seg[]) => Math.max(1, ...ss.map((s) => s.params.length
    - (s.frame?.at.length ?? 0)));
  const resw = Math.max(...entries.map((s) => s.ret.ks.length));
  const outw = Math.max(...tasks.map((s) => s.ret.ks.length));
  const n = Math.max(resw, ...entries.filter((s) => s.frame === null)
    .map((s) => s.params.length));
  const reg = (f: string, k = n) => [...Array(k).keys()].map((i) =>
    f.replaceAll("#", String(i))).join(" ");
  const load = (k: number) => "do { " + reg(
    "if ((N) <= #) break; r# = e.mem[(A) + #];", k) + " } while (0);";
  const ws = reg("r#").split(" ");
  if (n > 6) ws.splice(6, 0, "rp");
  if (n > 16) ws.splice(17, 0, "rq");
  defs.push(`CONSTV Fid FID_T[] = { ${entries.map((s) => `{ ${[s.params.length,
    s.frame === null ? 0 : s.params.length - s.frame.at.length,
    FL.bangs.has(s.def), !forky.has(s.fid)].map(Number).join(", ")} }`)
    .join(", ")} };`,
  `CONSTV Cid CID_T[] = { ${[...cids].map(([k, [n, d]]) => `{ ${[n,
    node_seal(k), d].map(Number).join(", ")}${pk_cid(k)}, ${node_bm(k)}u }`)
    .join(", ")} };`,
  // the words a walk reads: a node's last raw words are no terms
  ...[...cids.values()].some(([, , r]) => r) ? ["#define BEND_RAW 1",
    `CONSTV u8 CID_RAW[] = { ${[...cids.values()].map(([, , r]) => r ?? 0)
      .join(", ")} };`, "#define cid_terms(x) (CID_T[x].ar - CID_RAW[x])"]
    : ["#define BEND_RAW 0", "#define cid_terms cid_arity"],
  `#define SEAL_CASES ${[...cids.keys()].map((k) => [k, node_bm(k)] as const)
    .filter(([k, m]) => node_seal(k) && m && ~m && popcount(m) <= 8)
    .map(([k, m]) => `case ${cid_mac(k)}: ${[...Array(32).keys()]
      .filter((j) => m >> j & 1).map((j) => `SEAL_AT(${j});`).join(" ")
    } break;`).join(" ")}`,
  `#define STAT_LEN ${FL.img.length}`, `#define WL_RESW ${resw}`,
  `#define BANGS ${FL.bangs.size}`, `#define FORKS ${Number(forky.size > 0)}`,
  ...FL.grps.size === 0 ? [] : ["#if DEVICE",
    "#define GRP_KEEP(x)", "#else", '#define GRP_KEEP(x) __asm__("" : "+r"(x))',
    "#endif"], `#define WL_BANK Term ${ws.join(", ")};`,
  `#define WL_LOAD(A, N) ${load(wide(tasks))}`,
  `#define WL_CAPS(A, N) ${load(wide(funs) - 1)}`,
  `#define WL_LAST(X) switch (war) { ${reg("case #: r# = (X); break;",
    wide(funs))} }`,
  `#define WL_SAVE { ${reg("r#,", outw)} }`,
  `#define WL_TAKE ${reg("r# = rv[#];", outw)}`,
  `#define WL_PUT(V, N) do { ${reg("if ((N) <= #) break; (V)[#] = r#;")} } while (0);`,
  `#define WL_GET(V, N) do { ${reg("if ((N) <= #) break; r# = (V)[#];")} } while (0);`,
  `#define WL_REGS ${n}`,
  `#define WL_ZERO ${reg("r# = 0;")}`,
  `#define WL_SIG Env e, DEV Term* sp, u32 seq, u32 rn, Term ${ws.join(
    ", Term ")}`, `#define WL_ALL e, sp, seq, rn, ${ws.join(", ")}`,
  `#define WL_TABLE ${entries.map((s) => `WL_X(${s.fid})`).join(" ")
    } WL_X(FID_EXIT)`, `#define MAIN_FID ${seg_fid("main")}`,
  `#define BLK_SHR ${Number(fact("type", "Array"))}`);
  return [defs.join("\n"), ...[...FL.tabs].map(([r, i]) =>
    `CONSTV u64 TAB_${i}[] = { ${r} };`)].join("\n\n");
}

// A grow runs what precedes a fork on few threads; where a def that forks
// lazily reaches its leaf, an outer spin (one only segments call) that runs
// a loop, a grow thread would run the whole leaf while the other
// threads wait for the turn to end. So a grow defers the leaf: the segment
// returns a task that reruns it in sequence (fk_defer), dealt to the next
// drain like any task. The rerun repeats what precedes the deferral, so
// that is only matches and arithmetic on the segment's own words; calls
// that lead straight to the leaf come after it, and run once. The spin and
// the code in sequence are as they were (Lazy forks).
function leaf_defer(segs: Seg[], spins: Seg[], dev: Set<string>): void {
  const forks = new Set(segs.filter((s) => s.lines.some((l) =>
    l.includes("WL_FKNOTE("))).map((s) => s.def));
  // the spins a segment's lines call, from its first line or its second
  // on: each name a call's name ends in, as a test of "f(" in a line reads
  const named = new Map<Seg, Set<string>[]>();
  const called = (s: Seg, from: number): Set<string> => memo(named, s, () =>
    [0, 1].map((j) => new Set(s.lines.slice(j).flatMap((l) =>
      !/spin_|lane_/.test(l) ? []
        : [...l.matchAll(/(\w+)\(/g)].flatMap(([, w]) =>
          [...w.matchAll(/spin_|lane_/g)].map((m) => w.slice(m.index)))))))[from];
  const calls = (ss: Seg[], f: string) => ss.some((s) => s.fid !== f
    && called(s, 0).has(f));
  const loops = (s: Seg) => s.lines.some((l) => /\bWL_RUNS\b/.test(l));
  const inner = (s: Seg) => spins.filter((t) => t.fid !== s.fid
    && called(s, 1).has(t.fid));
  const heavy = new Map<string, boolean>();
  const runs = (s: Seg): boolean => heavy.get(s.fid) ?? (heavy.set(s.fid,
    false), heavy.set(s.fid, loops(s) || inner(s).some(runs)).get(s.fid)!);
  // a leaf: a spin a segment calls, no spin calls, that runs a loop, its
  // own or a callee's; tested only for the spins the pattern below names
  const byFid = new Map(spins.map((s) => [s.fid, s]));
  const leaf = new Map<string, boolean>();
  const isLeaf = (f: string) => memo(leaf, f, () => {
    const s = byFid.get(f);
    return !!s && calls(segs, f) && !calls(spins, f) && runs(s);
  });
  const pure = (l: string) => /^(\} else )?if \(.*\) \{$|^\}( else \{)?$|^(Term|u32|u64) _\w+ = [^;]*;$/
    .test(l.trim()) && [...l.matchAll(/\b(\w+)\(/g)].every(([, f]) =>
    /^(U32_BIN|if|nat_\w+|u64|u32)$/.test(f));
  const OUT = /^\s*Term (_o_\d+)\[\d+\];$/;
  const CALL = /^\s*(?:HOT )?if \(spin_\w+\(e, (_o_\d+),.*\) == 0\) \{$/;
  const DECL = /^\s*\w+ _\w+ = [^;{}]*;$/;
  for (const h of segs.filter((h) => forks.has(h.def) && !dev.has(h.fid)
    && h.frame === null)) {
    for (let i = 0; i < h.lines.length; i += 1) {
      const m = h.lines[i].match(/^(\s*)Term (_o_\d+)\[\d+\];$/);
      const c = h.lines[i + 1]?.match(/^\s*if \((spin_\w+)\(e, (_o_\d+), /);
      // the segment answers past the leaf: a fork or a call there would run
      // in sequence with it
      const end = h.lines.slice(i).find((l) => /WL_RETN|WL_JMP|!seq/.test(l));
      if (!m || !c || c[2] !== m[2] || !isLeaf(c[1])
        || !end?.includes("WL_RETN")) {
        continue;
      }
      // the grow defers before the calls and reads that lead straight to
      // the leaf (isPrime(i) in go(n, i, 0, isPrime(i))): they run once, in
      // the rerun, so they need not be pure; a run with no call leaves the
      // deferral at the leaf
      let k = i;
      let crossed = false;
      while (k > 0) {
        const o = k >= 4 ? h.lines[k - 4].match(OUT)?.[1] : undefined;
        if (o !== undefined && h.lines[k - 3].match(CALL)?.[1] === o
          && h.lines[k - 2].trim() === "return 0;"
          && h.lines[k - 1].trim() === "}") {
          k -= 4;
          crossed = true;
        } else if (DECL.test(h.lines[k - 1])) {
          k -= 1;
        } else {
          break;
        }
      }
      const j = crossed ? k : i;
      if (!h.lines.slice(0, j).every(pure) || h.lines.slice(0, j).some((l) =>
        h.params.some((p) => l.trim().startsWith(p + " = ")))) {
        continue;
      }
      const lf = h.fid + "_lf";
      h.lines.splice(j, 0, `${m[1]}if (!DEVICE && !seq) {`,
        `${m[1]}  Term _lw[] = { ${h.params.join(", ") || 0} };`,
        `${m[1]}  Term _lt = fk_defer(e, sp, ${lf}, _lw);`,
        `${m[1]}  if (_lt != 0) {`, `${m[1]}    return _lt;`, `${m[1]}  }`,
        `${m[1]}}`);
      h.refs.add(lf);
      // no ref back: a rerun in sequence forks no task, so its id is nofk
      const seg = seg_new("", h.ret, h.ks.map((kd, n) =>
        val_new([`_lp_${n}`], { ks: [kd], arms: null })));
      seg.fid = lf;
      // WL_OPEN declares a bank of its own, whose words start unset
      seg.lines = ["seq |= 1;", ...h.params.map((_, n) => `r${n} = _lp_${n};`),
        `WL_JMP(${h.fid});`];
      segs.push(seg);
      break;
    }
  }
}

// Memo
// ====

// A def that calls itself twice or more along one path, on words, answering
// a word, recomputes the same calls: fib, binomials, change-making, tak. Its
// calls go through a table keyed by its arguments, filled on the first
// call. The table spans what nv_book proves of each Nat parameter (a Bool
// or a fieldless enum: its constructors), on a probe of the book without
// acc_def and def_fix (they rename a def's self calls), or a window of the
// small values of a Nat no self call raises. A call outside the table runs
// as before. The def d becomes
//   d(xs) = d~s(d~h(xs), xs)
//   d~s(c, xs) = match c: 0: d~p(d~k(xs), d~b(xs)); 1: d~v(xs); _: d~b(xs)
// where d~b is d's body (its self calls reach d), h says miss, hit or
// outside, v reads the entry, k is its index and p stores to it. h, v, k
// and p are ops (on the device, none: h says outside); their bodies in Bend
// say d unmemoized, for a pass that reads one (cf_eval). An entry holds the
// answer + 1, a word read and written whole, so threads that race on it
// write the same value. The tables share one pool (MEMO_ALL entries at most).

const MEMO_OPS: Name[] = [];

const MEMO_C: string[] = [];

// The most entries a def's table may take (8 bytes each, touched lazily).
const MEMO_DOM = 1 << 18;

// A parameter's domain in the table: values lo .. lo + n - 1. A window (win)
// is a Nat no self call raises with no bound nv found small: its table
// holds lo .. lo + n - 1, the deep calls of an exponential recursion.
type MDom = { lo: number; n: number; win?: boolean; dec?: boolean };

type MemoCand = { k: Name; doms: MDom[]; size: number };

// The smallest window worth a table.
const MEMO_WIN = 64;

// The most entries all tables may take together.
const MEMO_ALL = 1 << 20;

// d's parameters' domains (null: none), when every one is a word and the
// answer is a word: a Nat's interval from nv, else a window; a fieldless
// enum's constructors (Bool: 2); a U32 has none.
function memo_sig(k: Name): (MDom | null)[] | null {
  const tld = tld_of(k);
  if (tld?.$ !== "Def" || !done_live(tld) || def_foreign(tld) || tld.b) {
    return null;
  }
  const ws = memo_ws(tld);
  const f = ws && fun_of(k);
  if (!ws || f!.h === null || f!.n !== tld.n) {
    return null;
  }
  const P = FL.nv?.P.get(k);
  const E = FL.nv?.E.get(k);
  const dec = FL.nv ? memo_dec(k) : [];
  return ws.map((w, j) => {
    if (typeof w === "number") {
      return { lo: 0, n: w };
    }
    const iv = w === "nat" && P && E ? nv_join(P[j] ?? null, E[j] ?? null)
      : null;
    const down = w === "nat" && dec[j];
    return iv && iv[1] - iv[0] < MEMO_DOM
      ? { lo: iv[0], n: iv[1] - iv[0] + 1, dec: down }
      : down ? { lo: iv?.[0] ?? 0, n: 0, win: true } : null;
  });
}

// What memo_sig asks of d's types alone, before its body is built: each
// parameter a word (a Nat, a U32, or a fieldless enum: its constructors),
// the answer a word or an F32.
function memo_ws(tld: Bend.Def): (number | "nat" | "u32")[] | null {
  const doms = tele_unbind(tld.T).doms;
  if (doms.length !== tld.n || !doms.every(dom_live)) {
    return null;
  }
  const word = (A: HTerm): number | "nat" | "u32" | null => {
    const adt = ty_adt(A);
    if (adt === null) {
      return null;
    }
    if (adt.k === "Nat" || adt.k === "U32") {
      return adt.k === "Nat" ? "nat" : "u32";
    }
    const t = tld_of(adt.k);
    const lay = lay_of(A);
    return t?.$ === "ADT" && adt.x.length === 0 && t.c.length > 0
      && lay.ks.length === 1 && lay.ks[0] !== "box"
      && t.c.every((c) => ctr_doms(c).length === 0) ? t.c.length : null;
  };
  const R = tele_fill(tld.T, Array(tld.n).fill(DUMMY));
  const r = ty_adt(R);
  if (r === null || !(word(R) !== null || r.k === "F32")) {
    return null;
  }
  const ws = doms.map(([, , A]) => word(A));
  return ws.includes(null) ? null : ws as (number | "nat" | "u32")[];
}

// Which of d's Nat parameters no self call raises: each self call passes
// parameter j as it is, or below it by a match's predecessor or a Nat.sub
// of a constant (a successor of a predecessor gives back one step). A
// window over such a parameter holds the deep calls of a recursion that
// branches; one whose self call passes a constant is likely linear (the
// constant picks a base case), so its calls would mostly miss the window.
type MStep = { p: number; c: number } | null;

function memo_dec(k: Name): boolean[] {
  const f = fun_of(k);
  const ok = Array(f.n).fill(true);
  const env = new Map<number, MStep>();
  const step = (x: HTerm): MStep => {
    const s = term_strip(x);
    if (s.$ === "Var") {
      return env.get(s.i) ?? null;
    }
    const [b, n] = s.$ === "Ctr" && s.k === "Succ" ? nat_peel(s) : [null, 0];
    if (b !== null) {
      const g = step(b);
      return g && { p: g.p, c: g.c - n };
    }
    const m = term_spine(s);
    const c = m.args.length === 2 && m.t.$ === "Ref" && m.t.k === "Nat.sub"
      ? nv_const(m.args[1]) : null;
    const g = c === null ? null : step(m.args[0]);
    return g && { p: g.p, c: g.c + c! };
  };
  const walk = (t: HTerm, pend: MStep[]): void => {
    const s = term_strip(t);
    if (s.$ === "Lam") {
      const o = term_open(s);
      env.set(o.ps[0].i, pend[0] ?? null);
      walk(o.b, pend.slice(1));
    } else if (s.$ === "Let") {
      const o = term_open(s);
      s.v.forEach((v, j) => {
        walk(v, []);
        env.set(o.ps[j].i, step(v));
      });
      walk(o.b, pend);
    } else if (s.$ === "Mat") {
      const [sc, rest] = [pend[0] ?? null, pend.slice(1)];
      const { arms, end } = mat_arms(s);
      for (const [c, h] of arms) {
        const ctr = FL.book.ctrs[c];
        const n = c === "Zero" ? 0 : c === "Succ" ? 1
          : ctr ? ctr_tail(ctr).filter(dom_live).length : 0;
        walk(h, [...c === "Succ" ? [sc && { p: sc.p, c: sc.c + 1 }]
          : Array(n).fill(null), ...rest]);
      }
      walk(end, pend);
    } else if (s.$ === "App" || s.$ === "Ref") {
      const m = term_spine(s);
      m.args.forEach((a) => walk(a, []));
      if (m.k === k) {
        // a constant argument likely picks a base case: a linear recursion
        const lit = m.args.some((a) => term_const(term_strip(a)));
        m.args.forEach((a, j) => {
          const g = step(a);
          ok[j] &&= !lit && g !== null && g.p === j && g.c >= 0;
        });
      } else if (m.t.$ !== "Ref") {
        walk(m.t, m.all.filter((_, i) => m.live[i]).map(step));
      }
    } else {
      term_kids(s).forEach((x) => walk(x, []));
    }
  };
  walk(f.h!, Array.from({ length: f.n }, (_, j) => ({ p: j, c: 0 })));
  return ok;
}

// The defs a bang call reaches, or that reach one: device code is left
// alone.
function memo_dev(): Set<Name> {
  const refs = (k: Name): Name[] => {
    const h = fun_runs(tld_of(k)) ? fun_of(k).h : null;
    const out: Name[] = [];
    h && term_any(h, (s) => (s.$ === "Ref" && out.push(s.k), false));
    return out;
  };
  const dev = new Set<Name>();
  const down = (k: Name): void => {
    if (!dev.has(k)) {
      dev.add(k);
      refs(k).forEach(down);
    }
  };
  FL.bangs.forEach(down);
  const up = new Map<Name, boolean>();
  const bang = (k: Name): boolean => {
    if (!up.has(k)) {
      up.set(k, false);
      const h = fun_runs(tld_of(k)) ? fun_of(k).h : null;
      up.set(k, !!h && term_any(h, (s) => s.$ === "Ref" && (s.b === true
        || bang(s.k))));
    }
    return up.get(k)!;
  };
  [...FL.srcs.keys()].filter(bang).forEach((k) => dev.add(k));
  return dev;
}

// The table's entries, the windows sized to share what the rest leaves.
// A table past MEMO_DOM turns its widest parameters no self call raises
// into windows.
function memo_size(ds: (MDom | null)[]): number {
  const fixed = ds.reduce((n: number, d) => n * (d === null ? Infinity
    : d.win ? 1 : d.n), 1);
  const wins = ds.filter((d) => d?.win);
  const w = wins.length === 0 ? 1
    : 2 ** Math.floor(Math.log2(MEMO_DOM / fixed) / wins.length);
  const wide = ds.filter((d) => d?.dec && !d.win).sort((a, b) => b!.n - a!.n);
  if (fixed * w ** wins.length > MEMO_DOM && wide.length > 0) {
    wide[0]!.win = true;
    return memo_size(ds);
  }
  wins.forEach((d) => d!.n = w);
  return wins.length > 0 && w < MEMO_WIN ? Infinity
    : fixed * w ** wins.length;
}

function memo_book(book: Bend.Book): Bend.Book {
  const mode = process.env.BEND_MEMO ?? "on";
  if (mode === "off") {
    return book;
  }
  FL = file_new(book, false);
  // a cheap look first: a def that calls itself on words, none a U32 (a
  // U32 has no domain, so its table has no size: a fork tree's
  // batch(+d: Nat, +i: U32) cost every bench the probe's passes), its
  // types read before its body is built
  const some = Object.keys(book.tlds).some((k) => {
    const tld = book.tlds[k];
    return tld.$ === "Def" && !tld.b && done_live(tld) && !def_foreign(tld)
      && tld.e && memo_ws(tld)?.includes("u32") === false
      && term_calls(fun_of(k).h!, k) >= 2 && memo_sig(k) !== null;
  });
  if (!some) {
    return book;
  }
  FL = file_new(book, false);
  FL.mprobe = true;
  book_passes();
  const cands: MemoCand[] = [];
  const dev = memo_dev();
  let all = 0;
  for (const k of FL.srcs.keys()) {
    const ds = memo_sig(k);
    if (ds === null || k === "main" || !(k in book.tlds)) {
      continue;
    }
    const selfs = term_calls(fun_of(k).h!, k);
    const size = memo_size(ds);
    if (!dev.has(k) && selfs >= 2 && size <= MEMO_DOM
      && all + size <= MEMO_ALL) {
      all += size;
      cands.push({ k, doms: ds as MDom[], size });
    }
  }
  return cands.length === 0 ? book : memo_rewrite(book, cands);
}

function memo_rewrite(book: Bend.Book, cands: MemoCand[]): Bend.Book {
  const ks = Object.keys({ ...book.tlds, ...book.ctrs });
  // no name of the book starts as a made one does
  const fresh = (p: string): string => ks.some((k) => k.split(":").at(-1)!
    .startsWith(p)) ? fresh(p + "_") : p;
  const file = { str: "", ns: "", al: Object.fromEntries([
    ...new Set(ks.map((k) => k.split(":").slice(0, -1)[0]))].map((ns, i) =>
      [fresh("_mns") + i, ns])) };
  const b: Bend.Book = { ...book, order: [...book.order],
    tlds: Object.assign(Object.create(null), book.tlds),
    ctrs: Object.assign(Object.create(null), book.ctrs),
    tmps: Object.assign(Object.create(null), ...Object.entries(book.tmps).map(
      ([k, m]) => ({ [k]: new Map(m) }))) };
  const done = b.order.length;
  const src: string[] = [];
  const swaps: [Name, Name][] = [];
  const ty = (A: HTerm) => Bend.term_show(Bend.term_lower(A), -1, [], file);
  let pool = 0;
  cands.forEach(({ k, doms, size }, n) => {
    const tld = book.tlds[k] as Bend.Def;
    const T = tele_unbind(tld.T);
    const R = ty(tele_fill(tld.T, Array(tld.n).fill(DUMMY)));
    const base = fresh("_memo" + n);
    // b: d's body; w: d's new body, s its match; h, v, k, p: the ops
    const [mb, mw, ms, mh, mv, mk, mp] = ["b", "w", "s", "h", "v", "k", "p"]
      .map((x) => base + x);
    const ps = T.doms.map((_, j) => "+x" + j + ": " + ty(T.doms[j][2]))
      .join(", ");
    const xs = T.doms.map((_, j) => "x" + j).join(", ");
    const c = (f: string, ...as: string[]) => `${f}(${as.filter((a) => a)
      .join(", ")})`;
    src.push(`def ${mh}(${ps}) -> Nat:\n  2n`,
      `def ${mv}(${ps}) -> ${R}:\n  ${c(mb, xs)}`,
      `def ${mk}(${ps}) -> Nat:\n  0n`,
      `def ${mp}(i: Nat, y: ${R}) -> ${R}:\n  y`,
      `def ${ms}(${c("", "c: Nat", ps).slice(1, -1)}) -> ${R}:\n  match c:\n`
      + `    case 0n:\n      ${c(mp, c(mk, xs), c(mb, xs))}`
      + `\n    case 1n:\n      ${c(mv, xs)}`
      + `\n    case 2n+q:\n      ${c(mb, xs)}`,
      `def ${mw}(${ps}) -> ${R}:\n  ${c(ms, c(mh, xs), xs)}`);
    b.tlds[mb] = tld;
    b.order[b.order.indexOf(k)] = mb;
    swaps.push([k, mw]);
    // the table over the ops' arguments $0..: entry i holds the answer + 1;
    // past the last, a slot that takes a store outside the domain
    const t = "MEMO_T" + n;
    const at = (j: number) => doms[j].lo === 0 ? `(u64)($${j})`
      : `((u64)($${j}) - ${doms[j].lo}ull)`;
    const ok = doms.map((d, j) => `${at(j)} < ${d.n}ull`).join(" && ") || "1";
    const ix = doms.reduce((a: string, d, j) => j === 0 ? at(0)
      : `(${a}) * ${d.n}ull + ${at(j)}`, "") || "0";
    MEMO_C.push(`#define ${t} (MEMO_POOL + ${pool}ull)`);
    pool += size + 1;
    OPERATIONS[mh] = { C: `MEMO_HAS(${t}, (${ok}), (${ix}))` };
    OPERATIONS[mv] = { C: `MEMO_VAL(${t}, (${ix}))` };
    OPERATIONS[mk] = { C: `MEMO_KEY((${ok}), (${ix}), ${size}ull)` };
    OPERATIONS[mp] = { C: `MEMO_PUT(${t}, $0, $1)` };
    MEMO_OPS.push(mh, mv, mk, mp);
  });
  Bend.parse_book(b, "", src.join("\n\n"), "", file.al);
  Bend.book_valid(b, done);
  for (const [k, mw] of swaps) {
    b.tlds[k] = b.tlds[mw];
    delete b.tlds[mw];
    b.order[b.order.indexOf(mw)] = k;
  }
  MEMO_OPS.forEach((k) => (b.tlds[k] as Bend.Def).b = true);
  MEMO_C.unshift(MEMO_RUN_C
    + `\n#if !DEVICE\nstatic u64 MEMO_POOL[${pool}];\n#endif`);
  return b;
}

const MEMO_RUN_C = `#if !DEVICE
#define MEMO_HAS(t, ok, ix) ((ok) ? (u64)(t[(ok) ? (ix) : 0] != 0) : 2)
#define MEMO_VAL(t, ix) (t[ix] - 1)
#define MEMO_KEY(ok, ix, n) ((ok) ? (ix) : (n))
#define MEMO_PUT(t, i, v) memo_put(t, (i), (v))
static inline u64 memo_put(u64 *t, u64 i, u64 v) {
  t[i] = v + 1;
  return v;
}
#else
#define MEMO_HAS(t, ok, ix) 2
#define MEMO_VAL(t, ix) 0
#define MEMO_KEY(ok, ix, n) 0
#define MEMO_PUT(t, i, v) (v)
#endif`;

// The passes over FL.book before C is emitted, run by compile_book and by
// memo's probe. Other front passes belong here, so memo's probe sees them
// (tak tables only after the closure pass and literal folding).
function book_passes(): void {
  drop_book(["main", ...RUNTIME_ADTS]);
  flow_book(["main", ...RUNTIME_ADTS]);
  clo_book(["main"]);
  cf_book(["main"]);
  gc_big();
  gc_big();
  file_book(["main", ...RUNTIME_ADTS]);
  nv_book();
}

// A book whose checked bodies hold a match on literals as rows (lits_rows).
const LITS = new WeakMap<Bend.Book, Bend.Book>();

function lits_book(book: Bend.Book): Bend.Book {
  return memo(LITS, book, () => {
    const tlds = Object.assign(Object.create(null), book.tlds);
    const lits = (d: Bend.Def): Bend.Def => {
      const e = d.e && lits_rows(d.e);
      return e === d.e ? d : { ...d, e, v: Bend.term_higher(lits_open(e)) };
    };
    for (const k of Object.keys(tlds)) {
      const d = tlds[k];
      if (d.$ !== "Def" || !("e" in d)) {
        continue;
      }
      if (!d.b) {
        tlds[k] = lits(d);
        continue;
      }
      // a program reads few of base's defs: each turns when first read
      const o = tlds[k] = Object.defineProperties({},
        Object.getOwnPropertyDescriptors(d)) as Bend.Def;
      for (const f of ["e", "v"] as const) {
        Object.defineProperty(o, f, { enumerable: true, configurable: true,
          get: () => {
            const { e, v } = lits(d);
            Object.defineProperties(o, { e: { value: e, writable: true },
              v: { value: v, writable: true } });
            return o[f];
          } });
      }
    }
    return { ...book, tlds };
  });
}

export function compile_book(book0: Bend.Book): string {
  const book = lits_book(book0);
  FL = file_new(memo_book(main_pure(book)), false);
  unbuilt_book();
  // what checking and unbuilt_book's rechecks left is garbage now, and old:
  // under a small heap (BUN_JSC_forceRAMSize) it would hold the heap near
  // its limit, so every young collection of the passes would come early
  gc_full();
  inst_book(["main", ...RUNTIME_ADTS]);
  book_passes();
  gc_big();
  const us = c_units();
  // the units' text is live, and may be most of the heap (tacle/mpeg2's)
  gc_big(3 << 28);
  const all = us.flatMap((u) => u.segs);
  const clos = us.flatMap((u) => [...u.clos]);
  const reach = (from: string[]) => graph_close(new Set(from),
    all.flatMap((s) => [...s.refs].map((r) => [s.fid, r])));
  const roots = ["main", ...FL.fids].map(seg_fid);
  const all0 = reach(roots);
  ix_most(all.filter((s) => all0.has(s.fid)));
  const live = reach(roots);
  // all the C reads of a dead segment is its packed literals (pk_lits)
  all.forEach((s) => live.has(s.fid)
    || (s.lines = s.lines.flatMap((l) => l.match(/\bPKL_\d+\b/g) ?? [])));
  const wide = [...FL.bangs].some((k) => fun_of(k).live.some(([, , A]) =>
    ty_holds(A, { tags: "ADT Typ Qua Min Eql", not: true })));
  const dev0 = reach([...[...FL.bangs].map(seg_fid), ...wide ? clos : []]);
  const segs0 = all.filter((s) => !s.native && live.has(s.fid));
  const spins = all.filter((s) => s.native && live.has(s.fid));
  leaf_defer(segs0, spins, dev0);
  lane_check(spins);
  segs_base(segs0, dev0);
  ix_keep([...spins, ...segs0]);
  hot_cap([...spins, ...segs0]);
  // every kind of segment fuses on the text the passes above left (#81)
  const rep = seg_fuse(segs0);
  const one = (fid: string) => rep.get(fid) ?? fid;
  // a fused segment is the device's if any copy was
  const dev = new Set([...dev0].map(one));
  const segs = segs0.filter((s) => one(s.fid) === s.fid);
  segs.forEach((s) => s.refs = new Set([...s.refs].map(one)));
  const lits = pk_lits([...[...all, ...segs].map((s) => s.lines), FL.img,
    [...FL.tabs.keys()]]);
  const tabs = [lits, c_header(segs, [...new Set(clos.map(one))])].join("\n");
  segs.forEach((s) => s.lines = pk_lines(s));
  pk_hot([...spins, ...segs]);
  // A drop inline is faster in a hot loop (histogram 17%, terrain 7%), but
  // is a copy of a long walk, up to 80 ms of Metal's compile time. So a
  // program whose device code has over 32 calls them all (2.6 s at most).
  const ours = [...spins, ...segs].filter((s) => dev.has(s.fid));
  const sink = /\bterm_sink\(/g;
  if (ours.flatMap((s) => s.lines.join().match(sink) ?? []).length > 32) {
    ours.forEach((s) => s.lines = s.lines.map((l) =>
      l.replace(sink, "seg_sink(")));
  }
  // a spin may call one defined after it
  const img = [...MEMO_C.length > 0 ? [MEMO_C.join("\n")] : [],
    ...FL.plain ? [PK_PLAIN] : [],
    `CONSTV u64 STAT_IMG[] = { ${FL.img.join(", ") || 0} };`,
    ...FL.crcs.size > 0 ? [crc_c([...FL.crcs])] : [],
    spins.map((s) => s.head + ";").join("\n"),
    ...spins.map((s) => s.lines.join("\n"))].join("\n\n");
  // a part moves the registers its segments take or pass on
  const fids = new Map(segs.map((s) => [s.fid, s]));
  const take = (s?: Seg) => s ? s.params.length - (s.frame?.at.length ?? 0) : 2;
  const parts = new Map<number, [number, string[]]>();
  const grp = dev_parts(us.map((u) => u.segs.filter((s) =>
    dev.has(s.fid) && fids.has(s.fid))).filter((ss) => ss.length > 0));
  const parted = new Set(grp.values()).size > 1;
  const reqs = [...FL.effs.values()].map(([m, src]) => c_ids(src, m)).join("");
  // emitted C names no ids, so only the runtime is scanned
  const raw = c_ids(runtime_c("\0", "\0", "\0", "\0")).split("\0");
  // keep nothing memoized: clang may run next while this process waits; and
  // the units (their emitters) and the facts go before the text is built
  FL = file_new(book0, false);
  MEMO_OPS.forEach((k) => delete OPERATIONS[k]);
  MEMO_OPS.length = 0;
  MEMO_C.length = 0;
  [us, all, segs0].forEach((xs) => xs.length = 0);
  const text = segs.map((seg) => {
    if (seg.pass) {
      return ["#if !DEVICE", `  WL_CASE(${seg.fid})`, `    ${seg.lines[0]}`,
        "  }", "#endif"].join("\n");
    }
    const out = [`  WL_CASE(${seg.fid})`, ...seg_text([...seg_take(seg),
      "WL_OPEN", ...seg.spin ? ["WL_SPIN", ...seg.lines, "WL_SPUN"]
        : seg.lines], 2), "  }}"].join("\n");
    if (parted && dev.has(seg.fid)) {
      const pt = memo(parts, grp.get(seg.fid)!, () => [0, []]);
      pt[0] = Math.max(pt[0], take(seg), seg.ret.ks.length,
        ...[...seg.refs].map((r) => take(fids.get(r))));
      pt[1].push(out);
    }
    return dev.has(seg.fid) && !parted ? out : `#if !DEVICE\n${out}\n#endif`;
  }).join("\n\n");
  const hops = [...parts].map(([p, [n, cs]]) => [`WL_PART(${p}, ${n})`, ...cs,
    `WL_TRAP(${n})`].join("\n")).concat(`CONSTV u16 WL_GRP[] = { ${segs.map((s) =>
    grp.get(s.fid) ?? 65535).join(", ")} };

static Term wl_hop(Env e, THR Wl* w) {
  switch (w->fid < ${segs.length} ? WL_GRP[w->fid] : 65535) {${[...parts.keys()].map((p) => `
  case ${p}: return wl_part_${p}(e.mem, e.alc, e.stop, w);`).join("")}
  }
  err_post(e.mem, ERR_FIDS);
  return 0;
}`);
  const c = String.raw({ raw }, tabs, !parted ? img
    : [img, "#if DEVICE\n#define WL_HOP", ...hops, "#endif"].join("\n\n"), text,
  reqs);
  return c.replace(/\bFID_\w+/g, one);
}

// JS
// --

// Each effect source runs once in its own closure, registering with
// io_eff(CID(k), run). A tail cycle's defs are one loop over their bodies
// ($pc picks one), each turn binding parameters afresh, so a closure keeps
// its own. Only a closure's tail call bounces (run_tail), so a call needs
// run_loop only if its callee's tail calls reach one: it calls the callee's
// entry $$k, declared after every def as run_loop over the def, or the def.

function js_call(sc: Scope, k: Name, args: HTerm[], tail = false): string {
  if (tail) {
    memo(FL.tails, sc.seg.def, () => new Set()).add(k);
  }
  const tld = tld_of(k);
  if (tld?.$ === "ADT") {
    return "null";
  }
  unit_need(k);
  const exprs = args.map((x) => js_expr(sc, x));
  if (k === CLO_APPLY) {
    const [f, x] = exprs;
    return tail ? `run_tail(${f}, ${x})` : `${f}(${x})`;
  }
  const intr = intr_of(k);
  if (intr) {
    return tpl(intr.JS!, exprs.map((e, i) => op_bare(args[i]) ? e
      : emit_hold(sc, [e], "x")[0]));
  }
  if (!fun_runs(tld)) {
    die("a live call into the law " + Bend.name_key(k));
  }
  const f = name_id("$", k);
  if (def_foreign(tld) && exprs.length === fun_of(k).lays.length - 1) {
    const v = name_local(sc, "x");
    return `(${v}) => ${f}(${[...exprs, v].join(", ")})`;
  }
  if (def_foreign(tld) || tail) {
    return `${f}(${exprs.join(", ")})`;
  }
  FL.entries.add(k);
  return `${name_id("$$", k)}(${exprs.join(", ")})`;
}

function js_open(sc: Scope, x: Of<"Let">): HTerm {
  const o = term_open(x);
  let_live(x).forEach((on, j) => FL.names.set(o.ps[j].i, !on ? "null"
    : emit_hold(sc, [js_expr(sc, x.v[j])], x.k[j])[0]));
  return o.b;
}

// A constructor's tag drops its namespace (matches stay type-local); effect
// ids and public def names keep theirs.
function js_tag(k: Name): string {
  return k.slice(k.indexOf(":") + 1);
}

function js_text(t: HTerm): string {
  const s = Bend.term_strip(t);
  return s.$ === "Lit" ? String(s.v)
    : s.$ !== "Ctr" || s.k === "SNil" ? ""
    : s.k === "Chr" ? char_new(Bend.u32_from_term(s.x[0])!)
    : js_text(s.x[0]) + js_text(s.x[1]);
}

function js_word(k: Name, u: number): string {
  const v = k === "F32" ? Bend.f32_from_bits(u) : u;
  return Object.is(v, -0) ? "-0" : String(v);
}

function js_key(n: Name): string {
  const key = JSON.stringify(n);
  return (n === "__proto__" ? `[${key}]` : key) + ": ";
}

function js_expr(sc: Scope, tm: HTerm, ty0: HTerm | null = null): string {
  const [x, ty] = ty_peel(tm, ty0);
  switch (x.$) {
    case "Var": {
      return FL.names.get(x.i) ?? x.k;
    }
    case "Ref":
    case "App": {
      const m = term_spine(x);
      if (m.k !== null) {
        return js_call(sc, m.k, m.xs);
      }
      const y = call_eta(x) ?? (m.t.$ !== "Ref" ? m.h : null);
      if (y !== null) {
        return js_expr(sc, y, ty);
      }
      return js_call(sc, m.t.k, intr_of(m.t.k)?.C === null ? [...m.args,
        Bend.Lit("U32", lay_arr(lay_el(m.all[0])).lgs)] : m.args);
    }
    case "Ctr": {
      const [adt, u] = ctr_adt(x, ty);
      if (u !== null) {
        return js_word(adt.k, u);
      }
      if ((adt.k === "Char" || adt.k === "String") && term_const(x)) {
        return JSON.stringify(js_text(x));
      }
      if (adt.k === "Nat") {
        const [b, n] = nat_peel(x);
        return b === null ? String(n)
          : `nat_chk(${js_expr(sc, b, adt)} + ${n})`;
      }
      const exprs = ctr_flds(x).map((f) => js_expr(sc, f));
      const native = OPTIMIZED[adt.k];
      if (native) {
        return tpl(native[x.k].intr, exprs);
      }
      const fs = ctr_live(FL.book.ctrs[x.k]);
      return `{$: "${js_tag(x.k)}"${exprs.map((z, j) =>
        ", " + js_key(fs[j][1]) + z).join("")}}`;
    }
    case "Let": {
      return js_expr(sc, js_open(sc, x), ty);
    }
    case "Lam":
    case "Mat":
    case "Efq": {
      if (x.$ === "Lam" && !fun_live(x, ty)) {
        const o = term_open(x);
        FL.names.set(o.ps[0].i, "null");
        return js_expr(sc, o.b, ty_all(ty).B(DUMMY));
      }
      const arg = name_local(sc, "x");
      const cl = { ...sc, seg: seg_new("", BOX, []) };
      FL.unit!.segs.push(cl.seg);
      const name = name_id("$", seg_name("c"));
      const ps = [...new Set(Bend.pmap_to_array(term_uses(x))
        .filter(([, n]) => n).map(([i]) => FL.names.get(i) ?? PROBES[i].k))];
      block(cl, `function ${name}(${ps}) {`, () =>
        block(cl, `return (${arg}) => {`, () => js_func(cl, x, ty, [arg])));
      return `run_clo(${name}(${ps}))`;
    }
    default: {
      return "null";
    }
  }
}

function js_func(sc: Scope, tm: HTerm, ty0: HTerm | null,
  args: string[]): void {
  const [x, ty] = ty_peel(tm, ty0);
  if (args.length === 0 && fun_live(x, ty)) {
    return file_push(sc, `return ${js_expr(sc, x, ty)};`);
  }
  if (x.$ === "Lam") {
    const all = ty_all(ty);
    const [e, ...rest] = all.q.$ !== "None" ? args : ["null", ...args];
    const { ps: [v], b } = term_open(x);
    const k = e === "null" || FL.locals.has(e) ? e : name_local(sc, x.k);
    FL.names.set(v.i, k);
    if (k !== e && rest_use([b], v) > 0) {
      file_push(sc, `const ${k} = ${e};`);
    }
    return js_func(sc, b, all.B(v), rest);
  }
  if (mat_head(x)) {
    return js_match(sc, x, ty, args);
  }
  if (x.$ === "Let" || args.length > 0) {
    return js_func(sc, x.$ === "Let" ? js_open(sc, x) : term_eta(x, ty!, 1),
      ty, args);
  }
  const ck = term_spine(x);
  const loop = loop_of(sc.seg.def);
  const at = loop.indexOf(ck.k ?? "");
  if (at >= 0) {
    return file_push(sc, ...ck.xs.map((a, i) => `$${i} = ${js_expr(sc, a)};`),
      `${loop.length > 1 ? `$pc = ${at}; ` : ""}continue;`);
  }
  file_push(sc, `return ${ck.k === null ? js_expr(sc, x, ty)
    : js_call(sc, ck.k, ck.xs, true)};`);
}

function js_match(sc: Scope, x: HTerm, ty: HTerm | null, args: string[]): void {
  if (x.$ === "Efq") {
    return file_push(sc, `throw "bend: ${ERRS[2]}";`);
  }
  const s = emit_alias(sc, args[0], "t");
  const self = probe(s);
  const { adt, ret, rows, cells } = mat_rows(sc, x, ty, self);
  const tab = emit_tab(sc, cells, ret, s);
  if (tab !== null) {
    return file_push(sc, `return ${tab};`);
  }
  const bits = adt.k === "F32" ? `f32_bits(${s})` : s;
  const wd = (j: number) => `u32_to_word(${bits})` + "[\"tail\"]".repeat(j);
  const native = OPTIMIZED[adt.k];
  const is = (c: Name) => `${s}.$ === "${js_tag(c)}"`;
  const lv: [string, HTerm, string[]][] = rows !== null
    ? rows.map(([a, b, v, f]) => [lits_cond(bits, b, v), a,
      adt.k === "Nat" ? [`(${s} - ${v})`].slice(0, f)
      : f === 1 ? [wd(b)] : [wd(b) + "[\"head\"]", wd(b + 1)].slice(0, f)])
    : mat_ctrs(x, adt).map(([k, h]) => {
      if (k === "" || k === "_") {
        return [k && mat_ops(is), h, [s]];
      }
      if (!native) {
        return [is(k), h, ctr_live(FL.book.ctrs[k]).map(([, f]) =>
          `${s}["${f}"]`)];
      }
      const [arm, n] = k === "Chr" ? arm_self(h, 1, self, ([p]) =>
        Bend.Ctr("Chr", [p])) : [h, Infinity];
      return [tpl(native[k].cond ?? "", [s]), arm, (native[k].elim ?? [])
        .slice(0, n).map((e) => tpl(e, [s]))];
    });
  emit_chain(sc, lv.map(([c, h, fs]) => [c, () =>
    js_func(sc, h, null, [...fs, ...args.slice(1)])]));
}

function js_def(k: Name, def: Bend.Def): void {
  if (intr_of(k)) {
    return;
  }
  const sc = scope_new();
  sc.seg.def = k;
  FL.unit!.segs.push(sc.seg);
  const { live, h } = fun_of(k);
  const loop = loop_of(k);
  const params = loop.length > 0 ? [...Array(Math.max(...loop.map((d) =>
    fun_of(d).live.length))).keys()].map((i) => "$" + i)
    : live.map(([, x]) => name_local(sc, x));
  if (def_foreign(def)) {
    params.push(name_local(sc, "k"));
  }
  block(sc, `function ${name_id("$", k)}(${params.join(", ")}) {`, () => {
    if (def_foreign(def)) {
      const K = ty_wnf(tele_unbind(def.T).doms.at(-1)![2]);
      return file_push(sc, `return { $: ${JSON.stringify(k)
        }, args: [${live.map(([, , A], i) => host(A, params[i], true))
        }], kont: (x) => ${params.at(-1)}(${host(K?.$ === "All" ? K.A : null,
        "x", false)}) };`);
    }
    if (loop.length === 0) {
      return js_func(sc, h!, def.T, params);
    }
    const pc = loop.length > 1;
    if (pc) {
      file_push(sc, `let $pc = ${loop.indexOf(k)};`);
    }
    block(sc, pc ? "for (;;) switch ($pc) {" : "for (;;) {", () =>
      loop.forEach((d, i) => {
        const fx = { ...sc, fresh: new Map(), fuel: { n: FOLD_FUEL } };
        const ps = fun_of(d).live.map(([, x]) => name_local(fx, x));
        block(fx, pc ? `case ${i}: {` : "{", () => {
          file_push(fx, ...ps.map((p, j) => `const ${p} = $${j};`));
          js_func(fx, fun_of(d).h!, tld_of(d).T, ps);
        });
      }));
  });
  file_push(sc, "");
}

// Across a host edge nat_in checks a Nat, a U32 is masked; text gets U+FFFD
// for non-scalars.
function host(A: HTerm | null, x: string, out: boolean): string {
  const k = ty_adt(A)?.k;
  return k === "Char" || k === "String" ? `str_${out ? "out" : "in"}(${x})`
    : out ? x : k === "Nat" ? `nat_in(${x})`
    : k === "F32" ? `Math.fround(${x})` : k === "U32" ? `${x} >>> 0` : x;
}

// A module (the .bend loader, -o <out>.mjs) exports its own callable defs.
export function js_lib(book: Bend.Book, mod = false): string {
  FL = file_new(lits_book(book), true);
  const outs = !mod ? null : [...new Set(FL.book.order)].filter((k) => {
    const t = tld_of(k);
    return done_live(t) && !t.b && t.x === 0 && !k.includes(":")
      && !io_base(FL.book, t.T, true);
  });
  file_book(outs ?? ["main"]);
  (outs ?? ["main"]).forEach(unit_need);
  FL.units.forEach(unit_emit);
  const effs = [...FL.effs.values()]
    .map(([m, src]) => `(() => {\n${c_ids(src, m)}\n})();\n\n`).join("");
  const lib = outs === null ? "" : `export default {\n${outs.map((k) => {
    const { live, lays } = fun_of(k);
    const ps = live.map((_, i) => "a" + i);
    const xs = live.map(([, , A], i) => host(A, ps[i], false));
    return `  ${js_key(k)}run_lib((${ps}) => ${host(tele_unbind(
      tld_of(k).T).ret, `run_loop(${name_id("$", k)}(${xs}))`, true)
    }, ${lays.length}),`;
  }).join("\n")}\n};\n`;
  const jumps = graph_close(new Set([CLO_APPLY]), [...FL.tails]
    .flatMap(([k, ts]) => [...ts].map((t) => [t, k])));
  const funs = [...FL.units.values()].flatMap((u) =>
    u.segs.flatMap((f) => f.lines));
  const entries = [...FL.entries].map((k) => {
    const [f, g] = [name_id("$", k), name_id("$$", k)];
    const ps = fun_of(k).live.map((_, i) => "a" + i);
    return `const ${g} = ${jumps.has(k) ? `(${ps}) => run_loop(${f}(${ps}))`
      : f};`;
  });
  PROBES.length = 1;
  const js = RUNTIME + effs + "// Program\n// =======\n\n" + [...funs,
    ...entries, ...[...FL.tabs].map(([r, i]) => `const TAB_${i} = [${r}];`)].join("\n")
    + lib;
  // a module's host outlives its book
  if (mod) FL = null!;
  return js;
}

export function js_book(book: Bend.Book): string {
  return `${js_lib(main_pure(book, true))}\n${RUNTIME_MAIN}\n`
    + `cli(process.argv.slice(1));\nio_exit(${name_id("$", "main")});`;
}

// RuntimeC
// ========

function a32_ops(f: (k: string) => string): string {
  return "add sub and or xor min max".split(" ").map((k) =>
    "#define " + f(k)).join("\n");
}

const runtime_c = (tabs: string, spins: string, segs: string,
  reqs: string) => String.raw`

// Imports
// =======

// The Objective-C headers take #include: a build (-o) reads an
// #import as the framework of an effect.

#pragma clang fp contract(off)

#ifdef __CUDACC_RTC__
#define BEND_RTC 1
#endif

#ifdef __METAL_VERSION__
#include <metal_stdlib>
using namespace metal;
#elif !BEND_RTC
#ifdef __APPLE__
#define _DARWIN_UNLIMITED_SELECT
#else
#define _GNU_SOURCE
#endif
#include <stdint.h>
#include <stdbool.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <unistd.h>
#include <signal.h>
#include <sys/mman.h>
#include <time.h>
#include <poll.h>
#include <sys/select.h>
#include <fcntl.h>
#ifdef __APPLE__
#include <mach-o/dyld.h>
#endif
#ifdef __OBJC__
#include <Metal/Metal.h>
#include <Foundation/Foundation.h>
#elif BEND_CUDA
#include <cuda.h>
#include <nvrtc.h>
#include <sys/stat.h>
#endif
#endif

// Dialect
// =======

// Metal needs coherent(device) (MSL 3.2), or M1-class parts lose stores
// across threadgroups; CUDA lanes hand off through a32 and FENCE. The
// preserve_* attributes need clang 19+ and an optimized build. A segment is
// a case of the device's switch, or a host preserve_none function entered
// by musttail.

#ifdef __METAL_VERSION__
#if __METAL_VERSION__ >= 320
#define DEV     coherent(device) device
#else
#define DEV     device
#endif
#define THR     thread
#define TG      threadgroup
#define INLINE  inline
#define OUTLINE static
#define CONSTV  constant
#define DEVICE  1
#define FENCE() atomic_thread_fence(mem_flags::mem_device, memory_order_seq_cst)
#define BAR()   threadgroup_barrier(mem_flags::mem_threadgroup)
#define BARD()  threadgroup_barrier(mem_flags::mem_device \
  | mem_flags::mem_threadgroup)
#else
#define DEV
#define THR
#define TG
#define INLINE  static inline
#define CONSTV  static const
#ifdef BEND_RTC
#define OUTLINE FAR
#define DEVICE  1
#define clz(x)  (u32)__clz((int)(x))
#define popcount(x) (u32)__popc(x)
#define FENCE() __threadfence()
#define BAR()   __syncthreads()
#define BARD()  { __threadfence(); __syncthreads(); }
#else
#if __has_attribute(preserve_none) && __has_attribute(preserve_most) \
  && __OPTIMIZE__
#define PRESERVE(A) __attribute__((A))
#else
#define PRESERVE(A)
#endif
#define OUTLINE FAR __attribute__((cold)) PRESERVE(preserve_most)
// What runs once, or beside a system call, is not worth clang's time.
#if __has_attribute(optnone)
#define ONCE    __attribute__((noinline, optnone))
#else
#define ONCE
#endif
#define DEVICE  0
#define clz(x)  (u32)__builtin_clz(x)
#define popcount(x) (u32)__builtin_popcount(x)
#define FENCE() ((void)0)
#endif
#endif
#define FAR static __attribute__((noinline))
#if DEVICE
#define PICK(c) (c)
#else
#define PICK(c) __builtin_expect(!!(c), 0)
#endif
// clang 17 reads a statement's attribute in C11
#if !DEVICE && __clang_major__ >= 17
#define HOT [[clang::always_inline]]
#else
#define HOT
#endif
// A counted node's take is inline on the host. Its wrap is a call: inline, it
// makes a small spin too long for clang to inline in its caller (deltablue).
#if DEVICE
#define NEAR(Q) Q
#else
#define NEAR(Q) INLINE
#endif
// A Metal call to a long function costs its caller's live registers: the
// drop is inline there, and a wrap is a call, as the seal walk is under it.
// SLOW is a rare path, which Metal inlines wherever it is called from: a
// program walking Strings in 20 defs took it minutes to compile.
#ifdef __METAL_VERSION__
#define SLOW FAR
#define DROP __attribute__((always_inline)) INLINE
#define WRAP FAR
#else
#define SLOW OUTLINE
#define DROP FAR
#define WRAP OUTLINE
#endif

// The device inlines a spin once per caller, so a long one is a call there.
// The host lets clang decide, but for a long F32 loop (emit_native).
#if DEVICE
#define DFAR       FAR
#define NAT_HIDE(x) x
#define ALWAYS     INLINE
#define LOCK(l)
#define UNLOCK(l)
#define WL_CASE(F) case F: {
#define WL_OPEN    {
#define WL_JMP(F)  { fid = (F); break; }
#define WL_DYN     WL_JMP
#else
#define DFAR       INLINE
#define NAT_HIDE(x) ({ u64 h_ = (x); __asm__("" : "+r"(h_)); h_; })
#define ALWAYS     INLINE __attribute__((always_inline))
#define LOCK(l)    while (__atomic_exchange_n(&(l), 1, __ATOMIC_ACQUIRE)) {}
#define UNLOCK(l)  __atomic_store_n(&(l), 0, __ATOMIC_RELEASE)
#define WL_FN      FAR PRESERVE(preserve_none) Term
#define WL_CASE(F) WL_FN WL_##F(WL_SIG) {
#define WL_OPEN    { WL_BANK u32 rn;
#define WL_JMP(F)  __attribute__((musttail)) return WL_##F(WL_ALL)
#define WL_DYN(F)  __attribute__((musttail)) return wl_tab[F](WL_ALL)
#endif
#define WL_SPIN     for (u32 wpoll = 0;;) { if (err_spun(e, &wpoll)) { return 0; }
#define WL_SPUN     } break;
#define WL_AGAIN(F) continue
// A segment returns or jumps on the device by a break of its switch. In a
// cursor loop (pk_loop) that ends the loop alone, so PK_OUT breaks once more
// unless the turn starts over (_pk_e = 0): else the match below the loop
// would return again, through a frame that is not there.
#define PK_OUT(E)   if (E) { break; }

// A native spin on the device tests the error word between runs of 4096
// turns: a count and an atomic load in its loop cost a hot one 17%.
#if DEVICE
#define WL_RUNS  for (u32 wn = 0; wn == 0;) { \
  for (wn = 4096; wn; wn -= 1) { if (*e.stop) { return 0; }
#define WL_RAN   } if (!wn && err_seen(e.mem)) { return 0; } }
#else
#define WL_RUNS  WL_SPIN
#define WL_RAN   }
#endif

#define LANE_STEP (DEVICE ? (long)CUBE : 1)
#define STK(I)    sp[(long)(I) * LANE_STEP]

#define WL_RETN(N)  { rn = (N); sp -= LANE_STEP; WL_DYN((u32)STK(0)); }
// A program with no fork runs in sequence at any thread count.
#define WL_SEQ(F)   (!FORKS || seq || (!DEVICE && fid_nofk(F)))
#define WL_STACK    (!DEVICE || !FORKS || seq)
#define WL_POPN(N)  sp -= (N) * LANE_STEP
#define WL_PUSHN(N) sp += (N) * LANE_STEP
#define WL_RUN(T, LOAD) \
  u32 f = term_aux(T), n = fid_arity(f), r = fid_resw(f); \
  u32 k = FORKS && r ? n - r : 0; \
  u64 a = term_loc(T); \
  STK(0) = e.mem[a + n]; \
  STK(1) = e.mem[a + n + 1] >> 32; \
  STK(2) = FID_EXIT; \
  WL_OPEN \
  LOAD \
  for (u32 i = 0; i < k; i += 1) STK(i + 3) = e.mem[a + i]; \
  WL_PUSHN(k + 3); \
  heap_free(e, cls_fit(n + 2), a); \
  seq |= fid_nofk(f) << 1; \
  WL_DYN(f); }
#define WL_ROOM(N) \
  if (DEVICE && sp + (N) * CUBE >= e.mem + STAT_OFF + CUBE) { \
    err_post(e.mem, ERR_DEEP); \
    return 0; \
  }
// A hole is a field's word, bit 63 set if its node is shared (a store seals).
// WL_DEST(R, J, S) puts node R in the hole of the Dst~put frame on top (or
// pushes one [R, hole, FID]) and makes R's field J the hole.
#define DST_PUT(H, X) do { \
  u64 dh = (H); \
  e.mem[dh & ~(1ull << 63)] = dh >> 63 ? rfc_seal(e, (X)) : (X); \
} while (0)
#define WL_DEST(R, J, S) do { \
  if ((u32)STK(-1) == FID_Dst_put) { \
    DST_PUT(STK(-2), R); \
  } else { \
    WL_ROOM(3) \
    STK(0) = (R); \
    STK(2) = FID_Dst_put; \
    WL_PUSHN(3); \
  } \
  STK(-2) = (term_loc(R) + (J)) | ((u64)(S) << 63); \
} while (0)
// A task run in sequence by a thread with a fork list (seq's FK_SEQ bit)
// may note a two-call fork, so that a hungry pool can split the oldest (Lazy
// forks). wl_fk is the frame's id: K, or its D segment (pass) if noted; a
// first call answered in place drops the note itself (WL_FKARM).
#define WL_FKID(K) wl_fk
#if DEVICE
#define WL_FKNOTE(N, S, K, D) (K)
#define WL_FKARM(K) WL_JMP(K)
#define WL_FKWAIT   (err_post(e.mem, ERR_FIDS), e.mem)
#define WL_FKFREE(V)
#else
#define WL_FKNOTE(N, S, K, D) \
  ((seq & FK_SEQ) ? fk_note(e, sp + (N), S, K, D, FK_WIN(N)) : (K))
#define WL_FKARM(K) \
  if (__builtin_expect(wl_fk != (K), 0)) { \
    fk_drop(e); \
  } \
  __attribute__((musttail)) return WL_##K(WL_ALL)
#define WL_FKPASS(K)    fk_drop(e); __attribute__((musttail)) return WL_##K(WL_ALL)
#define WL_FKWAIT       fk_wait(e, sp)
#define WL_FKFREE(V)    heap_free(e, cls_fit(fid_arity(FID(Fk~fut)) + 2), \
  (u64)((V) - e.mem))
#endif
// DST_NEXT(H, R, J, S) puts R in hole H and makes H the end of the chain of
// nodes it starts, linked by field J (S: they seal), the TERM_HOLE there.
#define DST_NEXT(H, R, J, S) do { \
  Term dr = (R); \
  DST_PUT(H, dr); \
  u64 dn = term_peek(e.mem, dr) + (J); \
  while (e.mem[dn] != TERM_HOLE) { \
    dn = term_peek(e.mem, e.mem[dn]) + (J); \
  } \
  H = dn | ((u64)(S) << 63); \
} while (0)
// WL_DCALL(H, X): X, a twin's call, fills hole H: the one the Dst~put frame
// on top holds, else a cell's, whose chain goes under a new frame (on the
// device off seq, a task); H is then that frame's hole.
#define WL_DCALL(H, X) do { \
  u32 dtop = WL_STACK && (u32)STK(-1) == FID_Dst_put; \
  u64 dc = dtop ? STK(-2) : heap_alloc(e, 0); \
  u64 H = dc; \
  H = (X); \
  if (H == 0) { \
    return 0; \
  } \
  if (dtop) { \
    STK(-2) = H; \
  } else { \
    Term dr = e.mem[dc]; \
    heap_free(e, 0, dc); \
    if (H != dc && !WL_STACK) { \
      u64 ct = task_node(e, FID_Dst_put, STK(-3), STK(-2), 1); \
      e.mem[ct] = dr; \
      e.mem[ct + 1] = H; \
      STK(-3) = term_tsk(FID_Dst_put, ct); \
      STK(-2) = 2; \
    } else if (H != dc) { \
      WL_ROOM(3) \
      STK(0) = dr; \
      STK(1) = H; \
      STK(2) = FID_Dst_put; \
      WL_PUSHN(3); \
    } \
  } \
} while (0)

// Types
// =====

#ifdef __METAL_VERSION__
typedef ulong u64;
typedef uint  u32;
typedef uchar u8;
#elif BEND_RTC
typedef unsigned long long u64;
typedef unsigned int       u32;
typedef unsigned char      u8;
#else
typedef uint64_t u64;
typedef uint32_t u32;
typedef uint8_t  u8;
#endif
typedef unsigned short u16;
typedef float f32;

typedef u64 Term;

typedef struct {
  DEV u64* mem;
  DEV u64* alc;
#if DEVICE
  THR u32* stop;
#endif
} Env;

typedef struct {
  u64 off;
  u32 rd;
  u32 wr;
  u32 top;
} Bank;

#if DEVICE
typedef u32 u32a;
#else
typedef u32 __attribute__((may_alias)) u32a;
#endif

// Constants
// =========

#define TAG_PAK 1ull
#define TAG_CTR 2ull
#define TAG_CLO 3ull
#define TAG_BUF 4ull
#define TAG_TSK 5ull
#define TAG_ARR 6ull
#define TAG_PKO 30ull
#define TAG_PKS 31ull
#define TAG_PKV 32ull

#define TERM_HOLE (~0ull)
#define LOC_MASK  ((1ull << 40) - 1)
#define RFC_BIT   (1ull << 63)
#define RFC_CNT   ((1u << 24) - 1)
#define NAT_IMM   ((1ull << 48) - 1)

enum { ERR_RING = 1, ERR_TAGS, ERR_HEAP, ERR_FIDS, ERR_NATS, ERR_RFCS,
  ERR_DEEP, ERR_ARRS, ERR_CNTS };

#define LINE      16
// The packed tags are TAG_PKO, TAG_PKS and 32 of TAG_PKV + class.
#define PK_TAGS  34ull
#define PAGE_BITS 7
#define PAGE_LEN  (1ull << PAGE_BITS)
#define CUBE_T    128
#define CUBE      ((u64)CUBE_T * CUBE_T)
#define CUBE_G    (1u << CUBE_LOG)
#define LANES     ((u64)CUBE_T << CUBE_LOG)
#define RING_LEN  (1ull << (17 - CUBE_LOG))
#define STAK_LEN  (1ull << 11)
#define NCLS      8
#define NCLS_ALL  32
#define IO_HELP   64

#define TG_HOLD   2304
#define CHUNK     256
#define CAP_WORDS 32768
#define QUANTUM   (DEVICE ? PAGE_LEN \
  : KEEP_WORDS < 32 * PAGE_LEN ? KEEP_WORDS : 32 * PAGE_LEN)
#define RING_WORDS ((1ull << 10) + 2)

// Word 0 is an end mark: the empty list, whose loc is 0, reads as a view.
#define H_BUMP       LINE
#define H_CAP        (H_BUMP + 1)
#define H_CURSOR     (2 * LINE)
#define H_FRONT      (H_CURSOR + 1)
#define H_GROUPS     (H_CURSOR + 2)
#define H_ROOT_DONE  (3 * LINE)
#define H_ERROR_CODE (4 * LINE)
#define H_VIEW       (4 * LINE + 1)
#define H_ROOT_WORD  (5 * LINE)
#define H_BANK       (H_ROOT_WORD + WL_RESW)

#define PAGE_UP(n) (((n) + PAGE_LEN - 1) & ~(PAGE_LEN - 1))
// String literals come first: the byte address of one's char, as a word
// address, is still below HEAP_OFF, so its view is a static term.
#define PK_OFF   PAGE_UP(H_BANK + 3 * NCLS_ALL)
#define ALC_OFF  (PK_OFF + PAGE_UP(PK_LEN))
#define RING_OFF (ALC_OFF + CUBE * 2 * NCLS_ALL)
#define STAK_OFF (RING_OFF + CUBE * RING_WORDS)
#define STAT_OFF (STAK_OFF + CUBE * STAK_LEN)
#define HEAP_OFF (STAT_OFF + PAGE_UP(STAT_LEN))

// a thread's fork list, past its allocator's words (Lazy forks)
#define FK_TOP  (3 * NCLS_ALL)
#define FK_SEQ  4
#define FK_ON(e) (DEVICE ? 0 : (e).alc[FK_TOP] ? FK_SEQ : 0)
#define FK_LOW  (FK_TOP + 1)
#define FK_BITS (FK_TOP + 2)
#define FK_ME   (FK_TOP + 3)
#define FK_NEXT (FK_TOP + 4)
#define FK_SPIN (FK_TOP + 5)

// Globals
// =======

// The bag is 2^CUBE_LOG groups of CUBE_T lanes (a -D constant on the
// device).

#if !DEVICE

static u64*    CORPUS;
static u64    ALC[CUBE_T][4 * NCLS_ALL] __attribute__((aligned(128)));
static u32    KEEP_WORDS;
static u32    CUBE_LOG = 7;
static u32    bank_lock;

static u32             pool_size;
static u32             pool_row;
static u32             pool_done;
static pthread_mutex_t pool_lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t  pool_wake = PTHREAD_COND_INITIALIZER;
static pthread_cond_t  pool_join = PTHREAD_COND_INITIALIZER;

#if BEND_METAL || BEND_CUDA
#pragma clang diagnostic ignored "-Wc23-extensions"
static const char BEND_SRC[] = {
#embed __FILE__
, 0 };
#endif

#ifdef __OBJC__
static id<MTLDevice>               gpu_dev;
static id<MTLCommandQueue>         gpu_que;
static id<MTLComputePipelineState> gpu_pso;
static id<MTLBuffer>               gpu_buf;
static id<MTLComputeCommandEncoder> gpu_enc;
#elif BEND_CUDA
static CUdevice   gpu_dev;
static CUmodule   gpu_lib;
static CUfunction gpu_pso;
static CUdeviceptr gpu_front;
#endif
static bool io_gpu;
static DEV Term*  io_stk;

static const char* CLI_HELP =
  "usage: %s [+RTS options -RTS] [arguments]\n"
  "  --threads N       worker threads, 1 to 128 (default: the CPU count)\n"
  "  --gpu on|off|4GB  run ! calls on the GPU, over this much of its memory\n"
  "                    (default: on if present, over 2GB on Metal)\n"
  "  --gpu-build       write the GPU program and exit\n"
  "  --help            show this text\n";

static Term f32_show(Env e, Term x);
static Term f32_read(Env e, Term s);
static bool corpus_grow(u64* H, u64 need);

#else

#define KEEP_WORDS CHUNK
#define f32_show(e, x) (err_post(e.mem, ERR_FIDS), 0)
#define f32_read(e, s) (err_post(e.mem, ERR_FIDS), 0)
#define corpus_grow(H, n) (*e.stop = 1, false)

#endif

// Tables
// ======

typedef struct { u8 ar, resw, bangs, nofk; } Fid;
typedef struct { u8 ar, hot; u16 spine${PK_ALL
  ? "; u8 pkw, pkti; u16 pknil; u32 pkl" : ""}; u32 bm; } Cid;

${tabs}

#define TAB_AT(T, S, I) T[S < I ? S : I]

#define fid_arity(x) FID_T[x].ar
#define fid_resw(x)  FID_T[x].resw
#define fid_nofk(x)  FID_T[x].nofk
#define cid_arity(x) CID_T[x].ar

// A32
// ===

// C11's atomics on every lane; a device FENCE releases or acquires.
// Metal's loads read through a volatile local, or the M1 and M2 pipeline
// builds die. A weak CAS may fail with the cell still x: a32_cmpx loops.

#define A32_LOOP(k, x) \
  INLINE u32 a32_##k(DEV u32* p, u32 v) { \
    u32 o = a32_load(p); \
    while (!a32_cas(p, &o, x)) {} \
    return o; \
  }

#ifdef __METAL_VERSION__

INLINE DEV atomic_uint* A32(DEV u32* p) {
  return (DEV atomic_uint*)p;
}

INLINE TG atomic_uint* A32(TG u32* p) {
  return (TG atomic_uint*)p;
}

#define a32_load(p) \
  ({ volatile thread u32 _a32v = atomic_load_explicit(A32(p), RLX); _a32v; })

#else

#define a32_load(p) atomic_load_explicit(A32(p), RLX)

#ifdef BEND_RTC

__device__ u64 dev_front;
#define A32(p) (p)
#define atomic_load_explicit(p, o)     (*(volatile u32*)(p))
#define atomic_store_explicit(p, v, o) (*(volatile u32*)(p) = (v))
${a32_ops((k) => `atomic_fetch_${k}_explicit(p, v, o) atomic${k[0]
  .toUpperCase()}${k.slice(1)}((u32*)(p), v)`)}
#define atomic_compare_exchange_weak_explicit(p, e, v, s, f) a32_swp(p, e, v)

INLINE bool a32_swp(DEV u32* p, u32* e, u32 v) {
  u32 x = *e;
  *e = atomicCAS((u32*)p, x, v);
  return *e == x;
}

#else

#define A32(p) ((_Atomic u32*)(p))
#define atomic_fetch_min_explicit __c11_atomic_fetch_min
#define atomic_fetch_max_explicit __c11_atomic_fetch_max

#endif

#endif

#define RLX memory_order_relaxed

#if DEVICE
#define REL RLX
#define ACQ RLX
#define ACR RLX
#define a32_acq(p) FENCE()
#define w64_load(p) (*(p))
#else
#define REL memory_order_release
#define ACQ memory_order_acquire
#define ACR memory_order_acq_rel
#define a32_acq(p) ((void)a32_load_acq(p))
#define w64_load(p) atomic_load_explicit((_Atomic u64*)(p), RLX)
#endif

#define a32_store(p, v)     atomic_store_explicit(A32(p), v, RLX)
${a32_ops((k) => `a32_${k}(p, v) atomic_fetch_${k}_explicit(A32(p), v, RLX)`)}
#define a32_sub_rel(p, v)   (FENCE(), atomic_fetch_sub_explicit(A32(p), v, REL))
#define a32_store_rel(p, v) (FENCE(), atomic_store_explicit(A32(p), v, REL))
#define a32_at(H, word)     ((DEV u32*)&(H)[word])

INLINE u32 a32_load_acq(DEV u32* p) {
  u32 v = DEVICE ? a32_load(p) : atomic_load_explicit(A32(p), ACQ);
  FENCE();
  return v;
}

INLINE bool a32_cas(DEV u32* p, THR u32* e, u32 v) {
  FENCE();
  bool ok = atomic_compare_exchange_weak_explicit(A32(p), e, v, ACR, ACQ);
  FENCE();
  return ok;
}

A32_LOOP(exch, v)

INLINE u32 a32_cmpx(DEV u32* p, u32 x, u32 v) {
  u32 o = x;
  while (!a32_cas(p, &o, v) && o == x) {}
  return o;
}

// Err
// ===

#if DEVICE

INLINE void err_post(DEV u64* H, u32 code) {
  a32_cmpx(a32_at(H, H_ERROR_CODE), 0, code);
}

#define err_spun(e, n) (*e.stop || (++*n & 4095) == 0 && err_seen(e.mem))

#else

static const char* ERR_TEXT[] = { ${ERRS.map((s) =>
  JSON.stringify(s)).join(",\n  ")} };

// First failure wins; others wait a second for it to terminate.
FAR int err_claim(void) {
  static _Atomic uintptr_t first;
  uintptr_t self = (uintptr_t)pthread_self(), seen = 0;
  if (atomic_compare_exchange_strong(&first, &seen, self)) return 1;
  struct timespec t = { seen != self, 0 };
  while (nanosleep(&t, &t)) {}
  return 0;
}

OUTLINE void err_fail(const char* msg) {
  if (err_claim()) fflush(stdout);
  fprintf(stderr, "bend: %s\n", msg);
  _exit(1);
}

static void err_post(u64* H, u32 code) {
  err_fail(ERR_TEXT[code]);
}

#define err_spun(e, n) 0

// Flush if free, report the fault, then re-raise its signal.
static void err_trap(int sig) {
  static const char line[] = ${JSON.stringify(`bend: ${ERRS[7]}\n`)};
  if (err_claim() && ftrylockfile(stdout) == 0) fflush(stdout);
  if (write(2, line, sizeof line - 1)) {}
  signal(sig, SIG_DFL);
  raise(sig);
}

#endif

#define err_seen(H)    (DEVICE && a32_load(a32_at(H, H_ERROR_CODE)) != 0)

#if __METAL_VERSION__ >= 320
#define err_peek(H) *(volatile DEV u32*)a32_at(H, H_ERROR_CODE)
#else
#define err_peek err_seen
#endif

#ifdef __METAL_VERSION__
INLINE f32 atan2_c99(f32 y, f32 x) {
  return y == 0.0f && x == x
    ? copysign(signbit(x) ? M_PI_F : 0.0f, y) : atan2(y, x);
}
${SHIMS}
#define U32_QUO(a, b) \
  ((a) / 2 / (b) * 2 + ((a) - (a) / 2 / (b) * 2 * (b) >= (b)))
#else
#define U32_QUO(a, b) ((a) / (b))
#endif

#define U32_BIN(a, o, b) ((u64)((u32)(a) o (u32)(b)))
#define U32_ASR(a, n) ((u64)(u32)((int)(u32)(a) >> ((n) < 31 ? (n) : 31)))
// b:a >> s's low word (0 from s = 32): one 64-bit shift, one load when a
// and b are a word pair (a constant s keeps the word funnel: one extr)
#if DEVICE
#define U32_K(s) 0
#else
#define U32_K(s) __builtin_constant_p(s)
#endif
#define U32_FUN(a, b, s) ((u32)(s) >= 32 ? 0ull : U32_K(s) \
  ? (u64)((u32)(a) >> (u32)(s) | (u32)(b) << 1 << (31 - (u32)(s))) \
  : (u64)(u32)(((u64)(u32)(b) << 32 | (u32)(a)) >> (u32)(s)))

INLINE u64 u32_pow(u32 a, u64 n) {
  u32 r = 1;
  for (; n; n >>= 1, a *= a) {
    if (n & 1) r *= a;
  }
  return r;
}

INLINE f32 f32_unbox(u64 x) {
  union { u32 u; f32 f; } p = { (u32)x };
  return p.f;
}

INLINE u64 f32_rewrap(f32 x) {
  union { f32 f; u32 u; } p = { x };
  return p.u;
}

INLINE u64 f32_to_u32(u64 a) {
  f32 v = f32_unbox(a);
  return v >= 0.0f && v < 4294967296.0f ? (u32)v : 0;
}

INLINE u64 f32_to_int(u64 a) {
  f32 v = f32_unbox(a);
  return v > -4294967296.0f && v < 4294967296.0f ? (u32)(long)v : 0;
}

INLINE u64 nat_chk(Env e, u64 n) {
  if (n > NAT_IMM) {
    err_post(e.mem, ERR_NATS);
    return NAT_IMM;
  }
  return n;
}

INLINE u64 nat_mul(Env e, u64 a, u64 b) {
  return nat_chk(e, (a | b) >> 32 && b && a > NAT_IMM / b
    ? NAT_IMM + 1 : a * b);
}

INLINE u64 map_msb_u(u64 n, u32 x) {
  u64 w = x ? 32 - clz(x) : 0;
  return n < w ? n : w;
}

A32_LOOP(fadd, f32_rewrap(f32_unbox(o) + f32_unbox(v)))

// Bank
// ====

// A stack of exact generations per class. The host pops and pushes at rd;
// a device pass pops below rd and pushes above top, compacted after it.

#define bank_at(H, c) ((DEV Bank*)((H) + H_BANK) + (c))

INLINE u64 bank_pop(DEV u64* H, u32 c) {
  DEV Bank* b = bank_at(H, c);
  u64 got = 0;
  LOCK(bank_lock);
  u32 t = a32_sub(&b->rd, 1);
  if ((int)t > 0) {
    got = H[b->off + t - 1];
  } else {
    a32_add(&b->rd, 1);
  }
  if (!DEVICE) {
    b->wr = b->top = b->rd;
  }
  UNLOCK(bank_lock);
  return got;
}

INLINE void bank_push(DEV u64* H, u32 c, u64 head) {
  DEV Bank* b = bank_at(H, c);
  LOCK(bank_lock);
  H[b->off + a32_add(&b->wr, 1)] = head;
  if (!DEVICE) {
    b->rd = b->top = b->wr;
  }
  UNLOCK(bank_lock);
}

// Heap
// ====

// Lanes keep a free chain and word count per class. Host chains reaching
// KEEP_WORDS replace COLD and bank old COLD; blocks >= CAP_WORDS >=
// KEEP_WORDS go straight to the bank. A miss takes COLD, the bank or fresh
// memory. Devices bank at dev_cut. A host count starts at ALC_NONE, less
// KEEP_WORDS, so a free tests its sign.

#define ALC_AT(e, i)   (e).alc[(i) * LANE_STEP]
#define ALC_LEN(e, c)  ALC_AT(e, NCLS_ALL + (c))
#define ALC_COLD(e, c) ALC_AT(e, 2 * NCLS_ALL + (c))
#define KEEP(c)        (KEEP_WORDS >> (c) ? KEEP_WORDS >> (c) : 1)
#define ALC_NONE       (DEVICE ? 0 : 0 - (u64)KEEP_WORDS)

INLINE u32 cls_fit(u32 words) {
  return words > 1 ? 32 - clz(words - 1) : 0;
}

OUTLINE void heap_hand(Env e, u32 cls) {
  bool large = (1ull << cls) >= CAP_WORDS;
  u64 cold = large ? ALC_AT(e, cls) : ALC_COLD(e, cls);
  if (cold) {
    bank_push(e.mem, cls, cold);
  }
  ALC_COLD(e, cls) = large ? 0 : ALC_AT(e, cls);
  ALC_AT(e, cls)   = 0;
  ALC_LEN(e, cls)  = ALC_NONE;
}

OUTLINE u64 heap_alloc_miss(Env e, u32 cls) {
  DEV u64* H = e.mem;
  u64  got = 0;
  if (!DEVICE) {
    got = ALC_COLD(e, cls);
    ALC_COLD(e, cls) = 0;
  }
  if (!got) {
    got = bank_pop(H, cls);
  }
  u32 n = got ? KEEP(cls) : cls < NCLS ? QUANTUM >> cls : 1;
  if (!got) {
    u32 pages = (n << cls) >> PAGE_BITS;
    // a block of over a page lies at a multiple of its size (pk_lent)
    u64 m = !DEVICE && cls >= NCLS ? (1ull << cls) - 1 : 0;
    u32 p = m ? a32_load(a32_at(H, H_BUMP)) : a32_add(a32_at(H, H_BUMP), pages), q;
    do {
      got = (HEAP_OFF + ((u64)p << PAGE_BITS) + m) & ~m;
      q   = (u32)((got - HEAP_OFF) >> PAGE_BITS);
    } while (m && !a32_cas(a32_at(H, H_BUMP), &p, q + pages));
    if ((u64)q + pages > a32_load_acq(a32_at(H, H_CAP))
      && !corpus_grow(H, (u64)q + pages)) {
      err_post(H, ERR_HEAP);
      return HEAP_OFF;
    }
    for (u32 i = 1; i <= n; i += 1) {
      H[got + ((u64)(i - 1) << cls)] = i < n ? got + ((u64)i << cls) : 0;
    }
  }
  ALC_AT(e, cls)  = H[got];
  ALC_LEN(e, cls) = ALC_NONE + ((u64)(n - 1) << cls);
  return got;
}

INLINE u64 heap_alloc(Env e, u32 cls) {
  u64 h = ALC_AT(e, cls);
  if (h) {
    ALC_AT(e, cls)   = e.mem[h];
    ALC_LEN(e, cls) -= 1ull << cls;
    return h;
  }
  return heap_alloc_miss(e, cls);
}

INLINE void heap_free(Env e, u32 cls, u64 loc) {
  if (err_peek(e.mem)) {
    return;
  }
#ifdef BEND_POISON
  for (u64 i = 1; i < 1ull << cls; i += 1) {
    e.mem[loc + i] = RFC_BIT | TAG_CTR << 56 | LOC_MASK;
  }
#endif
  // The head, the node, the count, in this order: with the node first, a
  // program that frees a node and allocates it at once runs 20% slower
  // (closures/twolevel), and with the count first k-nucleotide runs 5% slower.
  // Nobody else can see it: the row and the node are this lane's until
  // heap_hand (dev_cut on the device) banks the chain.
  u64 next = ALC_AT(e, cls);
  ALC_AT(e, cls)   = loc;
  e.mem[loc]       = next;
  ALC_LEN(e, cls) += 1ull << cls;
  if (!DEVICE && ALC_LEN(e, cls) >> 63 == 0) {
    heap_hand(e, cls);
  }
}

INLINE void spare_free(Env e, u32 cls, u64 loc) {
  if (loc >= HEAP_OFF) {
    heap_free(e, cls, loc);
  }
}

// Term
// ====

#define term_make(tag, aux, loc) \
  (((u64)(tag) << 56) | ((u64)(aux) << 40) | (u64)(loc))

#define term_ctr(cid, loc) term_make(TAG_CTR, cid, loc)
#define term_pak(cid, loc) term_make(TAG_PAK, cid, loc)
#define term_clo(fid, loc) term_make(TAG_CLO, fid, loc)
#define term_tsk(fid, loc) term_make(TAG_TSK, fid, loc)

INLINE Term term_blk(bool arr, u32 cls, u64 loc) {
  return term_make(arr ? TAG_ARR : TAG_BUF, cls, loc);
}

INLINE u64 term_tag(Term t) {
  return (t >> 56) & 0x7f;
}

INLINE bool term_rfc(Term t) {
  return (t & RFC_BIT) != 0;
}

INLINE u32 term_aux(Term t) {
  return (t >> 40) & 0xFFFF;
}

INLINE u64 term_loc(Term t) {
  return t & LOC_MASK;
}

INLINE bool term_triv(Term t) {
  return term_tag(t) <= TAG_PAK || t == TERM_HOLE || term_loc(t) < HEAP_OFF;
}

OUTLINE Term pk_hold(Env e, Term t, u64 r);

// A raw word is its holder's alone, and so is all it reaches through raw
// words: before it is first shared, each raw box field below it gets a cell
// of 1 (a shared array's cells too), so a shared node's fields are counted
// or trivial, as span_fade checks, and a node is sealed once. A packed list
// holds no box; a frozen node (hot 0) has its root
// counted only.

// the words of t a seal reads: an array's cells, a node's words
INLINE u64 seal_size(Term t) {
  u32 n = term_tag(t) == TAG_ARR ? 0 : cid_arity(term_aux(t));
#if BEND_RAW
  u32 m = term_tag(t) == TAG_ARR ? 0 : cid_terms(term_aux(t));
#else
  u32 m = n;
#endif
  return term_tag(t) == TAG_ARR ? 1ull << (term_aux(t) & 31)
    : n > ${WIDE} ? 1ull << (n - 240) : m;
}

// a packed list word: counted as it is
INLINE bool seal_pk(u64 g) {
  return g - TAG_PKO < PK_TAGS;
}

// the list a packed list word is sealed as: a view's an owner (pk_hold)
INLINE Term seal_list(Env e, Term f) {
  return term_tag(f) < TAG_PKV ? f : pk_hold(e, f, 0);
}

// t's first word at or past j that a seal wraps (seal_size, if none)
INLINE u64 seal_next(DEV u64* H, Term t, u64 j) {
  u64 n  = seal_size(t);
  u32 bm = term_tag(t) == TAG_ARR ? ~0u : CID_T[term_aux(t)].bm;
  for (; j < n; j += 1) {
    if (bm != ~0u && (j > 31 || !(bm >> j))) {
      return n;
    }
    Term f = H[term_loc(t) + j];
    u64  g = term_tag(f);
    if ((bm == ~0u || bm >> j & 1) && !term_rfc(f) && !term_triv(f)
      && (g == TAG_CTR || seal_pk(g)
        || (BLK_SHR && (g == TAG_ARR || g == TAG_BUF)))) {
      return j;
    }
  }
  return n;
}

// a wrapped word whose own words a seal reads
INLINE bool seal_down(Term f) {
  return term_tag(f) == TAG_ARR || (term_tag(f) == TAG_CTR
    && CID_T[term_aux(f)].hot && CID_T[term_aux(f)].bm);
}

// t's word j behind a cell of 1 (left raw when out of memory)
INLINE Term seal_wrap(Env e, Term t, u64 j) {
  Term f = e.mem[term_loc(t) + j];
  f = seal_pk(term_tag(f)) ? seal_list(e, f) : f;
  u64  r = heap_alloc(e, 0);
  if (err_seen(e.mem)) {
    return f;
  }
  e.mem[r] = term_loc(f) << 24 | 1;
  e.mem[term_loc(t) + j] = (f & ~LOC_MASK) | RFC_BIT | r;
  return f;
}

// Past SEAL_DEEP frames, a walk that reverses pointers (no stack on the host
// or the device): a field it descends holds its node's word over that node's
// cell, and the child's new cell holds the field's place (an array's high
// index bits in the word's spare aux) until the child is done.
OUTLINE void seal_deep(Env e, Term t) {
  DEV u64* H = e.mem;
  u64 up = 0, j = seal_next(H, t, 0);
  for (;;) {
    u64 loc = term_loc(t);
    if (j < seal_size(t) && seal_down(H[loc + j])) {
      Term f = H[loc + j];
      u64  r = heap_alloc(e, 0);
      if (err_seen(H)) {
        return;
      }
      H[r] = (loc + j) << 24 | (j & RFC_CNT);
      H[loc + j] = term_make(term_tag(t), term_aux(t)
        | (term_tag(t) == TAG_ARR ? (u32)(j >> 24) << 5 : 0), up);
      up = r;
      t  = f;
      j  = seal_next(H, f, 0);
    } else if (j < seal_size(t)) {
      seal_wrap(e, t, j);
      if (err_seen(H)) {
        return;
      }
      j = seal_next(H, t, j + 1);
    } else if (up == 0) {
      return;
    } else {
      u64  w  = H[up], at = w >> 24;
      Term b  = H[at];
      bool pa = term_tag(b) == TAG_ARR;
      j = (w & RFC_CNT) | (pa ? (u64)(term_aux(b) >> 5) << 24 : 0);
      H[up] = loc << 24 | 1;
      H[at] = (t & ~LOC_MASK) | RFC_BIT | up;
      t  = term_make(term_tag(b), pa ? term_aux(b) & 31 : term_aux(b), at - j);
      up = term_loc(b);
      j  = seal_next(H, t, j + 1);
    }
  }
}

// The walk wraps a node's raw words in one pass and goes down the last one it
// must read: the others wait on a stack (a spine, or a path, needs none), and
// past SEAL_DEEP of them it seals one with seal_deep. A hot constructor with
// up to 8 box words has its own case (SEAL_CASES), with no loop or mask.
#define SEAL_DEEP 16

#define SEAL_AT(j) do { \
  Term f = H[loc + (j)]; \
  u64  g = term_tag(f); \
  if (!term_rfc(f) && !term_triv(f) && (g == TAG_CTR || seal_pk(g) \
    || (BLK_SHR && (g == TAG_ARR || g == TAG_BUF)))) { \
    f = seal_pk(g) ? seal_list(e, f) : f; \
    u64 r = heap_alloc(e, 0); \
    if (err_seen(H)) { \
      return; \
    } \
    H[r] = term_loc(f) << 24 | 1; \
    H[loc + (j)] = (f & ~LOC_MASK) | RFC_BIT | r; \
    if (seal_down(f)) { \
      if (dn && sp < SEAL_DEEP) { \
        st[sp] = dn; \
        sp += 1; \
      } else if (dn) { \
        seal_deep(e, dn); \
      } \
      dn = f; \
    } \
  } \
} while (0)

OUTLINE void ctr_seal(Env e, Term t) {
  DEV u64* H = e.mem;
  Term st[SEAL_DEEP];
  u32  sp = 0;
  for (;;) {
    u64  loc = term_loc(t);
    Term dn  = 0;
    switch (term_tag(t) == TAG_CTR ? term_aux(t) : ~0u) {
      SEAL_CASES
      default: {
        u64 n  = seal_size(t);
        u32 bm = term_tag(t) == TAG_ARR ? ~0u : CID_T[term_aux(t)].bm;
        for (u64 j = 0; j < n && (bm == ~0u || (j < 32 && bm >> j)); j += 1) {
          if (bm == ~0u || bm >> j & 1) {
            SEAL_AT(j);
          }
        }
      }
    }
    if (dn) {
      t = dn;
    } else if (sp) {
      sp -= 1;
      t = st[sp];
    } else {
      return;
    }
  }
}

// a raw box word under a constructor's root (past 32 words: maybe); one
// read per box word, no branch per word
INLINE bool ctr_raw(DEV u64* H, Term t) {
  u32 bm = CID_T[term_aux(t)].hot ? CID_T[term_aux(t)].bm : 0;
  u64 at = term_loc(t);
  bool r = bm == ~0u;
  for (bm = r ? 0 : bm; bm; bm &= bm - 1) {
    Term w = H[at + 31 - clz(bm & (0u - bm))];
    r |= !term_rfc(w) & !term_triv(w);
  }
  return r;
}

WRAP Term rfc_wrap(Env e, Term t, u32 cnt) {
  // a borrowed view: what it shares is a copy
  if (term_tag(t) - TAG_PKV < 32) {
    t = pk_hold(e, t, 0);
  }
  if (term_tag(t) == TAG_CLO || term_tag(t) == TAG_TSK) {
    err_post(e.mem, ERR_RFCS);
    return t;
  }
  if ((BLK_SHR && term_tag(t) == TAG_ARR)
    || (term_tag(t) == TAG_CTR && ctr_raw(e.mem, t))) {
    ctr_seal(e, t);
  }
  u64 r = heap_alloc(e, 0);
  e.mem[r] = (term_loc(t) << 24) | cnt;
  return (t & ~LOC_MASK) | RFC_BIT | r;
}

// a static term has no count: it is shared as it is
WRAP Term rfc_shut(Env e, Term t) {
  return term_loc(t) < HEAP_OFF ? t : rfc_wrap(e, t, 1);
}

INLINE Term rfc_seal(Env e, Term t) {
  u64 g = term_tag(t);
  return !term_rfc(t) && (g == TAG_CTR || g - TAG_PKO < PK_TAGS
    || BLK_SHR && (g == TAG_ARR || g == TAG_BUF)) ? rfc_shut(e, t) : t;
}

INLINE void rfc_bump(Env e, u64 r, u32 k) {
  u32 c = a32_add(a32_at(e.mem, r), k);
  if ((c & RFC_CNT) >= RFC_CNT - k) {
    err_post(e.mem, ERR_CNTS);
  }
}

INLINE Term term_keep(Env e, Term t, u32 k) {
  if (term_rfc(t)) {
    rfc_bump(e, term_loc(t), k);
    return t;
  }
  if (term_triv(t)) {
    return t;
  }
  // a borrowed view holds nothing: its copy is held k times, not 1 + k
  return rfc_wrap(e, t, (term_tag(t) < TAG_PKV) + k);
}

// A redirect cell holds its target's loc over a 24-bit count, which only
// atomic adds on the low word change: the loc bits never do. The host reads
// the cell in one relaxed 64-bit load; the device's plain load may tear into
// two halves with the same loc. Shared fields stay fixed, so ctr_take
// copies them before acquiring.
INLINE u64 term_peek(DEV u64* H, Term t) {
  return term_rfc(t) ? w64_load(&H[term_loc(t)]) >> 24 : term_loc(t);
}

// Pk
// ==

// Packed lists (a prototype). A list-shaped type (two constructors: one
// with no fields, the other with exactly one field of the type itself, its
// tail, and every field one word) may lay a run of its nodes out in one
// block: each node's fields but the tail, a cell, from the block's cursor
// to its end, then an end mark. The cells' layout L is one of:
// - PK_WORDS: W words, the node's own words; the end mark a TERM_HOLE
//   word (no field holds one). A cell holds trivial words only (numbers,
//   constants, static terms): a node with a boxed field stays a node, ahead
//   of the block. Cursors count words.
// - PK_UTF8: a String's Char as UTF-8 (one past U+10FFFF as F8 and its four
//   bytes); the end mark a 0xFF byte. Cursors count bytes.
// Word 0 of a block is the owner's cursor, word 1 whether it was ever sliced
// (low half), its references (bits 0..23) and class (bits 24..31, high half);
// cells from word 2, the mark last. A cursor is an address: a word's, or a byte's in UTF-8. Three
// terms read a block, each never empty, each with the node's constructor id:
// - PKO: the block's owner, reading at word 0; alone on it (one
//   reference) it also takes nodes in front, in place.
// - PKS: a slice, a cell {cursor, block} holding a reference: what a holder
//   of a shared list gets once it reads on.
// - PKV + c: a borrowed view, the cursor itself, in a block of class c (0: a
//   literal's, or not known): a borrowed read's tail, which
//   holds nothing, as a borrowed node's tail holds nothing.
// An owner or a slice shared is counted by an rfc cell, as a node is: its
// cursor then stands still until one holder is left.
// Emitted code passes the type's shape as constants (W, the tail's place
// TI, the empty constructor NIL, L); the runtime's own readers (IO,
// Map.bit, foreign C) take it from CID_T.

#define PK_WORDS 0
#define PK_UTF8  1

// The shape of constructor K's list (W 0 for one never packed), for a reader
// out of line. Where String is the one packed type, as it is but with
// BEND_PACK=all, it is known, and the other layout never compiled.
#define PK_SHAPE(K) ${PK_ALL ? `u32 W = CID_T[K].pkw, TI = CID_T[K].pkti, \\
  NIL = CID_T[K].pknil, L = CID_T[K].pkl;` : `u32 W = (K) == CID(SCon), TI = 1, \\
  NIL = CID(SNil), L = PK_UTF8;`} (void)TI; (void)NIL; (void)L;

DROP void term_drop(Env e, Term t);

INLINE bool pk_tag(Term t) {
  return term_tag(t) - TAG_PKO < PK_TAGS;
}

INLINE DEV u8* pk_bytes(DEV u64* H) {
  return (DEV u8*)H;
}

// the byte at a set to x: the device merges it into its word and stores the
// word, since an Apple GPU keeps one of two byte stores close together into
// one word (a new block lost its first char to its end mark, even across a
// fence); a block's data words are its owner's alone
INLINE void pk_put8(DEV u64* H, u64 a, u32 x) {
#if DEVICE
  DEV u64* w = H + (a >> 3);
  u32 s = (u32)(a & 7) * 8;
  *w = (*w & ~(0xFFull << s)) | (u64)(x & 0xFF) << s;
#else
  pk_bytes(H)[a] = (u8)x;
#endif
}

INLINE u32 utf8_size(u32 c) {
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : c < 0x110000 ? 4 : 5;
}

INLINE u32 utf8_dec(const DEV u8* p, THR u32* n) {
  u32 b = p[0];
  if (b < 0x80) {
    *n = 1;
    return b;
  }
  if (b < 0xE0) {
    *n = 2;
    return (b & 0x1F) << 6 | (p[1] & 0x3F);
  }
  if (b < 0xF0) {
    *n = 3;
    return (b & 0x0F) << 12 | (p[1] & 0x3F) << 6 | (p[2] & 0x3F);
  }
  if (b < 0xF8) {
    *n = 4;
    return (b & 0x07) << 18 | (p[1] & 0x3F) << 12 | (p[2] & 0x3F) << 6
      | (p[3] & 0x3F);
  }
  *n = 5;
  return (u32)p[1] << 24 | (u32)p[2] << 16 | (u32)p[3] << 8 | p[4];
}

INLINE void utf8_enc(DEV u64* H, u64 a, u32 c, u32 n) {
  if (n == 1) {
    pk_put8(H, a, c);
  } else if (n == 5) {
    pk_put8(H, a, 0xF8);
    pk_put8(H, a + 1, c >> 24);
    pk_put8(H, a + 2, c >> 16);
    pk_put8(H, a + 3, c >> 8);
    pk_put8(H, a + 4, c);
  } else {
    pk_put8(H, a, (0xF00 >> n) | (c >> (6 * (n - 1))));
    for (u32 i = 1; i < n; i += 1) {
      pk_put8(H, a + i, 0x80 | ((c >> (6 * (n - 1 - i))) & 0x3F));
    }
  }
}

INLINE DEV u32* pk_hi(DEV u64* H, u64 b) {
  return (DEV u32*)&H[b + 1] + 1;
}

// (of the count's own half: other threads change that)
INLINE u32 pk_cls(DEV u64* H, u64 b) {
  return a32_load(pk_hi(H, b)) >> 24;
}

INLINE u32 pk_refs(DEV u64* H, u64 b) {
  return a32_load(pk_hi(H, b)) & 0xFFFFFF;
}

// a block's first data address in its layout's units, from H
INLINE u64 pk_base(u64 b, u32 L) {
  return L == PK_UTF8 ? (b + 2) * 8 : b + 2;
}

// the units of cells a block of class cls holds (its end mark after them)
INLINE u64 pk_cap(u32 cls, u32 L) {
  return L == PK_UTF8 ? ((1ull << cls) - 2) * 8 - 1 : (1ull << cls) - 3;
}

INLINE u64 pk_end(DEV u64* H, u64 b, u32 L) {
  return pk_cap(pk_cls(H, b), L);
}

// alone on b: what other holders did there comes first. On the device a
// block never sliced had none, and the fence is a call: one in a loop's own
// code, run or not, costs it (the lexer benchmark: 1.2x).
#if DEVICE
FAR void pk_fence(DEV u64* H, u64 b) {
  a32_acq(pk_hi(H, b));
}
#endif

INLINE void pk_acq(DEV u64* H, u64 b) {
#if DEVICE
  if (a32_load(a32_at(H, b + 1))) {
    pk_fence(H, b);
  }
#else
  a32_acq(pk_hi(H, b));
#endif
}

// Whether b has one reference, and so its holder may write in it: what the
// others did there comes first (each lets go by a release).
INLINE bool pk_own(DEV u64* H, u64 b) {
#if DEVICE
  if (pk_refs(H, b) != 1) {
    return 0;
  }
  pk_acq(H, b);
  return 1;
#else
  return (a32_load_acq(pk_hi(H, b)) & 0xFFFFFF) == 1;
#endif
}

// whether t is an owner alone on its block, not counted
INLINE bool pk_alone(DEV u64* H, Term t) {
  return t >> 56 == TAG_PKO && pk_own(H, term_loc(t));
}

// a new block of class cls, its cells at [cur, end), one reference
INLINE void pk_init(DEV u64* H, u64 b, u32 cls, u64 cur, u32 L) {
  u64 end = pk_base(b, L) + pk_cap(cls, L);
  H[b] = pk_base(b, L) + cur;
  H[b + 1] = (u64)(cls << 24 | 1) << 32;
  if (L == PK_UTF8) {
    pk_put8(H, end, 0xFF);
  } else {
    H[end] = TERM_HOLE;
  }
}

// The n cells at a and the mark after them, to the end of b's block: a word
// a step from its last, on the device too, where a byte costs a read and a
// write of its word. In UTF-8 up to 7 bytes before a go along: a literal
// and a block's cells have words before them, and those of b are not read.
INLINE void pk_fill(DEV u64* H, u64 b, u32 cls, u64 a, u64 n, u32 L) {
  u64 to = b + (1ull << cls), k = L == PK_UTF8 ? n / 8 + 1 : n + 1;
  for (u64 i = 1; i <= k; i += 1) {
    if (L != PK_UTF8) {
      H[to - i] = H[a + n + 1 - i];
      continue;
    }
    u64 q = a + n + 1 - 8 * i, w;
#if DEVICE
    u32 s = (u32)(q & 7) * 8;
    w = H[q >> 3] >> s;
    w = s ? w | H[(q >> 3) + 1] << (64 - s) : w;
#else
    memcpy(&w, pk_bytes(H) + q, 8);
#endif
    H[to - i] = w;
  }
}

INLINE void pk_unref(Env e, u64 b) {
  DEV u32* p = pk_hi(e.mem, b);
  if (pk_refs(e.mem, b) == 1 || (a32_sub_rel(p, 1) & 0xFFFFFF) == 1) {
    pk_acq(e.mem, b);
    heap_free(e, pk_cls(e.mem, b), b);
  }
}

_Static_assert(PK_OFF * 8 + PK_LEN * 8 < HEAP_OFF,
  "String literals past HEAP_OFF bytes");

// the word a packed term's cursor is in (not a view's), and its block
INLINE u64 pk_block(DEV u64* H, Term t) {
  u64 w = term_peek(H, t);
  return term_tag(t) == TAG_PKO ? w : H[w + 1];
}

// the address of a packed term's next cell; the empty list's is an end mark
INLINE u64 pk_at(DEV u64* H, Term t) {
  return term_tag(t) - TAG_PKO < 2 ? H[term_peek(H, t)] : term_loc(t);
}

INLINE DEV u8* pk_ptr(DEV u64* H, Term t) {
  return pk_bytes(H) + pk_at(H, t);
}

// a char of over one byte: the code, over its size
OUTLINE __attribute__((pure)) u64 pk_dec_far(const DEV u8* p) {
  u32 n, c = utf8_dec(p, &n);
  return (u64)n << 32 | c;
}

// a char past ASCII: two bytes in place, more by call
INLINE u64 pk_dec(const DEV u8* p) {
  u32 c = *p;
  return c < 0xE0 ? 2ull << 32 | (c & 0x1F) << 6 | (p[1] & 0x3F)
    : pk_dec_far(p);
}

// the first char of a String, not empty
INLINE u32 pk_char(DEV u64* H, Term t) {
  if (term_tag(t) == TAG_CTR) {
    return (u32)H[term_peek(H, t)];
  }
  const DEV u8* q = pk_bytes(H) + pk_at(H, t);
  return *q < 0x80 ? *q : (u32)pk_dec(q);
}

// a cell at a into a node's fields (the tail's place left alone): its size
INLINE u32 pk_cell(DEV u64* H, u64 a, THR Term* out, u32 W, u32 TI, u32 L) {
  if (L == PK_UTF8) {
    const DEV u8* p = pk_bytes(H) + a;
    u64 d = *p < 0x80 ? 1ull << 32 | *p : pk_dec(p);
    out[0] = (u32)d;
    return d >> 32;
  }
  for (u32 j = 0, i = 0; j <= W; j += 1) {
    if (j != TI) {
      out[j] = H[a + i++];
    }
  }
  return W;
}

// whether a cell starts at a (not the end mark)
INLINE bool pk_more(DEV u64* H, u64 a, u32 L) {
  return L == PK_UTF8 ? pk_bytes(H)[a] != 0xFF : H[a] != TERM_HOLE;
}

// the tag of a view of t: its block's class goes along, which finds the block
// from a cursor in it if it lies at a multiple of its size (all do but the
// device's of over a page)
INLINE u64 pk_lent(DEV u64* H, Term t) {
  if (term_tag(t) >= TAG_PKV) {
    return term_tag(t);
  }
  u64 b = pk_block(H, t);
  u32 c = pk_cls(H, b);
  return b & ((1ull << c) - 1) ? TAG_PKV : TAG_PKV + c;
}

// what is left of a borrowed list, its cursor now at a
INLINE Term pk_left(DEV u64* H, Term t, u64 a, u32 NIL, u32 L) {
  return pk_more(H, a, L) ? term_make(pk_lent(H, t), term_aux(t), a)
    : term_pak(NIL, 0);
}

INLINE Term pk_rest(DEV u64* H, Term t, DEV u8* q) {
  return pk_left(H, t, q - pk_bytes(H), CID(SNil), PK_UTF8);
}

// a borrowed read of a list node: a packed one's tail is a view (a node of
// two words as two scalar copies: see pk_take)
__attribute__((always_inline)) INLINE void pk_view(Env e, Term t,
  THR Term* out, u32 W, u32 TI, u32 NIL, u32 L) {
  DEV u64* H = e.mem;
  if (pk_tag(t)) {
    u64 a = pk_at(H, t);
    a += pk_cell(H, a, out, W, TI, L);
    out[TI] = pk_left(H, t, a, NIL, L);
  } else if (W == 1) {
    u64 at = term_peek(H, t);
    Term a = H[at], c = H[at + 1];
    out[0] = a;
    out[1] = c;
  } else {
    u64 at = term_peek(H, t);
    for (u32 j = 0; j <= W; j += 1) {
      out[j] = H[at + j];
    }
  }
}

// the same, its shape from its constructor
INLINE void pk_view_any(Env e, Term t, THR Term* out) {
  PK_SHAPE(term_aux(t))
  pk_view(e, t, out, W ? W : cid_arity(term_aux(t)) - 1, TI, NIL, L);
}

// a new owner of n units of cells from a (0: up to their end mark), with
// room for r more in front of them
OUTLINE Term pk_copy(Env e, u32 cons, u64 a, u64 n, u64 r) {
  DEV u64* H = e.mem;
  PK_SHAPE(cons)
  Term fb[16];
  if (n == 0) {
    do {
      n += pk_cell(H, a + n, fb, W, TI, L);
    } while (pk_more(H, a + n, L));
  }
  u32 cls = 2;
  while (pk_cap(cls, L) < n + r) {
    cls += 1;
  }
  u64 b = heap_alloc(e, cls), cur = pk_cap(cls, L) - n;
  pk_fill(H, b, cls, a, n, L);
  pk_init(H, b, cls, cur, L);
  return term_make(TAG_PKO, cons, b);
}

// a dropped packed list (an rfc cell over it already undone): its reference
// let go; a view holds none
INLINE void pk_drop(Env e, Term t) {
  if (term_tag(t) < TAG_PKV) {
    u64 b = pk_block(e.mem, t);
    if (term_tag(t) == TAG_PKS) {
      heap_free(e, 1, term_loc(t));
    }
    pk_unref(e, b);
  }
}

// Base's Map.bit on the key in place: a char is a presence bit, 32 code bits
INLINE u64 map_bit(Env e, Term key, u64 pos) {
  for (u64 i = pos / 33; term_aux(key) == CID(SCon); i -= 1) {
    Term fb[2];
    u64  off = pos % 33;
    pk_view_any(e, key, fb);
    if (i == 0) {
      return off == 0 || ((u32)fb[0] >> (32 - off) & 1);
    }
    key = fb[1];
  }
  return 0;
}

#define blk_shr(t) (BLK_SHR && term_rfc(t))

#define blk_loc(H, a) (BLK_SHR ? term_peek(H, a) : term_loc(a))

INLINE u32 blk_cls(Term t) {
  return term_aux(t) & 31;
}

INLINE u32 blk_wcls(bool arr, u32 c) {
  return arr ? c : c == 0 ? 0 : c - 1;
}

INLINE u32 blk_span(Term t) {
  return blk_wcls(term_tag(t) == TAG_ARR, blk_cls(t));
}

#define blk_view(t) (term_aux(t) & 32)
// the midpoint bits, one per heap word: in the heap past the banks with a
// GPU (H[H_VIEW] is their u32 offset), else a mapping of their own
#if DEVICE
#define VIEW_AT(H) ((DEV u32*)(H) + (H)[H_VIEW])
#else
// mapped at the first view's drop: a 2^37-byte reservation costs a
// program ~1M instructions at start-up (fib's whole run is 13M)
static u32* VIEW_BITS;
static u32* view_map(void);
#define VIEW_AT(H) (__atomic_load_n(&VIEW_BITS, __ATOMIC_ACQUIRE) ?: view_map())
#endif
// a view's sibling sets its parent's midpoint bit; the second to die climbs
INLINE void view_drop(Env e, u32 s, u32 r, u64 loc) {
  for (; s < r; s += 1) {
    u64 up = loc & ~((2ull << s) - 1), mid = up + (1ull << s) - HEAP_OFF;
    DEV u32* p = VIEW_AT(e.mem) + (mid >> 5);
    u32 bit = 1u << (mid & 31);
    FENCE();
    if (!(atomic_fetch_xor_explicit(A32(p), bit, REL) & bit)) {
      return;
    }
    a32_acq(p);
    loc = up;
  }
  heap_free(e, r, loc);
}
#define view_free(e, t) view_drop(e, blk_span(t), (term_aux(t) >> 6) & 31, term_loc(t))

// a view of terms moves its cells to a block of its own and gives the view
// back, so a drop only walks whole blocks
OUTLINE Term view_own(Env e, Term t) {
  u32 c = blk_cls(t);
  u64 n = heap_alloc(e, c);
  if (err_seen(e.mem)) {
    return term_blk(0, 0, n);
  }
  for (u64 j = 0; j < 1ull << c; j += 1) {
    e.mem[n + j] = e.mem[term_loc(t) + j];
  }
  view_free(e, t);
  return term_blk(true, c, n);
}

INLINE bool blk_apart(DEV u64* H, Term a, Term b) {
  u64 x = blk_loc(H, a), y = blk_loc(H, b);
  return x + (1ull << blk_span(a)) <= y || y + (1ull << blk_span(b)) <= x;
}

// An array's own base: a pointer clang cannot trace back to the heap is its
// own object, so its cells are told apart from another base's once told so
#define BLK_APART(a, b)
#if DEVICE
#define blk_base(H, a) (H + blk_loc(H, a))
#else
INLINE u64* blk_base(u64* H, Term a) {
  u64* p = H + blk_loc(H, a);
  __asm__("" : "+r"(p));
  return p;
}
#ifdef __has_builtin
#if __has_builtin(__builtin_assume_separate_storage)
#undef BLK_APART
#define BLK_APART(a, b) __builtin_assume_separate_storage(a, b)
#endif
#endif
#endif

// A node is freed before its last live child, its spine swapped last. An end
// over 255 goes in its trivial last cell. A node whose only box is its last
// field skips cur, so a list is freed as it is walked.
DROP void term_drop(Env e, Term t) {
  DEV u64* H = e.mem;
  u64  cur = 0;
  Term c0  = 0;
  u32  step = 0;
  for (;;) {
    if (!term_triv(t) && term_rfc(t)) {
      u64      r = term_loc(t);
      DEV u32* p = a32_at(H, r);
      if ((a32_sub_rel(p, 1) & RFC_CNT) != 1) {
        t = 0;
      } else {
        a32_acq(p);
        t = (t & ~(RFC_BIT | LOC_MASK)) | (H[r] >> 24);
        heap_free(e, 0, r);
      }
    }
    if (!term_triv(t) && term_tag(t) == TAG_CTR) {
      u64 loc = term_loc(t);
      u32 n = cid_arity(term_aux(t)), i = 1;
      u32 m = cid_terms(term_aux(t));
      while (i < m && term_triv(H[loc + i - 1])) ++i;
      if (i == m && n <= ${WIDE} && !err_spun(e, &step)) {
        t = H[loc + m - 1];
        heap_free(e, cls_fit(n), loc);
        continue;
      }
    }
    if (!term_triv(t) && pk_tag(t)) {
      pk_drop(e, t);
    } else if (!term_triv(t)) {
      u64 tag = term_tag(t);
      if (tag == TAG_ARR && blk_view(t)) {
        t = view_own(e, t);
      }
      if (tag == TAG_BUF) {
        blk_view(t) ? view_free(e, t) : heap_free(e, blk_span(t), term_loc(t));
      } else {
        u32 aux = term_aux(t);
        u64 loc = term_loc(t);
        u32 n = tag == TAG_ARR ? 0 : tag == TAG_CTR ? cid_arity(aux)
          : fid_arity(aux) - (tag == TAG_CLO),
          cls = tag == TAG_ARR ? 64 | blk_cls(t)
          : n > ${WIDE} ? 64 | (n - 240)
          : cls_fit(tag == TAG_TSK ? n + 2 : n),
          w = cls < 64 ? n : 1u << (cls & 63),
          d = tag == TAG_CTR ? CID_T[aux].spine : 0, m = w;
#if BEND_RAW
        m = tag == TAG_CTR && cls < 64 ? cid_terms(aux) : w;
#endif
        if (d) {
          u64 end = loc + m - 1;
          Term f = H[end - d];
          H[end - d] = H[end];
          H[end] = f;
        }
        while (m && term_triv(H[loc + m - 1])) --m;
        if (m < 256) {
          n   = m;
          cls &= 63;
        } else if (m < w) {
          H[loc + w - 1] = m;
        }
        c0 = m ? H[loc] : 0;
        H[loc] = cur;
        cur = loc | ((u64)n << 48) | ((u64)cls << 56);
      }
    }
    for (;;) {
      if (err_spun(e, &step) || cur == 0) {
        return;
      }
      u64  loc = cur & LOC_MASK;
      u32  i   = (u8)(cur >> 40);
      u32  n   = (u8)(cur >> 48);
      u32  cls = (u32)(cur >> 56);
      bool arr = cls > 63;
      u32  j   = i;
      if (arr) {
        cls &= 63;
        n   = 1u << cls;
        Term z = H[loc + (i > 1 ? 1 : n - 1)];
        n = i > 1 ? z >> 32 : term_triv(z) ? (u32)z : n;
        j = i > 1 ? (u32)z : i;
      }
      Term c = j == 0 ? c0 : H[loc + j];
      if (j + 1 >= n) {
        cur = H[loc];
        heap_free(e, cls, loc);
      } else {
        if (arr && j) {
          H[loc + 1] = (u64)n << 32 | (j + 1);
        }
        if (!arr || i < 2) {
          cur += 1ull << 40;
        }
      }
      if (!term_triv(c)) {
        t = c;
        break;
      }
    }
  }
}

// Whether others hold t too: all it reaches is shared then.
#define term_shr(e, t) (!term_triv(t) && term_rfc(t) \
  && (a32_load(a32_at((e).mem, term_loc(t))) & RFC_CNT) > 1)

// The host frees a constructor node at once: its spine field loops and the
// others recurse, to a depth; the rest is term_drop's walk.
#if !DEVICE
INLINE bool rfc_last(Env e, Term* t) {
  if (term_rfc(*t)) {
    u64  r = term_loc(*t);
    u32* p = a32_at(e.mem, r);
    if ((a32_sub_rel(p, 1) & RFC_CNT) != 1) {
      return 0;
    }
    a32_acq(p);
    *t = (*t & ~(RFC_BIT | LOC_MASK)) | (e.mem[r] >> 24);
    heap_free(e, 0, r);
  }
  return !term_triv(*t);
}

FAR void term_fall(Env e, Term t, u32 d) {
  for (;;) {
    u32 aux = term_aux(t);
    u32 n = term_tag(t) == TAG_CTR && d < 64 ? cid_arity(aux) : 255;
    if (n > ${WIDE}) {
      term_drop(e, t);
      return;
    }
    u64 loc = term_loc(t);
    u32 m = cid_terms(aux);
    u32 at = m - 1 - CID_T[aux].spine;
    Term nx = m ? e.mem[loc + at] : 0;
    for (u32 j = 0; j < m; j += 1) {
      Term c = e.mem[loc + j];
      if (j != at && rfc_last(e, &c)) {
        term_fall(e, c, d + 1);
      }
    }
    heap_free(e, cls_fit(n), loc);
    if (!rfc_last(e, &nx)) {
      return;
    }
    t = nx;
  }
}

// Owned nodes: a pair whose first word holds no box, as a list's nodes are,
// is freed here, and its second word after it; an array, a buffer or a
// closure goes to the walk.
FAR void term_pairs(Env e, Term t) {
  do {
    u32 aux = term_aux(t);
    u64 loc = term_loc(t);
    if (term_tag(t) != TAG_CTR) {
      term_drop(e, t);
      return;
    }
    if (cid_terms(aux) != 2 || !term_triv(e.mem[loc])) {
      term_fall(e, t, 0);
      return;
    }
    t = e.mem[loc + 1];
    heap_free(e, cls_fit(cid_arity(aux)), loc);
  } while (rfc_last(e, &t));
}

// Most calls only lower a count: they go no further, and need no frame.
FAR void term_sunk(Env e, Term t) {
  if (rfc_last(e, &t)) {
    term_tag(t) == TAG_CTR ? term_pairs(e, t) : term_drop(e, t);
  }
}
#else
#define term_sunk term_drop
#endif

INLINE void term_sink(Env e, Term t) {
  if (!term_triv(t)) {
    term_sunk(e, t);
  }
}

// term_sink as a call on Metal, for a program of many drops (compile_book)
#ifdef __METAL_VERSION__
FAR void seg_drop(Env e, Term t) {
  term_sunk(e, t);
}

INLINE void seg_sink(Env e, Term t) {
  if (!term_triv(t)) {
    seg_drop(e, t);
  }
}
#else
#define seg_sink term_sink
#endif

// a String's: a packed one alone needs no walk
FAR void pk_sunk(Env e, Term t) {
  if (pk_tag(t) && !term_rfc(t)) {
    pk_drop(e, t);
  } else {
    term_drop(e, t);
  }
}

INLINE void pk_sink(Env e, Term t) {
  if (!term_triv(t)) {
    pk_sunk(e, t);
  }
}

// an owner read to its end: the empty list
INLINE Term pk_done(Env e, Term t) {
  pk_sink(e, t);
  return term_pak(CID_SNil, 0);
}

// Inlined, M1 Metal runs wrong (#1954).
NEAR(FAR) u64 span_fade(Env e, Term t, u64 src, u32 n) {
  DEV u32* c = a32_at(e.mem, term_loc(t));
  if ((a32_load(c) & RFC_CNT) == 1) {
    a32_acq(c);
    heap_free(e, 0, term_loc(t));
    return src;
  }
  for (u32 j = 0; j < n; j += 1) {
    Term f = e.mem[src + j];
    if (term_rfc(f)) {
      rfc_bump(e, term_loc(f), 1);
    } else if (!term_triv(f)) {
      err_post(e.mem, ERR_RFCS);
    }
  }
  term_drop(e, t);
  return 0;
}

#define COPY(D, S, N) for (u64 i_ = 0, n_ = (N); i_ != n_; i_ += 1) (D)[i_] = (S)[i_]

INLINE u64 ctr_take(Env e, Term t, u32 n, THR Term* out) {
  u64 src = term_peek(e.mem, t);
  COPY(out, e.mem + src, n);
  return term_rfc(t) ? span_fade(e, t, src, n) : src;
}

// A node whose last n - m words are raw: they are copied, not counted.
INLINE u64 ctr_take_r(Env e, Term t, u32 n, u32 m, THR Term* out) {
  u64 src = term_peek(e.mem, t);
  COPY(out, e.mem + src, n);
  return term_rfc(t) ? span_fade(e, t, src, m) : src;
}

// a slice of block b from a; a copy where b's count is near its end
INLINE Term pk_slice(Env e, u32 cons, u64 a, u64 b) {
  DEV u64* H = e.mem;
  a32_store(a32_at(H, b + 1), 1);
  if ((a32_add(pk_hi(H, b), 1) & 0xFFFFFF) > 0xFF0000) {
    a32_sub_rel(pk_hi(H, b), 1);
    return pk_copy(e, cons, a, 0, 0);
  }
  u64 s = heap_alloc(e, 1);
  H[s] = a;
  H[s + 1] = b;
  return term_make(TAG_PKS, cons, s);
}

// A shared list's rest of up to this many units is copied where it is kept or
// a node goes in front of it: it stays in one block, and frees a long one.
#define PK_FEW 64

// an owner of what a view (no literal's) reads, as a kept node's tail is one:
// a slice, at no cost of its length; a copy, with room for r in front, of a
// short rest (which would keep a long block) and where the block is unknown
OUTLINE Term pk_hold(Env e, Term t, u64 r) {
  PK_SHAPE(term_aux(t))
  u64 a = term_loc(t), c = term_tag(t) - TAG_PKV, n = 0;
  (void)W;
  if (c) {
    u64 b = (L == PK_UTF8 ? a >> 3 : a) & ~((1ull << c) - 1);
    n = pk_base(b, L) + pk_cap(c, L) - a;
    if (n > PK_FEW) {
      return pk_slice(e, term_aux(t), a, b);
    }
  }
  return pk_copy(e, term_aux(t), a, n, r);
}

// one holder's part of a counted list, its cursor at a: the last one's term
// goes on in place, any other gets a slice
FAR Term pk_fork(Env e, Term t, u64 a) {
  DEV u64* H = e.mem;
  DEV u32* p = a32_at(H, term_loc(t));
  u64 w = term_peek(H, t), b = pk_block(H, t);
  if ((a32_load(p) & RFC_CNT) == 1) {
    a32_acq(p);
    heap_free(e, 0, term_loc(t));
    H[w] = a;
    return (t & ~(RFC_BIT | LOC_MASK)) | w;
  }
  Term r = pk_slice(e, term_aux(t), a, b);
  term_drop(e, t);
  return r;
}

// what is left of an owned list, its cursor now at a: at the end it goes
INLINE Term pk_move(Env e, Term t, u64 a, u32 NIL, u32 L) {
  DEV u64* H = e.mem;
  if (!pk_more(H, a, L)) {
    seg_sink(e, t);
    return term_pak(NIL, 0);
  }
  if (term_tag(t) >= TAG_PKV) {
    return term_make(term_tag(t), term_aux(t), a);
  }
  if (term_rfc(t)) {
    return pk_fork(e, t, a);
  }
  H[term_loc(t)] = a;
  return t;
}

// A loop that stops near the end of a String no one else holds copies what is
// left and frees the block, which a short rest kept would hold: at 1/8 of the
// block or less the copies add up to a part of what was read, however often a
// loop stops. From a shared block, which other loops read too, it is 1/8 of
// what this loop has just read: one that keeps every rest copies none.
#define PK_TINY 5

SLOW Term pk_trim(Env e, Term t, u64 a, u64 n, u64 run) {
  if (n > run / 8 && pk_refs(e.mem, pk_block(e.mem, t)) != 1) {
    return t;
  }
  Term c = pk_copy(e, term_aux(t), a, n, 0);
  pk_sink(e, t);
  return c;
}

// what is left of an owned String at the cursor q (pk_loop), once or again
INLINE Term pk_sync(Env e, Term t, DEV u8* q) {
  DEV u64* H = e.mem;
  u64 a = q - pk_bytes(H);
  if (!pk_tag(t)) {
    return t;
  }
  u64 run = a - pk_at(H, t);
  if (run == 0) {
    return t;
  }
  t = pk_move(e, t, a, CID(SNil), PK_UTF8);
  if (term_tag(t) - TAG_PKO < 2) {
    u64 b = pk_block(H, t);
    u32 c = pk_cls(H, b);
    // (its last byte is the end mark: n, without it, is under 1/8)
    u64 n = ((b + (1ull << c)) << 3) - 1 - a;
    if (c > PK_TINY && n >> c == 0) {
      return pk_trim(e, t, a, n, run);
    }
  }
  return t;
}

// an owned list node's fields: a packed one reads a cell and moves its
// cursor (no node to spare: 0)
// forced inline: its other layout's branch folds away only once inlined, so
// clang's estimate of its size is too large to inline it on its own
__attribute__((always_inline)) INLINE u64 pk_take(Env e, Term t,
  THR Term* out, u32 W, u32 TI, u32 NIL, u32 L) {
  DEV u64* H = e.mem;
  if (pk_tag(t)) {
    u64 a = pk_at(H, t);
    a += pk_cell(H, a, out, W, TI, L);
    out[TI] = pk_move(e, t, a, NIL, L);
    return 0;
  }
  if (W != 1) {
    return ctr_take(e, t, W + 1, out);
  }
  // two scalar copies: as a loop, clang may make the copy one 16-byte move,
  // which the caller's 8-byte reads of out then wait on (lexer: +47%)
  u64 src = term_peek(H, t);
  Term a = H[src], c = H[src + 1];
  out[0] = a;
  out[1] = c;
  return term_rfc(t) ? span_fade(e, t, src, 2) : src;
}

// The same where a list is seldom packed: a spin that walks one by cursor
// reads its nodes with these. A packed one's words come by value: an array
// whose address is passed costs every call a stack guard.
typedef struct { Term a, b; } Pair;

OUTLINE Pair pk_take_out(Env e, Term t) {
  Term out[2];
  pk_take(e, t, out, 1, 1, CID_SNil, PK_UTF8);
  Pair r = {out[0], out[1]};
  return r;
}

OUTLINE Pair pk_view_out(Env e, Term t) {
  Term out[2];
  pk_view(e, t, out, 1, 1, CID_SNil, PK_UTF8);
  Pair r = {out[0], out[1]};
  return r;
}

#define PK_FAR(F) if (pk_tag(t)) { \
  Pair r = F(e, t); \
  out[0] = r.a; \
  out[1] = r.b; \
}

__attribute__((always_inline)) INLINE u64 pk_take_far(Env e, Term t,
  THR Term* out, u32 W, u32 TI, u32 NIL, u32 L) {
  PK_FAR(pk_take_out)
  return pk_tag(t) ? 0 : pk_take(e, t, out, W, TI, NIL, L);
}

__attribute__((always_inline)) INLINE void pk_view_far(Env e, Term t,
  THR Term* out, u32 W, u32 TI, u32 NIL, u32 L) {
  PK_FAR(pk_view_out) else {
    pk_view(e, t, out, W, TI, NIL, L);
  }
}

INLINE u64 pk_take_any(Env e, Term t, THR Term* out) {
  PK_SHAPE(term_aux(t))
  return pk_take(e, t, out, W ? W : cid_arity(term_aux(t)) - 1, TI, NIL, L);
}

// an owner alone on its block with room for n more units in front: the
// next class up, its cells at the block's end
OUTLINE Term pk_grow(Env e, Term t, u64 n) {
  PK_SHAPE(term_aux(t))
  DEV u64* H = e.mem;
  u64 b = term_loc(t), cur = H[b] - pk_base(b, L), len = pk_end(H, b, L) - cur;
  u32 cls = pk_cls(H, b);
  (void)W;
  do {
    cls += cls < 4 ? 2 : 1;
  } while (pk_cap(cls, L) < len + n);
  u64 nb = heap_alloc(e, cls), cap = pk_cap(cls, L);
  pk_fill(H, nb, cls, H[b], len, L);
  pk_unref(e, b);
  pk_init(H, nb, cls, cap - len, L);
  return term_make(TAG_PKO, term_aux(t), nb);
}

// a cell's size for a node's fields, and the cell written at a
INLINE u32 pk_size(THR Term* ws, u32 W, u32 L) {
  return L == PK_UTF8 ? utf8_size((u32)ws[0]) : W;
}

INLINE void pk_put(DEV u64* H, u64 a, THR Term* ws, u32 W, u32 TI, u32 L) {
  if (L == PK_UTF8) {
    utf8_enc(H, a, (u32)ws[0], utf8_size((u32)ws[0]));
    return;
  }
  for (u32 j = 0, i = 0; j <= W; j += 1) {
    if (j != TI) {
      H[a + i++] = ws[j];
    }
  }
}

// a list node (its words ws, the tail at TI): onto an owner or a slice alone
// on its block, a cell in front of it, in place (the block grown when full);
// onto a literal or a short shared list, a copy; onto the empty list, a new
// block; else (a boxed field, a shared or unpacked tail) a node
FAR Term pk_cons_slow(Env e, u32 CONS, THR Term* ws) {
  PK_SHAPE(CONS)
  DEV u64* H = e.mem;
  Term t = ws[TI];
  bool triv = true;
  for (u32 j = 0; j <= W; j += 1) {
    triv = triv && (j == TI || term_triv(ws[j]));
  }
  u64 n = pk_size(ws, W, L);
  if (triv && term_tag(t) == TAG_PAK && term_aux(t) == NIL) {
    u32 cls = 2;
    while (pk_cap(cls, L) < 2 * n) {
      cls += 1;
    }
    u64 b = heap_alloc(e, cls), cap = pk_cap(cls, L);
    pk_init(H, b, cls, cap - n, L);
    pk_put(H, pk_base(b, L) + cap - n, ws, W, TI, L);
    return term_make(TAG_PKO, CONS, b);
  }
  if (term_tag(t) - TAG_PKV < 32) {
    t = pk_hold(e, t, 4 * n);
  }
  if (triv && pk_tag(t)) {
    u64 a = pk_at(H, t), w = term_peek(H, t), b = pk_block(H, t);
    u64 len = pk_base(b, L) + pk_end(H, b, L) - a;
    // the count over it first: who let go of that may have sliced b before
    bool one = !term_rfc(t);
    if (!one && (a32_load(a32_at(H, term_loc(t))) & RFC_CNT) == 1) {
      a32_acq(a32_at(H, term_loc(t)));
      one = 1;
    }
    if (one && pk_own(H, b)) {
      if (term_rfc(t)) {
        heap_free(e, 0, term_loc(t));
      }
      if (w != b) {
        heap_free(e, 1, w);
      }
      H[b] = a;
      t = term_make(TAG_PKO, CONS, b);
      t = a - pk_base(b, L) < n ? pk_grow(e, t, n) : t;
    } else if (len <= PK_FEW) {
      Term c = pk_copy(e, CONS, a, len, 4 * n);
      term_sink(e, t);
      t = c;
    }
    if (pk_alone(H, t)) {
      a = H[term_loc(t)] -= n;
      pk_put(H, a, ws, W, TI, L);
      return t;
    }
  }
  u64  l   = heap_alloc(e, cls_fit(W + 1));
  for (u32 j = 0; j <= W; j += 1) {
    H[l + j] = j == TI ? t : ws[j];
  }
  return term_ctr(CONS, l);
}

// pk_alone for a cons inline, where any other tail is pk_cons_slow's. On the
// device only a block never sliced: no other ever held it, so no fence (one
// in this code, run or not, costs the lexer benchmark 1.17x).
INLINE bool pk_mine(DEV u64* H, Term t) {
#if DEVICE
  return t >> 56 == TAG_PKO && !a32_load(a32_at(H, term_loc(t) + 1));
#else
  return pk_alone(H, t);
#endif
}

INLINE Term pk_cons(Env e, u32 CONS, u32 W, u32 TI, u32 NIL, u32 L,
  THR Term* ws) {
  DEV u64* H = e.mem;
  Term t = ws[TI];
  if (pk_mine(H, t) && H[term_loc(t)] - pk_base(term_loc(t), L) >= W) {
    bool triv = true;
    for (u32 j = 0; j <= W; j += 1) {
      triv = triv && (j == TI || term_triv(ws[j]));
    }
    if (triv) {
      pk_put(H, H[term_loc(t)] -= W, ws, W, TI, L);
      return t;
    }
  }
  if (pk_tag(t) || term_tag(t) == TAG_PAK && term_aux(t) == NIL) {
    return pk_cons_slow(e, CONS, ws);
  }
  // onto a node's tail (cons cells, a literal): a node, built in place
  u64  l   = heap_alloc(e, cls_fit(W + 1));
  for (u32 j = 0; j <= W; j += 1) {
    H[l + j] = ws[j];
  }
  return term_ctr(CONS, l);
}

SLOW Term pk_cons_out(Env e, u32 CONS, Term w0, Term w1) {
  Term ws[2] = {w0, w1};
  return pk_cons_slow(e, CONS, ws);
}

// pk_cons for a node of two words (one field and its tail), the words as
// values: an array whose address reached the slow path would be kept in
// memory on every call
__attribute__((always_inline)) INLINE Term pk_cons2(Env e, u32 CONS,
  u32 TI, u32 NIL, u32 L, Term w0, Term w1) {
  DEV u64* H = e.mem;
  Term t = TI ? w1 : w0, f = TI ? w0 : w1;
  if (pk_mine(H, t)) {
    u64 a = H[term_loc(t)], n = L == PK_UTF8 && f > 0x7F ? 2 : 1;
    if (a >= pk_base(term_loc(t), L) + n
      && (L == PK_UTF8 ? f < 0x800 : term_triv(f))) {
      a -= n;
      if (n == 2) {
        pk_put8(H, a, 0xC0 | (u32)f >> 6);
        pk_put8(H, a + 1, 0x80 | ((u32)f & 0x3F));
      } else if (L == PK_UTF8) {
        pk_put8(H, a, (u32)f);
      } else {
        H[a] = f;
      }
      H[term_loc(t)] = a;
      return t;
    }
  } else if (L == PK_UTF8 && term_tag(t) == TAG_PAK && f < 0x80) {
    // onto the empty String: a block of 15 bytes, this char and the end mark
    u64 b = heap_alloc(e, 2);
    H[b] = pk_base(b, L) + 14;
    H[b + 1] = (2ull << 24 | 1) << 32;
    H[b + 3] = 0xFFull << 56 | f << 48;
    return term_make(TAG_PKO, CONS, b);
  } else if (!pk_tag(t) && !(term_tag(t) == TAG_PAK && term_aux(t) == NIL)) {
    u64 l = heap_alloc(e, 1);
    H[l]     = w0;
    H[l + 1] = w1;
    return term_ctr(CONS, l);
  }
  return pk_cons_out(e, CONS, w0, w1);
}

// pk_cons2 with a node of its class at hand (sp; none below HEAP_OFF)
__attribute__((always_inline)) INLINE Term pk_cons_in(Env e, u32 CONS,
  u32 TI, u32 NIL, u32 L, Term w0, Term w1, u64 sp) {
  Term t = TI ? w1 : w0;
  if (sp >= HEAP_OFF) {
    if (term_tag(t) == TAG_CTR) {
      e.mem[sp]     = w0;
      e.mem[sp + 1] = w1;
      return term_ctr(CONS, sp);
    }
    heap_free(e, 1, sp);
  }
  return pk_cons2(e, CONS, TI, NIL, L, w0, w1);
}

// On the device a String's cons is a call: inline, a program with a few
// hundred of them took Metal minutes to compile. (Its read stays inline: as a
// call it made that worse.)
#if DEVICE
FAR Term pk_cons_str(Env e, u32 CONS, Term w0, Term w1, u64 sp) {
  return pk_cons_in(e, CONS, 1, CID_SNil, PK_UTF8, w0, w1, sp);
}

#define PK_CONS0(E, K, TI, N, A, B, S) (pk_cons_in)(E, K, TI, N, 0, A, B, S)
#define PK_CONS1(E, K, TI, N, A, B, S) pk_cons_str(E, K, A, B, S)
#define pk_cons2(E, K, TI, N, L, A, B) PK_CONS##L(E, K, TI, N, A, B, 0)
#define pk_cons_in(E, K, TI, N, L, A, B, S) PK_CONS##L(E, K, TI, N, A, B, S)
#define pk_far_in pk_cons_in
#define pk_far2   pk_cons2
#else
// a cons as a call, for a function of very many (pk_hot)
FAR Term pk_far_in(Env e, u32 CONS, u32 TI, u32 NIL, u32 L, Term w0, Term w1,
  u64 sp) {
  return pk_cons_in(e, CONS, TI, NIL, L, w0, w1, sp);
}

#define pk_far2(...) pk_far_in(__VA_ARGS__, 0)
#endif


INLINE Term term_word(Env e, Term w) {
  u32 x = 0;
  Term t = w;
  for (u32 i = 0; i < 32 && term_aux(t) == CID(WCon); i += 1) {
    u64 l = term_peek(e.mem, t);
    x |= (u32)(e.mem[l] & 1) << i;
    t = e.mem[l + 1];
  }
  seg_sink(e, w);
  return x;
}

// Blk
// ===

// A block owns one allocation in its class (an ARR 2^c Terms, a BUF 2^c
// u32). Matching ANode is blk_half twice (the high call frees the source).

#define BLK_ALLOC(n, w) \
  u64 n = heap_alloc(e, w); \
  if (err_seen(e.mem)) { \
    return term_blk(0, 0, n); \
  }

// A cell index is a u64 on the CPU: an index is below 2^31 (a block's
// class has 5 bits), so a field's offset added to it never wraps, and clang
// folds it into the load (one add per element, not a mov and a bfi per
// field). The M4's E-cores run fewer register writes per cycle when most go
// to registers of one parity, which a loop's allocation decides: the pairs
// cost ocaml-nbody-imm's leaf loop 7% there.
#if DEVICE
typedef u32 BlkIx;
#else
typedef u64 BlkIx;
#endif

INLINE DEV u32a* blk_ptr(DEV u64* H, u64 loc, BlkIx i) {
  return (DEV u32a*)(H + loc) + i;
}

INLINE Term blk_read(DEV u64* H, bool arr, u64 loc, BlkIx i) {
  if (arr) {
    return H[loc + i];
  }
  return (u64)*blk_ptr(H, loc, i);
}

INLINE void blk_write(DEV u64* H, bool arr, u64 loc, BlkIx i, Term v) {
  if (arr) {
    H[loc + i] = v;
  } else {
    *blk_ptr(H, loc, i) = (u32)v;
  }
}

#define blk_size(a) (1ull << blk_cls(a))

INLINE u32 blk_at(Term a, u64 i, u32 lgs) {
  return ((u32)i & (u32)((1ull << (blk_cls(a) - lgs)) - 1)) << lgs;
}

// a shared array's cells are sealed (rfc_wrap): a raw one fails stop
INLINE Term blk_keep(Env e, u64 at, bool shr) {
  Term w = e.mem[at];
  if (shr && !term_rfc(w) && !term_triv(w)) {
    err_post(e.mem, ERR_RFCS);
  }
  Term v = term_keep(e, w, 1);
  if (v != w) {
    e.mem[at] = v;
  }
  return v;
}

// out of line on the host: the wrap that term_keep inlines there would
// widen every copy's frame for cells it rarely keeps
#if DEVICE
INLINE
#else
FAR
#endif
void blk_keeps(Env e, u64 dst, u64 src, u64 n) {
  for (u64 j = 0, k; j != n; j += k) {
    Term w = e.mem[dst + j];
    for (k = 1; j + k != n && e.mem[dst + j + k] == w; k += 1) {}
    if ((e.mem[dst + j] = term_keep(e, w, k)) != w) {
      e.mem[src + j] = e.mem[dst + j];
    }
  }
}

INLINE void blk_fill(Env e, u64 dst, u64 src, u64 n, bool keep) {
  COPY(e.mem + dst, e.mem + src, n);
  if (keep) {
    blk_keeps(e, dst, src, n);
  }
}

INLINE void blk_free(Env e, Term t) {
  blk_shr(t) ? term_drop(e, t) : blk_view(t) ? view_free(e, t) : heap_free(e, blk_span(t), term_loc(t));
}

OUTLINE Term blk_copy(Env e, Term a) {
  bool arr = term_tag(a) == TAG_ARR;
  u32 cls = blk_span(a);
  BLK_ALLOC(dst, cls)
  u64 src = blk_loc(e.mem, a);
#if !DEVICE
  // cold code is built for size, where COPY moves one word a turn
  if (!arr) {
    memcpy(e.mem + dst, e.mem + src, 8ull << cls);
    return term_blk(arr, blk_cls(a), dst);
  }
#endif
  blk_fill(e, dst, src, 1ull << cls, arr);
  return term_blk(arr, blk_cls(a), dst);
}

INLINE Term blk_node(Env e, Term l, Term r) {
  DEV u64* H = e.mem;
  bool arr = term_tag(l) == TAG_ARR;
  u32 c = blk_cls(l);
  if (c != blk_cls(r) || c + 1 >= NCLS_ALL) {
    err_post(H, ERR_TAGS);
    return l;
  }
#if !DEVICE
  // two live halves side by side in one block are its view at their parent,
  // or the block itself at its root: no sibling died, so no bit is set
  u32 s = blk_span(l), rt = (term_aux(l) >> 6) & 31;
  u64 at = term_loc(l);
  if (blk_view(l) && blk_view(r) && !blk_shr(l) && !blk_shr(r)
    && !(at & ((2ull << s) - 1)) && term_loc(r) == at + (1ull << s)) {
    return term_make(term_tag(l), s + 1 < rt ? (c + 1) | 32 | (rt << 6) : c + 1, at);
  }
#endif
  u64 pl = blk_loc(H, l);
  u64 pr = blk_loc(H, r);
  BLK_ALLOC(n, arr ? c + 1 : c)
  if (!arr && c == 0) {
    H[n] = (u64)*blk_ptr(H, pl, 0) | ((u64)*blk_ptr(H, pr, 0) << 32);
  } else {
    u64 cw = 1ull << blk_span(l);
    blk_fill(e, n, pl, cw, arr && blk_shr(l));
    blk_fill(e, n + cw, pr, cw, arr && blk_shr(r));
  }
  blk_free(e, l);
  blk_free(e, r);
  return term_blk(arr, c + 1, n);
}

FAR Term blk_part(Env e, Term a, u32 hi, u32 c, u32 cw) {
  DEV u64* H = e.mem;
  bool arr = term_tag(a) == TAG_ARR;
  u64 src = blk_loc(H, a);
  BLK_ALLOC(n, cw)
  blk_fill(e, n, src + ((u64)hi << cw), 1ull << cw, arr && blk_shr(a));
  if (hi) {
    blk_free(e, a);
  }
  return term_blk(arr, c, n);
}

__attribute__((always_inline)) INLINE Term blk_half(Env e, Term a, u32 hi) {
  DEV u64* H = e.mem;
  bool arr = term_tag(a) == TAG_ARR;
  u32 c = blk_cls(a);
  if (c == 0) {
    err_post(H, ERR_TAGS);
    return a;
  }
  c -= 1;
  u32 cw = blk_wcls(arr, c);
  if (arr || c > 0) {
#if !DEVICE
    // a block is split in place only when aligned to its own size, as the
    // midpoint bits need: the device's large blocks are aligned to a page
    bool v = blk_view(a);
    u32  r = v ? (term_aux(a) >> 6) & 31 : blk_span(a);
    if (!blk_shr(a) && (r - cw <= 4 || cw < 3)
      && (v || !(term_loc(a) & ((1ull << r) - 1)))) {
      return term_make(arr ? TAG_ARR : TAG_BUF, c | 32 | (r << 6), term_loc(a) + ((u64)hi << cw));
    }
#endif
    return blk_part(e, a, hi, c, cw);
  }
  u64 src = blk_loc(H, a);
  BLK_ALLOC(n, cw)
  H[n] = (u64)*blk_ptr(H, src, hi);
  if (hi) {
    blk_free(e, a);
  }
  return term_blk(arr, c, n);
}

INLINE Term blk_new(Env e, bool arr, u64 d, u32 lgs, u32 n, THR Term* v) {
  DEV u64* H = e.mem;
  if (d > 31 - lgs) {
    err_post(H, ERR_ARRS);
    d = 0;
  }
  u32 c = (u32)d + lgs;
  BLK_ALLOC(l, blk_wcls(arr, c))
  for (u32 j = 0; arr && d > 0 && j < n; j += 1) {
    if (d >= 24 && !term_triv(v[j])) {
      err_post(H, ERR_CNTS);
      n = 0;
    }
    v[j] = term_keep(e, v[j], (1u << d) - 1);
  }
  for (u32 i = 0; i != 1u << c; i += 1u << lgs) {
    for (u32 j = 0; j != 1u << lgs; j += 1) {
      blk_write(H, arr, l, i + j, j < n ? v[j] : 0);
    }
  }
  return term_blk(arr, c, l);
}

// Ring
// ====

#define ring_word(H, r, w) ((H) + RING_OFF + (w) * LANES + (r))
#define ring_slot(H, r, p) ring_word(H, r, (p) & (RING_LEN - 1))
#define ring_get(H, r)     ((DEV u32*)ring_word(H, r, RING_LEN))
#define ring_put(H, r)     ((DEV u32*)ring_word(H, r, RING_LEN + 1))
#define ring_held(H, r)    (ring_put(H, r) + 1)

INLINE u32 ring_lap(u32 pos) {
  return ~(u32)(pos / RING_LEN) & 1;
}

INLINE void ring_push(DEV u64* H, u32 r, Term tsk) {
  u32 pos = a32_add(ring_put(H, r), 1);
  if (pos - a32_load_acq(ring_get(H, r)) >= RING_LEN) {
    err_post(H, ERR_RING);
    return;
  }
  DEV u32* lo = (DEV u32*)ring_slot(H, r, pos);
  a32_store(lo, (u32)tsk);
  a32_store_rel(lo + 1, (u32)(tsk >> 32) | (ring_lap(pos) << 31));
}

INLINE u32 ring_flip(u32 i) {
  return (i % CUBE_T << CUBE_LOG) + i / CUBE_T;
}

// A turn's five dispatches (x, y, z) sit at H_GROUPS, before H_ROOT_DONE.
typedef char turn_fits[H_GROUPS + 8 <= H_ROOT_DONE ? 1 : -1];

#define TURN_ROWS(at) ((at) % 4 == 0 ? 1 : CUBE_G)

INLINE u32 turn_groups(u64 f, u32 at) {
  return f != 0 && (at == 2 ? f >= CUBE_T : at == 1 ? f < LANES
    : at == 4 || f < CUBE_T) ? TURN_ROWS(at) : 0;
}

INLINE void turn_set(DEV u64* H, u64 f) {
  H[H_FRONT] = f;
#ifdef BEND_RTC
  dev_front = f;
#endif
  for (u32 i = 0; i < 15; i += 1) {
    ((DEV u32*)(H + H_GROUPS))[i] = i % 3 ? 1 : turn_groups(f, i / 3);
  }
}

#define turn_take(H) a32_exch(a32_at(H, H_CURSOR), 0)

#define ring_pick(b, s, c) ((b) + (s) * (a32_add(c, 1) & (CUBE_T - 1)))

// Task
// ====

INLINE u64 task_node(Env e, u32 fid, Term cont, u32 idx, u32 rem) {
  u32 ar  = fid_arity(fid);
  u64 loc = heap_alloc(e, cls_fit(ar + 2));
  for (u32 i = 0; rem && i < ar; i += 1) {
    e.mem[loc + i] = TERM_HOLE;
  }
  e.mem[loc + ar]     = cont;
  e.mem[loc + ar + 1] = ((u64)idx << 32) | rem;
  return loc;
}

// At handoff, link the host's stacked cuts inside out. Device cuts
// already live on the heap.
INLINE u64 task_send(Env e, u32 fid, DEV Term* sp, u32 rem) {
  u64 loc = task_node(e, fid, 0, 0, rem);
  u64 end = loc + fid_arity(fid);
  while (!DEVICE && STK(-1) != FID_EXIT) {
    u32 f = STK(-1), n = fid_arity(f) - fid_resw(f);
    WL_POPN(n + 1);
    u64 a = task_node(e, f, 0, 0, 1);
    COPY(e.mem + a, sp, n);
    e.mem[end] = term_tsk(f, a);
    e.mem[end + 1] |= (u64)n << 32;
    end = a + fid_arity(f);
  }
  e.mem[end] = STK(-3);
  e.mem[end + 1] |= STK(-2) << 32;
  return loc;
}

INLINE u64 task_tail(Term t) {
  return term_loc(t) + fid_arity(term_aux(t));
}

INLINE Term task_deliver(DEV u64* H, Term cont, u32 idx, THR Term* v, u32 n) {
  u64 at = cont == TERM_HOLE ? H_ROOT_WORD : term_loc(cont) + idx;
  COPY(H + at, v, n);
  if (cont == TERM_HOLE) {
    a32_store_rel(a32_at(H, H_ROOT_DONE), n + 1);
    return 0;
  }
  // the last delivery to a future leaves its node to the thread that waits
  // for it, so the count is not read again
  DEV u32* c = a32_at(H, task_tail(cont) + 1);
  FENCE();
  if (atomic_fetch_sub_explicit(A32(c), 1, ACR) == 1) {
    FENCE();
    return cont;
  }
  return 0;
}

// Once its last fork is pushed, a join may run and its node be reused.
INLINE void task_deal(DEV u64* H, Term join, u32 base, u32 stride, TG u32* cur) {
  u64 loc = term_loc(join);
  u32 ar  = fid_arity(term_aux(join));
  u32 n   = (u32)H[loc + ar + 1];
  u32 g   = stride == 0 ? a32_add(a32_at(H, H_CURSOR), n) : 0;
  for (u32 i = 0; n != 0 && i < ar; i += 1) {
    Term k = H[loc + i];
    if (term_tag(k) == TAG_TSK) {
      n -= 1;
      H[loc + i] = TERM_HOLE;
      ring_push(H, stride != 0 ? ring_pick(base, stride, cur)
        : ring_flip(g & (u32)(LANES - 1)), k);
      g += 1;
    }
  }
}

// Root
// ====

INLINE bool root_done(DEV u64* H) {
  return a32_load_acq(a32_at(H, H_ROOT_DONE)) != 0;
}

static u32 root_take(DEV u64* H, THR Term* v) {
  u32 n = a32_load_acq(a32_at(H, H_ROOT_DONE)) - 1;
  COPY(v, H + H_ROOT_WORD, n);
  a32_store(a32_at(H, H_ROOT_DONE), 0);
  return n;
}

// A grow with idle threads (fewer rows than threads) defers a forking def's
// leaf as a task that reruns its segment in sequence, up to FK_DEFER of them
// a turn a thread: past that, leaves are many and small, and the grow runs
// them as it would (leaf_defer).
#if !DEVICE
#define FK_DEFER 4
static u32 fk_defers;
static u32 fk_cap;
OUTLINE Term fk_defer(Env e, DEV Term* sp, u32 fid, Term* w) {
  if (a32_add(&fk_defers, 1) >= fk_cap) {
    return 0;
  }
  u64 loc = task_send(e, fid, sp, 0);
  for (u32 i = 0; i < fid_arity(fid); i += 1) {
    e.mem[loc + i] = w[i];
  }
  return term_tsk(fid, loc);
}
#endif

// Spins
// =====

// A part is a switch of its own; a lane leaves it for an id out of it, its
// state stowed in a Wl. Its stop flag is its own, handed back as it leaves: a
// loop would load the lane's through memory each turn (queens 13%).
#if DEVICE
typedef struct { DEV Term* sp; u32 seq, rn, fid; Term r[WL_REGS]; } Wl;
#define WL_IN(F) ((F) >= FID_EXIT ? WL_RESW : fid_resw(F) ? fid_resw(F) \
  : fid_arity(F))
#define WL_STOW(W, N) WL_PUT((W).r, N) (W).sp = sp; (W).seq = seq; \
  (W).rn = rn; (W).fid = fid;
#define WL_DRAW(W, N) sp = (W).sp; seq = (W).seq; rn = (W).rn; \
  fid = (W).fid; WL_GET((W).r, N)
#define WL_PART(P, N) INLINE Term wl_body_##P(Env e, THR Wl* w); \
FAR Term wl_part_##P(DEV u64* em, DEV u64* ea, THR u32* es, THR Wl* w) { \
  u32 stop = *es; Env e = { em, ea, &stop }; Term r = wl_body_##P(e, w); \
  if (stop) { *es = 1; } return r; } \
INLINE Term wl_body_##P(Env e, THR Wl* w) { WL_BANK \
  DEV Term* sp; u32 seq, rn, fid, wpoll = 0; WL_DRAW(*w, N) WL_SPIN \
  switch (fid) {
#define WL_TRAP(N) default: WL_STOW(*w, N) return 1; }}}
#endif

${spins}

// Work
// ====

// A host self-jump is a tail call: as a loop, clang hoists constants badly.
#if !DEVICE
#undef  WL_SPIN
#undef  WL_SPUN
#undef  WL_AGAIN
#undef  PK_OUT
#define WL_SPIN
#define WL_SPUN
#define PK_OUT(E)
#define WL_AGAIN    WL_JMP

typedef Term (PRESERVE(preserve_none) *WlFn)(WL_SIG);
#define WL_X(F) WL_FN WL_##F(WL_SIG);
WL_TABLE WL_X(FID_ENTER)
#undef WL_X
#define WL_X(F) WL_##F,
static const WlFn wl_tab[] = { WL_TABLE };
#undef WL_X
FAR Term work_loop(Env e, DEV Term* sp, Term t, u32 seq);

// Lazy forks
// ==========

// A drain runs its tasks in sequence. A two-call fork there may note its
// first call's frame on the thread's fork list (FK_TOP; the frame's id word
// and its s segment; see fk_note): a noted frame's id is its d segment,
// which drops the note and continues. While threads hunt (fk_hungry, past
// their claims) and fewer tasks wait than hunt, a fork turns the thread's
// oldest unsplit noted frame into a task: the s segment reads
// the second call's arguments off that frame into a task whose result goes
// to a future, in a slot of the thread's box, and puts the w segment in the
// frame's id word. Returning there, w takes the task back and runs it, or
// waits for whoever took it, running others' tasks meanwhile. The oldest
// frame holds the largest part left; a drain ends when its claims do, as a
// claim waits for every task split off it. A split task's last delivery
// hands back its future like a join; whoever ran the task drops it. Threads
// hunt only on cores no claim holds (fk_busy): with more threads than cores,
// a spinning hunter would slow the claim it waits on.

typedef struct { DEV Term* at; u32 site; u32 slot; Term task; Term fut; } FkEnt;

static void* pool_mmap(u64 bytes);

#define FK_SLOTS 64
static u32  fk_hungry;
static u32  fk_boxed;
static u32  fk_hunters;
static u32  fk_sleepers;
static u32  fk_busy;
static u32  fk_cores;
static pthread_mutex_t fk_lock = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t  fk_bell = PTHREAD_COND_INITIALIZER;
static u64  fk_mask[CUBE_T] __attribute__((aligned(128)));
static Term fk_box[CUBE_T][FK_SLOTS] __attribute__((aligned(128)));

#if defined(__aarch64__)
#define fk_relax() __asm__ volatile("yield")
#elif defined(__x86_64__)
#define fk_relax() __builtin_ia32_pause()
#else
#define fk_relax() ((void)0)
#endif

static long cpu_count(void);

static void fk_init(u64* alc, u32 w) {
  if (pool_size < 2) {
    return;
  }
  if (w == 0) {
    fk_cores = (u32)cpu_count();
  }
  FkEnt* l = pool_mmap(1ull << 32);
  alc[FK_TOP]  = (u64)l;
  alc[FK_LOW]  = (u64)l;
  alc[FK_BITS] = 0;
  alc[FK_ME]   = w;
}

static Term fk_call(Env e, DEV Term* sp, u32 site, Term fut) {
  WL_BANK
  u32 rn  = 0;
  u32 seq = 1;
  WL_ZERO
  r0 = fut;
  return wl_tab[site](WL_ALL);
}

static Term fk_take(Env e) {
  if (a32_load(&fk_boxed) == 0) {
    return 0;
  }
  u32 me = (u32)e.alc[FK_ME];
  for (u32 i = 0; i < pool_size; i += 1) {
    u32 w = (me + 1 + i) % pool_size;
    u64 m = __atomic_load_n(&fk_mask[w], __ATOMIC_ACQUIRE);
    while (m != 0) {
      u32  s = __builtin_ctzll(m);
      Term t = __atomic_load_n(&fk_box[w][s], __ATOMIC_ACQUIRE);
      m &= m - 1;
      if (t != 0 && __atomic_compare_exchange_n(&fk_box[w][s], &t, 0, false,
          __ATOMIC_ACQ_REL, __ATOMIC_RELAXED)) {
        __atomic_fetch_and(&fk_mask[w], ~(1ull << s), __ATOMIC_RELAXED);
        a32_sub(&fk_boxed, 1);
        return t;
      }
    }
  }
  return 0;
}

// The thread's oldest unsplit frame becomes a task when the polling fork's
// frame (at) is FK_DEEP words above it (a frame near the top of the stack
// holds little) and it is not the newest note (whose frame may not be
// written yet), at most once per FK_GAP ns of a thread: tasks too small to
// be worth a split would otherwise be split at every fork while a drain's
// tail is hungry.
#define FK_GAP  20000
#define FK_DEEP 16
static u64 io_tick(void);

FAR void fk_poll(Env e, DEV Term* at) {
  FkEnt* lo   = (FkEnt*)e.alc[FK_LOW];
  FkEnt* hi   = (FkEnt*)e.alc[FK_TOP] - 1;
  u64    bits = e.alc[FK_BITS];
  if (lo >= hi || at < lo->at + FK_DEEP || ~bits == 0 || err_seen(e.mem)) {
    return;
  }
  u64 now = io_tick();
  if (now < e.alc[FK_NEXT]) {
    return;
  }
  e.alc[FK_NEXT] = now + FK_GAP;
  u32 me   = (u32)e.alc[FK_ME];
  u32 slot = __builtin_ctzll(~bits);
  e.alc[FK_LOW]  = (u64)(lo + 1);
  e.alc[FK_BITS] = bits | 1ull << slot;
  Term fut = term_tsk(FID(Fk~fut), task_node(e, FID(Fk~fut), TERM_HOLE, 0, 1));
  Term t   = fk_call(e, lo->at, lo->site, fut);
  lo->slot = slot;
  lo->task = t;
  lo->fut  = fut;
  a32_add(&fk_boxed, 1);
  __atomic_store_n(&fk_box[me][slot], t, __ATOMIC_RELEASE);
  __atomic_fetch_or(&fk_mask[me], 1ull << slot, __ATOMIC_RELEASE);
  if (a32_load(&fk_sleepers) != 0) {
    pthread_mutex_lock(&fk_lock);
    pthread_cond_signal(&fk_bell);
    pthread_mutex_unlock(&fk_lock);
  }
}

// A hunter that found nothing for its spin (FK_SPIN ns) sleeps until a task
// is boxed or the drain's claims end (or a millisecond passes). The spin is
// timed, not counted (4096 empty rounds took 25 us on idle cores and 170 us
// with 10 threads yielding), and adapts like POOL_WAIT's: a hunt whose drain
// ended within a spin of its sleep doubles it (up to FK_IDLE_MAX), a longer
// sleep halves it (down to FK_IDLE). A sleeper costs the drain's end its
// wake: ocaml-nbody-imm's tails, near the fixed limit, slept ~800 times a run
// (3% at 10 threads); a fixed 200 us cost the BFS ports up to 9% more CPU.
#define FK_IDLE     25000
#define FK_IDLE_MAX 1000000
static void fk_sleep(void) {
  struct timespec ts;
  clock_gettime(CLOCK_REALTIME, &ts);
  ts.tv_nsec += 1000000;
  ts.tv_sec  += ts.tv_nsec / 1000000000;
  ts.tv_nsec %= 1000000000;
  pthread_mutex_lock(&fk_lock);
  a32_add(&fk_sleepers, 1);
  if (a32_load(&fk_boxed) == 0 && a32_load_acq(&pool_done) != 0) {
    pthread_cond_timedwait(&fk_bell, &fk_lock, &ts);
  }
  a32_sub(&fk_sleepers, 1);
  pthread_mutex_unlock(&fk_lock);
}

static void fk_wake(void) {
  pthread_mutex_lock(&fk_lock);
  pthread_cond_broadcast(&fk_bell);
  pthread_mutex_unlock(&fk_lock);
}

// A fork is noted only while threads hunt or when its frame is within FK_WIN
// of its thread's stack base (stacks are FK_ALIGN-aligned, so the test is a
// mask of sp): a split takes the oldest frame, so a task's first FK_LEVELS
// levels of forks are enough until a thread is hungry. A note at every fork
// cost a fork every ~38 instructions (osprey fib) +48% instructions at 2+
// threads. Noted frames return through their d segment, which drops the
// note; the first continuation tests nothing. Every fork polls. The tests
// are laid out as unlikely: a taken branch per fork cost fib 30% at 2
// threads.
#define FK_ALIGN  (1ull << 24)
#define FK_LEVELS 8
#define FK_WIN(N) (FK_LEVELS * ((N) + 2) * sizeof(Term))

// The note itself is out of line: inlined, it cost the code around a fork
// (osprey pascal +5% cycles at 1 thread, where it never runs).
FAR u32 fk_noted(Env e, DEV Term* at, u32 site, u32 d, bool want) {
  FkEnt* t = (FkEnt*)e.alc[FK_TOP];
  t->at   = at;
  t->site = site;
  e.alc[FK_TOP] = (u64)(t + 1);
  if (want) {
    fk_poll(e, at);
  }
  return d;
}

INLINE u32 fk_note(Env e, DEV Term* at, u32 site, u32 k, u32 d, u64 win) {
  bool want = a32_load(&fk_hungry) > a32_load(&fk_boxed);
  if (__builtin_expect(((u64)at & (FK_ALIGN - 1)) < win || want, 0)) {
    return fk_noted(e, at, site, d, want);
  }
  return k;
}

// A noted frame's return: the frames below LOW are split, so only fk_wait
// (a split frame's) moves LOW down.
INLINE void fk_drop(Env e) {
  e.alc[FK_TOP] -= sizeof(FkEnt);
}

// Runs others' tasks until *c is 0 (with c NULL, until the drain's claims
// are done).
static void fk_help(Env e, DEV Term* sp, DEV u32* c) {
  a32_add(&fk_hungry, 1);
  u64 spin  = e.alc[FK_SPIN] < FK_IDLE ? FK_IDLE : e.alc[FK_SPIN];
  u64 idle  = 0;
  u64 slept = 0;
  for (u32 n = 0; (c ? a32_load_acq(c) : a32_load_acq(&pool_done)) != 0
    && !err_seen(e.mem);) {
    Term t = fk_take(e);
    if (t != 0) {
      a32_sub(&fk_hungry, 1);
      work_loop(e, sp, t, 1 | FK_SEQ);
      a32_add(&fk_hungry, 1);
      n = 0;
    } else if (++n % 64 == 0) {
      u64 now = c == NULL ? io_tick() : 0;
      idle = n == 64 ? now : idle;
      if (now - idle < spin) {
        sched_yield();
      } else {
        slept = slept != 0 ? slept : now;
        fk_sleep();
      }
    } else {
      fk_relax();
    }
  }
  if (slept != 0) {
    e.alc[FK_SPIN] = io_tick() - slept >= spin ? spin / 2
      : spin < FK_IDLE_MAX ? 2 * spin : spin;
  }
  a32_sub(&fk_hungry, 1);
}

// w's wait: the second call's result words.
FAR DEV Term* fk_wait(Env e, DEV Term* sp) {
  fk_drop(e);
  e.alc[FK_LOW] = e.alc[FK_LOW] > e.alc[FK_TOP] ? e.alc[FK_TOP]
    : e.alc[FK_LOW];
  FkEnt* t   = (FkEnt*)e.alc[FK_TOP];
  u32    me  = (u32)e.alc[FK_ME];
  Term   tk  = t->task;
  Term   fut = t->fut;
  e.alc[FK_BITS] &= ~(1ull << t->slot);
  if (__atomic_compare_exchange_n(&fk_box[me][t->slot], &tk, 0, false,
      __ATOMIC_ACQ_REL, __ATOMIC_RELAXED)) {
    __atomic_fetch_and(&fk_mask[me], ~(1ull << t->slot), __ATOMIC_RELAXED);
    a32_sub(&fk_boxed, 1);
    work_loop(e, sp, tk, 1 | FK_SEQ);
  } else {
    fk_help(e, sp, a32_at(e.mem, task_tail(fut) + 1));
  }
  return e.mem + term_loc(fut);
}
#endif

static Term work_loop(Env e, DEV Term* sp, Term t, u32 seq) {
  WL_BANK
  u32 rn = 0;
  r0 = t;
#if DEVICE
  u32 fid   = FID_ENTER;
  WL_SPIN
  switch (fid) {
#else
  return WL_FID_ENTER(WL_ALL);
}
#endif

// Segments
// ========

// A task enters through its words: a continuation's results ride r0..
// and its parameters the stack; any other segment's parameters ride r0..

${segs}

  WL_CASE(FID_ENTER)
    WL_RUN(r0, WL_LOAD(a + k, n - k))
  }

  WL_CASE(FID(IO~emit))
    Term x = r0;
    WL_OPEN
    u64 l = heap_alloc(e, 0);
    e.mem[l] = x;
    r0 = term_ctr(CID(Emit), l);
    WL_RETN(1);
  }}

#ifdef FID_Dst_put
  WL_CASE(FID_Dst_put)
    WL_POPN(2);
    DST_PUT(STK(1), r0);
    WL_OPEN
    r0 = STK(0);
    WL_RETN(1);
  }}
#endif

  WL_CASE(FID(Clo~apply))
    Term fun = r0;
    Term arg = r1;
    WL_OPEN
    u32 f    = term_aux(fun);
    u32 war  = fid_arity(f) - 1;
    u64 a    = term_loc(fun);
    WL_CAPS(a, war)
    spare_free(e, cls_fit(war), a);
    WL_LAST(arg)
    WL_DYN(f);
  }}

  WL_CASE(FID(Fk~fut))
    WL_OPEN
    err_post(e.mem, ERR_FIDS);
    return 0;
  }}

  // A task's continuation is a heap task, made by code running in turns:
  // on the host it runs so, as a scheduler that took it would (a drain
  // task's sequence ends with the task).
  WL_CASE(FID_EXIT)
    if (err_seen(e.mem)) {
      return 0;
    }
    WL_POPN(2);
    Term cont = STK(0);
    Term rv[] = WL_SAVE;
    if (FORKS && cont != TERM_HOLE && fid_resw(term_aux(cont))) {
      seq = DEVICE ? seq & 1 : 0;
      WL_RUN(cont, WL_TAKE)
    }
    return task_deliver(e.mem, cont, (u32)STK(1), rv, rn);
  }

#if DEVICE
  default: {
#ifdef WL_HOP
    Wl w;
    WL_STOW(w, WL_IN(fid))
    Term wr;
    do {
      wr = wl_hop(e, &w);
    } while (wr == 1 && w.fid < FID(IO~emit));
    if (wr != 1) {
      return wr;
    }
    WL_DRAW(w, WL_IN(fid))
    break;
#else
    err_post(e.mem, ERR_FIDS);
    return 0;
#endif
  }
  }
  }
}
#endif

// Monk
// ====

// One turn on a ring: its head task below put0 runs (a growing lane skips a
// fork-free one, unless on the host a forking frame follows it).
INLINE u32 monk_step(Env e, DEV Term* stk, u32 rg, u32 put0, u32 base, u32 stride,
  TG u32* cur) {
  DEV u64* H   = e.mem;
  bool     seq = stride == 0;
  DEV u32* get = ring_get(H, rg);
  if (*get == put0) {
    return 0;
  }
  DEV u32* lo = (DEV u32*)ring_slot(H, rg, *get);
  u32      hi = a32_load_acq(lo + 1);
  Term     t  = (((u64)hi << 32) | a32_load(lo)) & ~RFC_BIT;
  if ((hi >> 31) != ring_lap(*get) || (!seq && fid_nofk(term_aux(t)))) {
    return 0;
  }
  a32_store_rel(get, *get + 1);
  for (;;) {
    Term r = work_loop(e, stk, t, seq ? 1 | FK_ON(e) : 0);
    if (r == 0 || err_seen(H)) {
      return 2;
    }
    u64 tl = task_tail(r);
    if ((u32)H[tl + 1] == 0) {
      bool nofk = fid_nofk(term_aux(r));
      Term k    = H[tl];
      if (stride != 0 && nofk && (DEVICE || k == TERM_HOLE
        || !fid_resw(term_aux(k)) || fid_nofk(term_aux(k)))) {
        ring_push(H, ring_pick(base, stride, cur), r);
        return 2;
      }
      t      = r;
      seq    = false;
      stride = nofk ? stride : 0;
      continue;
    }
    task_deal(H, r, base, stride, cur);
    return 1;
  }
}

// Dev
// ===

// One kernel: pass 0 grows the frontier until its group is full or nothing
// grew, pass 1 runs the c-th deal on lane c, pass 3 is pass 1 on the lane's
// own ring after a small grow, and pass 2 slides each bank's [top, wr) onto
// rd in one group. TG_HOLD words of threadgroup memory keep one group per
// Apple core.

#if DEVICE

INLINE void dev_cut(Env e) {
  if (err_seen(e.mem)) {
    return;
  }
  for (u32 c = 0; c < NCLS_ALL; c += 1) {
    u64 gen = (u64)KEEP(c) << c;
    while (ALC_LEN(e, c) >= gen) {
      u64 head = ALC_AT(e, c);
      u64 tail = head;
      for (u32 i = 1; i < KEEP(c); i += 1) {
        tail = e.mem[tail];
      }
      ALC_AT(e, c)    = e.mem[tail];
      ALC_LEN(e, c)  -= gen;
      e.mem[tail]     = 0;
      bank_push(e.mem, c, head);
    }
  }
}

INLINE void bank_pack(DEV u64* H, u32 lane) {
  for (u32 c = 0; c < NCLS_ALL; c += 1) {
    DEV Bank* b  = bank_at(H, c);
    u32       rd = b->rd;
    u32       n  = b->wr - b->top;
    for (u32 i = 0; i < n; i += CUBE_T) {
      Term v = i + lane < n ? H[b->off + b->top + i + lane] : 0;
      BAR();
      if (i + lane < n) {
        H[b->off + rd + i + lane] = v;
      }
    }
    BAR();
    if (lane == 0) {
      b->rd = b->wr = b->top = rd + n;
    }
  }
}

#ifdef __METAL_VERSION__
kernel void bend_dev(DEV u64* H [[buffer(0)]], constant u32& pass [[buffer(1)]],
  TG u32* vote [[threadgroup(0)]],
  u32 grids [[threadgroups_per_grid]],
  u32 row [[threadgroup_position_in_grid]],
  u32 lane [[thread_position_in_threadgroup]]) {
#else
extern "C" __global__ void bend_dev(DEV u64* H, u32 pass, u32 at) {
  __shared__ u32 vote[3];
  u32 grids = gridDim.x;
  u32 row   = blockIdx.x;
  u32 lane  = threadIdx.x;
  if (!turn_groups(dev_front, at)) {
    return;
  }
#endif
  if (pass == 2) {
    bank_pack(H, lane);
    if (lane == 0) {
      turn_set(H, root_done(H) || err_seen(H) ? 0
        : turn_take(H));
    }
    return;
  }
  u32 stride = grids == 1 ? CUBE_G : 1;
  u32 me     = row * CUBE_T + stride * lane;
  u32 rg     = pass == 1 ? ring_flip(me) : me;
  u32 stop   = 0;
  Env e      = { H, H + ALC_OFF + me, &stop };
  DEV Term* stk = (DEV Term*)(H + STAK_OFF + me);
  if (lane == 0) {
    for (u32 i = 0; i < 3; i += 1) {
      a32_store(vote + i, 0);
    }
  }
  BAR();
  u32 put0      = a32_load(pass == 3 ? ring_held(H, rg) : ring_put(H, rg));
  u32 seen_has  = 0;
  u32 seen_grew = 0;
  for (;;) {
    if (pass) {
      if (*ring_get(H, rg) == put0 || err_seen(H)) {
        break;
      }
    } else {
      put0 = a32_load(ring_put(H, rg));
      u32 has = put0 != a32_load(ring_get(H, rg));
      if (lane == 0 && (err_seen(H) || root_done(H))) {
        has = CUBE_T;
      }
      a32_add(vote + 2, has);
      BAR();
      has = a32_load(vote + 2);
      if (has - seen_has >= CUBE_T) {
        break;
      }
      seen_has = has;
    }
    u32 ran = monk_step(e, stk, rg, put0, row * CUBE_T, pass ? 0 : stride,
      vote);
    if (!pass) {
      if (ran == 1) {
        a32_add(vote + 1, 1);
      }
      BARD();
      u32 grew = a32_load(vote + 1);
      if (grew == seen_grew) {
        break;
      }
      seen_grew = grew;
    }
  }
  if (pass == 0) {
    a32_store(ring_held(H, rg), a32_load(ring_put(H, rg)));
  }
  dev_cut(e);
}

#endif

// Window
// ======

// Linux's window fill (the Mac's is window_msl): an Image is a quadtree over
// 2^k x 2^k (Qua splits tl, tr, bl, br; Pix is 0xRRGGBB).
#if __linux__ || BEND_RTC

INLINE u32 window_pix(DEV u64* H, Term t, u32 k, u32 x, u32 y) {
  for (u32 i = k; term_tag(t) == TAG_CTR;) {
    u32 j = 0;
    if (i > 0) {
      i -= 1;
      j = ((y >> i) & 1) * 2 + ((x >> i) & 1);
    }
    t = H[term_peek(H, t) + j];
  }
  return (u32)term_loc(t) & 0xFFFFFF;
}

#ifdef BEND_RTC
extern "C" __global__ void window_dev(DEV u64* H, Term root, u32 w, u32 h,
  u32 k, u32* out) {
  u32 x = blockIdx.x * blockDim.x + threadIdx.x;
  u32 y = blockIdx.y * blockDim.y + threadIdx.y;
  if (x < w && y < h) {
    out[y * w + x] = window_pix(H, root, k, x, y);
  }
}
#endif

#endif

#if !DEVICE

// Row
// ===

static u64 io_tick(void) {
  struct timespec ts;
  clock_gettime(CLOCK_MONOTONIC, &ts);
  return ts.tv_sec * 1000000000ull + ts.tv_nsec;
}

// A row runs what precedes its forks on one thread; with fewer rows than
// threads, a grow past 1 ms deals its forks over the rows for idle threads.
static u32 row_grow(Env e, DEV Term* stk, u32 base, u32 stride, u32 want,
  u32 rows) {
  u64* H = e.mem;
  u32 cur = 0;
  u64 end = rows < pool_size ? io_tick() + 1000000 : ~0ull;
  for (;;) {
    u32 put0[CUBE_T];
    u32 has = 0;
    for (u32 i = 0; i < CUBE_T; i += 1) {
      put0[i] = *ring_put(H, base + i * stride);
      has += put0[i] != *ring_get(H, base + i * stride);
    }
    if (root_done(H) || has >= want) {
      return cur;
    }
    bool slow = io_tick() > end;
    u32 grew = 0;
    u32 ran  = 0;
    for (u32 i = 0; i < CUBE_T && ran != 2; i += 1) {
      ran   = monk_step(e, stk, base + i * stride, put0[i], slow ? 0 : base,
        slow ? CUBE_G : stride, slow ? a32_at(H, H_CURSOR) : &cur);
      grew += ran == 1;
    }
    if (grew == 0 || slow) {
      return cur;
    }
  }
}

// Pool
// ====

static void* pool_try(void* at, u64 bytes) {
  return mmap(at, bytes, PROT_READ | PROT_WRITE,
    MAP_PRIVATE | MAP_ANON | MAP_NORESERVE, -1, 0);
}

static void* pool_mmap(u64 bytes) {
  void* p = pool_try(NULL, bytes);
  if (p == MAP_FAILED) {
    err_fail("reservation failed");
  }
  return p;
}

// A thread's allocator counts start at ALC_NONE: each thread sets its own row
// when it starts, so a run touches the rows of the threads it has.
static void alc_open(u64* alc) {
  for (u32 c = 0; c < NCLS_ALL; c += 1) {
    alc[NCLS_ALL + c] = ALC_NONE;
  }
}

// A stack starts FK_ALIGN-aligned (Lazy forks).
ONCE static Term* pool_stack(void) {
  u64   len = 1ull << 31;
  u64   alt = 4 * SIGSTKSZ;
  char* p   = pool_mmap(len + 16384 + alt + FK_ALIGN);
  p = (char*)(((uintptr_t)p + FK_ALIGN - 1) & ~(uintptr_t)(FK_ALIGN - 1));
  if (mprotect(p + len, 16384, PROT_NONE)) {
    err_fail("stack guard failed");
  }
  stack_t ss = { .ss_sp = p + len + 16384, .ss_size = alt };
  sigaltstack(&ss, NULL);
  struct sigaction sa = { .sa_handler = err_trap,
    .sa_flags = SA_ONSTACK | SA_NODEFER };
  sigaction(SIGSEGV, &sa, NULL);
  sigaction(SIGBUS, &sa, NULL);
  return (Term*)p;
}

// A wait yields up to b times (128 some 300us) before it sleeps, so a short
// turn pays no wake. A worker's b adapts: a wait that slept halves it (down
// to 4), one the yields ended doubles it (up to 128), so a program whose
// turns come between long serial parts stops yielding through them.

#define POOL_WAIT(c, cv, b) \
  { \
    u32 s = 0; \
    for (; s < (b) && (c); s += 1) { \
      sched_yield(); \
    } \
    if (c) { \
      (b) = (b) > 8 ? (b) >> 1 : 4; \
      pthread_mutex_lock(&pool_lock); \
      while (c) { \
        pthread_cond_wait(&cv, &pool_lock); \
      } \
      pthread_mutex_unlock(&pool_lock); \
    } else if (s != 0) { \
      (b) = (b) < 64 ? (b) << 1 : 128; \
    } \
  }

static u32 pool_step(u32 rows) {
  u32 per = rows * CUBE_T / (32 * pool_size);
  return CUBE_T >> (31 - clz(per < LINE ? per | 1 : LINE));
}

static u32 pool_rows(Env e, DEV Term* stk) {
  u32 n = 0;
  a32_add(&fk_busy, 1);
  for (;;) {
    u32 c    = a32_add(&pool_row, 1);
    u32 r    = c & 32767;
    u32 rows = c >> 15 & 255;
    u32 step = c >> 23 & 1 ? 1 : pool_step(rows);
    if (r >= rows * step) {
      a32_sub(&fk_busy, 1);
      bool hunt = !(c >> 23 & 1) && e.alc[FK_TOP]
        && a32_load(&fk_hunters) + a32_load(&fk_busy) < fk_cores;
      if (hunt) {
        a32_add(&fk_hunters, 1);
      }
      if (n != 0 && a32_sub_rel(&pool_done, n) == n) {
        pthread_mutex_lock(&pool_lock);
        pthread_cond_signal(&pool_join);
        pthread_mutex_unlock(&pool_lock);
        if (a32_load(&fk_sleepers) != 0) {
          fk_wake();
        }
      }
      if (hunt) {
        fk_help(e, stk, NULL);
        a32_sub_rel(&fk_hunters, 1);
      }
      return c >> 24;
    }
    a32_acq(&pool_row);
    if (c >> 23 & 1) {
      row_grow(e, stk, r * CUBE_T, 1, CUBE_T, rows);
    } else {
      u32 row = r / step * CUBE_T;
      for (u32 rg = row + r % step; rg < row + CUBE_T; rg += step) {
        u32 put0 = a32_load(ring_put(e.mem, rg));
        while (*ring_get(e.mem, rg) != put0) {
          monk_step(e, stk, rg, put0, rg, 0, NULL);
        }
      }
    }
    n += 1;
  }
}

static void* pool_work(void* arg) {
  Term* stk  = pool_stack();
  alc_open(ALC[(uintptr_t)arg]);
  fk_init(ALC[(uintptr_t)arg], (u32)(uintptr_t)arg);
  u32   seen = 0;
  u32   spin = 128;
  for (;;) {
    POOL_WAIT(a32_load(&pool_row) >> 24 == seen, pool_wake, spin)
    seen = pool_rows((Env){ CORPUS, ALC[(uintptr_t)arg] }, stk);
  }
}

OUTLINE void pool_open(void) {
  static bool up;
  if (up) {
    return;
  }
  up = true;
  fk_init(ALC[0], 0);
  for (u32 w = 1; w < pool_size; w += 1) {
    pthread_t tid;
    if (pthread_create(&tid, NULL, pool_work, (void*)(uintptr_t)w)) {
      err_fail("pthread_create");
    }
  }
}

static int cpu_read(const char* path, long* a, long* b) {
  FILE* f = fopen(path, "r");
  if (f == NULL) {
    return 0;
  }
  int n = fscanf(f, "%ld %ld", a, b);
  fclose(f);
  return n;
}

ONCE static long cpu_count(void) {
  long n = sysconf(_SC_NPROCESSORS_ONLN);
#ifdef __linux__
  cpu_set_t set;
  if (sched_getaffinity(0, sizeof set, &set) == 0) {
    n = CPU_COUNT(&set);
  }
  long q = 0;
  long p = 0;
  if (cpu_read("/sys/fs/cgroup/cpu.max", &q, &p) != 2) {
    cpu_read("/sys/fs/cgroup/cpu/cpu.cfs_quota_us", &q, &p);
    cpu_read("/sys/fs/cgroup/cpu/cpu.cfs_period_us", &p, &p);
  }
  if (q > 0 && p > 0 && (q + p - 1) / p < n) {
    n = (q + p - 1) / p;
  }
#endif
  return n;
}

OUTLINE void pool_turn(bool grow, u32 rows) {
  static u32 turn;
  u32 n = rows < CUBE_G ? rows : CUBE_G;
  turn += 1;
  a32_store(&pool_done, grow ? n : n * pool_step(n));
  pthread_mutex_lock(&pool_lock);
  a32_store_rel(&pool_row, turn << 24 | grow << 23 | n << 15);
  pthread_cond_broadcast(&pool_wake);
  pthread_mutex_unlock(&pool_lock);
  pool_rows((Env){ CORPUS, ALC[0] }, io_stk);
  u32 spin = 128;
  POOL_WAIT(a32_load_acq(&pool_done) != 0, pool_join, spin)
  while (a32_load_acq(&fk_hunters) != 0) {
    fk_relax();
  }
}

// Gpu
// ===

// gpu_make compiles the device program into <binary>.gpu: Metal's binary
// archive, or CUDA's cubin behind a hash of the text. CUDA sizes the bag by
// L2 (a group per 64 KB, 16..128) and runs one stream, which starts faster.

static const char* gpu_path(void) {
  static char path[4096];
  u32 n = sizeof path - 8;
#ifdef __APPLE__
  _NSGetExecutablePath(path, &n);
#else
  path[readlink("/proc/self/exe", path, n)] = 0;
#endif
  return strcat(path, ".gpu");
}

static void gpu_note(const char* path) {
  fprintf(stderr, "bend: compiling the GPU program (%s is missing or"
    " stale)\n", path);
}

#if !BEND_CUDA
#define gpu_map pool_mmap
#endif

#if BEND_METAL || BEND_CUDA

static void gpu_kernel(u32 pass, u32 at);

static void gpu_run(void) {
  for (u32 i = 0; i < 5; i += 1) {
    gpu_kernel((u32[]){ 0, 0, 1, 3, 2 }[i], i);
  }
}

#endif

#if BEND_METAL

static void gpu_fail(NSError* err) {
  err_fail([[err localizedDescription] UTF8String]);
}

static const char* gpu_probe(void) {
  gpu_dev = MTLCreateSystemDefaultDevice();
  return gpu_dev == nil ? "this binary found no usable Metal GPU" : NULL;
}

static MTLComputePipelineDescriptor* gpu_desc(void) {
  NSError* err = nil;
  MTLCompileOptions* opts = [MTLCompileOptions new];
  opts.mathMode = MTLMathModeSafe;
  opts.preprocessorMacros = @{ @"CUBE_LOG": @(CUBE_LOG) };
  id<MTLLibrary> lib = [gpu_dev newLibraryWithSource:@(BEND_SRC) options:opts
    error:&err];
  if (!lib) {
    gpu_fail(err);
  }
  MTLComputePipelineDescriptor* d = [MTLComputePipelineDescriptor new];
  d.computeFunction = [lib newFunctionWithName:@"bend_dev"];
  return d;
}

// A pipeline compiled into an archive alone is not kept in Metal's shader
// cache, so the pipeline is made first: a rebuild of the same program then
// reads it from the cache (0.04 s against 0.13-0.8 s), at no cost cold.
static bool gpu_make(const char* path) {
  NSError* err = nil;
  id<MTLBinaryArchive> ar = [gpu_dev
    newBinaryArchiveWithDescriptor:[MTLBinaryArchiveDescriptor new] error:&err];
  MTLComputePipelineDescriptor* d = gpu_desc();
  if (![gpu_dev newComputePipelineStateWithDescriptor:d options:0
      reflection:nil error:&err]
    || ![ar addComputePipelineFunctionsWithDescriptor:d error:&err]) {
    gpu_fail(err);
  }
  return [ar serializeToURL:[NSURL fileURLWithPath:@(path)] error:&err];
}

static id<MTLComputePipelineState> gpu_pipe(MTLComputePipelineDescriptor* d,
  id<MTLBinaryArchive> ar) {
  NSError* err = nil;
  d.binaryArchives = ar ? @[ar] : @[];
  id<MTLComputePipelineState> pso = [gpu_dev
    newComputePipelineStateWithDescriptor:d
    options:ar ? MTLPipelineOptionFailOnBinaryArchiveMiss : 0 reflection:nil
    error:&err];
  if (!pso && !ar) {
    gpu_fail(err);
  }
  return pso;
}

static u64 gpu_span(void) {
  u64 span = [gpu_dev recommendedMaxWorkingSetSize];
  u64 most = [gpu_dev maxBufferLength];
  span = span < most ? span : most;
  return span < (2ull << 30) ? span : 2ull << 30;
}

static void gpu_load(u64 bytes) {
  gpu_buf = [gpu_dev newBufferWithBytesNoCopy:CORPUS length:bytes
    options:MTLResourceStorageModeShared
      | MTLResourceHazardTrackingModeUntracked deallocator:nil];
  if (!gpu_buf) {
    u64  most = [gpu_dev maxBufferLength];
    char msg[96];
    snprintf(msg, sizeof msg, "--gpu %lluMB is over the device's %lluMB",
      (unsigned long long)(bytes >> 20), (unsigned long long)(most >> 20));
    err_fail(bytes > most ? msg : "the GPU span is more than the device has");
  }
  @autoreleasepool {
    gpu_que = [gpu_dev newCommandQueue];
    const char* path = gpu_path();
    MTLBinaryArchiveDescriptor* ad = [MTLBinaryArchiveDescriptor new];
    ad.url = [NSURL fileURLWithPath:@(path)];
    MTLComputePipelineDescriptor* d = gpu_desc();
    id<MTLBinaryArchive> ar = [gpu_dev newBinaryArchiveWithDescriptor:ad
      error:nil];
    gpu_pso = ar ? gpu_pipe(d, ar) : nil;
    if (!gpu_pso) {
      gpu_note(path);
      gpu_pso = gpu_pipe(d, nil);
    }
  }
}

static void gpu_kernel(u32 pass, u32 at) {
  [gpu_enc setBytes:&pass length:sizeof pass atIndex:1];
  [gpu_enc dispatchThreadgroupsWithIndirectBuffer:gpu_buf
    indirectBufferOffset:H_GROUPS * 8 + at * 12
    threadsPerThreadgroup:MTLSizeMake(CUBE_T, 1, 1)];
  [gpu_enc memoryBarrierWithScope:MTLBarrierScopeBuffers];
}

// GPU_DEEP rounds in flight, chained by one event, until the frontier empties.

#define GPU_DEEP 3

static id<MTLEvent> gpu_ev;
static u64          gpu_ev_at;

static void gpu_pass(u64* H) {
  id<MTLCommandBuffer> cb[GPU_DEEP] = { nil };
  gpu_ev = gpu_ev ? gpu_ev : [gpu_dev newEvent];
  for (u32 i = 0, left = GPU_DEEP; left != 0; i += 1) {
    @autoreleasepool {
      id<MTLCommandBuffer> c = cb[i % GPU_DEEP];
      [c waitUntilCompleted];
      if ([c error]) {
        gpu_fail([c error]);
      }
      left -= left < GPU_DEEP || ((volatile u64*)H)[H_FRONT] == 0;
      cb[i % GPU_DEEP] = c = left == GPU_DEEP ? [gpu_que commandBuffer] : nil;
      if (c) {
        [c encodeWaitForEvent:gpu_ev value:gpu_ev_at];
        gpu_enc = [c computeCommandEncoder];
        [gpu_enc setComputePipelineState:gpu_pso];
        [gpu_enc setBuffer:gpu_buf offset:0 atIndex:0];
        [gpu_enc setThreadgroupMemoryLength:TG_HOLD * 8 atIndex:0];
        gpu_run();
        [gpu_enc endEncoding];
        [c encodeSignalEvent:gpu_ev value:++gpu_ev_at];
        [c commit];
      }
    }
  }
}

#elif BEND_CUDA

static u64 gpu_hash(void) {
  u64 key = 14695981039346656037ull ^ CUBE_LOG;
  for (const char* p = BEND_SRC; *p != 0; p += 1) {
    key = (key ^ (u8)*p) * 1099511628211ull;
  }
  return key;
}

#define GPU_CHECK(fn, ...) do { \
  if ((result = fn(__VA_ARGS__)) != CUDA_SUCCESS) { why = #fn; goto fail; } \
} while (0)

static const char* gpu_probe(void) {
  static char error[192];
  const char* why;
  CUresult result;
  int managed = 0;
  CUcontext ctx;
  setenv("CUDA_DEVICE_MAX_CONNECTIONS", "1", 0);
  GPU_CHECK(cuInit, 0);
  GPU_CHECK(cuDeviceGet, &gpu_dev, 0);
  GPU_CHECK(cuDeviceGetAttribute, &managed,
    CU_DEVICE_ATTRIBUTE_CONCURRENT_MANAGED_ACCESS, gpu_dev);
  if (managed == 0) {
    return "CUDA device lacks concurrent managed access (WSL2 lacks it)";
  }
  int l2 = 1 << 23;
  cuDeviceGetAttribute(&l2, CU_DEVICE_ATTRIBUTE_L2_CACHE_SIZE, gpu_dev);
  int units = l2 >> 16;
  CUBE_LOG  = 31 - clz(units < 16 ? 16 : units > 128 ? 128 : units);
  GPU_CHECK(cuDevicePrimaryCtxRetain, &ctx, gpu_dev);
  result = cuCtxSetCurrent(ctx);
  if (result != CUDA_SUCCESS) {
    cuDevicePrimaryCtxRelease(gpu_dev);
    why = "cuCtxSetCurrent";
    goto fail;
  }
  return NULL;
fail:;
  const char* name = NULL;
  if (cuGetErrorName(result, &name) != CUDA_SUCCESS || name == NULL) {
    name = "unknown CUDA error";
  }
  snprintf(error, sizeof error, "%s failed: %s", why, name);
  return error;
}

#undef GPU_CHECK

static u64* gpu_map(u64 bytes) {
  CUdeviceptr p = 0;
  if (cuMemAllocManaged(&p, bytes, CU_MEM_ATTACH_GLOBAL) != CUDA_SUCCESS) {
    err_fail("corpus reservation failed");
  }
#if CUDA_VERSION >= 13000
  cuMemAdvise(p, bytes, CU_MEM_ADVISE_SET_PREFERRED_LOCATION,
    (CUmemLocation){ CU_MEM_LOCATION_TYPE_DEVICE, gpu_dev });
#else
  cuMemAdvise(p, bytes, CU_MEM_ADVISE_SET_PREFERRED_LOCATION, gpu_dev);
#endif
  cuMemsetD8(p, 0, STAK_OFF * 8);
  cuCtxSynchronize();
  return (u64*)(uintptr_t)p;
}

static bool gpu_make(const char* path) {
  int cc[2] = {0, 0};
  cuDeviceGetAttribute(cc,
    CU_DEVICE_ATTRIBUTE_COMPUTE_CAPABILITY_MAJOR, gpu_dev);
  cuDeviceGetAttribute(cc + 1,
    CU_DEVICE_ATTRIBUTE_COMPUTE_CAPABILITY_MINOR, gpu_dev);
  char arch[40];
  char bag[24];
  snprintf(arch, sizeof arch, "--gpu-architecture=sm_%d%d", cc[0], cc[1]);
  snprintf(bag, sizeof bag, "-DCUBE_LOG=%u", CUBE_LOG);
  const char* opts[] = { arch, bag, "--fmad=false", "-default-device" };
  nvrtcProgram prog;
  if (nvrtcCreateProgram(&prog, BEND_SRC, "bend.cu", 0, NULL, NULL)
    != NVRTC_SUCCESS) {
    err_fail("cannot compile the CUDA library");
  }
  if (nvrtcCompileProgram(prog, 4, opts) != NVRTC_SUCCESS) {
    size_t n = 0;
    nvrtcGetProgramLogSize(prog, &n);
    char* log = calloc(n + 1, 1);
    if (log != NULL && nvrtcGetProgramLog(prog, log) == NVRTC_SUCCESS) {
      fprintf(stderr, "%s\n", log);
    }
    err_fail("cannot compile the CUDA library");
  }
  size_t len = 0;
  nvrtcGetCUBINSize(prog, &len);
  char* bin = malloc(len);
  if (bin == NULL || nvrtcGetCUBIN(prog, bin) != NVRTC_SUCCESS) {
    err_fail("cannot load the CUDA library");
  }
  nvrtcDestroyProgram(&prog);
  u64   key = gpu_hash();
  FILE* out = fopen(path, "wb");
  bool  ok  = out != NULL && fwrite(&key, 8, 1, out) == 1
    && fwrite(bin, 1, len, out) == len && fclose(out) == 0;
  if (cuModuleLoadData(&gpu_lib, bin) != CUDA_SUCCESS) {
    err_fail("cannot load the CUDA library");
  }
  free(bin);
  return ok;
}

static u64 gpu_span(void) {
  size_t span = 0;
  cuDeviceTotalMem(&span, gpu_dev);
  return span;
}

static void gpu_load(u64 bytes) {
  const char* path = gpu_path();
  int         fd   = open(path, O_RDONLY);
  struct stat st   = { 0 };
  u64         key  = 0;
  char*       bin  = fd < 0 || fstat(fd, &st) != 0 || st.st_size <= 8 ? NULL
    : mmap(NULL, st.st_size, PROT_READ, MAP_PRIVATE, fd, 0);
  if (bin != NULL && bin != MAP_FAILED) {
    memcpy(&key, bin, 8);
  }
  if (key != gpu_hash()
    || cuModuleLoadData(&gpu_lib, bin + 8) != CUDA_SUCCESS) {
    gpu_note(path);
    gpu_make(path);
  }
  if (cuModuleGetFunction(&gpu_pso, gpu_lib, "bend_dev") != CUDA_SUCCESS
    || cuModuleGetGlobal(&gpu_front, NULL, gpu_lib, "dev_front")
    != CUDA_SUCCESS) {
    err_fail("cannot load the GPU program");
  }
}

static void gpu_kernel(u32 pass, u32 at) {
  void* args[] = { &CORPUS, &pass, &at };
  if (cuLaunchKernel(gpu_pso, TURN_ROWS(at), 1, 1, CUBE_T, 1, 1, 0, NULL,
    args, NULL) != CUDA_SUCCESS) {
    err_fail("device launch failed");
  }
}

// A pass with no frontier returns at once.
static void gpu_pass(u64* H) {
  if (cuMemcpyHtoD(gpu_front, &H[H_FRONT], 8) != CUDA_SUCCESS) {
    err_fail("device fault");
  }
  for (u32 n = 1; H[H_FRONT] != 0; n = n < 32 ? 2 * n : 64) {
    for (u32 i = 0; i < n; i += 1) {
      gpu_run();
    }
    if (cuCtxSynchronize() != CUDA_SUCCESS) {
      err_fail("device fault");
    }
  }
}

#else

#define gpu_probe() "this binary has no CUDA or Metal GPU support"
#define gpu_make(p) true
#define gpu_span()  0
#define gpu_load(b)
#define gpu_pass(H)

#endif

// Cube
// ====

// The host's column grows only to a LINE of tasks a thread, as every task a
// grow starts is live at once; pool_step splits the few rows instead. A turn
// visits only the rows below its bound, which hold every task: a drain deals
// task g to ring_flip(g), at row g at most, and a grow's cur tasks land in
// rows 0 to cur - 1. A slow grow deals task g to row g % CUBE_T.

static void ring_rewind(u64* H, u32 rows) {
  Term keep[RING_LEN];
  for (u32 r = 0; r < (rows < CUBE_G ? rows : CUBE_G) * CUBE_T; r += 1) {
    u32 g = *ring_get(H, r);
    u32 n = *ring_put(H, r) - g;
    if (g == 0) {
      continue;
    }
    for (u32 i = 0; i < n; i += 1) {
      keep[i] = *ring_slot(H, r, g + i) & ~RFC_BIT;
    }
    for (u32 i = n; i < g + n && i < RING_LEN; i += 1) {
      ((u32*)ring_slot(H, r, i))[1] = 0;
    }
    *ring_get(H, r) = *ring_put(H, r) = 0;
    for (u32 i = 0; i < n; i += 1) {
      ring_push(H, r, keep[i]);
    }
  }
}

static void cube_run(u64* H, bool gpu) {
  u32 f = turn_take(H);
  if (gpu) {
    turn_set(H, f);
  }
  while (!root_done(H)) {
    if (f == 0) {
      err_fail("frontier drained without a result");
    }
    if (gpu) {
      gpu_pass(H);
      f = (u32)H[H_FRONT];
    } else {
      u32 rows = f;
      u32 want = (pool_size - 1) / (CUBE_T / LINE) + 1;
      a32_store(&fk_defers, 0);
      fk_cap = f < pool_size ? FK_DEFER * pool_size : 0;
      if (f < want) {
        u32 cur = row_grow((Env){ H, ALC[0] }, io_stk, 0, CUBE_G, want, f);
        rows = cur > f ? cur : f;
      }
      for (u32 g = f; g != 0 && f < CUBE;
        g = turn_take(H)) {
        rows = g > rows ? g : rows;
        pool_turn(true, rows);
      }
      pool_turn(false, rows);
      f = turn_take(H);
      ring_rewind(H, f > rows ? f : rows);
    }
    u32 ec = a32_load(a32_at(H, H_ERROR_CODE));
    if (ec != 0) {
      err_post(H, ec);
    }
  }
  a32_store(a32_at(H, H_CURSOR), 0);
}

// Corpus
// ======

// The cores map 8 GiB at a high base and double it in place; the banks move
// up past the pages. The GPU maps its whole span once.

static u64 corpus_size;

static bool corpus_at(void* at, u64 size) {
  void* p = pool_try(at, size);
  if (p != MAP_FAILED && p != at) {
    munmap(p, size);
  }
  return p == at;
}

ONCE static void* corpus_map(u64 size) {
  for (u64 hint = 1ull << 45; hint > size; hint /= 2) {
    if (corpus_at((void*)hint, size)) {
      return (void*)hint;
    }
  }
  return pool_mmap(size);
}

ONCE static void corpus_lay(u64* H, u64 size) {
  u64 span = size / 8;
  u64 cap  = span > HEAP_OFF ? (span - HEAP_OFF) / (PAGE_LEN + (io_gpu ? 12 : 10)) : 0;
  if (cap <= CUBE) {
    err_fail("the GPU span is under the rings, stacks and a page per lane");
  }
  cap = cap < ~0u ? cap : ~0u - 1;
  u64 at = HEAP_OFF + (cap << PAGE_BITS);
  for (u32 c = 0; c < NCLS_ALL; c += 1) {
    Bank* b = bank_at(H, c);
    memcpy(H + at, H + b->off, b->wr * sizeof(u64));
    b->off  = at;
    at     += 2 * (cap >> ((c < NCLS ? NCLS : c) - PAGE_BITS));
  }
  // a GPU's heap is laid once, and its midpoint bits follow the banks
  if (io_gpu) {
    H[H_VIEW] = 2 * at;
    VIEW_BITS = (u32*)(H + at);
  }
  corpus_size = size;
  a32_store_rel(a32_at(H, H_CAP), (u32)cap);
}

static bool corpus_grow(u64* H, u64 need) {
  bool ok = true;
  LOCK(bank_lock);
  while (ok && need > a32_load(a32_at(H, H_CAP))) {
    u64 more = corpus_size;
    ok = !io_gpu && more < 1ull << 43 && corpus_at((char*)H + more, more);
    if (ok) {
      corpus_lay(H, more * 2);
    }
  }
  UNLOCK(bank_lock);
  return ok;
}

static u32* view_map(void) {
  u32* p = mmap(NULL, 1ull << 37, PROT_READ | PROT_WRITE,
    MAP_PRIVATE | MAP_ANON | MAP_NORESERVE, -1, 0);
  u32* z = NULL;
  if (p == MAP_FAILED) {
    err_fail("the view bits' reservation failed");
  }
  if (!__atomic_compare_exchange_n(&VIEW_BITS, &z, p, false, __ATOMIC_ACQ_REL,
    __ATOMIC_ACQUIRE)) {
    munmap(p, 1ull << 37);
    return z;
  }
  return p;
}

ONCE static u64* corpus_setup(bool gpu, long threads, u64 bytes) {
  io_gpu     = gpu;
  KEEP_WORDS = gpu ? CHUNK : CAP_WORDS;
  alc_open(ALC[0]);
  u64 size   = (!gpu ? 1ull << 33 : bytes != 0 ? bytes : gpu_span())
    & ~16383ull;
  CORPUS     = gpu ? gpu_map(size) : corpus_map(size);
  u64* H     = CORPUS;
  corpus_lay(H, size);
  memcpy(H + STAT_OFF, STAT_IMG, STAT_LEN * sizeof(u64));
  memcpy(H + PK_OFF, PK_IMG, PK_LEN * sizeof(u64));
  H[0] = TERM_HOLE;
  a32_store(a32_at(H, H_BUMP), 1);
  if (gpu) {
    gpu_load(size);
  }
  pool_size = threads < 1 ? 1 : threads < CUBE_T ? threads : CUBE_T;
  return H;
}

OUTLINE Term corpus_eval(u64* H, Term t) {
  Env  e = { H, ALC[0] };
  Term rv[WL_RESW];
  while ((t = work_loop(e, io_stk, t, !BANGS && pool_size == 1)) != 0) {
    if (!FORKS) {
      break;
    }
    u64 tl = task_tail(t);
    if ((u32)H[tl + 1] != 0) {
      task_deal(H, t, 0, 0, NULL);
      pool_open();
      cube_run(H, false);
      break;
    }
    if (io_gpu && FID_T[term_aux(t)].bangs) {
      Term cont = H[tl];
      u32  idx  = (u32)(H[tl + 1] >> 32) & 0xFFFF;
      H[tl]     = TERM_HOLE;
      a32_store(a32_at(H, H_CURSOR), 1);
      ring_push(H, 0, t);
      cube_run(H, true);
      t = task_deliver(H, cont, idx, rv, root_take(H, rv));
      if (t == 0) {
        break;
      }
    }
  }
  if (!root_done(H)) {
    err_fail("a delivery lost");
  }
  root_take(H, rv);
  return rv[0];
}

// Io
// ==

// Text uses WHATWG UTF-8. io_sys_addr rejects octal-looking leading zeros.
// macOS poll misses FIFO EOF: io_wait selects, sized to the highest fd.

#include <arpa/inet.h>
#include <errno.h>
#include <netinet/in.h>
#include <sys/socket.h>

#define IO_PARK TERM_HOLE

#define io_hand(v)   term_make(TAG_PAK, (u64)(v) >> 40, (u64)(v) & LOC_MASK)
#define io_hand_v(t) (((u64)term_aux(t) << 40) | term_loc(t))

typedef struct IoWork IoWork;
typedef void (*IoCall)(IoWork* w);
typedef Term (*IoPack)(Env e, IoWork* w);

struct IoWork {
  intptr_t hand;
  intptr_t made;
  u32      word;
  u64      size;
  char*    data;
  char*    text;
  u32      code;
  IoCall   call;
  IoPack   pack;
  Term     cont;
  Term     item;
  u64      time;
  short    evts;
  IoWork*  next;
  IoWork*  prev;
};

typedef Term (*Effect)(Env e, Term* f, IoWork* w);

Effect io_eff_rows[sizeof CID_T / sizeof *CID_T];
static u32    io_live;

OUTLINE void* io_mem(void* mem) {
  if (mem == NULL) {
    err_fail("host allocation failed");
  }
  return mem;
}

static int io_sys_addr(const char* host, u32 port, struct sockaddr_in* at) {
  *at = (struct sockaddr_in){ .sin_family = AF_INET,
    .sin_port = htons((uint16_t)port) };
  for (const char* p = host; *p != 0; p += 1) {
    if ((p == host || p[-1] == '.') && *p == '0'
      && p[1] >= '0' && p[1] <= '9') {
      return -1;
    }
  }
  return port > 65535 || inet_pton(AF_INET, host, &at->sin_addr) != 1
    ? -1 : 0;
}

static int    io_argc;
static char** io_argv;

static void io_eff(u32 cid, Effect run) {
  if (io_eff_rows[cid] != NULL) {
    err_fail("two effects register one request");
  }
  io_eff_rows[cid] = run;
}

static u64 io_sys_end(IoWork* w, ssize_t n) {
  w->code = n < 0 ? (u32)errno : 0;
  return n < 0 ? 0 : (u64)n;
}

static IoWork* io_runs;
static IoWork* io_park;
static IoWork* io_jobs;

static void io_push(IoWork** q, IoWork* a) {
  IoWork* l = *q != NULL ? *q : a;
  a->next = l->next;
  l->next = a;
  *q      = a;
}

static IoWork* io_pop(IoWork** q) {
  IoWork* a  = (*q)->next;
  (*q)->next = a->next;
  *q         = a != *q ? *q : NULL;
  return a;
}

ONCE static void io_spawn(Term m) {
  IoWork* a = io_mem(calloc(1, sizeof(IoWork)));
  a->cont  = m;
  a->item  = term_clo(FID(IO~emit), 0);
  io_push(&io_runs, a);
  io_live += 1;
}

// io_park stays in deadline order (time 0, none, sorts last; ties keep
// their park order).
static void io_park_add(IoWork* w) {
  IoWork* p = io_park;
  if (p == NULL || p->time - 1 <= w->time - 1) {
    io_push(&io_park, w);
  } else {
    while (p->next->time - 1 <= w->time - 1) {
      p = p->next;
    }
    io_push(&p, w);
  }
  w->prev       = w->next->prev;
  w->next->prev = w;
}

static void io_park_cut(IoWork* w) {
  w->prev->next = w->next;
  w->next->prev = w->prev;
  io_park = w->next == w ? NULL : io_park == w ? w->prev : io_park;
}

#define io_parked(a) for (IoWork* a = io_park; a != NULL; \
  a = a->next != io_park ? a->next : NULL)

static Term io_wait_on(IoWork* w, int fd, short evts, u64 time, IoPack more) {
  w->word = (u32)fd;
  w->pack = more;
  w->time = time;
  w->evts = evts;
  io_park_add(w);
  return IO_PARK;
}

static void io_lost(void) {
  if (errno == EPIPE) {
    signal(SIGPIPE, SIG_DFL);
    raise(SIGPIPE);
  }
  err_fail("a short write on a standard stream");
}

OUTLINE void io_out(FILE* h, const char* data, u64 len) {
  if (fwrite(data, 1, len, h) != len) {
    io_lost();
  }
}

OUTLINE void io_sync(void) {
  if (fflush(stdout) != 0) {
    io_lost();
  }
}

static u64 io_utf8(char* buf, u64 c) {
  c = c > 0x10FFFF || (c >= 0xD800 && c <= 0xDFFF) ? 0xFFFD : c;
  u64 k = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  for (u64 i = k; i > 1; i -= 1) {
    buf[i - 1] = (char)(0x80 | (c & 0x3F));
    c >>= 6;
  }
  buf[0] = (char)(k == 1 ? c : (0xF00 >> k) | c);
  return k;
}

// A String as UTF-8 or a List as bytes, NULL past 255. Borrows shared cells.
FAR char* io_cbuf(Env e, Term s, u64* len, u64 cons) {
  u64   cap = 64, n = 0, bad = 0;
  char* buf = io_mem(malloc(cap));
  Term  root = 0, fb[2];
  for (;; root = s) {
    while (term_aux(s) == cons && (root || term_triv(s) || !term_rfc(s)
      || (a32_load(a32_at(e.mem, term_loc(s))) & RFC_CNT) == 1)) {
      if (root) {
        pk_view_any(e, s, fb);
      } else {
        spare_free(e, cls_fit(2), pk_take_any(e, s, fb));
      }
      if (n + 5 > cap) {
        cap *= 2;
        buf = io_mem(realloc(buf, cap));
      }
      if (cons == CID(SCon)) {
        n += io_utf8(buf + n, fb[0]);
      } else {
        bad |= fb[0] > 255;
        buf[n++] = (char)fb[0];
      }
      s = fb[1];
    }
    if (root || term_aux(s) != cons) {
      break;
    }
  }
  term_sink(e, root);
  buf[n] = 0;
  *len = n;
  if (bad) {
    free(buf);
    return NULL;
  }
  return buf;
}
#define io_cstr(e, s, len) io_cbuf(e, s, len, CID(SCon))

OUTLINE void io_errs(Env e, Term s) {
  u64   n;
  char* text = io_cstr(e, s, &n);
  io_sync();
  text[n] = '\n';
  io_out(stderr, text, n + 1);
  free(text);
}

#define io_nul(s, n) (strlen(s) != (n))

// foreign effects (bend2-libs/posix-at) still build with io_seal: a value is
// sealed at its first share, so a word built here is kept as it is
#define io_seal(e, t, cid) (t)

static Term io_node(Env e, u64 cid, Term a, Term b) {
  u64 l = heap_alloc(e, 1);
  e.mem[l]     = a;
  e.mem[l + 1] = b;
  return term_ctr(cid, l);
}

// the next char of a text's bytes, from *i on: a broken one reads as U+FFFD
static u32 io_char(const char* p, u64 n, u64* i) {
  u32 b = (uint8_t)p[*i];
  *i += 1;
  if (b < 0x80) {
    return b;
  }
  if (b < 0xC2 || b > 0xF4) {
    return 0xFFFD;
  }
  u32 need = b < 0xE0 ? 1 : b < 0xF0 ? 2 : 3;
  u32 lo   = b == 0xE0 ? 0xA0 : b == 0xF0 ? 0x90 : 0x80;
  u32 hi   = b == 0xED ? 0x9F : b == 0xF4 ? 0x8F : 0xBF;
  u32 c    = b & (0x3F >> need);
  for (; need > 0; need -= 1) {
    b = *i < n ? (uint8_t)p[*i] : 0x100;
    if (b < lo || b > hi) {
      return 0xFFFD;
    }
    c   = (c << 6) | (b & 0x3F);
    lo  = 0x80;
    hi  = 0xBF;
    *i += 1;
  }
  return c;
}

// a text as a String, in one block
static Term io_str(Env e, const char* p, u64 n) {
  u64 m = 0;
  for (u64 i = 0; i < n;) {
    m += utf8_size(io_char(p, n, &i));
  }
  u32 cls = 2;
  while (pk_cap(cls, PK_UTF8) < m) {
    cls += 1;
  }
  u64 b = m ? heap_alloc(e, cls) : 0, cur = pk_cap(cls, PK_UTF8) - m;
  if (m == 0 || err_peek(e.mem)) {
    return term_pak(CID(SNil), 0);
  }
  pk_init(e.mem, b, cls, cur, PK_UTF8);
  u64 a = pk_base(b, PK_UTF8) + cur;
  for (u64 i = 0; i < n;) {
    u32 c = io_char(p, n, &i), k = utf8_size(c);
    utf8_enc(e.mem, a, c, k);
    a += k;
  }
  return term_make(TAG_PKO, CID(SCon), b);
}

#ifdef CID(Con)

static Term io_list(Env e, const char* p, u64 n) {
  Term xs = term_pak(CID(Nil), 0);
  for (u64 i = n; i > 0; i -= 1) {
    xs = io_node(e, CID(Con), (uint8_t)p[i - 1], xs);
  }
  return xs;
}

#endif

#define io_tup(e, a, b) io_node(e, CID(Tuple), a, b)
#define io_done(e, v)   io_box(e, CID(Done), v)
#define io_res(e, w, v) ((w)->code ? io_fail(e, (w)->code, NULL) \
  : io_done(e, v))
#define io_until(ms)    (io_tick() + (u64)(ms) * 1000000ull)
#define io_again(w) ((w)->code == EAGAIN \
  && ((w)->time == 0 || io_tick() < (w)->time))
#define io_poll_end(e, w, rest, r) ((w)->code == EAGAIN \
  ? io_box(e, CID(Wait), rest) : (w)->time ? io_box(e, CID(Ready), r) : (r))

static Term io_box(Env e, u64 cid, Term v) {
  u64 l = heap_alloc(e, 0);
  e.mem[l] = v;
  return term_ctr(cid, l);
}

static Term io_err(Env e, u32 code, const char* text) {
  const char* s = text != NULL ? text : strerror((int)code);
  return io_tup(e, code, io_str(e, s, strlen(s)));
}

#define io_fail(e, code, text) io_box(e, CID(Fail), io_err(e, code, text))

static pthread_mutex_t io_gate = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t  io_bell = PTHREAD_COND_INITIALIZER;
static u32             io_busy;
static u32             io_size;
static int             io_wake_fd[2];

static void io_take(Env e) {
  IoWork* acts[64];
  ssize_t n;
  while ((n = read(io_wake_fd[0], acts, sizeof acts)) > 0) {
    for (u32 i = 0; i < (u32)n / sizeof(IoWork*); i += 1) {
      IoWork* a = acts[i];
      a->item   = a->pack(e, a);
      io_push(&io_runs, a);
      io_busy -= 1;
    }
  }
}

static void* io_help(void* arg) {
  for (;;) {
    pthread_mutex_lock(&io_gate);
    while (io_jobs == NULL) {
      pthread_cond_wait(&io_bell, &io_gate);
    }
    IoWork* a = io_pop(&io_jobs);
    pthread_mutex_unlock(&io_gate);
    a->call(a);
    while (write(io_wake_fd[1], &a, sizeof a) != sizeof a) {
    }
  }
}

static Term io_work(IoWork* w, IoCall call, IoPack pack) {
  w->call  = call;
  w->pack  = pack;
  io_busy += 1;
  if (io_busy > io_size && io_size < IO_HELP) {
    if (io_size == 0 && (pipe(io_wake_fd)
      || fcntl(io_wake_fd[0], F_SETFL, O_NONBLOCK))) {
      err_fail("the event loop failed to open");
    }
    pthread_t tid;
    if (pthread_create(&tid, NULL, io_help, NULL)) {
      err_fail("pthread_create");
    }
    pthread_detach(tid);
    io_size += 1;
  }
  pthread_mutex_lock(&io_gate);
  io_push(&io_jobs, w);
  pthread_cond_signal(&io_bell);
  pthread_mutex_unlock(&io_gate);
  return IO_PARK;
}

static bool io_bit(u8* set, int fd, bool put) {
  u8* at = set + fd / 8;
  *at |= put << fd % 8;
  return *at >> fd % 8 & 1;
}

ONCE static void io_wait(Env e, bool block) {
  int top  = io_size != 0 ? io_wake_fd[0] : 0;
  u64 soon = io_park != NULL ? io_park->next->time : 0;
  io_parked(a) {
    if (a->evts != 0 && (int)a->word > top) {
      top = (int)a->word;
    }
  }
  u64 len = (u64)top / 64 * 8 + 8;
  u8* set = io_mem(calloc(2, len));
  io_bit(set, io_wake_fd[0], io_size != 0);
  io_parked(a) {
    if (a->evts != 0) {
      io_bit(set + (a->evts == POLLOUT) * len, (int)a->word, true);
    }
  }
  u64 tick = io_tick();
  u64 ms = soon > tick && block ? (soon - tick) / 1000000 + 1 : 0;
  struct timeval tv = { ms / 1000, ms % 1000 * 1000 };
  io_sync();
  if (select(top + 1, (fd_set*)set, (fd_set*)(set + len), NULL,
    soon == 0 && block ? NULL : &tv) < 0) {
    if (errno != EINTR) {
      err_fail("the poller failed");
    }
    memset(set, 0, 2 * len);
  }
  if (io_size != 0 && io_bit(set, io_wake_fd[0], false)) {
    io_take(e);
  }
  u64     now  = io_tick();
  IoWork* todo = io_park;
  io_park = NULL;
  while (todo != NULL) {
    IoWork* a   = io_pop(&todo);
    bool    due = (a->evts != 0
        && io_bit(set + (a->evts == POLLOUT) * len, (int)a->word, false))
      || (a->time != 0 && a->time <= now);
    if (!due) {
      io_park_add(a);
      continue;
    }
    Term x = a->pack(e, a);
    if (x != IO_PARK) {
      a->item = x;
      io_push(&io_runs, a);
    }
  }
  free(set);
}

static int f32_text(char* buf, f32 v) {
  int n = 0;
  int p = 0;
  if (v != v) {
    return sprintf(buf, "nan");
  }
  for (; p < 9; p += 1) {
    n = snprintf(buf, 40, "%.*e", p, (double)v);
    if (strtof(buf, NULL) == v) {
      break;
    }
  }
  char* ep = strchr(buf, 'e');
  if (ep == NULL) {
    return n;
  }
  int ex = atoi(ep + 1);
  if (ex >= 21 || ex <= -7) {
    return (int)(ep - buf) + sprintf(ep, "e%+d", ex);
  }
  // The fixed form rounds where the scientific one does, at 10^(ex - p): %f
  // does so past the point, and a whole number pads the digits with zeros.
  if (ex <= p) {
    return snprintf(buf, 40, "%.*f", p - ex, (double)v);
  }
  int s = *buf == '-';
  memmove(buf + s + 1, buf + s + 2, p);
  memset(buf + s + 1 + p, '0', ex - p);
  buf[s + 1 + ex] = 0;
  return s + 1 + ex;
}

static Term f32_show(Env e, Term x) {
  char buf[40];
  return io_str(e, buf, f32_text(buf, f32_unbox(x)));
}

static Term f32_read(Env e, Term s) {
  u64 n;
  char* text = io_cstr(e, s, &n);
  char* end;
  f32 v = strtof(text, &end);
  Term out = n > 0 && (u64)(end - text) == n && strpbrk(text, "xX(") == NULL
    ? io_box(e, CID(Some), f32_rewrap(v)) : term_pak(CID(None), 0);
  free(text);
  return out;
}

// Run
// ===

static void io_step(Env e, IoWork* a) {
  for (u32 step = 0; step < 64; step += 1) {
    u64  ap  = task_node(e, FID(Clo~apply), TERM_HOLE, 0, 0);
    e.mem[ap]     = a->cont;
    e.mem[ap + 1] = a->item;
    Term req = corpus_eval(e.mem, term_tsk(FID(Clo~apply), ap));
    u32  c   = term_aux(req);
    if (c == CID(Emit)) {
      term_drop(e, req);
      free(a);
      io_live -= 1;
      return;
    }
    Term fs[256];
    u32  n = cid_arity(c);
    if (term_tag(req) == TAG_PAK) fs[0] = term_loc(req);
    else spare_free(e, cls_fit(n), ctr_take(e, req, n, fs));
    if (c == CID(Halt) || c == CID(Exit)) {
      if (c == CID(Halt)) io_errs(e, fs[1]);
      if ((u32)fs[0] > 255) err_fail("exit code must be in 0..255");
      io_sync();
      exit((int)(u32)fs[0]);
    }
    if (io_eff_rows[c] == NULL) {
      err_fail("an alien request");
    }
    a->cont = fs[n - 1];
    Term x  = io_eff_rows[c](e, fs, a);
    if (x == IO_PARK) {
      return;
    }
    a->item = x;
  }
  io_push(&io_runs, a);
}

OUTLINE void io_loop(u64* H) {
  Env e = { H, ALC[0] };
  io_stk = pool_stack();
  signal(SIGPIPE, SIG_IGN);
  Term m = corpus_eval(H, term_tsk(MAIN_FID, task_node(e, MAIN_FID,
    TERM_HOLE, 0, 0)));
  io_spawn(m);
  u64 look = 0;
  for (u32 n = 0;; n += 1) {
    if (io_runs == NULL) {
      if (io_live == 0) {
        return;
      }
      if (io_park == NULL && io_busy == 0) {
        io_sync();
        err_fail("deadlock: every computation waits on a channel");
      }
      io_wait(e, true);
      continue;
    }
    if ((n & 63) == 0) {
      if (io_busy != 0) {
        io_take(e);
      }
      if (io_park != NULL) {
        u64 now = io_tick();
        if (now >= look || io_park->next->time - 1 < now) {
          look = now + 10000000;
          io_wait(e, false);
        }
      }
    }
    io_step(e, io_pop(&io_runs));
  }
}

// Requests
// ========

${reqs}

// Main
// ====

ONCE int main(int argc, char** argv) {
  long   thr = cpu_count();
  int    gpu = -1;
  u64    mem = 0;
  char*  env = strdup(getenv("BENDRTS") != NULL ? getenv("BENDRTS") : "");
  char** rts = malloc((argc + strlen(env) + 1) * sizeof(char*));
  int    nr  = 0;
  bool   in  = false;
  for (char* w = strtok(env, " \t\n"); w != NULL; w = strtok(NULL, " \t\n")) {
    rts[nr++] = w;
  }
  rts[nr++] = NULL;
  io_argv = argv;
  io_argc = argc > 0;
  for (int i = 1; i < argc; i += 1) {
    char* a = argv[i];
    if (!strcmp(a, "--RTS")) {
      for (i += 1; i < argc; i += 1) {
        io_argv[io_argc++] = argv[i];
      }
    } else if (!strcmp(a, "+RTS") || !strcmp(a, "-RTS")) {
      in        = a[0] == '+';
      rts[nr++] = NULL;
    } else if (in) {
      rts[nr++] = a;
    } else {
      io_argv[io_argc++] = a;
    }
  }
  for (int i = 0; i < nr; i += 1) {
    const char* a = rts[i];
    const char* v = i + 1 < nr && rts[i + 1] != NULL ? rts[i + 1] : "";
    char*       end;
    if (a == NULL) {
      continue;
    } else if (!strcmp(a, "--help")) {
      printf(CLI_HELP, argv[0]);
      return 0;
    } else if (!strcmp(a, "--gpu-build")) {
      if (gpu_probe() == NULL && !gpu_make(gpu_path())) {
        fprintf(stderr, "bend: cannot write %s\n", gpu_path());
        return 1;
      }
      return 0;
    } else if (!strcmp(a, "--threads")) {
      thr = strtol(v, NULL, 10);
      if (thr < 1 || v[strspn(v, "0123456789")] != 0) {
        err_fail("expected a thread count of 1 or more after --threads");
      }
      i += 1;
    } else if (!strcmp(a, "--gpu")) {
      double n = strtod(v, &end);
      n  *= !strcmp(end, "GB") ? 1 << 30 : !strcmp(end, "MB") ? 1 << 20 : 0;
      mem = n >= 16384 && n < 0x1p64 && end == v + strspn(v, "0123456789.")
        ? n : 0;
      gpu = strcmp(v, "off") != 0;
      if (gpu && strcmp(v, "on") && !mem) {
        err_fail("expected on, off or a size like 4GB after --gpu");
      }
      i += 1;
    } else {
      fprintf(stderr, "bend: unknown runtime option %s\n", a);
      return 1;
    }
  }
  const char* why = gpu != 0 && BANGS != 0 ? gpu_probe() : "";
  if (gpu == 1 && BANGS != 0 && why != NULL) {
    err_fail(why);
  }
  io_loop(corpus_setup(why == NULL, thr, mem));
  io_sync();
  return 0;
}

#endif
`.slice(1);

// RuntimeJs
// =========

const RUNTIME = String.raw`
function word_to_u32(w) {
  let x = 0;
  for (let i = 0; w.$ === "WCon"; i++) {
    x |= Number(w.head) << i;
    w = w.tail;
  }
  return x >>> 0;
}

function u32_to_word(x) {
  let w = {$: "WNil"};
  for (let i = 31; i >= 0; i--) {
    w = {$: "WCon", head: ((x >>> i) & 1) === 1, tail: w};
  }
  return w;
}

function cmp_new(a, b) {
  return {$: a < b ? "LT" : a === b ? "EQ" : "GT"};
}

function tup_new(a, b) {
  return {$: "Tuple", fst: a, snd: b};
}

function nat_divmod(a, b) {
  return tup_new(b && Math.trunc(a / b), b ? a % b : a);
}

function nat_chk(n) {
  if (n > 281474976710655) {
    throw "bend: ${ERRS[5]}";
  }
  return n;
}

function nat_in(n) {
  if (!Number.isInteger(n) || n < 0 || n > 2 ** 53) {
    throw "bend: ${ERRS[10]}";
  }
  return n;
}

function f32_show(x) {
  let s = "nan";
  for (let p = 1; x === x && p <= 9 && f32_round(s) !== x; p += 1) {
    s = String(Number(x.toExponential(p - 1)));
  }
  return (Object.is(x, -0) ? "-0" : s).replace("Infinity", "inf");
}

function f32_bits(x) {
  return new Uint32Array(new Float32Array([x]).buffer)[0];
}

function f32_from_bits(u) {
  return new Float32Array(new Uint32Array([u]).buffer)[0];
}

function f32_read(s) {
  const re = /^[\t\n\v\f\r ]*[+-]?((\d+(?:\.\d*)?|\.\d+)(e[+-]?\d+)?|inf(inity)?|nan)$/i;
  return re.test(s) ? {$: "Some", value: f32_round(
    s.replace(/inf\w*/i, "Infinity"))} : {$: "None"};
}

const f32_round = ${Bend.f32_round};

const char_new = ${char_new};

function char_len(s, at = 0) {
  const c = s.codePointAt(at);
  return c === 0xDC00 ? 4 : c > 0xFFFF ? 2 : 1;
}

function char_code(s) {
  return s.length < 4 ? s.codePointAt(0)
    : (s.charCodeAt(1) << 22 | s.charCodeAt(2) << 11 | s.charCodeAt(3)) >>> 0;
}

function string_contains(s, p) {
  // A match starts at a Char, not inside a packed U32 code.
  for (let at = 0; at <= s.length; at += char_len(s, at)) {
    if (s.startsWith(p, at)) {
      return true;
    }
  }
  return false;
}

function str_out(s) {
  return s.replace(/\uDC00[^]{3}/gu, "\uFFFD");
}

function str_in(s) {
  return s.replace(/\p{Cs}/gu, "\uFFFD");
}

// Array
// =====

function array_new(d, v, lgs) {
  if (d > 31 - lgs) {
    throw "bend: ${ERRS[8]}";
  }
  return Array(2 ** d).fill(v);
}

function array_node(a, b) {
  if (a.length !== b.length) {
    throw "bend: ${ERRS[2]}";
  }
  return a.concat(b);
}

function array_swap(a, i, v) {
  const old = a[i &= a.length - 1];
  a[i] = v;
  return tup_new(a, old);
}

// Run
// ===

function run_tail(f, x) {
  return {$: "$JMP", f: f.j?.f === f ? f.j : f, x};
}

function run_clo(j) {
  const f = (x) => run_loop(j(x));
  f.j = j;
  j.f = f;
  return f;
}

function run_loop(r) {
  while (r !== null && typeof r === "object" && r.$ === "$JMP") {
    r = r.f(r.x);
  }
  return r;
}

function run_lib(f, n) {
  return (...a) => a.length < n ? run_lib((...b) => f(...a, ...b), n - a.length)
    : run_loop(f(...a));
}

// Effect
// ======

const $0eff = Object.create(null);
const io_file_append = new Set();

function io_eff(k, run) {
  if (arguments.length > 2) {
    throw new Error("bend: " + k + " takes no need: an effect that waits parks itself");
  }
  if (k in $0eff) {
    throw new Error("bend: two effects register " + k);
  }
  $0eff[k] = run;
}
`.slice(1);

const RUNTIME_MAIN = String.raw`
// Cli
// ===

let cli_args = [];

function cli(argv) {
  let rts = false;
  cli_args.push(argv[0]);
  for (let i = 1; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--RTS") {
      cli_args.push(...argv.slice(i + 1));
      break;
    } else if (a === "+RTS" || a === "-RTS") {
      rts = a === "+RTS";
    } else if (!rts) {
      cli_args.push(a);
    } else if (a === "--help" || a === "--gpu-build") {
      io_out(1, io_bytes(a === "--help" ? "usage: " + argv[0] + "\n" : ""));
      process.exit(0);
    } else {
      const re = a === "--threads" ? /^0*[1-9]\d*$/ : a === "--gpu"
        ? /^(on|off|([\d.]*)([GM])B)$/ : undefined;
      const m  = re?.exec(argv[++i]);
      if (!m || m[3]
        && !((m[2] *= 2 ** (m[3] === "G" ? 30 : 20)) >= 16384
          && m[2] < 2 ** 64)) {
        io_errs("bend: " + (re === undefined ? "unknown runtime option " + a
          : a === "--gpu" ? "expected on, off or a size like 4GB after --gpu"
          : "expected a thread count of 1 or more after --threads"));
        process.exit(1);
      }
    }
  }
}

// Io
// ==

// Apple arm64 passes variadic fcntl flags on the stack, so io_sys passes
// them as the ninth argument. A parked effect waits for fd (a write when
// out) and/or until at; once due, io_wait calls more and resumes k with its
// value, or parks it again on undefined. Waits stay in deadline order.

function io_exit(main) {
  try {
    process.exit(io_run(main));
  } catch (e) {
    io_errs(String(e));
    process.exit(1);
  }
}

function io_out(fd, data) {
  const fs = require("fs");
  for (let at = 0; at < data.length;) {
    try {
      const n = fs.writeSync(fd, data.subarray(at));
      if (n === 0) {
        throw "no progress";
      }
      at += n;
    } catch (e) {
      if (e.code === "EAGAIN" || e.code === "EINTR") {
        continue;
      }
      // Bun ignores SIGPIPE until a listener comes and goes.
      if (e.code === "EPIPE") {
        process.on("SIGPIPE", () => {}).removeAllListeners("SIGPIPE")
          .kill(process.pid, "SIGPIPE");
      }
      try {
        fs.writeSync(2, "bend: a short write on a standard stream\n");
      } catch (o) {
      }
      process.exit(1);
    }
  }
}

// Non-TTY stdout flushes before waits, errors, exits, or at 64 KiB.

let io_held = null;

function io_std(data) {
  if (data.length === 0) {
    return;
  }
  io_held ??= !require("tty").isatty(1) && [];
  if (!io_held) {
    return io_out(1, data);
  }
  io_held.push(data);
  io_held.n = (io_held.n ?? 0) + data.length;
  if (io_held.n >= 65536) {
    io_sync();
  }
}

function io_sync() {
  if (io_held?.length > 0) {
    io_held.n = 0;
    io_out(1, Buffer.concat(io_held.splice(0)));
  }
}

function io_errs(message) {
  io_sync();
  io_out(2, io_bytes(message + "\n"));
}

function io_sys() {
  if (globalThis.BEND_SYS === undefined) {
    const ffi = require("bun:ffi");
    const mac = process.platform === "darwin";
    const err = mac ? "__error" : "__errno_location";
    const sel = mac ? "select$DARWIN_EXTSN" : "select";
    const T = { i: "i32", u: "u32", U: "u64", I: "i64", p: "ptr",
      c: "cstring" };
    const vari = mac && process.arch === "arm64";
    const lib = ffi.dlopen(mac ? "libSystem.dylib" : "libc.so.6",
      Object.fromEntries(("socket:iii>i bind:ipu>i listen:ii>i connect:ipu>i"
        + " accept:ipp>i send:ipUi>I recv:ipUi>I read:ipU>I"
        + " sendto:ipUipu>I recvfrom:ipUipp>I close:i>i setsockopt:iiipu>i"
        + " " + sel + ":ipppp>i"
        + " fcntl:iii" + (vari ? "iiiiii" : "") + ">i getsockopt:iiipp>i"
        + " strerror:i>c " + err + ":>p").split(" ").map((s) => {
        const [name, args, ret] = s.split(/[:>]/);
        return [name, { args: [...args].map((a) => T[a]), returns: T[ret] }];
      }))).symbols;
    const fcntl = vari ? (fd, cmd, arg) => lib.fcntl(fd, cmd, 0, 0, 0, 0, 0,
      0, arg) : lib.fcntl;
    globalThis.BEND_SYS = { ...lib, fcntl, select: lib[sel],
      ptr: ffi.ptr, mac,
      errno: () => ffi.read.i32(lib[err](), 0) };
  }
  return globalThis.BEND_SYS;
}

// Without bun:ffi, errors use bare errno.
function io_fail(code, ...rest) {
  let text = "errno " + code;
  try {
    text = String(io_sys().strerror(code));
  } catch (_) {
  }
  return { $: "Fail", error: io_tup(io_tup(code >>> 0, text), ...rest) };
}

function io_done(value) {
  return { $: "Done", value };
}

function io_until(ms) {
  return performance.now() + Number(ms);
}

function io_late(at) {
  return at !== undefined && performance.now() >= at;
}

function io_ready(at, r) {
  return at === undefined ? r : { $: "Ready", value: r };
}

function io_tup(...xs) {
  return xs.reduceRight((b, a) => tup_new(a, b));
}

const io_enc = new TextEncoder();

function io_bytes(text) {
  return io_enc.encode(str_out(text));
}

function io_text(b, n) {
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(b.subarray(0, n));
}

function io_list(b, n) {
  let xs = { $: "Nil" };
  while (n > 0) {
    xs = { $: "Con", head: b[--n], tail: xs };
  }
  return xs;
}

function io_unlist(xs) {
  const b = [];
  for (; xs.$ === "Con"; xs = xs.tail) {
    b.push(xs.head);
  }
  return b.some((x) => x > 255) ? null : Uint8Array.from(b);
}

function io_addr(host, port) {
  const part = host.split(".");
  const deci = (p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) < 256;
  if (port > 65535 || part.length !== 4 || !part.every(deci)) {
    return null;
  }
  const b = new Uint8Array(16);
  b.set([...io_sys().mac ? [16, 2] : [2, 0], port >> 8, port & 255,
    ...part.map(Number)]);
  return b;
}

let io_active;

function io_push(fun, arg, fresh, io = io_active) {
  io.runs.push({ fun, arg });
  io.live += fresh ? 1 : 0;
}

function io_wait(io, block) {
  const soon = io.waits[0]?.at ?? Infinity;
  const ms = !block ? 0 : soon === Infinity ? -1
    : Math.max(0, Math.ceil(soon - performance.now()));
  const fds = io.waits.filter((w) => w.fd !== undefined);
  const top = fds.reduce((m, w) => Math.max(m, w.fd), 0);
  const len = (top >> 6 << 3) + 8;
  const set = new Uint8Array(2 * len);
  const at = (w) => (w.out ? len : 0) + (w.fd >> 3);
  for (const w of fds) {
    set[at(w)] |= 1 << (w.fd & 7);
  }
  const tv = new BigInt64Array([BigInt(ms / 1000 | 0),
    BigInt(ms % 1000 * 1000)]);
  io_sync();
  const sys = fds.length > 0 ? io_sys() : null;
  // Timers need no FFI.
  if (!sys && ms !== 0) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0,
      ms < 0 ? Infinity : ms);
  }
  if (sys?.select(top + 1, sys.ptr(set), sys.ptr(set, len), null,
    ms < 0 ? null : sys.ptr(tv)) < 0) {
    if (sys.errno() !== 4) {
      throw "bend: the poller failed";
    }
    set.fill(0);
  }
  const now = performance.now();
  const due = (w) => w.at <= now || w.fd !== undefined
    && set[at(w)] & 1 << (w.fd & 7);
  const todo = io.waits;
  io.waits = todo.filter((w) => !due(w));
  for (const w of todo.filter(due)) {
    const x = w.more();
    if (x !== undefined) {
      io_push(w.k, x, false, io);
    }
  }
}

function io_park_on(fd, out, k, more, at = Infinity) {
  const ws = io_active.waits;
  const t = { fd, out, k, more, at };
  ws.splice(ws.findLastIndex((w) => w.at <= at) + 1, 0, t);
  return t;
}

function io_run(m) {
  const io = { runs: [], live: 0, waits: [] };
  const parent = io_active;
  io_active = io;
  try {
    io_push(run_loop(m()), (x) => ({ $: "Emit", value: x }), true);
    let look = 0;
    for (let n = 0;; n += 1) {
      if (io.runs.length === 0) {
        if (io.live === 0) {
          return 0;
        }
        if (io.waits.length === 0) {
          io_errs("bend: deadlock: every computation waits on a channel");
          return 1;
        }
        io_wait(io, true);
        continue;
      }
      if ((n & 63) === 0 && io.waits.length > 0) {
        const now = performance.now();
        if (now >= look || io.waits[0].at <= now) {
          look = now + 10;
          io_wait(io, false);
        }
      }
      const s = io.runs.shift();
      let op = s.fun(s.arg);
      for (let left = 64; op !== undefined; left -= 1) {
        if (op.$ === "Emit") {
          io.live -= 1;
          break;
        }
        if (op.$ === "Halt" || op.$ === "Exit") {
          if (op.$ === "Halt") io_errs(op.message);
          if (op.code > 255) {
            io_errs("bend: exit code must be in 0..255");
            return 1;
          }
          return op.code;
        }
        const run = $0eff[op.$];
        if (run === undefined) {
          throw "bend: no effect registers " + op.$;
        }
        const x = run(...op.args, op.kont);
        if (x === undefined) {
          break;
        }
        if (left === 1) {
          io_push(op.kont, x, false, io);
          break;
        }
        op = op.kont(x);
      }
    }
  } catch (e) {
    throw e instanceof RangeError
      && e.message.startsWith("Maximum call stack size exceeded")
      ? "bend: ${ERRS[7]}" : e;
  } finally {
    io_sync();
    io.done = true;
    io_active = parent;
  }
}
`.slice(1);
