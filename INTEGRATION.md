# opt/integration vs main: measured gains

`opt/integration` (nicolas-abril/bend `ead28a9b`) against `main` (bendlang/bend `7b935ffd`, equal to the fork's `main`), measured on 2026-12-14 on the cluster's M4 minis, both builds of every cell on the same node, interleaved, with hyperfine.

**Summary.** On the 262-program benchmark collection, integration runs the 231 programs outside the set-apart ones (below) in **0.579×** main's time at one thread (geometric mean of the median ratios; 1.73× faster): 180 faster by more than 3%, 1 slower (calx/text, +3.5%), the rest level. Without the 10 programs whose work integration does at compile time or memoizes away (§), **0.678×**. The 99 parallel ports (outside the set-apart ones) at 10 threads: **0.640×** (88 faster, none slower). Every output matches `expected.txt` on both builds. The perf gate: SEQ-CPU **0.807×**, PAR-CPU **0.804×**, PAR-GPU **0.852×**, its compiler column 0.977×, peak RSS level (PAR-CPU +8%, about 0.3–0.8 MB), checker benches 1.023× (compute_1600 +5%). The demos: Gralha tar on the Silesia corpus 0.69–0.76× (create, list, extract; archives byte-identical to main's, extraction round-trips), CardDemo's batch chain 0.73× (b40k and b250k; every output identical). **The cost is compile time**: emit + clang **1.48×** main's (emit 1.73×, clang 1.38×; 103 s → 154 s over the 262 programs), tar's build 1.58× (clang 9.8 → 15.3 s) with a 1.56× larger binary, CardDemo's emit 2.9× (its whole build 1.19×, binary 0.91×).

## Method

