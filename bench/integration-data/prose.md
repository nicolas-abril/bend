# opt/integration vs main

[`opt/integration`](https://github.com/nicolas-abril/bend/tree/opt/integration) (`3db49ed4`) is bendlang/bend `main` (`6dda2093`) plus the optimisation drafts listed under [Changes](#changes). Both were measured on 2026-12-29 on the cluster's M4 Mac minis, both builds of a program on the same machine. Every output is the same as main's.

All numbers are integration / main (below 1 is faster or smaller): the geometric mean of per-program ratios of medians. Run time is wall time at every thread count. Faster and slower mean by over 3%.

| | integration / main |
|---|---:|
| Benchmark collection, {{nmain}} programs, 1 thread | {{run1}} ({{w1}} faster, {{l1}} slower) |
| Parallel ports, {{ports}} programs, 10 threads | {{run10}} ({{w10}} faster, {{l10}} slower) |
| Perf gate, 1 thread / 16 threads / GPU | {{gate}} |
| tar on Silesia, first version / latest | {{tar}} / {{tarnew}} |
| CardDemo batch chain | {{card}} |
| Checker benches | {{chk}} |
| Compile time of the collection: emit + clang (emit, clang) | {{comp}} ({{emit}}, {{clang}}) |
| Peak memory: run at 1 thread / emit / clang | {{rrss}} / {{erss}} / {{crss}} |
| Peak memory in the perf gate, 1 thread / 16 threads / GPU | {{gatemem}} |

comp.ts is {{tokint}} tokens against main's {{tokmain}}, base.bend {{tokbint}} against {{tokbmain}} (`ttok -m gpt-3.5-turbo`).

## Averages per suite

The {{n}} programs of [bend-benchmarks](https://github.com/nicolas-abril/bend-benchmarks) (`5cc91a37`).

{{suite}}

- † are {{napart}} programs left out of every average, in the tables below all the same: those where #21 computes the benchmark's repeated loop once (all of awfy, 9 of koka-extra, the 5 binarytrees ports), and perceus rbtree-ck and rbtree-ck-unsafe, whose trees nothing reads. Their ratios say nothing general.
- § are 10 programs that integration computes at compile time (#66) or through a table (#104), so its run is start-up only: osprey fib, tak, coins and pascal (sequential and parallel), respelled/pascal and parallel-ml/fib. The averages count them; the last row does not.

## What is slower than main

Run time:
- Collection and perf gate: over 16 code positions nothing is slower by over 5%, in {{nswept1}} programs at one thread, the {{nswept10}} ports at 10 and the {{nswept16}} of the gate at 16. The highest are tree-bitonic at 16 threads, {{bitonic16}} ({{bitonic16r}} on three machines; 1.065 in the table), kmeans, {{kmeans}} (the one counted slower above), and raytrace, {{raytrace}}, both at one thread. Every other program is at {{restmax}} or less.
- GPU, on {{gpunodes}} more machines: terrain {{gputerrain}} ({{gputerrainr}}; its runs vary by about 10%) and raytrace {{gpuraytrace}} ({{gpuraytracer}}).
- Small String programs (#71), written to look for losses and not in the collection. Of {{nshape}}, over 16 code positions on two machines or more, {{shapeunder}} run faster than main by over 5% and {{shapeover}} slower by over 5%; the average is {{shapegeo}}. The largest losses: a String of one char or none, made and read once, {{shape1}} with {{n1}} of 11 readers; two chars put in front of a shared String and then ordered against another, {{shapefront}}; `String.contains` in a loop, {{shapehas}} in {{nhas}} of 7 kinds of String; `String.is_lt` on shared short Strings, {{shapelt}}. All {{shapeover}} are in the [table](#small-string-programs) below. Measured when #71 went in, against integration just before it, and not again: two chars put in front of a shared String, then compared or matched, 1.4 to 1.8; a String of 40-odd chars built and read once, 1.15 to 1.25; a loop that looks for a char in such Strings, 1.35.
- Checker benches: {{chkslow}}. The others are level or faster.

Compile time:
- emit is {{emit}} on average, {{emittot}} over the collection. {{emitsmall}}. Highest: {{emittop}}. tar is {{tare}} and CardDemo {{carde}}.
- clang is {{clang}} on average, {{cctot}}. Highest: {{cctop}}. tar is {{tarc}} and CardDemo {{cardc}}.
- #71's change of 2026-12-29 raised both. Timed side by side, emit went from {{emitath}} of main to {{emitatn}} ({{emittoth}} s to {{emittotn}} in all; {{emitrise}}) and clang from {{clangath}} to {{clangatn}} ({{clangtoth}} s to {{clangtotn}}). At `ccec2c29` (2026-12-25) they were {{emitatc}} and {{clangatc}}. These averages count every program, so they differ a little from the table's.
- emit's peak memory is {{erss}} on average; the highest are {{emitmem}}, and the largest ratios {{emitmemtop}}. tar's is {{tarm}} and CardDemo's {{cardm}} ({{cardmb}}).
- bend-assist's eight largest programs, at `ccec2c29` and not measured again: 109 s of emit against main's 65.

Peak memory of a run:
- {{nmem}} cells are over 5% more than main's, each by under 1 MB but parallel-ml/nearest-nbrs at 10 threads ({{nbrs}} in the table, {{nbrs19}} over 19 runs on another machine) and kmeans on the GPU ({{kmeansgpu}}). At `624fe96d` the causes were #104's table in osprey coins and tak, #34's runtime at 16 threads, and `term_drop` inline on Metal.

<details><summary>The {{nmem}} cells</summary>

{{memlist}}

</details>

## Tables

Each cell is one job on one machine. × is integration / main of the medians, times are mean ± σ, "runs" is timed runs a side at one thread, compile is emit + clang, RSS is the peak at one thread, node is the machine.

{{progs}}

<details><summary>Perf gate</summary>

The builds and flags of `gates/perf.ts`. "compiler" is `bend main.bend -o main`, which for these programs also builds the Metal lane, so it is not the collection's emit + clang. Main's times fall in two groups here, 0.50 to 0.56 s and 0.59 to 0.68 s, so a single row of it says little.

{{gatetime}}

{{gaterss}}

</details>

<details><summary>Checker benches</summary>

`bench/checker`, runs interleaved, on five machines each; × is the geometric mean over the machines.

{{chktable}}

</details>

### Small String programs

<details><summary>The {{shapeover}} of {{nshape}} that are slower than main by over 5%</summary>

A name says how the String is made, then what reads it. lit: a short literal; longlit: a 42 to 44 char literal; built: 2 to 4 chars built at run time; one: 0 or 1 char; uni: chars past ASCII; front: two chars put in front of a shared String; long: 42 to 44 chars built. "fresh" makes the String anew for each read; the others read a list of 1,000 Strings, many times. × is the ratio of the medians over 16 code positions, the geometric mean of the machines. longlit-has is not steady: main's own runs differ by up to 1.7.

{{shapetable}}

</details>

## Demos

[bend2-tar-demo](https://github.com/nicolas-abril/bend2-tar-demo) `d1fe1e3d` (with bend2-libs `c3edbabb`) and its latest version, `704f489a` (with `45d040b8`), on the Silesia corpus (12 files, 202 MB): both builds write the same archive, and extraction restores the corpus. [CardDemo](https://github.com/nicolas-abril/bend-migrations) (bend-migrations `427257ad`): the batch chain on its b40k and b250k datasets, every output file the same.

{{demo}}

<details><summary>All demo cells</summary>

Step times are medians of the chain's own log over 8 chains a side.

{{democells}}

</details>

## Method

- Machines: Mac minis (Apple M4, 4 performance and 6 efficiency cores, 16 GB), macOS 26.5.2, Apple clang 21.0.0, bun 1.3.14. {{nodes}} of them; one job at a time on each, and none was used with a load of 2.5 or more or another user's process over 60% of a CPU.
- Timing: [hyperfine](https://github.com/sharkdp/hyperfine) 1.20.0 with one warm-up run, in the order main, integration, integration, main. At least 6 runs a side, and at least 10 runs and 3 s for a cell under 0.3 s. Peak memory is the median of the runs' `ru_maxrss`. {{rerun}}
- Placement: where code lands can move a time by several percent at the same instructions. So every program was also built at 16 code positions, 68 bytes apart, and the two builds run in turns; losses above are stated from this sweep.
- Commands: emit `bun bend2/main.ts P.bend -o x.c`; clang `cc -std=c11 -O3 -w x.c -lpthread -lm`; run `./x +RTS --threads 1 --gpu off` (`--threads 10` for the parallel ports), output checked against `expected.txt`. The demos are built as `bend x.bend -o x` builds them; tar runs with `BENDRTS="--threads 1|10"`, CardDemo with `bend/run-chain.sh` on one thread.
- Data and scripts, in [`bench/integration-data/`](bench/integration-data/): `data.json` (every timed run), `cells.json` (summaries, checks, machines), `sweeps.jsonl` (the sweeps, the small String programs, the checker benches, the GPU cells on more machines, emit and clang at four commits), `nodes.txt`, `drive.ts` and `nodejob.py` (the tables' jobs), `cl.ts`, `run.py`, `chk.py`, `gpu.py`, `emit.py`, `cct.py` and `compact.py` (the sweeps'), `shapes.py` (the small String programs), `analyze.py` and `make_doc.py` (this document, from `prose.md` and `changes.md`).
