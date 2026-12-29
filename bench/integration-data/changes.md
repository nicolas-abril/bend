## Changes

Every open fork PR in `opt/integration`, by area. Each stands on `main` alone; PRs folded into a later one are in parentheses. Numbers in this list were measured when the change went in, against integration without it, and not again for this version.

### Calls, returns and spins
- [#81](https://github.com/nicolas-abril/bend/pull/81) segments with the same code are one segment, of any kind (#14). The device keeps a copy per caller.
- [#64](https://github.com/nicolas-abril/bend/pull/64) call returns: a call its callee answers at once runs the continuation in place; fork-free segments drop the seq test; answering arms are copied where the jump they save is a call (#19, #20, #45).
- [#17](https://github.com/nicolas-abril/bend/pull/17) a statement's call unfolds into a def that is not flat (#99).
- [#22](https://github.com/nicolas-abril/bend/pull/22) defs that tail-call each other in a cycle run as one loop; a flat call among arguments is cut ahead of its statement. A literal Nat count entering an innermost cycle is hidden from clang when its turns times its terms pass 12288, so clang unrolls the loop at run time. On `main` it also carries #33's line and a rule for short spins, which #53's HOT covers here.
- [#36](https://github.com/nicolas-abril/bend/pull/36) parameters a cycle passes along unchanged go as one node (#93).
- [#18](https://github.com/nicolas-abril/bend/pull/18) a def whose tail adds calls to itself carries the sum in a parameter.
- [#30](https://github.com/nicolas-abril/bend/pull/30) tail recursion modulo context: a constructor field filled by the call, and any associative op carried.
- [#21](https://github.com/nicolas-abril/bend/pull/21) a call whose arguments a recursion never changes is computed once (the † programs).
- [#25](https://github.com/nicolas-abril/bend/pull/25) a let of U32 operations moves below a non-tail call that does not read it.
- [#53](https://github.com/nicolas-abril/bend/pull/53) one specializer, forced inlining and splits. A call copies its callee for the lambdas and constants it passes, up to 4,096 terms of copies a def; a copy for the lambdas of a small def that does not call itself is outside that bound. A loop's large or looping spin calls are inlined by force (HOT), unless the copy costs clang more than the call costs the run. A call on a Bool, or a record of Bools, whose match does work is split (#2, #13, #31, #38, #40, #52, #59, #60, #73, #94, #98).
- [#66](https://github.com/nicolas-abril/bend/pull/66) calls on closed arguments run at compile time, if a strict run of them would not stop; a call through a match of constants takes a copy answering its values (#47, #100). A value nobody reads does not stop the fold: main stops on an argument past 2^48 that its def ignores, and here the call answers.
- [#104](https://github.com/nicolas-abril/bend/pull/104) pure self-recursive defs on small word domains are memoized through a table (#54, #68). Here the tables are sized from #63's Nat ranges, so more defs get one than on `main`.
- [#90](https://github.com/nicolas-abril/bend/pull/90) a flat generic def called at closed type arguments that make a parameter or its result a record runs as a copy at that instance, so it takes and returns the record's words (bendlang/bend#2375). A datatype that enters itself only through constructors nothing builds is laid out as a record (#91, #95, #97).
- [#3](https://github.com/nicolas-abril/bend/pull/3) deforestation: a recursive consumer fused with the recursive producer it consumes.

### Memory, reuse and borrowing
- [#7](https://github.com/nicolas-abril/bend/pull/7) a spin that meets a shared cell borrows the rest instead of taking it apart.
- [#8](https://github.com/nicolas-abril/bend/pull/8) a value read from an Array is borrowed or moved; a def may answer a borrowed part of its argument; a small sum's unpack into words is a select per word.
- [#69](https://github.com/nicolas-abril/bend/pull/69) a def that hands a parameter back borrows it (bendlang/bend#2073).
- [#113](https://github.com/nicolas-abril/bend/pull/113) a getter of a getter (`Two.xs(Mid.l(m))`) is a place in its root variable: a call that borrows is lent it, and no record between is copied (from bendlang/bend#2411).
- [#109](https://github.com/nicolas-abril/bend/pull/109) a site that lets a box go calls an owned copy of a borrowing walker, which frees each cell as it reads it (#103). Here a walker of a packed list gets none.
- [#12](https://github.com/nicolas-abril/bend/pull/12) `term_drop` frees a node whose only box is its last field as it walks.
- [#23](https://github.com/nicolas-abril/bend/pull/23) datatype nodes: an arm that re-forms its owned node keeps it whole; take inline, wrap a call; recursive drop; flat defs lent a box; a list is freed in one loop (#16).
- [#67](https://github.com/nicolas-abril/bend/pull/67) frozen nodes and in-place field updates (#55, #58).
- [#78](https://github.com/nicolas-abril/bend/pull/78) a value is sealed when it is first shared, not when it is built.
- [#77](https://github.com/nicolas-abril/bend/pull/77) `Array.clone` of a flat array copies with memcpy.

### Representation and matching
- [#62](https://github.com/nicolas-abril/bend/pull/62) field packing: U32 and tag fields share words, two U32s a raw 64-bit word, where that drops the size class (#26, #56).
- [#106](https://github.com/nicolas-abril/bend/pull/106) a frame or a closure past 247 words keeps its widest records as nodes, where the build stopped with `an arity over 247`.
- [#71](https://github.com/nicolas-abril/bend/pull/71) packed lists: a String's chars (and literals) in one block, read in place by a cursor, shared as slices; a short rest of a long String is copied (#102). Only String packs unless `BEND_PACK=all`. The cursor (2026-12-29) took kostya/json (list) to 0.52, k-nucleotide to 0.84 and the lexer on the GPU to 0.62, and costs the lexer 1.09 (1.16 at ten threads) and closures/mapfold 1.14; both are still faster than main.
- [#24](https://github.com/nicolas-abril/bend/pull/24) a match tests a later enumeration first and does not open a node every arm re-forms.
- [#29](https://github.com/nicolas-abril/bend/pull/29) a default constructor that matches treat as zeros is dropped, values nobody reads are not built, and a constructor nothing builds is cut from its datatype.
- [#28](https://github.com/nicolas-abril/bend/pull/28) an arm computes a checked Nat operation or a division once.
- [#49](https://github.com/nicolas-abril/bend/pull/49) a word funnel compiles to one 64-bit shift.
- [#92](https://github.com/nicolas-abril/bend/pull/92) the high word of a U32 product spelled from 16-bit halves is one 64-bit multiply in C; a reflected CRC bit loop is one CRC instruction, or a table off ARM (#82).
- [#76](https://github.com/nicolas-abril/bend/pull/76) a match on an enumeration whose arms are words is a select per word, a table of constants, or a branch where the pick gives a loop's next index or state. A signed shift and C's `(int)x` of an F32, written as picks on a sign, are one instruction each (#74, #79).

### Arrays and loops
- [#61](https://github.com/nicolas-abril/bend/pull/61) array loops: copies without index masks where bounds are proved or tested once from outside, countdown lanes, side-by-side turns, vectorized spins, array runs. A loop gets a copy only for a reason, such as clang running its turns side by side (#9, #11, #15, #32, #41, #42).
- [#84](https://github.com/nicolas-abril/bend/pull/84) a returned Array handle is tested against the spin's array words first to last.

### Parallel runtime and GPU
- [bendlang/bend#2406](https://github.com/bendlang/bend/pull/2406) on the host a call's frame waits on the stack until its work goes to another thread (upstream, open; its second commit, with fixes). Parallel calls of small tasks 0.17× the time at 4 and 10 threads. A def that may fork now has the depth of one thread at any thread count: 60M frames of 2 words run, 160M overflow the 2 GB stack, where 2 threads and up took them from the heap before.
- [#34](https://github.com/nicolas-abril/bend/pull/34) a hungry drain splits the oldest fork a sequential task has open.
- [#33](https://github.com/nicolas-abril/bend/pull/33) a task's heap continuation runs in turns, not in the finished task's sequence.
- [#43](https://github.com/nicolas-abril/bend/pull/43) a grow defers a forking def's leaf loop instead of running it whole (merged here; no PR on `main`).
- [#44](https://github.com/nicolas-abril/bend/pull/44) adaptive yield budget for idle pool workers.
- [#65](https://github.com/nicolas-abril/bend/pull/65) the IO wake pipe opens with the first IO helper, not at startup (#46).
- [#6](https://github.com/nicolas-abril/bend/pull/6) the device's dispatch is cut into parts where lanes would drift apart (bendlang/bend#1979), at most 16, for Metal's compile time.
- [#87](https://github.com/nicolas-abril/bend/pull/87) a native spin on the device polls the error word every 4096 turns, not every turn.
- [#39](https://github.com/nicolas-abril/bend/pull/39) `--gpu-build` makes its Metal pipeline before archiving it, so a rebuild reads Metal's shader cache (#37).

### Compile time and checker
- [#63](https://github.com/nicolas-abril/bend/pull/63) Nat ranges proved once, match literals and arm walks memoized, emission memos that drop dead terms (#48, #50).
- [#107](https://github.com/nicolas-abril/bend/pull/107) a program with no fork is compiled without the pool, the rings and the seq tests; what runs once is not optimized by clang.
- [#108](https://github.com/nicolas-abril/bend/pull/108) a match on word literals is an arm per literal and one default, not a match per bit.
- [#111](https://github.com/nicolas-abril/bend/pull/111) the units and the dead segments are freed before the C text is built.
- [#83](https://github.com/nicolas-abril/bend/pull/83) a def is a unit once something names it, and a fact re-emits only the units that read it absent.
- [#96](https://github.com/nicolas-abril/bend/pull/96) `term_any` walks a node's kids in place, with no array per node.
- [#105](https://github.com/nicolas-abril/bend/pull/105) node's modules load on first use, and a term with nothing to raise or lower is returned as it is.
- [#80](https://github.com/nicolas-abril/bend/pull/80) an imported Base checks and parses only the defs the program reads (checker and parser).
- [#85](https://github.com/nicolas-abril/bend/pull/85), with [bendlang/bend#2433](https://github.com/bendlang/bend/pull/2433) (upstream, open): a word a match has decided is rebuilt as one literal, U32 and F32, not as its 32 bits (checker).
- [#70](https://github.com/nicolas-abril/bend/pull/70) lazy delta in conversion (checker).
- [#5](https://github.com/nicolas-abril/bend/pull/5) a `+` binder reads its type's kind off the head (checker).
- [#112](https://github.com/nicolas-abril/bend/pull/112) a deep term is checked without running out of stack (checker; its first commit is a shorter form of bendlang/bend #2384 to #2387). Endless `@unsafe` comparisons, all rejected, may take 1.5 to 2.4 times longer to stop and 2.6 times the memory.

### Gates and tools
- [#75](https://github.com/nicolas-abril/bend/pull/75) perf cells stop at 3 minutes, and a node without bun leaves the pool.
- [#110](https://github.com/nicolas-abril/bend/pull/110) a test's `#c+` and `#c-` lines say what its emitted C holds and does not.
- [bendlang/bend#2360](https://github.com/bendlang/bend/pull/2360) a long hoc script goes up as a staged file (upstream, open).

### Not in integration
- [#1](https://github.com/nicolas-abril/bend/pull/1) array views: recorded as merged, without its content, after a loss on fannkuch.
- [#4](https://github.com/nicolas-abril/bend/pull/4) datatype variance: taken out on 2026-12-28, as the independent kernel has no rule for it.
- [#88](https://github.com/nicolas-abril/bend/pull/88) wide Nat words: every lane stops a Nat past 2^48, as on `main`.
- [#89](https://github.com/nicolas-abril/bend/pull/89) is upstream (bendlang/bend#2428).
- Closed without merging: #10 (redone as #69), #27 (its rules live on as #28 and #29), #35, #51, #57 (part of #53), #72, #101.