- **Commits.** integration `ead28a9b1cba4b465fe624b9d02eba1f0963064e` (2026-12-14 18:28), main `7b935ffd1cffe595afd281d78acb24c4d77b9496`. Benchmarks: nicolas-abril/bend-benchmarks `aef96296`. Demos, built from `git archive HEAD` exports: bend2-tar-demo `6ff913ea` with bend2-libs `fff05494` beside it; bend-migrations `427257ad` (CardDemo, datasets `build/data-bench/b40k` and `b250k`, as made for its BENCHMARKS.md).
- **Hardware.** The cluster's Mac minis (Mac16,10: Apple M4, 10 cores = 4 performance + 6 efficiency, 16 GB), macOS 26.5.2, Apple clang 21.0.0, bun 1.3.14. 116 nodes produced the data; each result names its node. Before a run every node was probed (`sysctl -n vm.loadavg` and the top process) and skipped if its 1-minute load was 2 or more or another user's process used over 50% CPU (27 skipped; list in `nodes.txt`). Each job also records the load at its start and end; the six jobs that met another user's process during the run were rerun on quiet nodes (the reruns agreed within 2%).
- **Pinning and interleaving.** One job = one cell (a gate bench in one mode, a checker bench, a collection program, a demo cell) on one node, nothing else of ours on that node meanwhile. Both compilers' outputs are built on that node and measured there in four hyperfine rounds, **A B B A** (A = main, B = integration).
- **hyperfine 1.20.0** (the arm64 Homebrew binary, system libraries only, shipped to the nodes): `hyperfine --style none --warmup 1 --runs k --export-json … -N CMD` (`-N`: no shell; a shell only where the command needs one: tar extract's `cd`, the CardDemo chain), each round `k = ⌈N/2⌉` runs, so 2k per side. N comes from an untimed check run of t seconds (the faster of two when under 2 s): N = max(10, ⌈3/t⌉) below 0.3 s, else max(5, ⌈3/t⌉), at most 300. So every cell has at least 6 runs per side (long cells: 6, one warmup per round), short ones at least 10 and 3 s per side; 972 cells, 42,892 timed runs. The tables give the runs per side.
- **Numbers.** Each cell: mean ± σ of all runs per side; the ratio × = integration median / main median. Peak RSS = median of hyperfine's per-run `memory_usage_byte` (the child's `ru_maxrss`). Suite and overall figures are geometric means of the per-program ratios; a win or loss is a ratio below 0.97 or above 1.03.
- **Perf gate** (`gates/perf.ts`): the same builds and flags as the gate. COMPILER = `bun bend2/main.ts runtime/B/main.bend -o main` as the gate times it (the benches use `!`, so this is emit, the Metal-lane clang build and `+RTS --gpu-build`); the cell binary is `-o main.c` then `cc -std=c11 -O3 main.c -lpthread` (SEQ, PAR) or `cc -std=c11 -O3 -DBEND_METAL=1 -x objective-c -fobjc-arc main.c -lpthread -framework Metal -framework Foundation` (GPU), run with `+RTS --threads 1 --gpu off`, `+RTS --threads 16 --gpu off` (the power of two at or above the 10 cores), `+RTS --gpu <bench's memory or on>`. Outputs: the last line, equal on both builds and to the pin. Checker: `bun bend2/main.ts B/main.bend`, which must print `ALL PROOFS CHECK`.
- **Collection** (`tools/run.py --set all`, 262 programs): compile time is two cells, **emit** `bun bend2/main.ts P.bend -o x.c` and **clang** `cc -std=c11 -O3 -w x.c -o x -lpthread -lm` (run.py's line); "compile" = the sum of their medians. Run: `./x +RTS --threads 1 --gpu off -RTS [args.txt]` (and `--threads 10` for the parallel ports: parallel-ml/, osprey/*/bend-par/, calx/par*). Inputs from each suite's `inputs.sh` on the node. Every build's output is checked against `expected.txt` before timing.
- **Set apart** from the averages (still in the tables): † the 29 programs where #21 (the #2180 harness hoist) runs the benchmark loop once (all 15 awfy, koka-extra msort, msort-fip, qsort, qsort-fip, rbtree-clrs, rbtree-fip, tmap, tmap-std, lookup, and the 5 binarytrees ports: clbg/binary-trees, koka-extra/binarytrees-fbip, osprey binarytrees bend and bend-par, parallel-ml/ocaml-binarytrees5), and ‡ perceus/rbtree-ck(-unsafe), which build trees nothing reads. § marks the 10 programs whose integration run is start-up only (under 2 ms, main over 10× longer): osprey's fib, tak, coins and pascal (sequential and par), respelled/pascal and parallel-ml/fib, whose recursions integration computes at compile time (#66) or memoizes (#68); they stay in the averages, and the "without §" rows leave them out.
- **Demos.** Built as `bend x.bend -o x` builds: emit, then `clang -std=c11 -O3 x.c -lpthread -lm -o x`; compile cells as in the collection. Tar: `tar -czf o.tgz <the 12 Silesia files>` (level 6), `-tzf`, and `-xzf` into an empty folder (`--prepare` empties it), each at `BENDRTS="--threads 1"` and `"--threads 10"`; every cell first checks that both builds' archives are byte-identical, that `-tzf` lists the 12 files, and that extraction reproduces the corpus (`diff -r`), and again after timing. CardDemo: `bend/run-chain.sh DATA OUT` (`STMT_CARDS=9999`, plus `STMT_TX=50` for b250k; one thread), the whole chain timed (it includes the Python utility steps, the same for both), its per-step times from the chain's own `TIMES` log over all 8 chain runs per side (warmups included; median), and each Bend step's peak RSS from one more chain under `/usr/bin/time -l`; all 18 output files identical between the builds. Not measured: the SVG demo's `render.bend` does not build on main (`duplicate declaration: Press` in its `state.bend`), and Bendquest is an interactive raylib game.
- **Raw data and scripts** in [`bench/integration-data/`](bench/integration-data/): `data.json` (every timed run's seconds and peak RSS, per cell and side), `cells.json` (summaries, checks, outputs, node, load at start and end), `nodes.txt` (the node probe), and the scripts: `drive.ts` (packs both compilers, hyperfine and the programs, hands jobs to nodes through `gates/_lib.ts`), `nodejob.py` (one job on a node: builds, checks, hyperfine rounds), `slots.ts`, `analyze.py` (these tables), `make_doc.py`, `cleanup.ts`.

## Perf gate

| bench | compiler main | compiler int | × | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 587 ms ± 7.2 ms | 629 ms ± 6.7 ms | 1.075 | 3.47 s ± 787 µs | 3.44 s ± 1.3 ms | 0.991 | 488 ms ± 2.0 ms | 476 ms ± 782 µs | 0.975 | 960 ms ± 26.3 ms | 924 ms ± 33.5 ms | 0.985 |
| editdist | 613 ms ± 2.1 ms | 642 ms ± 5.4 ms | 1.046 | 2.40 s ± 12.2 ms | 1.89 s ± 108 µs | 0.786 | 436 ms ± 921 µs | 277 ms ± 572 µs | 0.634 | 508 ms ± 10.2 ms | 502 ms ± 11.6 ms | 0.989 |
| gameoflife | 600 ms ± 1.9 ms | 659 ms ± 3.6 ms | 1.098 | 7.18 s ± 21.8 ms | 5.28 s ± 17.9 ms | 0.736 | 1.16 s ± 1.1 ms | 896 ms ± 551 µs | 0.774 | 80.6 ms ± 3.8 ms | 79.4 ms ± 1.3 ms | 0.997 |
| hashmap | 621 ms ± 9.1 ms | 632 ms ± 6.2 ms | 1.023 | 2.18 s ± 4.8 ms | 951 ms ± 10.7 ms | 0.437 | 355 ms ± 1.8 ms | 160 ms ± 478 µs | 0.450 | 1.20 s ± 18.0 ms | 589 ms ± 16.3 ms | 0.491 |
| histogram | 1.05 s ± 8.0 ms | 789 ms ± 7.2 ms | 0.756 | 1.48 s ± 6.1 ms | 1.14 s ± 1.0 ms | 0.771 | 320 ms ± 856 µs | 280 ms ± 1.5 ms | 0.875 | 1.36 s ± 879 µs | 1.46 s ± 2.4 ms | 1.068 |
| kmeans | 796 ms ± 4.4 ms | 702 ms ± 5.7 ms | 0.882 | 3.85 s ± 28.0 ms | 3.89 s ± 10.1 ms | 1.010 | 788 ms ± 14.3 ms | 774 ms ± 2.9 ms | 0.991 | 647 ms ± 5.7 ms | 652 ms ± 3.0 ms | 1.008 |
| lexer | 630 ms ± 8.1 ms | 662 ms ± 6.0 ms | 1.052 | 2.02 s ± 31.5 ms | 1.59 s ± 3.7 ms | 0.790 | 347 ms ± 2.3 ms | 264 ms ± 783 µs | 0.763 | 2.60 s ± 25.8 ms | 595 ms ± 6.4 ms | 0.229 |
| mandelbrot | 653 ms ± 4.1 ms | 668 ms ± 2.3 ms | 1.023 | 4.43 s ± 511 µs | 2.54 s ± 11.3 ms | 0.573 | 659 ms ± 1.9 ms | 381 ms ± 634 µs | 0.579 | 60.7 ms ± 2.4 ms | 58.3 ms ± 656 µs | 0.965 |
| merkle | 673 ms ± 5.7 ms | 664 ms ± 5.4 ms | 0.987 | 4.16 s ± 3.0 ms | 4.16 s ± 794 µs | 1.000 | 753 ms ± 1.2 ms | 747 ms ± 1.3 ms | 0.993 | 72.3 ms ± 3.0 ms | 71.8 ms ± 706 µs | 1.000 |
| nbody | 575 ms ± 5.6 ms | 698 ms ± 8.7 ms | 1.208 | 4.97 s ± 662 µs | 4.81 s ± 1.1 ms | 0.967 | 720 ms ± 5.0 ms | 703 ms ± 705 µs | 0.979 | 56.9 ms ± 2.0 ms | 56.8 ms ± 882 µs | 1.004 |
| queens | 631 ms ± 1.7 ms | 644 ms ± 7.3 ms | 1.020 | 5.03 s ± 33.7 ms | 3.69 s ± 6.8 ms | 0.733 | 784 ms ± 1.9 ms | 546 ms ± 925 µs | 0.696 | 2.53 s ± 31.8 ms | 1.96 s ± 38.8 ms | 0.776 |
| raytrace | 678 ms ± 2.8 ms | 679 ms ± 5.3 ms | 1.001 | 4.17 s ± 13.1 ms | 4.17 s ± 4.1 ms | 1.000 | 699 ms ± 1.7 ms | 696 ms ± 1.6 ms | 0.996 | 277 ms ± 8.7 ms | 278 ms ± 5.5 ms | 1.002 |
| symreg | 739 ms ± 2.6 ms | 661 ms ± 4.2 ms | 0.894 | 2.73 s ± 1.2 ms | 1.77 s ± 14.1 ms | 0.648 | 448 ms ± 1.3 ms | 292 ms ± 2.5 ms | 0.654 | 605 ms ± 11.7 ms | 592 ms ± 9.1 ms | 0.980 |
| terrain | 629 ms ± 10.8 ms | 689 ms ± 6.5 ms | 1.095 | 2.00 s ± 12.4 ms | 1.96 s ± 2.6 ms | 0.979 | 329 ms ± 1.0 ms | 320 ms ± 2.0 ms | 0.970 | 293 ms ± 28.4 ms | 300 ms ± 31.2 ms | 1.025 |
| tree-bitonic | 672 ms ± 6.4 ms | 623 ms ± 5.0 ms | 0.931 | 4.80 s ± 36.3 ms | 4.81 s ± 9.7 ms | 1.001 | 1.14 s ± 34.1 ms | 1.19 s ± 21.1 ms | 1.037 | 1.73 s ± 115 ms | 1.75 s ± 76.2 ms | 1.028 |
| tree-matmul | 1.04 s ± 5.1 ms | 718 ms ± 6.3 ms | 0.687 | 1.97 s ± 8.1 ms | 1.40 s ± 6.1 ms | 0.707 | 379 ms ± 1.5 ms | 273 ms ± 1.4 ms | 0.722 | 886 ms ± 20.0 ms | 772 ms ± 18.9 ms | 0.881 |
| tree-radix | 716 ms ± 10.3 ms | 699 ms ± 4.8 ms | 0.979 | 3.57 s ± 8.3 ms | 3.35 s ± 15.6 ms | 0.939 | 639 ms ± 2.5 ms | 589 ms ± 952 µs | 0.922 | 1.15 s ± 9.9 ms | 930 ms ± 15.4 ms | 0.815 |
| **geomean** | | | **0.977** | | | **0.807** | | | **0.804** | | | **0.852** |

| bench | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × | output (both) | nodes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| bfs | 1.6 MB | 1.7 MB | 1.019 | 2.3 MB | 2.6 MB | 1.134 | 14.4 MB | 14.6 MB | 1.011 | 651176970 | 14,15,32 |
| editdist | 1.6 MB | 1.7 MB | 1.010 | 2.7 MB | 3.0 MB | 1.103 | 14.8 MB | 15.0 MB | 1.016 | 2229810577 | 04,1b,1c |
| gameoflife | 1.7 MB | 1.7 MB | 1.009 | 2.2 MB | 2.5 MB | 1.119 | 14.8 MB | 14.9 MB | 1.002 | 2016151040 | 1d,1e,1f |
| hashmap | 2.0 MB | 1.9 MB | 0.953 | 8.6 MB | 6.9 MB | 0.803 | 14.5 MB | 14.6 MB | 1.003 | 1307803744 | 20,21,22 |
| histogram | 67.8 MB | 67.8 MB | 1.000 | 75.0 MB | 75.4 MB | 1.005 | 81.0 MB | 81.9 MB | 1.011 | 122845198 | 23,24,25 |
| kmeans | 9.3 MB | 7.9 MB | 0.855 | 11.0 MB | 10.5 MB | 0.956 | 14.7 MB | 16.7 MB | 1.136 | 1616398086 | 26,27,28 |
| lexer | 1.6 MB | 1.7 MB | 1.029 | 2.6 MB | 3.4 MB | 1.335 | 14.6 MB | 15.2 MB | 1.043 | 2401049475 | 29,2a,2b |
| mandelbrot | 1.8 MB | 1.8 MB | 1.000 | 2.5 MB | 3.1 MB | 1.247 | 14.6 MB | 14.7 MB | 1.012 | 3101455856 | 2c,2d,2e |
| merkle | 130 MB | 130 MB | 1.000 | 130 MB | 131 MB | 1.004 | 14.7 MB | 14.8 MB | 1.009 | 3104235417 | 2f,30,31 |
| nbody | 1.7 MB | 1.8 MB | 1.009 | 2.2 MB | 2.9 MB | 1.285 | 14.7 MB | 14.8 MB | 1.011 | 3516450380 | 32,33,34 |
| queens | 1.6 MB | 1.6 MB | 1.010 | 2.2 MB | 2.7 MB | 1.241 | 14.6 MB | 14.5 MB | 0.994 | 2063750025 | 35,36,37 |
| raytrace | 1.7 MB | 1.7 MB | 1.009 | 2.2 MB | 2.5 MB | 1.141 | 14.7 MB | 14.7 MB | 1.000 | 1924309504 | 38,39,3a |
| symreg | 1.6 MB | 1.7 MB | 1.010 | 2.6 MB | 2.9 MB | 1.107 | 14.7 MB | 15.1 MB | 1.024 | 2383953211 | 3b,3c,3d |
| terrain | 1.7 MB | 1.7 MB | 1.000 | 3.0 MB | 3.2 MB | 1.085 | 14.6 MB | 14.8 MB | 1.014 | 2572468224 | 3e,3f,40 |
| tree-bitonic | 132 MB | 132 MB | 1.000 | 142 MB | 141 MB | 0.993 | 14.6 MB | 15.0 MB | 1.028 | 3787129428 | 41,42,43 |
| tree-matmul | 2.4 MB | 2.4 MB | 1.007 | 14.6 MB | 14.8 MB | 1.007 | 14.9 MB | 15.9 MB | 1.070 | 3797651056 | 44,45,46 |
| tree-radix | 651 MB | 651 MB | 1.000 | 657 MB | 658 MB | 1.001 | 14.7 MB | 15.5 MB | 1.058 | 1998173798 | 47,48,49 |
| **geomean** | | | **0.995** | | | **1.084** | | | **1.025** | | |

Checker benches (`bench/checker`):

| bench | main | int | × | runs/side | node |
|---|---:|---:|---:|---:|---|
| compute_1600 | 492 ms ± 4.5 ms | 518 ms ± 5.3 ms | 1.050 | 6 | cluster-0d |
| defs_12800 | 283 ms ± 4.8 ms | 285 ms ± 3.9 ms | 1.010 | 12 | cluster-0e |
| generics_3200 | 368 ms ± 2.7 ms | 378 ms ± 2.7 ms | 1.028 | 8 | cluster-0f |
| proofs_3200 | 760 ms ± 31.3 ms | 772 ms ± 31.5 ms | 1.017 | 6 | cluster-12 |
| trees_400 | 596 ms ± 1.5 ms | 602 ms ± 2.4 ms | 1.010 | 6 | cluster-13 |
| **geomean** | | | **1.023** | | |

## Benchmark collection

Ratios are integration / main of the medians; geomeans over the suite's programs outside the set-apart ones (the column `with set-apart` includes them). Wins/losses: ratio below 0.97 / above 1.03.

| suite | programs | set apart | run 1T geomean | wins / losses | with set-apart | run 10T geomean (ports) | wins / losses | compile (emit+cc) geomean | emit geomean | cc geomean | RSS 1T geomean |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bend-runtime | 17 | 0 | 0.806 | 11 / 0 | 0.806 | - | - | 1.450 | 1.552 | 1.404 | 0.998 |
| osprey | 40 | 2 | 0.364 | 22 / 0 | 0.311 | 0.471 | 15 / 0 | 1.423 | 1.551 | 1.362 | 1.034 |
| perceus | 7 | 2 | 0.529 | 5 / 0 | 0.371 | - | - | 1.489 | 1.680 | 1.389 | 0.683 |
| koka-extra | 17 | 10 | 0.807 | 4 / 0 | 0.050 | - | - | 1.386 | 1.622 | 1.285 | 0.913 |
| awfy | 15 | 15 | - | 0 / 0 | 0.006 | - | - | - | - | - | - |
| kostya | 6 | 0 | 0.659 | 6 / 0 | 0.659 | - | - | 1.788 | 1.878 | 1.789 | 0.960 |
| clbg | 10 | 1 | 0.781 | 6 / 0 | 0.491 | - | - | 1.483 | 1.719 | 1.373 | 0.909 |
| parallel-ml | 81 | 1 | 0.669 | 74 / 0 | 0.637 | 0.670 | 72 / 0 | 1.476 | 1.875 | 1.325 | 1.003 |
| polybench | 30 | 0 | 0.581 | 25 / 0 | 0.581 | - | - | 1.581 | 1.767 | 1.494 | 1.003 |
| respelled | 10 | 0 | 0.605 | 7 / 0 | 0.605 | - | - | 1.393 | 1.564 | 1.314 | 0.993 |
| closures | 14 | 0 | 0.279 | 11 / 0 | 0.279 | - | - | 1.414 | 1.676 | 1.312 | 1.009 |
| calx | 10 | 0 | 0.813 | 6 / 1 | 0.813 | 0.976 | 1 / 0 | 1.549 | 1.802 | 1.452 | 0.945 |
| scimark | 5 | 0 | 0.755 | 3 / 0 | 0.755 | - | - | 1.620 | 1.872 | 1.483 | 1.029 |
| **all** | 262 | 31 | 0.579 | 180 / 1 | 0.353 | 0.640 | 88 / 0 | 1.482 | 1.732 | 1.378 | 0.989 |
| all without § | 241 | 20 | 0.678 | 170 / 1 | 0.500 | 0.712 | 83 / 0 | 1.483 | 1.736 | 1.377 | 0.985 |

§ programs: osprey/coins/bend-par/coins.bend, osprey/coins/bend/coins.bend, osprey/fib/bend-par/fib.bend, osprey/fib/bend/fib.bend, osprey/pascal/bend-par/pascal.bend, osprey/pascal/bend/pascal.bend, osprey/tak/bend-par/tak.bend, osprey/tak/bend/tak.bend, parallel-ml/fib/main.bend, respelled/pascal/main.bend

Per program (× bold: run time; "runs" = timed runs per side of the 1-thread cell; compile = emit + clang medians; RSS = peak at one thread):

<details><summary>bend-runtime (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 3.48 s ± 1.8 ms | 3.45 s ± 1.2 ms | **0.991** | 6 | 251 ms | 361 ms | 1.440 | 1.6 MB | 1.6 MB | 28 |
| editdist | 2.44 s ± 333 µs | 1.89 s ± 769 µs | **0.775** | 6 | 284 ms | 384 ms | 1.348 | 1.6 MB | 1.7 MB | 51 |
| gameoflife | 7.29 s ± 50.3 ms | 5.39 s ± 8.7 ms | **0.739** | 6 | 254 ms | 393 ms | 1.549 | 1.7 MB | 1.7 MB | 29 |
| hashmap | 2.19 s ± 3.6 ms | 948 ms ± 10.6 ms | **0.432** | 6 | 251 ms | 361 ms | 1.440 | 2.0 MB | 1.9 MB | 37 |
| histogram | 1.49 s ± 3.9 ms | 1.15 s ± 1.5 ms | **0.770** | 6 | 330 ms | 508 ms | 1.539 | 67.8 MB | 67.8 MB | 30 |
| kmeans | 3.89 s ± 18.3 ms | 3.93 s ± 7.7 ms | **1.009** | 6 | 295 ms | 427 ms | 1.450 | 9.3 MB | 7.9 MB | 2a |
| lexer | 2.05 s ± 32.4 ms | 1.60 s ± 2.9 ms | **0.777** | 6 | 253 ms | 388 ms | 1.535 | 1.6 MB | 1.7 MB | 53 |
| mandelbrot | 4.44 s ± 27.1 ms | 2.54 s ± 1.2 ms | **0.573** | 6 | 269 ms | 392 ms | 1.461 | 1.8 MB | 1.8 MB | 2b |
| merkle | 4.17 s ± 21.4 ms | 4.16 s ± 765 µs | **1.000** | 6 | 289 ms | 394 ms | 1.365 | 130 MB | 130 MB | 2c |
| nbody | 4.97 s ± 479 µs | 4.80 s ± 847 µs | **0.967** | 6 | 309 ms | 423 ms | 1.369 | 1.8 MB | 1.8 MB | 4e |
| queens | 5.06 s ± 23.4 ms | 3.70 s ± 6.3 ms | **0.731** | 6 | 268 ms | 372 ms | 1.386 | 1.6 MB | 1.6 MB | 22 |
| raytrace | 4.16 s ± 5.6 ms | 4.16 s ± 2.8 ms | **1.000** | 6 | 293 ms | 405 ms | 1.384 | 1.7 MB | 1.7 MB | 2d |
| symreg | 2.74 s ± 3.2 ms | 1.81 s ± 7.5 ms | **0.660** | 6 | 268 ms | 385 ms | 1.439 | 1.7 MB | 1.7 MB | 55 |
| terrain | 2.05 s ± 4.6 ms | 2.00 s ± 3.1 ms | **0.974** | 6 | 272 ms | 415 ms | 1.525 | 1.7 MB | 1.7 MB | 4f |
| tree-bitonic | 4.87 s ± 22.4 ms | 4.92 s ± 89.3 ms | **1.002** | 6 | 251 ms | 354 ms | 1.408 | 132 MB | 132 MB | 5c |
| tree-matmul | 1.96 s ± 11.7 ms | 1.39 s ± 7.2 ms | **0.708** | 6 | 302 ms | 430 ms | 1.422 | 2.4 MB | 2.4 MB | 2e |
| tree-radix | 3.57 s ± 20.2 ms | 3.36 s ± 11.9 ms | **0.943** | 6 | 260 ms | 422 ms | 1.622 | 651 MB | 651 MB | 58 |

</details>

<details><summary>osprey (40 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ackermann/bend/ackermann | 24.9 ms ± 2.3 ms | 16.3 ms ± 25 µs | **0.617** | 90 |  |  |  | 216 ms | 312 ms | 1.445 | 1.6 MB | 1.7 MB | 46 |
| binarytrees/bend-par/binarytrees † | 63.2 ms ± 806 µs | 1.0 ms ± 23 µs | **0.016** | 48 | 186 ms ± 2.5 ms | 1.1 ms ± 37 µs | **0.006** | 231 ms | 331 ms | 1.431 | 1.6 MB | 1.6 MB | 4d |
| binarytrees/bend/binarytrees † | 65.4 ms ± 1.2 ms | 1.0 ms ± 25 µs | **0.016** | 46 |  |  |  | 227 ms | 322 ms | 1.418 | 1.6 MB | 1.6 MB | 8a |
| coins/bend-par/coins § | 32.6 ms ± 245 µs | 1.1 ms ± 28 µs | **0.032** | 80 | 8.2 ms ± 242 µs | 1.5 ms ± 37 µs | **0.189** | 222 ms | 325 ms | 1.462 | 1.5 MB | 2.0 MB | 4e |
| coins/bend/coins § | 34.4 ms ± 15.3 ms | 1.0 ms ± 22 µs | **0.031** | 80 |  |  |  | 219 ms | 309 ms | 1.412 | 1.5 MB | 1.6 MB | 47 |
| collatz/bend-par/collatz | 20.6 ms ± 59 µs | 11.4 ms ± 33 µs | **0.556** | 92 | 5.2 ms ± 216 µs | 3.6 ms ± 59 µs | **0.689** | 229 ms | 346 ms | 1.512 | 1.5 MB | 1.6 MB | 4f |
| collatz/bend/collatz | 20.8 ms ± 70 µs | 11.9 ms ± 64 µs | **0.573** | 94 |  |  |  | 225 ms | 302 ms | 1.344 | 1.5 MB | 1.6 MB | 71 |
| coprime/bend-par/coprime | 57.9 ms ± 69 µs | 57.8 ms ± 65 µs | **0.998** | 52 | 20.6 ms ± 729 µs | 15.2 ms ± 362 µs | **0.751** | 226 ms | 342 ms | 1.514 | 1.5 MB | 1.6 MB | 50 |
| coprime/bend/coprime | 57.7 ms ± 67 µs | 58.0 ms ± 58 µs | **1.005** | 52 |  |  |  | 219 ms | 303 ms | 1.386 | 1.5 MB | 1.6 MB | 4b |
| digitsum/bend-par/digitsum | 12.3 ms ± 130 µs | 5.0 ms ± 21 µs | **0.406** | 128 | 4.0 ms ± 824 µs | 2.3 ms ± 56 µs | **0.591** | 225 ms | 339 ms | 1.508 | 1.5 MB | 1.6 MB | 51 |
| digitsum/bend/digitsum | 12.7 ms ± 166 µs | 4.5 ms ± 39 µs | **0.357** | 130 |  |  |  | 220 ms | 294 ms | 1.338 | 1.5 MB | 1.6 MB | 48 |
| exprtree/bend/exprtree | 6.8 ms ± 32 µs | 6.2 ms ± 22 µs | **0.923** | 154 |  |  |  | 246 ms | 352 ms | 1.431 | 1.8 MB | 1.6 MB | 48 |
| factorial/bend-par/factorial | 497 ms ± 285 µs | 495 ms ± 217 µs | **0.997** | 8 | 147 ms ± 1.1 ms | 89.1 ms ± 876 µs | **0.605** | 228 ms | 342 ms | 1.498 | 1.5 MB | 1.6 MB | 52 |
| factorial/bend/factorial | 492 ms ± 111 µs | 491 ms ± 104 µs | **0.999** | 8 |  |  |  | 223 ms | 301 ms | 1.353 | 1.5 MB | 1.6 MB | 40 |
| fib/bend-par/fib § | 27.1 ms ± 383 µs | 1.0 ms ± 20 µs | **0.037** | 88 | 5.8 ms ± 73 µs | 1.4 ms ± 59 µs | **0.235** | 217 ms | 317 ms | 1.459 | 1.5 MB | 1.6 MB | 53 |
| fib/bend/fib § | 24.2 ms ± 426 µs | 1.0 ms ± 21 µs | **0.042** | 94 |  |  |  | 218 ms | 317 ms | 1.459 | 1.5 MB | 1.6 MB | 6d |
| gcdsum/bend-par/gcdsum | 69.9 ms ± 56 µs | 69.7 ms ± 57 µs | **0.997** | 44 | 23.8 ms ± 1.4 ms | 15.4 ms ± 231 µs | **0.659** | 223 ms | 329 ms | 1.477 | 1.5 MB | 1.6 MB | 54 |
| gcdsum/bend/gcdsum | 70.2 ms ± 54 µs | 69.4 ms ± 52 µs | **0.988** | 44 |  |  |  | 215 ms | 292 ms | 1.356 | 1.5 MB | 1.6 MB | 49 |
| hanoi/bend/hanoi | 42.7 ms ± 485 µs | 18.1 ms ± 295 µs | **0.425** | 68 |  |  |  | 216 ms | 320 ms | 1.485 | 1.5 MB | 1.6 MB | 21 |
| isqrt/bend-par/isqrt | 14.2 ms ± 41 µs | 8.0 ms ± 20 µs | **0.567** | 126 | 6.1 ms ± 106 µs | 3.2 ms ± 43 µs | **0.534** | 225 ms | 332 ms | 1.476 | 1.5 MB | 1.6 MB | 55 |
| isqrt/bend/isqrt | 13.2 ms ± 40 µs | 8.0 ms ± 25 µs | **0.605** | 130 |  |  |  | 219 ms | 294 ms | 1.341 | 1.5 MB | 1.6 MB | 27 |
| josephus/bend/josephus | 29.0 ms ± 39 µs | 29.0 ms ± 41 µs | **1.000** | 82 |  |  |  | 215 ms | 292 ms | 1.359 | 1.5 MB | 1.6 MB | 4a |
| listops/bend/listops-array | 1.0 ms ± 28 µs | 1.0 ms ± 20 µs | **0.990** | 300 |  |  |  | 227 ms | 325 ms | 1.437 | 1.6 MB | 1.6 MB | 6e |
| listops/bend/listops | 1.1 ms ± 21 µs | 1.1 ms ± 27 µs | **0.984** | 300 |  |  |  | 231 ms | 327 ms | 1.418 | 1.6 MB | 1.6 MB | 39 |
| mutual/bend-par/mutual | 2.7 ms ± 45 µs | 2.7 ms ± 53 µs | **0.999** | 222 | 1.9 ms ± 40 µs | 1.8 ms ± 33 µs | **0.923** | 228 ms | 339 ms | 1.485 | 1.5 MB | 1.6 MB | 56 |
| mutual/bend/mutual | 2.6 ms ± 47 µs | 2.6 ms ± 49 µs | **0.995** | 232 |  |  |  | 221 ms | 318 ms | 1.439 | 1.5 MB | 1.6 MB | 36 |
| nestedloop/bend-par/nestedloop | 37.1 ms ± 35 µs | 36.9 ms ± 31 µs | **0.995** | 74 | 12.4 ms ± 959 µs | 7.6 ms ± 249 µs | **0.628** | 230 ms | 349 ms | 1.519 | 1.5 MB | 1.6 MB | 57 |
| nestedloop/bend/nestedloop | 37.1 ms ± 43 µs | 33.2 ms ± 53 µs | **0.895** | 72 |  |  |  | 235 ms | 314 ms | 1.336 | 1.5 MB | 1.6 MB | 12 |
| pascal/bend-par/pascal § | 131 ms ± 1.2 ms | 1.0 ms ± 18 µs | **0.008** | 24 | 23.5 ms ± 184 µs | 1.4 ms ± 65 µs | **0.059** | 222 ms | 332 ms | 1.495 | 1.5 MB | 1.6 MB | 58 |
| pascal/bend/pascal § | 105 ms ± 4.9 ms | 1.0 ms ± 25 µs | **0.010** | 30 |  |  |  | 219 ms | 321 ms | 1.462 | 1.5 MB | 1.6 MB | 4b |
| powmod/bend-par/powmod | 813 ms ± 128 µs | 817 ms ± 124 µs | **1.005** | 6 | 237 ms ± 622 µs | 139 ms ± 968 µs | **0.587** | 247 ms | 374 ms | 1.512 | 1.5 MB | 1.5 MB | 5c |
| powmod/bend/powmod | 813 ms ± 124 µs | 817 ms ± 196 µs | **1.005** | 6 |  |  |  | 241 ms | 332 ms | 1.378 | 1.5 MB | 1.6 MB | 1c |
| primes/bend-par/primes | 5.5 ms ± 32 µs | 4.9 ms ± 24 µs | **0.893** | 212 | 3.0 ms ± 77 µs | 2.5 ms ± 66 µs | **0.852** | 228 ms | 347 ms | 1.522 | 1.5 MB | 1.6 MB | 6d |
| primes/bend/primes | 5.4 ms ± 31 µs | 4.9 ms ± 33 µs | **0.897** | 210 |  |  |  | 222 ms | 302 ms | 1.359 | 1.5 MB | 1.6 MB | 7b |
| tak/bend-par/tak § | 38.3 ms ± 346 µs | 1.0 ms ± 27 µs | **0.027** | 74 | 8.9 ms ± 384 µs | 1.4 ms ± 51 µs | **0.156** | 220 ms | 311 ms | 1.414 | 1.5 MB | 1.9 MB | 6e |
| tak/bend/tak § | 40.7 ms ± 361 µs | 1.0 ms ± 27 µs | **0.025** | 68 |  |  |  | 220 ms | 311 ms | 1.413 | 1.5 MB | 1.9 MB | 4c |
| textstats/bend-par/textstats | 3.6 ms ± 97 µs | 1.2 ms ± 17 µs | **0.323** | 212 | 1.9 ms ± 33 µs | 1.4 ms ± 46 µs | **0.755** | 245 ms | 330 ms | 1.346 | 1.5 MB | 1.6 MB | 71 |
| textstats/bend/textstats | 3.5 ms ± 85 µs | 1.2 ms ± 22 µs | **0.335** | 214 |  |  |  | 241 ms | 300 ms | 1.246 | 1.5 MB | 1.6 MB | 33 |
| wordfreq/bend-par/wordfreq | 1.2 ms ± 26 µs | 1.2 ms ± 24 µs | **0.972** | 278 | 1.4 ms ± 43 µs | 1.4 ms ± 47 µs | **1.028** | 243 ms | 335 ms | 1.379 | 1.5 MB | 1.6 MB | 72 |
| wordfreq/bend/wordfreq | 1.2 ms ± 27 µs | 1.2 ms ± 29 µs | **1.002** | 270 |  |  |  | 225 ms | 306 ms | 1.359 | 1.5 MB | 1.6 MB | 83 |

</details>

<details><summary>perceus (7 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cfold | 43.4 ms ± 383 µs | 22.8 ms ± 191 µs | **0.526** | 68 | 269 ms | 363 ms | 1.350 | 33.5 MB | 33.6 MB | 4d |
| deriv | 588 ms ± 5.0 ms | 375 ms ± 4.2 ms | **0.636** | 6 | 5.04 s | 9.73 s | 1.931 | 384 MB | 273 MB | 4e |
| nqueens | 886 ms ± 3.5 ms | 716 ms ± 3.2 ms | **0.809** | 6 | 247 ms | 383 ms | 1.553 | 94.9 MB | 78.2 MB | 4f |
| rbtree-ck-unsafe ‡ | 2.35 s ± 3.7 ms | 432 ms ± 1.6 ms | **0.184** | 6 | 326 ms | 382 ms | 1.171 | 2581 MB | 130 MB | 46 |
| rbtree-ck ‡ | 3.32 s ± 7.1 ms | 421 ms ± 2.0 ms | **0.127** | 6 | 399 ms | 420 ms | 1.053 | 3677 MB | 130 MB | 3d |
| rbtree-unsafe | 640 ms ± 3.7 ms | 432 ms ± 3.2 ms | **0.674** | 6 | 275 ms | 376 ms | 1.367 | 258 MB | 130 MB | 50 |
| rbtree | 1.85 s ± 6.6 ms | 425 ms ± 4.4 ms | **0.228** | 6 | 314 ms | 416 ms | 1.323 | 258 MB | 130 MB | 51 |

</details>

<details><summary>koka-extra (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binarytrees-fbip † | 2.86 s ± 2.9 ms | 86.6 ms ± 223 µs | **0.030** | 6 | 275 ms | 424 ms | 1.543 | 65.5 MB | 65.7 MB | 7d |
| finger-tree-fip | 426 ms ± 9.8 ms | 325 ms ± 8.6 ms | **0.759** | 8 | 282 ms | 384 ms | 1.359 | 3.1 MB | 3.1 MB | 3c |
| finger-tree | 397 ms ± 7.4 ms | 303 ms ± 5.8 ms | **0.762** | 8 | 280 ms | 375 ms | 1.338 | 3.1 MB | 3.1 MB | 3d |
| hamming | 346 ms ± 2.7 ms | 347 ms ± 2.4 ms | **1.001** | 10 | 230 ms | 316 ms | 1.376 | 1.5 MB | 1.5 MB | 86 |
| lookup † | 501 ms ± 45.7 ms | 5.2 ms ± 58 µs | **0.010** | 8 | 234 ms | 342 ms | 1.462 | 32.1 MB | 16.8 MB | 81 |
| msort-fip † | 1.85 s ± 19.7 ms | 9.8 ms ± 25 µs | **0.005** | 6 | 319 ms | 444 ms | 1.394 | 7.6 MB | 5.7 MB | 7c |
| msort † | 2.85 s ± 11.3 ms | 10.5 ms ± 222 µs | **0.004** | 6 | 296 ms | 435 ms | 1.469 | 8.6 MB | 6.0 MB | 3e |
| pyth | 524 ms ± 465 µs | 526 ms ± 120 µs | **1.003** | 6 | 239 ms | 330 ms | 1.381 | 1.5 MB | 1.6 MB | 4c |
| qsort-fip † | 1.81 s ± 14.3 ms | 15.5 ms ± 23 µs | **0.009** | 6 | 279 ms | 410 ms | 1.466 | 7.6 MB | 5.8 MB | 85 |
| qsort † | 2.52 s ± 16.0 ms | 10.9 ms ± 309 µs | **0.004** | 6 | 258 ms | 378 ms | 1.465 | 8.4 MB | 7.7 MB | 52 |
| rbtree-clrs † | 1.44 s ± 462 µs | 15.6 ms ± 1.1 ms | **0.011** | 6 | 285 ms | 431 ms | 1.512 | 7.7 MB | 4.6 MB | 3f |
| rbtree-del | 1.11 s ± 4.1 ms | 540 ms ± 2.2 ms | **0.488** | 6 | 374 ms | 482 ms | 1.289 | 194 MB | 97.7 MB | 40 |
| rbtree-fip † | 1.06 s ± 938 µs | 11.6 ms ± 302 µs | **0.011** | 6 | 270 ms | 386 ms | 1.431 | 7.7 MB | 4.6 MB | 87 |
| sfib | 579 ms ± 1.7 ms | 575 ms ± 2.4 ms | **0.995** | 6 | 235 ms | 320 ms | 1.363 | 1.5 MB | 1.6 MB | 41 |
| splay | 384 ms ± 5.4 ms | 304 ms ± 5.6 ms | **0.793** | 8 | 281 ms | 455 ms | 1.619 | 45.8 MB | 45.9 MB | 79 |
| tmap-std † | 515 ms ± 14.5 ms | 2.3 ms ± 27 µs | **0.004** | 6 | 253 ms | 356 ms | 1.411 | 7.6 MB | 7.7 MB | 2b |
| tmap † | 1.27 s ± 1.8 ms | 3.5 ms ± 49 µs | **0.003** | 6 | 257 ms | 377 ms | 1.463 | 9.2 MB | 8.5 MB | 42 |

</details>

<details><summary>awfy (15 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bounce † | 350 ms ± 2.4 ms | 1.1 ms ± 36 µs | **0.003** | 10 | 255 ms | 370 ms | 1.452 | 1.5 MB | 1.6 MB | 23 |
| cd † | 716 ms ± 3.3 ms | 22.0 ms ± 261 µs | **0.031** | 6 | 566 ms | 644 ms | 1.137 | 1.8 MB | 1.7 MB | 33 |
| deltablue † | 807 ms ± 10.4 ms | 18.3 ms ± 224 µs | **0.023** | 6 | 585 ms | 816 ms | 1.394 | 8.7 MB | 8.7 MB | 24 |
| havlak † | 755 ms ± 5.5 ms | 33.0 ms ± 311 µs | **0.044** | 6 | 631 ms | 859 ms | 1.361 | 5.8 MB | 5.5 MB | 3d |
| json/list † | 867 ms ± 13.7 ms | 1.3 ms ± 40 µs | **0.001** | 6 | 1.58 s | 1.93 s | 1.223 | 3.4 MB | 2.1 MB | 72 |
| json † | 242 ms ± 38.1 ms | 105 ms ± 739 µs | **0.463** | 14 | 1.48 s | 1.49 s | 1.008 | 4.5 MB | 3.5 MB | 25 |
| list † | 695 ms ± 3.9 ms | 1.1 ms ± 24 µs | **0.002** | 6 | 269 ms | 404 ms | 1.501 | 1.5 MB | 1.6 MB | 48 |
| mandelbrot † | 839 ms ± 212 µs | 18.2 ms ± 44 µs | **0.022** | 6 | 239 ms | 333 ms | 1.395 | 1.5 MB | 1.6 MB | 36 |
| nbody † | 831 ms ± 3.2 ms | 22.3 ms ± 84 µs | **0.027** | 6 | 299 ms | 379 ms | 1.269 | 1.6 MB | 1.5 MB | 26 |
| permute † | 775 ms ± 4.7 ms | 1.1 ms ± 21 µs | **0.001** | 6 | 249 ms | 353 ms | 1.416 | 1.5 MB | 1.6 MB | 6e |
| queens † | 434 ms ± 13.7 ms | 1.1 ms ± 36 µs | **0.002** | 8 | 257 ms | 331 ms | 1.291 | 1.6 MB | 1.5 MB | 71 |
| richards † | 620 ms ± 3.0 ms | 1.4 ms ± 27 µs | **0.002** | 6 | 383 ms | 610 ms | 1.591 | 1.6 MB | 1.7 MB | 39 |
| sieve † | 832 ms ± 3.9 ms | 1.1 ms ± 32 µs | **0.001** | 6 | 247 ms | 354 ms | 1.431 | 1.6 MB | 1.6 MB | 27 |
| storage † | 732 ms ± 11.4 ms | 1.2 ms ± 25 µs | **0.002** | 6 | 258 ms | 359 ms | 1.394 | 1.7 MB | 1.7 MB | 12 |
| towers † | 628 ms ± 6.6 ms | 1.1 ms ± 37 µs | **0.002** | 6 | 261 ms | 389 ms | 1.487 | 1.5 MB | 1.6 MB | 27 |

</details>

<details><summary>kostya (6 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| base64 | 810 ms ± 2.4 ms | 708 ms ± 3.3 ms | **0.873** | 6 | 467 ms | 755 ms | 1.616 | 5.2 MB | 5.2 MB | 43 |
| bf | 4.29 s ± 32.3 ms | 3.71 s ± 14.3 ms | **0.864** | 6 | 301 ms | 465 ms | 1.543 | 1.6 MB | 1.6 MB | 43 |
| json/list | 692 ms ± 3.4 ms | 554 ms ± 2.1 ms | **0.800** | 6 | 1.25 s | 4.75 s | 3.817 | 1380 MB | 1060 MB | 45 |
| json | 102 ms ± 1.5 ms | 88.5 ms ± 692 µs | **0.872** | 30 | 773 ms | 1.11 s | 1.435 | 258 MB | 258 MB | 44 |
| matmul | 1.93 s ± 357 µs | 379 ms ± 12.4 ms | **0.194** | 6 | 278 ms | 464 ms | 1.665 | 49.7 MB | 49.8 MB | 91 |
| primes | 855 ms ± 2.2 ms | 682 ms ± 4.1 ms | **0.799** | 6 | 404 ms | 580 ms | 1.437 | 114 MB | 114 MB | 45 |

</details>

<details><summary>clbg (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binary-trees † | 1.91 s ± 8.9 ms | 14.4 ms ± 185 µs | **0.008** | 6 | 279 ms | 435 ms | 1.559 | 65.6 MB | 33.7 MB | 49 |
| fannkuch-redux | 2.08 s ± 10.9 ms | 2.01 s ± 5.4 ms | **0.970** | 6 | 296 ms | 419 ms | 1.418 | 1.6 MB | 1.6 MB | 33 |
| fasta | 1.19 s ± 15.1 ms | 1.13 s ± 9.7 ms | **0.949** | 6 | 310 ms | 482 ms | 1.555 | 1.6 MB | 1.6 MB | 82 |
| k-nucleotide | 1.11 s ± 6.7 ms | 453 ms ± 9.3 ms | **0.410** | 6 | 407 ms | 647 ms | 1.588 | 72.4 MB | 27.8 MB | 34 |
| mandelbrot | 1.07 s ± 3.9 ms | 1.06 s ± 139 µs | **0.995** | 6 | 258 ms | 371 ms | 1.436 | 1.5 MB | 1.6 MB | 57 |
| n-body | 551 ms ± 1.3 ms | 200 ms ± 1.5 ms | **0.362** | 6 | 289 ms | 393 ms | 1.359 | 1.6 MB | 1.6 MB | 35 |
| pidigits | 3.50 s ± 12.9 ms | 3.49 s ± 6.6 ms | **0.999** | 6 | 348 ms | 589 ms | 1.695 | 3.9 MB | 3.9 MB | 36 |
| regex-redux | 1.37 s ± 2.0 ms | 1.15 s ± 2.7 ms | **0.840** | 6 | 471 ms | 754 ms | 1.602 | 81.6 MB | 81.8 MB | 25 |
| reverse-complement | 559 ms ± 1.5 ms | 549 ms ± 1.3 ms | **0.981** | 6 | 384 ms | 538 ms | 1.401 | 450 MB | 450 MB | 8d |
| spectral-norm | 747 ms ± 255 µs | 720 ms ± 232 µs | **0.964** | 6 | 298 ms | 398 ms | 1.334 | 1.6 MB | 1.7 MB | 50 |

</details>

<details><summary>parallel-ml (81 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs-delayed | 1.03 s ± 4.0 ms | 827 ms ± 6.7 ms | **0.802** | 6 | 629 ms ± 3.7 ms | 267 ms ± 633 µs | **0.425** | 693 ms | 967 ms | 1.396 | 814 MB | 814 MB | 73 |
| bfs-det-dedup | 1.35 s ± 4.1 ms | 1.04 s ± 5.8 ms | **0.768** | 6 | 948 ms ± 11.4 ms | 343 ms ± 1.7 ms | **0.364** | 1.11 s | 1.42 s | 1.280 | 1106 MB | 1106 MB | 74 |
| bfs-det-priority | 1.69 s ± 14.0 ms | 1.03 s ± 3.3 ms | **0.609** | 6 | 1.28 s ± 1.2 ms | 312 ms ± 1.2 ms | **0.243** | 794 ms | 1.06 s | 1.338 | 830 MB | 830 MB | 75 |
| bfs-tree-entangled-fixed | 909 ms ± 7.4 ms | 610 ms ± 2.1 ms | **0.670** | 6 | 732 ms ± 9.9 ms | 265 ms ± 1.6 ms | **0.363** | 811 ms | 1.12 s | 1.376 | 473 MB | 473 MB | 76 |
| bfs | 1.11 s ± 2.7 ms | 864 ms ± 2.2 ms | **0.778** | 6 | 707 ms ± 3.2 ms | 284 ms ± 2.9 ms | **0.401** | 773 ms | 1.03 s | 1.329 | 814 MB | 814 MB | 77 |
| bignum-add-opt | 393 ms ± 2.8 ms | 279 ms ± 1.9 ms | **0.712** | 8 | 169 ms ± 739 µs | 151 ms ± 485 µs | **0.894** | 382 ms | 561 ms | 1.468 | 1538 MB | 1538 MB | 78 |
| bignum-add | 399 ms ± 3.4 ms | 285 ms ± 2.0 ms | **0.714** | 8 | 176 ms ± 1.1 ms | 155 ms ± 766 µs | **0.878** | 379 ms | 566 ms | 1.493 | 1538 MB | 1538 MB | 79 |
| centrality | 1.33 s ± 3.9 ms | 971 ms ± 10.0 ms | **0.731** | 6 | 918 ms ± 2.2 ms | 334 ms ± 2.1 ms | **0.364** | 1.03 s | 1.35 s | 1.304 | 616 MB | 616 MB | 7a |
| collect | 957 ms ± 2.7 ms | 469 ms ± 2.5 ms | **0.489** | 6 | 173 ms ± 1.2 ms | 96.8 ms ± 315 µs | **0.560** | 607 ms | 879 ms | 1.449 | 258 MB | 258 MB | 7b |
| dedup-entangled-fixed | 569 ms ± 2.6 ms | 425 ms ± 4.8 ms | **0.747** | 6 | 207 ms ± 5.7 ms | 159 ms ± 3.4 ms | **0.770** | 458 ms | 649 ms | 1.418 | 1282 MB | 1282 MB | 7c |
| dedup-entangled | 551 ms ± 2.3 ms | 410 ms ± 1.7 ms | **0.744** | 6 | 201 ms ± 570 µs | 152 ms ± 468 µs | **0.759** | 442 ms | 629 ms | 1.421 | 1154 MB | 1154 MB | 7d |
| dedup | 1.47 s ± 4.5 ms | 1.24 s ± 2.5 ms | **0.847** | 6 | 292 ms ± 2.2 ms | 255 ms ± 1.3 ms | **0.875** | 700 ms | 989 ms | 1.411 | 1159 MB | 1159 MB | 7e |
| delaunay-animation | 1.63 s ± 2.9 ms | 1.15 s ± 707 µs | **0.707** | 6 | 386 ms ± 9.8 ms | 261 ms ± 15.4 ms | **0.672** | 2.22 s | 2.77 s | 1.247 | 181 MB | 180 MB | 7f |
| delaunay | 2.74 s ± 5.9 ms | 2.03 s ± 8.6 ms | **0.740** | 6 | 848 ms ± 30.1 ms | 609 ms ± 29.7 ms | **0.715** | 1.32 s | 1.66 s | 1.250 | 91.2 MB | 91.2 MB | 33 |
| dense-matmul | 536 ms ± 3.2 ms | 310 ms ± 2.2 ms | **0.578** | 6 | 97.3 ms ± 280 µs | 60.3 ms ± 322 µs | **0.620** | 347 ms | 505 ms | 1.454 | 17.6 MB | 17.7 MB | 81 |
| fib § | 659 ms ± 14.5 ms | 1.1 ms ± 55 µs | **0.002** | 6 | 117 ms ± 1.2 ms | 1.4 ms ± 70 µs | **0.012** | 250 ms | 392 ms | 1.566 | 1.5 MB | 1.7 MB | 82 |
| flatten | 1.00 s ± 2.6 ms | 639 ms ± 508 µs | **0.639** | 6 | 193 ms ± 1.4 ms | 133 ms ± 946 µs | **0.685** | 587 ms | 856 ms | 1.458 | 706 MB | 706 MB | 83 |
| graphio | 448 ms ± 2.7 ms | 291 ms ± 1.4 ms | **0.648** | 8 | 132 ms ± 441 µs | 103 ms ± 302 µs | **0.777** | 797 ms | 1.08 s | 1.349 | 654 MB | 654 MB | 84 |
| grep-old | 328 ms ± 2.4 ms | 185 ms ± 301 µs | **0.566** | 10 | 71.4 ms ± 561 µs | 45.4 ms ± 419 µs | **0.634** | 640 ms | 898 ms | 1.404 | 331 MB | 331 MB | 34 |
| grep | 337 ms ± 1.7 ms | 200 ms ± 998 µs | **0.595** | 10 | 70.1 ms ± 423 µs | 48.3 ms ± 315 µs | **0.690** | 509 ms | 709 ms | 1.391 | 355 MB | 355 MB | 86 |
| high-frag | 640 ms ± 2.7 ms | 611 ms ± 3.9 ms | **0.954** | 6 | 172 ms ± 528 µs | 169 ms ± 785 µs | **0.985** | 263 ms | 402 ms | 1.531 | 1527 MB | 1528 MB | 87 |
| integrate-opt | 503 ms ± 107 µs | 503 ms ± 173 µs | **1.000** | 6 | 75.6 ms ± 428 µs | 75.0 ms ± 201 µs | **0.992** | 254 ms | 369 ms | 1.452 | 1.5 MB | 1.6 MB | 88 |
| integrate | 503 ms ± 184 µs | 503 ms ± 132 µs | **1.000** | 6 | 75.7 ms ± 421 µs | 75.1 ms ± 360 µs | **0.992** | 262 ms | 403 ms | 1.537 | 1.5 MB | 1.6 MB | 89 |
| interval-tree-old | 603 ms ± 3.9 ms | 479 ms ± 3.8 ms | **0.796** | 6 | 123 ms ± 1.2 ms | 89.9 ms ± 1.3 ms | **0.728** | 592 ms | 789 ms | 1.333 | 103 MB | 72.1 MB | 8a |
| interval-tree | 437 ms ± 3.5 ms | 287 ms ± 4.4 ms | **0.658** | 8 | 80.6 ms ± 314 µs | 53.4 ms ± 219 µs | **0.663** | 537 ms | 773 ms | 1.439 | 20.9 MB | 20.6 MB | 8b |
| linearrec-opt | 639 ms ± 797 µs | 389 ms ± 885 µs | **0.609** | 6 | 194 ms ± 666 µs | 165 ms ± 823 µs | **0.849** | 343 ms | 528 ms | 1.537 | 1538 MB | 1538 MB | 8c |
| linearrec | 639 ms ± 631 µs | 389 ms ± 667 µs | **0.608** | 6 | 194 ms ± 949 µs | 165 ms ± 651 µs | **0.852** | 343 ms | 525 ms | 1.530 | 1538 MB | 1538 MB | 8d |
| linefit-opt | 493 ms ± 2.2 ms | 408 ms ± 1.8 ms | **0.827** | 8 | 197 ms ± 1.8 ms | 170 ms ± 2.2 ms | **0.861** | 289 ms | 433 ms | 1.496 | 2050 MB | 2050 MB | 8e |
| linefit | 486 ms ± 2.9 ms | 398 ms ± 1.2 ms | **0.820** | 8 | 197 ms ± 2.1 ms | 169 ms ± 2.7 ms | **0.849** | 289 ms | 434 ms | 1.502 | 2050 MB | 2050 MB | 8f |
| low-d-decomp | 833 ms ± 2.8 ms | 650 ms ± 1.4 ms | **0.781** | 6 | 281 ms ± 1.2 ms | 242 ms ± 1.0 ms | **0.863** | 1.10 s | 1.45 s | 1.321 | 640 MB | 640 MB | 90 |
| lu | 986 ms ± 3.6 ms | 854 ms ± 6.5 ms | **0.867** | 6 | 305 ms ± 2.4 ms | 246 ms ± 5.9 ms | **0.814** | 387 ms | 567 ms | 1.466 | 17.6 MB | 17.6 MB | 91 |
| max-indep-set | 1.09 s ± 2.9 ms | 842 ms ± 3.4 ms | **0.776** | 6 | 348 ms ± 2.5 ms | 283 ms ± 3.4 ms | **0.813** | 1.24 s | 1.61 s | 1.295 | 614 MB | 614 MB | 05 |
| mcss-opt | 622 ms ± 498 µs | 612 ms ± 225 µs | **0.984** | 6 | 89.2 ms ± 525 µs | 86.7 ms ± 311 µs | **0.972** | 293 ms | 433 ms | 1.476 | 514 MB | 514 MB | 06 |
| mcss | 621 ms ± 355 µs | 615 ms ± 508 µs | **0.991** | 6 | 89.5 ms ± 450 µs | 87.1 ms ± 503 µs | **0.972** | 270 ms | 393 ms | 1.455 | 514 MB | 514 MB | 07 |
| msort-int32 | 1.74 s ± 4.6 ms | 1.07 s ± 219 µs | **0.613** | 6 | 294 ms ± 1.1 ms | 184 ms ± 1.1 ms | **0.626** | 391 ms | 583 ms | 1.490 | 386 MB | 386 MB | 09 |
| msort-strings | 1.28 s ± 4.6 ms | 812 ms ± 2.1 ms | **0.636** | 6 | 347 ms ± 2.7 ms | 248 ms ± 493 µs | **0.714** | 445 ms | 627 ms | 1.410 | 306 MB | 306 MB | 0a |
| msort | 1.76 s ± 2.6 ms | 1.07 s ± 258 µs | **0.605** | 6 | 294 ms ± 1.1 ms | 184 ms ± 541 µs | **0.627** | 392 ms | 570 ms | 1.453 | 386 MB | 386 MB | 0b |
| nearest-nbrs | 499 ms ± 3.0 ms | 449 ms ± 5.0 ms | **0.896** | 8 | 134 ms ± 1.8 ms | 109 ms ± 1.4 ms | **0.812** | 594 ms | 808 ms | 1.359 | 50.1 MB | 48.2 MB | 6d |
| nqueens-simple | 1.11 s ± 4.6 ms | 1.08 s ± 1.8 ms | **0.966** | 6 | 180 ms ± 1.4 ms | 169 ms ± 1.0 ms | **0.939** | 259 ms | 416 ms | 1.604 | 1.5 MB | 1.6 MB | 0c |
| nqueens | 1.12 s ± 4.1 ms | 1.06 s ± 1.1 ms | **0.947** | 6 | 189 ms ± 1.4 ms | 173 ms ± 1.7 ms | **0.909** | 264 ms | 408 ms | 1.543 | 1.5 MB | 1.6 MB | 0d |
| ocaml-binarytrees5 † | 1.77 s ± 6.0 ms | 20.8 ms ± 114 µs | **0.012** | 6 | 535 ms ± 5.5 ms | 18.3 ms ± 447 µs | **0.034** | 290 ms | 458 ms | 1.578 | 65.6 MB | 33.6 MB | 0e |
| ocaml-game-of-life-pure | 1.08 s ± 1.8 ms | 210 ms ± 1.4 ms | **0.194** | 6 | 211 ms ± 375 µs | 52.0 ms ± 278 µs | **0.247** | 301 ms | 493 ms | 1.637 | 9.6 MB | 9.7 MB | 0f |
| ocaml-game-of-life | 1.21 s ± 947 µs | 198 ms ± 1.2 ms | **0.163** | 6 | 239 ms ± 5.1 ms | 44.5 ms ± 158 µs | **0.188** | 301 ms | 493 ms | 1.640 | 9.6 MB | 9.6 MB | 21 |
| ocaml-lu-decomp | 1.45 s ± 3.1 ms | 759 ms ± 3.6 ms | **0.523** | 6 | 379 ms ± 392 µs | 205 ms ± 344 µs | **0.540** | 311 ms | 481 ms | 1.544 | 33.6 MB | 49.6 MB | 35 |
| ocaml-mandelbrot | 1.95 s ± 382 µs | 1.85 s ± 284 µs | **0.951** | 6 | 354 ms ± 526 µs | 340 ms ± 2.6 ms | **0.961** | 282 ms | 445 ms | 1.579 | 33.6 MB | 33.6 MB | 12 |
| ocaml-nbody-imm | 1.51 s ± 350 µs | 686 ms ± 168 µs | **0.456** | 6 | 207 ms ± 658 µs | 126 ms ± 357 µs | **0.607** | 324 ms | 479 ms | 1.480 | 1.6 MB | 1.6 MB | 13 |
| ocaml-nbody-packed | 1.53 s ± 133 µs | 780 ms ± 338 µs | **0.511** | 6 | 306 ms ± 1.9 ms | 176 ms ± 1.5 ms | **0.576** | 316 ms | 543 ms | 1.719 | 1.6 MB | 1.6 MB | 1b |
| ocaml-nbody | 1.54 s ± 1.2 ms | 682 ms ± 533 µs | **0.442** | 6 | 270 ms ± 1.5 ms | 140 ms ± 304 µs | **0.521** | 372 ms | 606 ms | 1.631 | 1.6 MB | 1.6 MB | 14 |
| palindrome | 657 ms ± 173 ms | 218 ms ± 2.4 ms | **0.372** | 6 | 90.6 ms ± 1.0 ms | 40.5 ms ± 171 µs | **0.447** | 610 ms | 822 ms | 1.348 | 17.7 MB | 17.7 MB | 40 |
| parens | 140 ms ± 795 µs | 130 ms ± 411 µs | **0.926** | 22 | 46.3 ms ± 282 µs | 43.8 ms ± 353 µs | **0.945** | 275 ms | 405 ms | 1.473 | 514 MB | 514 MB | 45 |
| primes-blocked | 424 ms ± 1.4 ms | 335 ms ± 2.7 ms | **0.791** | 8 | 146 ms ± 882 µs | 121 ms ± 607 µs | **0.826** | 410 ms | 619 ms | 1.510 | 1090 MB | 1090 MB | 15 |
| primes-segmented | 557 ms ± 1.8 ms | 550 ms ± 1.8 ms | **0.987** | 6 | 124 ms ± 489 µs | 123 ms ± 698 µs | **0.997** | 346 ms | 528 ms | 1.527 | 141 MB | 141 MB | 16 |
| primes-simple-bool | 903 ms ± 5.9 ms | 861 ms ± 6.8 ms | **0.954** | 6 | 911 ms ± 6.9 ms | 285 ms ± 7.9 ms | **0.312** | 402 ms | 625 ms | 1.554 | 546 MB | 546 MB | 1f |
| primes | 926 ms ± 4.4 ms | 870 ms ± 10.4 ms | **0.934** | 6 | 924 ms ± 9.2 ms | 291 ms ± 3.4 ms | **0.317** | 401 ms | 624 ms | 1.555 | 546 MB | 546 MB | 36 |
| pure-msort-int32 | 801 ms ± 2.8 ms | 496 ms ± 494 µs | **0.619** | 6 | 135 ms ± 996 µs | 90.8 ms ± 537 µs | **0.673** | 383 ms | 568 ms | 1.484 | 194 MB | 194 MB | 19 |
| pure-msort-strings | 1.30 s ± 9.2 ms | 799 ms ± 2.5 ms | **0.615** | 6 | 341 ms ± 2.3 ms | 246 ms ± 1.1 ms | **0.723** | 448 ms | 630 ms | 1.404 | 306 MB | 306 MB | 0d |
| pure-msort | 798 ms ± 1.0 ms | 496 ms ± 502 µs | **0.622** | 6 | 135 ms ± 590 µs | 90.3 ms ± 547 µs | **0.670** | 398 ms | 588 ms | 1.477 | 194 MB | 194 MB | 0e |
| pure-nn | 437 ms ± 3.8 ms | 379 ms ± 2.8 ms | **0.871** | 8 | 177 ms ± 2.2 ms | 141 ms ± 1.0 ms | **0.795** | 577 ms | 782 ms | 1.355 | 66.2 MB | 58.2 MB | 3f |
| pure-quickhull | 730 ms ± 1.7 ms | 612 ms ± 3.7 ms | **0.839** | 6 | 166 ms ± 1.5 ms | 143 ms ± 556 µs | **0.858** | 476 ms | 754 ms | 1.586 | 734 MB | 734 MB | 2e |
| pure-skyline | 871 ms ± 11.8 ms | 683 ms ± 8.5 ms | **0.789** | 6 | 200 ms ± 1.9 ms | 179 ms ± 2.5 ms | **0.898** | 753 ms | 1.10 s | 1.463 | 250 MB | 250 MB | 1b |
| quickhull | 738 ms ± 2.8 ms | 617 ms ± 2.5 ms | **0.837** | 6 | 168 ms ± 1.4 ms | 144 ms ± 521 µs | **0.859** | 457 ms | 696 ms | 1.522 | 734 MB | 734 MB | 34 |
| random | 216 ms ± 1.3 ms | 199 ms ± 456 µs | **0.926** | 14 | 154 ms ± 960 µs | 152 ms ± 520 µs | **0.992** | 286 ms | 457 ms | 1.594 | 1026 MB | 1026 MB | 1c |
| range-tree | 2.17 s ± 5.0 ms | 1.99 s ± 5.4 ms | **0.917** | 6 | 692 ms ± 3.9 ms | 592 ms ± 3.5 ms | **0.857** | 740 ms | 1.43 s | 1.932 | 1330 MB | 1331 MB | 1c |
| raytracer | 934 ms ± 2.5 ms | 724 ms ± 6.7 ms | **0.774** | 6 | 161 ms ± 863 µs | 126 ms ± 1.5 ms | **0.784** | 421 ms | 620 ms | 1.471 | 5.7 MB | 5.7 MB | 0f |
| reverb | 708 ms ± 3.4 ms | 544 ms ± 1.3 ms | **0.768** | 6 | 229 ms ± 1.7 ms | 195 ms ± 2.4 ms | **0.847** | 477 ms | 768 ms | 1.609 | 781 MB | 781 MB | 31 |
| samplesort | 857 ms ± 6.0 ms | 759 ms ± 4.8 ms | **0.886** | 6 | 139 ms ± 1.1 ms | 122 ms ± 992 µs | **0.878** | 621 ms | 850 ms | 1.367 | 162 MB | 162 MB | 15 |
| seam-carve-index | 733 ms ± 65.9 ms | 679 ms ± 2.3 ms | **0.960** | 6 | 400 ms ± 1.4 ms | 367 ms ± 1.7 ms | **0.920** | 394 ms | 641 ms | 1.627 | 33.6 MB | 33.7 MB | 1d |
| seam-carve | 886 ms ± 1.5 ms | 829 ms ± 1.8 ms | **0.934** | 6 | 288 ms ± 1.5 ms | 250 ms ± 3.9 ms | **0.869** | 391 ms | 622 ms | 1.592 | 25.6 MB | 25.7 MB | 3a |
| shuf | 507 ms ± 2.1 ms | 437 ms ± 1.6 ms | **0.863** | 6 | 263 ms ± 2.2 ms | 214 ms ± 1.2 ms | **0.813** | 658 ms | 906 ms | 1.378 | 678 MB | 678 MB | 3c |
| skyline | 869 ms ± 13.5 ms | 666 ms ± 5.7 ms | **0.769** | 6 | 203 ms ± 2.1 ms | 180 ms ± 2.3 ms | **0.887** | 757 ms | 1.10 s | 1.455 | 250 MB | 250 MB | 1e |
| sparse-mxv-opt | 450 ms ± 5.0 ms | 326 ms ± 3.8 ms | **0.724** | 8 | 178 ms ± 1.4 ms | 153 ms ± 1.3 ms | **0.856** | 321 ms | 459 ms | 1.427 | 2066 MB | 2066 MB | 24 |
| sparse-mxv | 452 ms ± 5.5 ms | 330 ms ± 4.4 ms | **0.730** | 8 | 178 ms ± 1.3 ms | 156 ms ± 793 µs | **0.882** | 324 ms | 461 ms | 1.425 | 2066 MB | 2066 MB | 2a |
| subset-sum | 591 ms ± 4.3 ms | 517 ms ± 3.2 ms | **0.874** | 6 | 303 ms ± 3.6 ms | 279 ms ± 785 µs | **0.924** | 351 ms | 545 ms | 1.552 | 2050 MB | 2050 MB | 1f |
| suffix-array | 1.10 s ± 4.0 ms | 790 ms ± 833 µs | **0.716** | 6 | 215 ms ± 641 µs | 161 ms ± 515 µs | **0.750** | 611 ms | 881 ms | 1.442 | 514 MB | 514 MB | 20 |
| tape-delay | 521 ms ± 1.1 ms | 466 ms ± 1.0 ms | **0.895** | 6 | 318 ms ± 974 µs | 297 ms ± 599 µs | **0.932** | 386 ms | 614 ms | 1.590 | 1027 MB | 1027 MB | 21 |
| tinykaboom | 706 ms ± 1.8 ms | 702 ms ± 3.0 ms | **0.995** | 6 | 116 ms ± 1.6 ms | 115 ms ± 1.6 ms | **0.984** | 323 ms | 552 ms | 1.705 | 2.1 MB | 2.2 MB | 2d |
| to-gif | 1.26 s ± 6.8 ms | 909 ms ± 9.2 ms | **0.721** | 6 | 668 ms ± 15.3 ms | 556 ms ± 6.3 ms | **0.828** | 541 ms | 915 ms | 1.691 | 130 MB | 130 MB | 56 |
| tokens | 287 ms ± 2.0 ms | 244 ms ± 1.5 ms | **0.852** | 12 | 129 ms ± 850 µs | 106 ms ± 290 µs | **0.815** | 334 ms | 511 ms | 1.529 | 578 MB | 578 MB | 13 |
| triangle-count | 457 ms ± 2.3 ms | 413 ms ± 4.3 ms | **0.906** | 8 | 159 ms ± 2.2 ms | 143 ms ± 715 µs | **0.909** | 373 ms | 552 ms | 1.477 | 138 MB | 138 MB | 28 |
| wc-opt | 199 ms ± 1.5 ms | 127 ms ± 885 µs | **0.639** | 16 | 55.6 ms ± 289 µs | 42.1 ms ± 308 µs | **0.758** | 284 ms | 436 ms | 1.535 | 514 MB | 514 MB | 22 |
| wc | 200 ms ± 1.2 ms | 128 ms ± 1.2 ms | **0.636** | 16 | 56.0 ms ± 359 µs | 42.4 ms ± 329 µs | **0.757** | 284 ms | 436 ms | 1.534 | 514 MB | 514 MB | 46 |

</details>

<details><summary>polybench (30 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2mm | 948 ms ± 1.2 ms | 905 ms ± 540 µs | **0.956** | 6 | 298 ms | 487 ms | 1.631 | 25.6 MB | 25.6 MB | 52 |
| 3mm | 1.53 s ± 509 µs | 1.45 s ± 133 µs | **0.950** | 6 | 303 ms | 467 ms | 1.544 | 37.6 MB | 37.6 MB | 90 |
| adi | 867 ms ± 73 µs | 862 ms ± 234 µs | **0.995** | 6 | 284 ms | 431 ms | 1.521 | 17.6 MB | 17.6 MB | 13 |
| atax | 98.2 ms ± 457 µs | 75.9 ms ± 183 µs | **0.774** | 32 | 268 ms | 400 ms | 1.492 | 258 MB | 258 MB | 37 |
| bicg | 82.3 ms ± 809 µs | 72.5 ms ± 264 µs | **0.883** | 38 | 278 ms | 425 ms | 1.530 | 258 MB | 258 MB | 24 |
| cholesky | 639 ms ± 1.0 ms | 189 ms ± 1.1 ms | **0.296** | 6 | 274 ms | 479 ms | 1.750 | 9.5 MB | 9.6 MB | 4a |
| correlation | 747 ms ± 51.6 ms | 234 ms ± 10.9 ms | **0.328** | 6 | 283 ms | 539 ms | 1.906 | 17.6 MB | 17.6 MB | 53 |
| covariance | 747 ms ± 42.4 ms | 238 ms ± 12.0 ms | **0.332** | 6 | 273 ms | 513 ms | 1.878 | 17.6 MB | 17.6 MB | 2a |
| deriche | 441 ms ± 10.0 ms | 426 ms ± 16.3 ms | **0.969** | 8 | 285 ms | 422 ms | 1.482 | 514 MB | 514 MB | 20 |
| doitgen | 1.71 s ± 1.5 ms | 578 ms ± 5.1 ms | **0.340** | 6 | 276 ms | 464 ms | 1.682 | 66.1 MB | 66.1 MB | 54 |
| durbin | 826 ms ± 2.9 ms | 504 ms ± 1.2 ms | **0.610** | 6 | 270 ms | 410 ms | 1.517 | 2.3 MB | 2.3 MB | 0e |
| fdtd-2d | 704 ms ± 2.7 ms | 209 ms ± 1.7 ms | **0.296** | 6 | 292 ms | 477 ms | 1.632 | 25.6 MB | 25.6 MB | 04 |
| floyd-warshall | 1.07 s ± 1.7 ms | 250 ms ± 3.2 ms | **0.232** | 6 | 261 ms | 396 ms | 1.520 | 17.5 MB | 17.6 MB | 03 |
| gemm | 366 ms ± 1.9 ms | 84.4 ms ± 324 µs | **0.231** | 10 | 279 ms | 439 ms | 1.574 | 25.5 MB | 25.6 MB | 3f |
| gemver | 392 ms ± 10.7 ms | 334 ms ± 13.3 ms | **0.845** | 8 | 293 ms | 485 ms | 1.657 | 514 MB | 514 MB | 55 |
| gesummv | 121 ms ± 978 µs | 114 ms ± 331 µs | **0.938** | 26 | 273 ms | 408 ms | 1.495 | 514 MB | 514 MB | 76 |
| gramschmidt | 687 ms ± 4.6 ms | 669 ms ± 14.1 ms | **0.964** | 6 | 284 ms | 438 ms | 1.540 | 25.5 MB | 25.6 MB | 8c |
| heat-3d | 1.43 s ± 2.2 ms | 450 ms ± 3.1 ms | **0.314** | 6 | 282 ms | 426 ms | 1.512 | 17.5 MB | 17.6 MB | 06 |
| jacobi-1d | 782 ms ± 2.2 ms | 250 ms ± 787 µs | **0.320** | 6 | 264 ms | 394 ms | 1.494 | 2.0 MB | 2.1 MB | 05 |
| jacobi-2d | 830 ms ± 3.7 ms | 195 ms ± 788 µs | **0.234** | 6 | 273 ms | 416 ms | 1.522 | 17.5 MB | 17.6 MB | 56 |
| lu | 720 ms ± 3.9 ms | 266 ms ± 2.7 ms | **0.370** | 6 | 274 ms | 483 ms | 1.767 | 9.5 MB | 9.6 MB | 07 |
| ludcmp | 718 ms ± 2.2 ms | 267 ms ± 2.3 ms | **0.372** | 6 | 287 ms | 510 ms | 1.779 | 9.6 MB | 9.6 MB | 57 |
| mvt | 191 ms ± 7.1 ms | 181 ms ± 6.7 ms | **0.920** | 16 | 287 ms | 444 ms | 1.550 | 258 MB | 258 MB | 34 |
| nussinov | 985 ms ± 4.0 ms | 972 ms ± 8.5 ms | **0.989** | 6 | 264 ms | 387 ms | 1.462 | 33.6 MB | 33.6 MB | 73 |
| seidel-2d | 972 ms ± 105 µs | 954 ms ± 82 µs | **0.982** | 6 | 263 ms | 400 ms | 1.522 | 5.5 MB | 5.6 MB | 3c |
| symm | 385 ms ± 2.2 ms | 383 ms ± 1.7 ms | **0.995** | 8 | 280 ms | 429 ms | 1.531 | 21.6 MB | 21.6 MB | 42 |
| syr2k | 528 ms ± 3.0 ms | 489 ms ± 5.0 ms | **0.924** | 6 | 282 ms | 438 ms | 1.554 | 25.6 MB | 25.6 MB | 28 |
| syrk | 765 ms ± 2.3 ms | 748 ms ± 2.5 ms | **0.977** | 6 | 274 ms | 426 ms | 1.554 | 33.6 MB | 33.6 MB | 58 |
| trisolv | 41.0 ms ± 182 µs | 34.3 ms ± 182 µs | **0.838** | 68 | 263 ms | 382 ms | 1.454 | 258 MB | 258 MB | 2e |
| trmm | 382 ms ± 38.2 ms | 311 ms ± 25.8 ms | **0.783** | 10 | 271 ms | 409 ms | 1.508 | 13.6 MB | 13.6 MB | 5c |

</details>

<details><summary>respelled (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| exprtree | 3.0 ms ± 46 µs | 2.1 ms ± 25 µs | **0.689** | 216 | 242 ms | 343 ms | 1.417 | 1.9 MB | 1.6 MB | 23 |
| factorial | 48.7 ms ± 33 µs | 48.7 ms ± 29 µs | **1.000** | 60 | 217 ms | 308 ms | 1.421 | 1.5 MB | 1.6 MB | 6d |
| isqrt | 10.7 ms ± 36 µs | 8.0 ms ± 25 µs | **0.749** | 148 | 219 ms | 293 ms | 1.341 | 1.5 MB | 1.6 MB | 31 |
| listops | 1.1 ms ± 27 µs | 1.1 ms ± 25 µs | **0.982** | 298 | 225 ms | 311 ms | 1.383 | 1.6 MB | 1.6 MB | 89 |
| mutual | 11.1 ms ± 216 µs | 10.2 ms ± 78 µs | **0.912** | 108 | 218 ms | 312 ms | 1.434 | 1.5 MB | 1.6 MB | 2d |
| pascal § | 42.5 ms ± 411 µs | 1.0 ms ± 28 µs | **0.024** | 68 | 220 ms | 333 ms | 1.512 | 1.5 MB | 1.6 MB | 6e |
| powmod | 55.2 ms ± 47 µs | 54.7 ms ± 39 µs | **0.992** | 54 | 277 ms | 331 ms | 1.195 | 1.5 MB | 1.6 MB | 1e |
| queens/r1 | 4.40 s ± 5.7 ms | 3.64 s ± 2.0 ms | **0.828** | 6 | 261 ms | 372 ms | 1.424 | 1.7 MB | 1.6 MB | 8b |
| queens/r2 | 4.56 s ± 32.6 ms | 3.85 s ± 4.7 ms | **0.846** | 6 | 259 ms | 367 ms | 1.417 | 1.7 MB | 1.6 MB | 77 |
| queens/r3 | 4.26 s ± 25.0 ms | 3.64 s ± 3.0 ms | **0.854** | 6 | 256 ms | 360 ms | 1.408 | 1.6 MB | 1.7 MB | 71 |

</details>

<details><summary>closures (14 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cps/helpers | 313 ms ± 492 µs | 310 ms ± 140 µs | **0.990** | 10 | 244 ms | 352 ms | 1.440 | 1.5 MB | 1.6 MB | 37 |
| cps | 327 ms ± 366 µs | 311 ms ± 464 µs | **0.951** | 10 | 249 ms | 354 ms | 1.423 | 1.5 MB | 1.6 MB | 88 |
| delaunay-animation | 5.07 s ± 10.7 ms | 1.16 s ± 1.5 ms | **0.229** | 6 | 2.28 s | 2.81 s | 1.233 | 185 MB | 180 MB | 54 |
| mapfold | 189 ms ± 1.9 ms | 46.6 ms ± 648 µs | **0.246** | 16 | 250 ms | 344 ms | 1.378 | 1.5 MB | 1.6 MB | 8c |
| palindrome | 3.43 s ± 12.4 ms | 134 ms ± 1.7 ms | **0.039** | 6 | 669 ms | 853 ms | 1.274 | 17.9 MB | 17.7 MB | 8f |
| pfor/helpers | 62.3 ms ± 583 µs | 52.5 ms ± 365 µs | **0.844** | 48 | 268 ms | 394 ms | 1.473 | 258 MB | 258 MB | 38 |
| pfor | 825 ms ± 2.0 ms | 54.2 ms ± 536 µs | **0.066** | 6 | 267 ms | 397 ms | 1.487 | 258 MB | 258 MB | 8e |
| pipeline/helpers | 48.6 ms ± 1.1 ms | 46.7 ms ± 431 µs | **0.973** | 62 | 244 ms | 348 ms | 1.426 | 1.5 MB | 1.6 MB | 39 |
| pipeline | 366 ms ± 777 µs | 46.3 ms ± 353 µs | **0.126** | 10 | 255 ms | 354 ms | 1.389 | 1.6 MB | 1.6 MB | 89 |
| search/helpers | 165 ms ± 1.2 ms | 101 ms ± 977 µs | **0.614** | 18 | 253 ms | 402 ms | 1.584 | 1.5 MB | 1.6 MB | 3a |
| search | 451 ms ± 2.8 ms | 100 ms ± 1.0 ms | **0.221** | 8 | 268 ms | 404 ms | 1.510 | 1.5 MB | 1.6 MB | 78 |
| twolevel/helpers | 68.6 ms ± 443 µs | 68.7 ms ± 520 µs | **1.000** | 44 | 233 ms | 323 ms | 1.386 | 1.5 MB | 1.6 MB | 8b |
| twolevel | 407 ms ± 1.8 ms | 68.4 ms ± 56 µs | **0.168** | 8 | 240 ms | 323 ms | 1.347 | 1.6 MB | 1.6 MB | 3b |
| wc | 2.29 s ± 6.0 ms | 125 ms ± 711 µs | **0.055** | 6 | 291 ms | 434 ms | 1.493 | 514 MB | 514 MB | 84 |

</details>

<details><summary>calx (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| csv | 180 ms ± 1.6 ms | 97.9 ms ± 890 µs | **0.545** | 18 |  |  |  | 473 ms | 729 ms | 1.542 | 65.8 MB | 65.8 MB | 42 |
| hashmap | 328 ms ± 2.6 ms | 312 ms ± 2.9 ms | **0.949** | 10 |  |  |  | 469 ms | 895 ms | 1.908 | 214 MB | 214 MB | 1e |
| logs | 157 ms ± 1.9 ms | 132 ms ± 1.5 ms | **0.846** | 20 |  |  |  | 816 ms | 966 ms | 1.183 | 142 MB | 142 MB | 2f |
| objects | 650 ms ± 8.6 ms | 208 ms ± 2.8 ms | **0.317** | 6 |  |  |  | 280 ms | 406 ms | 1.448 | 124 MB | 65.7 MB | 30 |
| parmandel | 1.09 s ± 988 µs | 1.09 s ± 162 µs | **0.997** | 6 | 200 ms ± 302 µs | 200 ms ± 251 µs | **1.001** | 293 ms | 445 ms | 1.516 | 33.5 MB | 33.6 MB | 4a |
| parspectral | 677 ms ± 395 µs | 640 ms ± 763 µs | **0.946** | 6 | 106 ms ± 379 µs | 98.1 ms ± 320 µs | **0.929** | 321 ms | 506 ms | 1.574 | 1.6 MB | 1.7 MB | 4b |
| parsum | 530 ms ± 155 µs | 528 ms ± 868 µs | **0.995** | 6 | 77.6 ms ± 520 µs | 77.5 ms ± 341 µs | **1.000** | 284 ms | 428 ms | 1.505 | 1.5 MB | 1.6 MB | 4c |
| sort | 1.14 s ± 3.4 ms | 1.09 s ± 4.2 ms | **0.957** | 6 |  |  |  | 455 ms | 802 ms | 1.762 | 222 MB | 222 MB | 4d |
| text | 125 ms ± 1.6 ms | 129 ms ± 2.0 ms | **1.035** | 24 |  |  |  | 354 ms | 563 ms | 1.590 | 386 MB | 386 MB | 31 |
| wordcount | 116 ms ± 1.0 ms | 113 ms ± 1.1 ms | **0.980** | 28 |  |  |  | 410 ms | 643 ms | 1.569 | 71.6 MB | 71.8 MB | 32 |

</details>

<details><summary>scimark (5 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fft | 924 ms ± 4.2 ms | 897 ms ± 2.6 ms | **0.970** | 6 | 289 ms | 472 ms | 1.634 | 1.6 MB | 1.6 MB | 0f |
| lu | 880 ms ± 7.5 ms | 239 ms ± 1.3 ms | **0.272** | 6 | 367 ms | 617 ms | 1.683 | 1.7 MB | 1.8 MB | 78 |
| monte-carlo | 619 ms ± 4.9 ms | 618 ms ± 3.1 ms | **1.001** | 6 | 282 ms | 421 ms | 1.491 | 1.6 MB | 1.6 MB | 88 |
| sor | 888 ms ± 888 µs | 836 ms ± 77 µs | **0.942** | 6 | 278 ms | 455 ms | 1.637 | 1.6 MB | 1.7 MB | 72 |
| sparse-matmult | 1.01 s ± 1.5 ms | 994 ms ± 1.1 ms | **0.985** | 6 | 289 ms | 480 ms | 1.662 | 1.6 MB | 1.7 MB | 81 |

</details>

## Demos

Tar on Silesia (202 MB, 12 files; archive 68,215,186 bytes from both builds) and CardDemo's chain; per-step rows are medians of the chain's own step times (8 chains per side); the chain's RSS is its largest step's.

| demo | cell | main | int | × | runs/side | RSS main | RSS int | node |
|---|---|---:|---:|---:|---:|---:|---:|---|
| card | b250k | 11.01 s ± 151 ms | 8.06 s ± 450 ms | 0.726 | 6 | 2211 MB | 2211 MB | cluster-02 |
| card | b250k 1-posttran | 1.27 s | 747 ms | 0.588 | 8 | | | cluster-02 |
| card | b250k 2-intcalc | 158 ms | 113 ms | 0.717 | 8 | | | cluster-02 |
| card | b250k 5-creastmt | 3.36 s | 1.46 s | 0.433 | 8 | | | cluster-02 |
| card | b250k 6-tranrept | 1.14 s | 435 ms | 0.383 | 8 | | | cluster-02 |
| card | b250k posttran peak RSS | 2211 MB | 2211 MB | 1.000 | 1 | | | cluster-02 |
| card | b250k intcalc peak RSS | 516 MB | 516 MB | 1.000 | 1 | | | cluster-02 |
| card | b250k creastmt peak RSS | 1082 MB | 1082 MB | 1.000 | 1 | | | cluster-02 |
| card | b250k tranrept peak RSS | 1732 MB | 1732 MB | 1.000 | 1 | | | cluster-02 |
| card | b40k | 3.29 s ± 55.0 ms | 2.42 s ± 46.5 ms | 0.734 | 6 | 432 MB | 432 MB | cluster-03 |
| card | b40k 1-posttran | 224 ms | 126 ms | 0.561 | 8 | | | cluster-03 |
| card | b40k 2-intcalc | 67.9 ms | 49.9 ms | 0.735 | 8 | | | cluster-03 |
| card | b40k 5-creastmt | 1.15 s | 586 ms | 0.511 | 8 | | | cluster-03 |
| card | b40k 6-tranrept | 340 ms | 123 ms | 0.362 | 8 | | | cluster-03 |
| card | b40k posttran peak RSS | 231 MB | 231 MB | 0.999 | 1 | | | cluster-03 |
| card | b40k intcalc peak RSS | 157 MB | 157 MB | 1.000 | 1 | | | cluster-03 |
| card | b40k creastmt peak RSS | 314 MB | 314 MB | 1.000 | 1 | | | cluster-03 |
| card | b40k tranrept peak RSS | 432 MB | 432 MB | 1.000 | 1 | | | cluster-03 |
| card | emit | 476 ms ± 4.3 ms | 1.39 s ± 16.4 ms | 2.932 | 6 | 394 MB | 871 MB | cluster-0c |
| card | cc | 2.72 s ± 6.8 ms | 2.41 s ± 8.8 ms | 0.887 | 6 | 456 MB | 391 MB | cluster-0c |
| card | binary size | 645496 B | 586840 B | 0.909 | | | | |
| card | C size | 2348619 B | 2311872 B | 0.984 | | | | |
| tar | emit | 1.21 s ± 7.8 ms | 2.09 s ± 21.2 ms | 1.735 | 6 | 894 MB | 1126 MB | cluster-0b |
| tar | cc | 9.81 s ± 32.0 ms | 15.29 s ± 26.6 ms | 1.559 | 6 | 779 MB | 950 MB | cluster-0b |
| tar | binary size | 1517128 B | 2372952 B | 1.564 | | | | |
| tar | C size | 4458281 B | 4466061 B | 1.002 | | | | |
| tar | create1 | 3.35 s ± 10.3 ms | 2.74 s ± 342 ms | 0.752 | 6 | 8.6 MB | 8.9 MB | cluster-02 |
| tar | create10 | 715 ms ± 6.3 ms | 545 ms ± 3.7 ms | 0.763 | 6 | 59.9 MB | 60.3 MB | cluster-03 |
| tar | extract1 | 792 ms ± 4.0 ms | 557 ms ± 1.3 ms | 0.702 | 6 | 4.7 MB | 4.9 MB | cluster-06 |
| tar | extract10 | 796 ms ± 4.7 ms | 557 ms ± 836 µs | 0.701 | 6 | 4.7 MB | 5.0 MB | cluster-07 |
| tar | list1 | 779 ms ± 6.0 ms | 543 ms ± 2.8 ms | 0.694 | 6 | 4.6 MB | 4.6 MB | cluster-04 |
| tar | list10 | 774 ms ± 4.7 ms | 543 ms ± 2.9 ms | 0.700 | 6 | 4.6 MB | 4.6 MB | cluster-05 |

## Changes

Every fork PR (nicolas-abril/bend) whose head is in `opt/integration` (by `git merge-base --is-ancestor`, or ported there commit by commit; checked 2026-12-14), grouped by area. Open PRs are drafts on `main` unless marked stacked. PRs that were folded into a later one are named in parentheses after it.

**Calls, returns and spins**
- [#14](https://github.com/nicolas-abril/bend/pull/14) continuations with the same code are one segment, so a return through them has one target.
- [#64](https://github.com/nicolas-abril/bend/pull/64) call returns: a call its callee answers at once runs the continuation in place; fork-free segments drop the seq test; answering arms copied where the jump they save is a call (replaces #19, #20, #45).
- [#59](https://github.com/nicolas-abril/bend/pull/59) forced inlining: a loop's large or looping spin calls are HOT, under a growth cap (replaces #13, #38, #40).
- [#17](https://github.com/nicolas-abril/bend/pull/17) a statement's call unfolds into a def that is not flat.
- [#22](https://github.com/nicolas-abril/bend/pull/22) defs that tail-call each other in a cycle run as one loop.
- [#36](https://github.com/nicolas-abril/bend/pull/36) parameters a cycle passes along unchanged go as one node.
- [#18](https://github.com/nicolas-abril/bend/pull/18) a def whose tail adds calls to itself carries the sum in a parameter.
- [#30](https://github.com/nicolas-abril/bend/pull/30) tail recursion modulo context: a constructor field filled by the call, and any associative op carried.
- [#21](https://github.com/nicolas-abril/bend/pull/21) a call whose arguments a recursion never changes is computed once (this is the #2180 harness hoist; see "set apart").
- [#25](https://github.com/nicolas-abril/bend/pull/25) a let of U32 operations moves below a non-tail call that does not read it.
- [#53](https://github.com/nicolas-abril/bend/pull/53) one specializer: a call copies its callee for the lambdas and constants it passes (replaces #2, #31, #52).
- [#60](https://github.com/nicolas-abril/bend/pull/60) split a call on a Bool or a record of Bools whose match does work (stacked on #59 + #53; includes #73, a Bool split only in a tail).
- [#66](https://github.com/nicolas-abril/bend/pull/66) calls on closed arguments run at compile time; a call through a match of constants takes a copy answering its values (replaces #47).
- [#68](https://github.com/nicolas-abril/bend/pull/68) memoize pure self-recursive defs on small word domains through a table (stacked on #63; replaces #54).
- [#3](https://github.com/nicolas-abril/bend/pull/3) deforestation: a recursive consumer fused with the recursive producer it consumes.

**Memory, reuse and borrowing**
- [#7](https://github.com/nicolas-abril/bend/pull/7) a spin that meets a shared cell borrows the rest instead of taking it apart.
- [#8](https://github.com/nicolas-abril/bend/pull/8) a value read from an Array is borrowed or moved; a def may answer a borrowed part of its argument.
- [#69](https://github.com/nicolas-abril/bend/pull/69) a def that hands a parameter back borrows it (bendlang/bend#2073).
- [#12](https://github.com/nicolas-abril/bend/pull/12) `term_drop` frees a node whose only box is its last field as it walks.
- [#16](https://github.com/nicolas-abril/bend/pull/16) a host lane's chain count is kept less KEEP_WORDS, so a free tests its sign.
- [#23](https://github.com/nicolas-abril/bend/pull/23) datatype nodes: an arm that re-forms its node keeps it whole; take and wrap inline; recursive drop; flat defs lent a box.
- [#67](https://github.com/nicolas-abril/bend/pull/67) frozen nodes and in-place field updates (replaces #55, #58).
- [#78](https://github.com/nicolas-abril/bend/pull/78) seal a value when it is first shared, not when it is built.
- [#77](https://github.com/nicolas-abril/bend/pull/77) `Array.clone` of a flat array copies with memcpy.

**Representation and matching**
- [#62](https://github.com/nicolas-abril/bend/pull/62) field packing: U32 and tag fields share words, two U32s a raw 64-bit word, where that drops the size class (replaces #26, #56).
- [#71](https://github.com/nicolas-abril/bend/pull/71) packed lists: a String's chars (and literals) in one block, read in place, shared as slices (ported commit by commit).
- [#24](https://github.com/nicolas-abril/bend/pull/24) a match tests a later enumeration first and does not open a node every arm re-forms.
- [#29](https://github.com/nicolas-abril/bend/pull/29) a default constructor that matches treat as zeros is dropped, and values nobody reads are not built.
- [#28](https://github.com/nicolas-abril/bend/pull/28) an arm computes a checked Nat operation or a division once.
- [#49](https://github.com/nicolas-abril/bend/pull/49) a word funnel compiles to one 64-bit shift.
- [#74](https://github.com/nicolas-abril/bend/pull/74) `Bool.pick` of an index or the index moved by a constant is a branch.
- [#76](https://github.com/nicolas-abril/bend/pull/76) `Bool.pick` at F32 picks the float, not its word.

**Arrays and loops**
- [#61](https://github.com/nicolas-abril/bend/pull/61) array loops: index-bound copies without masks, helper bounds, countdown lanes, side-by-side turns, vectorized spins, array runs (replaces #9, #11, #15, #32, #41, #42).

**Parallel runtime and GPU**
- [#34](https://github.com/nicolas-abril/bend/pull/34) a hungry drain splits the oldest fork a sequential task has open.
- [#33](https://github.com/nicolas-abril/bend/pull/33) a task's heap continuation runs in turns, not in the finished task's sequence.
- [#43](https://github.com/nicolas-abril/bend/pull/43) a grow defers a forking def's leaf loop instead of running it whole (merged into `opt/integration`; no main-based PR).
- [#44](https://github.com/nicolas-abril/bend/pull/44) adaptive yield budget for idle pool workers.
- [#65](https://github.com/nicolas-abril/bend/pull/65) the IO wake pipe opens with the first IO helper, not at startup (replaces #46, whose other parts went to #16 and #34).
- [#6](https://github.com/nicolas-abril/bend/pull/6) a large device program splits its dispatch into parts by call order (bendlang/bend#1979).
- [#39](https://github.com/nicolas-abril/bend/pull/39) `--gpu-build` makes its Metal pipeline before archiving it, so a rebuild reads Metal's shader cache (replaces #37).

**Compile time and checker**
- [#63](https://github.com/nicolas-abril/bend/pull/63) compile time: Nat ranges proved once, match literals and arm walks memoized, emission memos that drop dead terms (replaces #48, #50).
- [#70](https://github.com/nicolas-abril/bend/pull/70) lazy delta in conversion (checker).
- [#5](https://github.com/nicolas-abril/bend/pull/5) a `+` binder reads its type's kind off the head (checker).
- [#4](https://github.com/nicolas-abril/bend/pull/4) a fit compares datatype arguments by their variance, so `List<&2, A>` fits `List<&1, A>` (checker).

**Gates and tools**
- [#75](https://github.com/nicolas-abril/bend/pull/75) perf cells stop at 3 minutes, and a node without bun leaves the pool.
- [bendlang/bend#2360](https://github.com/bendlang/bend/pull/2360) a long hoc script goes up as a staged file (upstream, open).

**Not in integration**: [#1](https://github.com/nicolas-abril/bend/pull/1) array views (recorded with `-s ours`, no content: left out after a fannkuch placement loss); closed without merging: #10 same-borrow, #27 e-graph (its rules live on as #28 and #29), #35 par-leaf, #51 unswitch, #57 spec-pick (part of #53), #72 `File.read_array`.
