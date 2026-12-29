# opt/integration vs main

[`opt/integration`](https://github.com/nicolas-abril/bend/tree/opt/integration) (`624fe96d`) is bendlang/bend `main` (`6dda2093`) plus the optimisation drafts listed under [Changes](#changes). Both commits are pinned: later commits on either branch are not measured here. Measured on 2026-12-24 on the cluster's M4 Mac minis with hyperfine, both builds of each benchmark on the same machine. Every output is identical to main's.

| | integration / main |
|---|---:|
| Benchmark collection, 325 programs, 1 thread | 0.58× (255 faster, 2 slower) |
| Parallel ports, 99 programs, 10 threads | 0.63× (91 faster, none slower) |
| Perf gate, 1 thread / 16 threads / GPU | 0.81× / 0.81× / 0.85× |
| Perf gate peak memory, 1 thread / 16 threads / GPU | 0.995× / 1.08× / 1.03× |
| Checker benches | 1.03× |
| tar on Silesia (create, list, extract) | 0.67× |
| CardDemo batch chain | 0.72× |
| Compile time (emit + clang), collection | 1.45× |

Ratios are integration time over main time (below 1 is faster); summary rows are geometric means of per-benchmark median ratios. Faster/slower means beyond ±3%.

comp.ts is 214,515 tokens against main's 65,998, base.bend 35,356 against 35,325 (`ttok -m gpt-3.5-turbo`).

The tables below are of `624fe96d`. Later commits cut compile time: emit is 1.51× main's on average (1.75× in the tables) and clang 1.08× (1.31×); the dated lines under the collection's table have the details. At `beffa161` comp.ts is 224,866 tokens.

## Benchmark collection

The 356 programs of [bend-benchmarks](https://github.com/nicolas-abril/bend-benchmarks) (`5cc91a37`). Averages leave out two groups, which are still in the tables:
- † set apart (31): programs where #21 computes the benchmark's repeated loop once (all of awfy, 9 of koka-extra, the 5 binarytrees ports) and perceus rbtree-ck(-unsafe), whose trees nothing reads. Their ratios (0.001–0.34×) say nothing general. None of tacle and operf-micro is here: each was also run with three times its work, and on both builds its instructions tripled (nine times in the quadratic flat_map_fold), so no build computes the loop once.
- § (10, kept in the averages; the last row leaves them out): osprey fib, tak, coins and pascal (sequential and parallel), respelled/pascal and parallel-ml/fib, which integration computes at compile time (#66) or memoizes (#104). The rule: integration's run is start-up only (under 2 ms, and under a tenth of main's). No program of tacle or operf-micro meets it.

| suite | programs | † | run, 1 thread | run, 10 threads (ports) | compile | emit | clang | peak RSS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bend-runtime | 17 | 0 | 0.810 | - | 1.410 | 1.464 | 1.385 | 0.997 |
| osprey | 40 | 2 | 0.365 | 0.473 | 1.353 | 1.329 | 1.361 | 1.034 |
| perceus | 7 | 2 | 0.531 | - | 1.500 | 1.615 | 1.407 | 0.683 |
| koka-extra | 17 | 10 | 0.804 | - | 1.331 | 1.461 | 1.272 | 0.910 |
| awfy | 15 | 15 | - | - | - | - | - | - |
| kostya | 6 | 0 | 0.536 | - | 1.856 | 2.131 | 1.688 | 0.964 |
| clbg | 10 | 1 | 0.631 | - | 1.523 | 1.820 | 1.380 | 0.891 |
| parallel-ml | 81 | 1 | 0.628 | 0.652 | 1.547 | 2.020 | 1.361 | 0.997 |
| polybench | 30 | 0 | 0.580 | - | 1.559 | 1.727 | 1.480 | 1.003 |
| respelled | 10 | 0 | 0.603 | - | 1.325 | 1.351 | 1.311 | 0.995 |
| closures | 14 | 0 | 0.259 | - | 1.408 | 1.602 | 1.329 | 1.009 |
| calx | 10 | 0 | 0.807 | 0.977 | 1.494 | 1.888 | 1.334 | 0.947 |
| scimark | 5 | 0 | 0.752 | - | 1.563 | 1.932 | 1.362 | 1.029 |
| tacle | 57 | 0 | 0.589 | - | 1.405 | 2.040 | 1.115 | 0.930 |
| operf-micro | 37 | 0 | 0.782 | - | 1.332 | 1.554 | 1.259 | 0.974 |
| all | 356 | 31 | 0.584 | 0.627 | 1.451 | 1.746 | 1.315 | 0.975 |
| all without § | 335 | 20 | 0.652 | 0.696 | 1.453 | 1.759 | 1.313 | 0.972 |

Slower than main at one thread by over 3%: operf-micro/lens (1.041) and calx/text (1.035); tacle/jfdctint is 1.030. In a 16-position placement sweep their medians are 1.036, 1.027 and 1.031. None passes 5%. Other losses:
- Perf gate, GPU: raytrace is 1.07 in the table and 1.03 on eight more nodes (1.02 to 1.05), 3 points of it from #87. terrain is 1.05 in the table (σ 10%) and 1.03 on eight more; tree-bitonic 1.04, and 1.02 on five more (0.98 to 1.06).
- Perf gate, CPU: tree-bitonic at 16 threads, 1.04, is 1.02 in the sweep (0.97 to 1.06 over the positions).
- Since #71's change of 2026-12-29, against main at one thread: nothing in the collection is over 1.05 (380 programs). Against `5e9802d2` just before it: the lexer 1.09 (1.16 at ten threads; 0.86 and 0.88 of main), mapfold 1.14 (0.27 of main). Small programs made for it, not in the collection, lose more: two chars put in front of a shared String, then compared or matched, 1.4 to 1.8; a String of 40-odd chars built and read once, 1.15 to 1.25; a loop that looks for a char in such Strings, 1.35. (Rows that #71 does not touch: at ten threads parallel-ml/primes and primes-simple-bool are 2.05 of main, 0.31 and 0.43 at `624fe96d`, and tree-bitonic at 16 threads 1.22; `5e9802d2` has the same.)
- Checker benches, 1.02 to 1.04, as at `839d8b5a`.
- Memory over 5%: at one thread 12 programs, each under 0.5 MB (osprey coins and tak 0.3 to 0.4 MB, #104's table; operf-micro kb and hamming 0.2 MB, #71). At 16 threads up to 0.8 MB, 0.5 of it #34, and on lexer 0.5 from #71. On the GPU kmeans 2 MB (1.13) and tree-matmul 1 MB (1.07), from `ead28a9b` (`term_drop` inline on Metal). parallel-ml/nearest-nbrs at 10 threads, 1.08, is 1.04 on four more nodes.
- Emit: 1.75 over the collection, 1.81 at `e5873c28` and 1.50 at `839d8b5a`. Since then tar went from 1.77 to 2.77 and CardDemo from 2.94 to 3.87, more than half of it #90 with #91, which elaborate again what they change (tar 2.02 to 2.63, kostya/json 1.78 to 2.69, tacle/autopilot 2.14 to 3.39). tacle/mpeg2's emit takes 7.9 GB against main's 1.4 (#71).
- Emit since `624fe96d`: 1.61 over the 356 programs at `ed8db9ab`, against 1.71 at `624fe96d` in the same sweep (2026-12-25, medians of 3, three compilers on one node per program). tar 2.76 to 2.09, tar `2e91a8b0` 3.24 to 2.23, CardDemo 3.84 to 3.27, tacle/autopilot 3.92 to 2.60, tacle/ammunition 3.94 to 3.26, kostya/json 2.80 to 1.80, bfs-det-dedup 3.08 to 2.41, perceus/deriv 2.40 to 2.16. Peak memory is 1.12 (1.17): tacle/mpeg2 6.6 GB to 1.3 (main 1.2), and the highest is perceus/deriv, 5.9 GB against main's 4.7. The causes were #71's literals, #90's second run of the passes, #66's folder and #90's full collections on small heaps. The C is the same but for copy numbers in all but tar (0.005% longer, same speed and clang time) and four tests, so the tables here still hold. The highest left are CardDemo and tacle/ammunition; what is left is #61's loop passes, #66's folding and the rounds of units.
- Emit since `120fe876`: 1.54 over 359 programs (the 356, tar twice, CardDemo) at `78e123a3`, against 1.64 at `2396c09c` in the same sweep and 1.63 at `120fe876` (2026-12-25, medians of 3, all compilers on one node per program); 94.7 s in all against main's 55.8 (98.2 and 100.8 before). The 293 programs under 0.15 s on main go from 1.57 to 1.46, median 135 to 125 ms (main 87). Peak memory is 1.10 (1.13); perceus/deriv takes 2.4 GB (3.5 before, 6.1 at `120fe876`, main 4.7), awfy/json (list) 0.68 GB (1.55). The causes were node's modules loaded at start and terms copied unchanged (#105), a Map copied per match arm (#69), runs of a match's arms thrown away (#66), and pages that JSC does not give back while the compiler runs (#90). That last one had raised the peak of large programs by 20 to 40% since #90's passes run once. bend-assist's six large targets under a 1 GB heap target, `1cd79768` / `4f824646` / now: engine_drv 1.41 / 1.91 / 1.18 GB, repair_gen_drv 2.71 / 3.63 / 2.68, equality 2.41 / 3.07 / 2.31, cand_stage 3.15 / 3.95 / 2.78. The C is the same, byte for byte, but in bend-assist's repair_gen_drv and cand_stage: runs that #66 no longer throws away leave more of the program's folding budget, so a few more calls fold (repair_gen_drv answers its 278 recorded cases the same, in the same instructions). Highest left: CardDemo 3.34, tacle/ammunition 3.13, h264_dec 2.63, jfdctint 2.62, autopilot 2.59; 32 programs are over 2.2, and tar is 2.26. Their time is spread over the passes and the rounds of units, with no single cause left. The second round of units emits most of a large program again, for the facts `own` and `deep`; with all the final `own` facts given before the first round, emit is 3 to 7% shorter and the C differs, and with `deep` from the first round it is longer, so both stay as they are.
- Emit since `1c0d42c4`: 1.51 over the 359 programs at `ccec2c29`, against 1.54 at `1c0d42c4` in the same sweep (2026-12-25, medians of 3, all compilers on one node per program); 84.6 s in all against main's 55.9 (94.0 before). The cause was a match on number literals, which the passes walked as a match per bit with the default copied 32 times a literal (#108). perceus/deriv 5.5 s to 1.2 (main 4.5), kostya/json (list) 1.50 to 0.50, awfy/json (list) 1.15 to 0.57, tacle/autopilot 1.86 to 1.01, tacle/debie 2.68 to 1.85. The 292 programs under 0.15 s on main are the same, 1.46, median 127 ms. The highest peak memory is 1.2 GB (2.5; main 4.7), the geomean 1.09 (1.10). bend-assist's eight largest targets, under a 2 GB heap target, take 109 s (164 before, main 65): cand_stage 28 s (49), repair_gen 26 s (43), deduce 5.1 s (8.5). concise_drv peaks 5% higher, 1.74 GB. The C is the same in all but 8 of the 359, those targets and 8 tests, where a call in a default now counts as one call site and not 32: over 16 placements 0.976 to 1.003 of the cycles, and tacle/lift 1.026, where such a call is now inlined. clang takes 18.2 s on those 8 (18.4), with a peak 13% higher on tacle/debie (0.85 GB). On bend-assist's targets it takes the same but for cand_stage, 99 s (92): 264 more spins are inlined there and the binary is 2.8% larger. The highest left are CardDemo 3.3, tacle/ammunition 3.2 and tacle/h264_dec 2.6.
- clang: tar 1.53 (1.91 at `e5873c28`), tacle/debie 1.88 (23.4 s against 12.5 s; 1.34 before #22's fix of 2026-12-17, which with #53's made it run 4.6 times faster) and tacle/autopilot 1.55 (0.70 before #91). #61's extension took tacle/pm from 0.53 to 0.97 s, sha from 0.44 to 0.62 s and gsm_dec from 0.49 to 0.71 s.
- clang since `624fe96d`: 1.08 over the 356 programs with #107, #108 and the last commits of #53 and #71, against 1.30 at `b4bbc5b1` in the same sweep (2026-12-25, 3 runs, three compilers on one node per program); 132 s in all against main's 139 (169 before). Its peak memory is 0.97 of main's (1.01), the binaries 0.87 (1.06). tar 1.19 (1.60), CardDemo 0.84 (0.90), tacle/debie 0.92 (1.81), tacle/papabench/autopilot 0.82 (1.55), tacle/pm 0.89 (1.82), gsm_dec 1.05 (1.23), gsm_enc 1.18 (1.79), kostya/json (list) 1.59 (6.03), perceus/deriv 0.47 (1.98). The causes were the runtime, compiled whole into every program (126 ms on main and 185 ms here in a program that uses none of it), HOT copies of the same spins in one body, and a literal match's default repeated per bit. Run time is 1.00x of `b4bbc5b1` at 1 and 10 threads; the worst over 16 placements are tacle/md5 1.05 and tacle/debie 1.04. The highest left are tacle/ammunition and parallel-ml/to-gif, 1.79, and tacle/filterbank, 1.66: without any HOT call they would still be near 1.3 to 1.5, on the loops' own copies. Emit is as it was (1.65), so emit + clang goes from 1.41 to 1.25.

Per program (× is the run-time ratio; "runs" = timed runs per side of the 1-thread cell; compile = emit + clang medians; RSS = peak at one thread):

<details><summary>bend-runtime (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 3.49 s ± 3.5 ms | 3.45 s ± 4.4 ms | 0.988 | 6 | 251 ms | 350 ms | 1.397 | 1.6 MB | 1.6 MB | 42 |
| editdist | 2.40 s ± 6.3 ms | 1.89 s ± 201 µs | 0.789 | 6 | 282 ms | 373 ms | 1.323 | 1.7 MB | 1.7 MB | 25 |
| gameoflife | 7.36 s ± 11.6 ms | 5.41 s ± 2.6 ms | 0.735 | 6 | 254 ms | 387 ms | 1.525 | 1.7 MB | 1.7 MB | 57 |
| hashmap | 2.36 s ± 23.0 ms | 1.02 s ± 5.9 ms | 0.431 | 6 | 260 ms | 365 ms | 1.405 | 2.0 MB | 1.9 MB | 22 |
| histogram | 1.51 s ± 2.6 ms | 1.16 s ± 1.3 ms | 0.768 | 6 | 333 ms | 485 ms | 1.453 | 67.8 MB | 67.8 MB | 40 |
| kmeans | 3.97 s ± 5.0 ms | 4.05 s ± 3.1 ms | 1.020 | 6 | 296 ms | 423 ms | 1.427 | 9.3 MB | 8.0 MB | 58 |
| lexer | 2.04 s ± 16.6 ms | 1.61 s ± 4.2 ms | 0.789 | 6 | 254 ms | 377 ms | 1.482 | 1.6 MB | 1.7 MB | 2f |
| mandelbrot | 4.43 s ± 1.1 ms | 2.54 s ± 674 µs | 0.573 | 6 | 268 ms | 385 ms | 1.437 | 1.8 MB | 1.8 MB | 32 |
| merkle | 4.16 s ± 930 µs | 4.16 s ± 257 µs | 1.000 | 6 | 290 ms | 399 ms | 1.374 | 130 MB | 130 MB | 0f |
| nbody | 4.82 s ± 1.6 ms | 4.81 s ± 2.3 ms | 0.997 | 6 | 310 ms | 417 ms | 1.345 | 1.8 MB | 1.8 MB | 26 |
| queens | 5.12 s ± 6.3 ms | 3.74 s ± 4.2 ms | 0.730 | 6 | 271 ms | 360 ms | 1.326 | 1.6 MB | 1.6 MB | 52 |
| raytrace | 4.22 s ± 2.5 ms | 4.30 s ± 2.1 ms | 1.019 | 6 | 294 ms | 398 ms | 1.355 | 1.6 MB | 1.7 MB | 49 |
| symreg | 2.74 s ± 4.1 ms | 1.82 s ± 10.6 ms | 0.665 | 6 | 269 ms | 370 ms | 1.377 | 1.7 MB | 1.7 MB | 54 |
| terrain | 2.07 s ± 5.1 ms | 2.03 s ± 3.0 ms | 0.976 | 6 | 274 ms | 413 ms | 1.505 | 1.7 MB | 1.7 MB | 53 |
| tree-bitonic | 4.94 s ± 95.5 ms | 5.00 s ± 214 ms | 1.004 | 6 | 255 ms | 345 ms | 1.351 | 132 MB | 132 MB | 59 |
| tree-matmul | 1.98 s ± 4.7 ms | 1.41 s ± 26.5 ms | 0.706 | 6 | 302 ms | 415 ms | 1.371 | 2.4 MB | 2.4 MB | 2e |
| tree-radix | 3.56 s ± 18.2 ms | 3.35 s ± 13.9 ms | 0.940 | 6 | 259 ms | 400 ms | 1.546 | 651 MB | 651 MB | 4e |


Perf gate cells (`gates/perf.ts`: its build and flags; COMPILER is `bend main.bend -o main`, which for these benches also builds the Metal lane, so it is not the collection's emit + clang). Times are mean ± σ, × is the ratio of medians.

| bench | compiler main | compiler int | × | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 587 ms ± 6.5 ms | 625 ms ± 18.9 ms | 1.061 | 3.47 s ± 1.3 ms | 3.43 s ± 1.3 ms | 0.988 | 487 ms ± 1.6 ms | 477 ms ± 2.5 ms | 0.976 | 938 ms ± 3.4 ms | 922 ms ± 38.7 ms | 0.998 |
| editdist | 629 ms ± 2.7 ms | 638 ms ± 3.6 ms | 1.013 | 2.38 s ± 3.7 ms | 1.89 s ± 556 µs | 0.794 | 437 ms ± 2.0 ms | 277 ms ± 562 µs | 0.633 | 505 ms ± 8.7 ms | 508 ms ± 7.1 ms | 1.006 |
| gameoflife | 600 ms ± 8.3 ms | 650 ms ± 3.1 ms | 1.088 | 7.43 s ± 48.8 ms | 5.48 s ± 15.5 ms | 0.737 | 1.16 s ± 2.3 ms | 895 ms ± 859 µs | 0.774 | 79.9 ms ± 3.5 ms | 78.6 ms ± 1.8 ms | 0.986 |
| hashmap | 615 ms ± 4.8 ms | 614 ms ± 3.6 ms | 1.002 | 2.18 s ± 7.1 ms | 948 ms ± 9.5 ms | 0.435 | 354 ms ± 711 µs | 161 ms ± 805 µs | 0.453 | 1.20 s ± 27.3 ms | 586 ms ± 23.2 ms | 0.491 |
| histogram | 1.04 s ± 5.9 ms | 764 ms ± 3.4 ms | 0.737 | 1.47 s ± 5.0 ms | 1.14 s ± 2.8 ms | 0.772 | 317 ms ± 1.1 ms | 278 ms ± 1.1 ms | 0.877 | 1.36 s ± 3.2 ms | 1.33 s ± 2.7 ms | 0.978 |
| kmeans | 797 ms ± 10.6 ms | 694 ms ± 4.2 ms | 0.873 | 3.84 s ± 30.1 ms | 3.93 s ± 8.1 ms | 1.022 | 779 ms ± 3.3 ms | 782 ms ± 4.8 ms | 1.005 | 644 ms ± 7.9 ms | 648 ms ± 3.1 ms | 1.005 |
| lexer | 632 ms ± 5.8 ms | 651 ms ± 2.0 ms | 1.032 | 1.98 s ± 21.7 ms | 1.59 s ± 62.5 ms | 0.786 | 346 ms ± 1.0 ms | 265 ms ± 2.0 ms | 0.765 | 2.55 s ± 29.9 ms | 599 ms ± 5.5 ms | 0.235 |
| mandelbrot | 651 ms ± 3.2 ms | 650 ms ± 4.0 ms | 1.000 | 4.43 s ± 2.7 ms | 2.54 s ± 1.0 ms | 0.573 | 659 ms ± 2.0 ms | 381 ms ± 755 µs | 0.579 | 60.7 ms ± 2.1 ms | 55.5 ms ± 512 µs | 0.920 |
| merkle | 667 ms ± 4.7 ms | 662 ms ± 4.8 ms | 0.994 | 4.16 s ± 407 µs | 4.16 s ± 1.3 ms | 1.000 | 751 ms ± 1.6 ms | 747 ms ± 459 µs | 0.995 | 72.2 ms ± 2.6 ms | 71.9 ms ± 602 µs | 1.003 |
| nbody | 672 ms ± 8.7 ms | 683 ms ± 4.2 ms | 1.020 | 4.82 s ± 1.2 ms | 4.81 s ± 2.4 ms | 0.998 | 710 ms ± 2.7 ms | 706 ms ± 3.3 ms | 0.993 | 56.9 ms ± 1.7 ms | 56.5 ms ± 790 µs | 0.998 |
| queens | 532 ms ± 3.3 ms | 627 ms ± 2.5 ms | 1.178 | 5.08 s ± 65.2 ms | 3.77 s ± 84.0 ms | 0.735 | 784 ms ± 2.4 ms | 546 ms ± 128 µs | 0.696 | 2.52 s ± 60.9 ms | 1.97 s ± 25.3 ms | 0.789 |
| raytrace | 676 ms ± 3.2 ms | 671 ms ± 4.0 ms | 0.992 | 4.16 s ± 1.0 ms | 4.24 s ± 452 µs | 1.021 | 700 ms ± 1.9 ms | 709 ms ± 1.8 ms | 1.013 | 272 ms ± 7.2 ms | 287 ms ± 7.3 ms | 1.067 |
| symreg | 740 ms ± 6.2 ms | 643 ms ± 5.5 ms | 0.870 | 2.73 s ± 706 µs | 1.77 s ± 25.3 ms | 0.646 | 448 ms ± 3.7 ms | 294 ms ± 987 µs | 0.659 | 610 ms ± 18.1 ms | 594 ms ± 6.5 ms | 0.981 |
| terrain | 620 ms ± 3.0 ms | 683 ms ± 4.9 ms | 1.105 | 2.01 s ± 13.9 ms | 1.96 s ± 3.9 ms | 0.976 | 331 ms ± 1.7 ms | 319 ms ± 680 µs | 0.968 | 288 ms ± 34.6 ms | 308 ms ± 30.1 ms | 1.050 |
| tree-bitonic | 668 ms ± 5.4 ms | 610 ms ± 4.6 ms | 0.916 | 4.80 s ± 34.6 ms | 4.78 s ± 13.9 ms | 0.997 | 1.13 s ± 23.9 ms | 1.18 s ± 36.8 ms | 1.038 | 1.66 s ± 71.5 ms | 1.93 s ± 537 ms | 1.042 |
| tree-matmul | 1.04 s ± 9.8 ms | 697 ms ± 6.6 ms | 0.672 | 1.96 s ± 13.1 ms | 1.39 s ± 4.0 ms | 0.709 | 384 ms ± 1.7 ms | 275 ms ± 3.5 ms | 0.713 | 875 ms ± 30.0 ms | 771 ms ± 23.3 ms | 0.877 |
| tree-radix | 718 ms ± 6.9 ms | 681 ms ± 12.2 ms | 0.946 | 3.56 s ± 7.5 ms | 3.35 s ± 7.3 ms | 0.939 | 640 ms ± 2.3 ms | 589 ms ± 2.0 ms | 0.921 | 1.15 s ± 12.0 ms | 928 ms ± 10.6 ms | 0.811 |
| geomean | | | 0.962 | | | 0.810 | | | 0.806 | | | 0.853 |

| bench | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × | output (both) | nodes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| bfs | 1.6 MB | 1.6 MB | 1.029 | 2.3 MB | 2.6 MB | 1.120 | 14.7 MB | 15.0 MB | 1.017 | 651176970 | 1b,1c,1d |
| editdist | 1.6 MB | 1.7 MB | 1.019 | 2.7 MB | 3.0 MB | 1.104 | 14.9 MB | 15.1 MB | 1.009 | 2229810577 | 1e,1f,04 |
| gameoflife | 1.7 MB | 1.7 MB | 1.009 | 2.2 MB | 2.6 MB | 1.139 | 14.6 MB | 14.6 MB | 1.000 | 2016151040 | 21,22,23 |
| hashmap | 2.0 MB | 1.9 MB | 0.945 | 8.6 MB | 6.9 MB | 0.803 | 14.7 MB | 14.9 MB | 1.014 | 1307803744 | 24,25,26 |
| histogram | 67.8 MB | 67.8 MB | 1.000 | 74.7 MB | 75.1 MB | 1.005 | 81.1 MB | 81.8 MB | 1.010 | 122845198 | 27,28,29 |
| kmeans | 9.3 MB | 8.0 MB | 0.858 | 11.3 MB | 10.8 MB | 0.957 | 14.9 MB | 16.8 MB | 1.130 | 1616398086 | 2a,2b,2c |
| lexer | 1.6 MB | 1.7 MB | 1.048 | 2.6 MB | 3.4 MB | 1.311 | 14.7 MB | 15.3 MB | 1.037 | 2401049475 | 2d,2e,2f |
| mandelbrot | 1.8 MB | 1.8 MB | 1.009 | 2.4 MB | 3.0 MB | 1.266 | 14.5 MB | 14.8 MB | 1.020 | 3101455856 | 30,31,32 |
| merkle | 130 MB | 130 MB | 1.000 | 130 MB | 131 MB | 1.005 | 14.8 MB | 14.9 MB | 1.004 | 3104235417 | 05,34,35 |
| nbody | 1.7 MB | 1.8 MB | 1.009 | 2.3 MB | 2.9 MB | 1.262 | 14.5 MB | 14.6 MB | 1.003 | 3516450380 | 06,37,38 |
| queens | 1.7 MB | 1.7 MB | 1.000 | 2.2 MB | 2.7 MB | 1.259 | 14.6 MB | 14.8 MB | 1.011 | 2063750025 | 39,3c,3d |
| raytrace | 1.7 MB | 1.7 MB | 1.009 | 2.2 MB | 2.5 MB | 1.141 | 14.5 MB | 14.9 MB | 1.024 | 1924309504 | 3e,3f,40 |
| symreg | 1.7 MB | 1.7 MB | 1.000 | 2.6 MB | 2.9 MB | 1.113 | 14.7 MB | 14.9 MB | 1.018 | 2383953211 | 41,42,43 |
| terrain | 1.7 MB | 1.7 MB | 1.000 | 3.0 MB | 3.2 MB | 1.085 | 14.7 MB | 14.8 MB | 1.007 | 2572468224 | 44,45,07 |
| tree-bitonic | 132 MB | 132 MB | 1.000 | 143 MB | 142 MB | 0.993 | 15.0 MB | 15.5 MB | 1.030 | 3787129428 | 47,09,0a |
| tree-matmul | 2.4 MB | 2.4 MB | 1.000 | 14.5 MB | 14.7 MB | 1.013 | 15.0 MB | 16.0 MB | 1.066 | 3797651056 | 4a,4b,4c |
| tree-radix | 651 MB | 651 MB | 1.000 | 657 MB | 657 MB | 1.001 | 14.6 MB | 15.4 MB | 1.054 | 1998173798 | 4d,4e,4f |
| geomean | | | 0.995 | | | 1.085 | | | 1.026 | | |

Checker benches (`bench/checker`): 15 interleaved runs a side on each of 5 nodes, × the geomean over the nodes of the ratio of medians.

| bench | main | int | × | runs/side | nodes |
|---|---:|---:|---:|---:|---|
| compute_1600 | 497 ms ± 7.9 ms | 516 ms ± 8.2 ms | 1.038 | 75 | 84, 85, 86, 87, 88 |
| defs_12800 | 285 ms ± 4.0 ms | 293 ms ± 3.9 ms | 1.028 | 75 | 89, 8a, 8b, 8c, 8d |
| generics_3200 | 369 ms ± 2.5 ms | 378 ms ± 2.8 ms | 1.026 | 75 | 8d, 8e, 8f, 90, 91 |
| proofs_3200 | 752 ms ± 27.0 ms | 772 ms ± 31.4 ms | 1.030 | 75 | 89, 8a, 8c, 8f, 90 |
| trees_400 | 597 ms ± 4.0 ms | 609 ms ± 4.9 ms | 1.020 | 75 | 70, 71, 8b, 8e, 91 |
| geomean | | | 1.028 | | |

</details>

<details><summary>osprey (40 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ackermann/bend/ackermann | 25.3 ms ± 2.1 ms | 16.3 ms ± 28 µs | 0.617 | 84 |  |  |  | 218 ms | 292 ms | 1.340 | 1.6 MB | 1.7 MB | 2d |
| binarytrees/bend-par/binarytrees † | 62.6 ms ± 921 µs | 1.0 ms ± 21 µs | 0.016 | 46 | 188 ms ± 2.1 ms | 1.1 ms ± 21 µs | 0.006 | 233 ms | 315 ms | 1.353 | 1.6 MB | 1.6 MB | 53 |
| binarytrees/bend/binarytrees † | 65.4 ms ± 860 µs | 1.0 ms ± 18 µs | 0.016 | 48 |  |  |  | 227 ms | 310 ms | 1.364 | 1.6 MB | 1.6 MB | 34 |
| coins/bend-par/coins § | 32.6 ms ± 70 µs | 1.1 ms ± 28 µs | 0.032 | 80 | 8.2 ms ± 256 µs | 1.5 ms ± 38 µs | 0.189 | 224 ms | 305 ms | 1.362 | 1.5 MB | 2.0 MB | 54 |
| coins/bend/coins § | 35.7 ms ± 296 µs | 1.1 ms ± 30 µs | 0.031 | 82 |  |  |  | 240 ms | 320 ms | 1.333 | 1.5 MB | 1.6 MB | 19 |
| collatz/bend-par/collatz | 20.6 ms ± 63 µs | 11.4 ms ± 30 µs | 0.556 | 96 | 5.2 ms ± 215 µs | 3.6 ms ± 77 µs | 0.692 | 230 ms | 332 ms | 1.445 | 1.5 MB | 1.6 MB | 55 |
| collatz/bend/collatz | 20.8 ms ± 60 µs | 11.9 ms ± 68 µs | 0.573 | 98 |  |  |  | 224 ms | 284 ms | 1.270 | 1.5 MB | 1.6 MB | 0c |
| coprime/bend-par/coprime | 58.0 ms ± 67 µs | 58.0 ms ± 633 µs | 0.998 | 52 | 20.7 ms ± 767 µs | 15.2 ms ± 269 µs | 0.745 | 225 ms | 329 ms | 1.462 | 1.5 MB | 1.6 MB | 56 |
| coprime/bend/coprime | 57.7 ms ± 80 µs | 58.0 ms ± 63 µs | 1.005 | 52 |  |  |  | 221 ms | 289 ms | 1.303 | 1.5 MB | 1.6 MB | 37 |
| digitsum/bend-par/digitsum | 12.2 ms ± 122 µs | 5.0 ms ± 21 µs | 0.408 | 130 | 3.9 ms ± 116 µs | 2.4 ms ± 57 µs | 0.594 | 225 ms | 328 ms | 1.455 | 1.5 MB | 1.6 MB | 0b |
| digitsum/bend/digitsum | 13.4 ms ± 54 µs | 4.8 ms ± 84 µs | 0.357 | 128 |  |  |  | 229 ms | 285 ms | 1.243 | 1.5 MB | 1.6 MB | 22 |
| exprtree/bend/exprtree | 6.8 ms ± 38 µs | 6.2 ms ± 78 µs | 0.920 | 144 |  |  |  | 248 ms | 350 ms | 1.414 | 1.8 MB | 1.6 MB | 02 |
| factorial/bend-par/factorial | 497 ms ± 219 µs | 495 ms ± 224 µs | 0.997 | 8 | 148 ms ± 808 µs | 88.6 ms ± 541 µs | 0.599 | 230 ms | 329 ms | 1.432 | 1.5 MB | 1.6 MB | 58 |
| factorial/bend/factorial | 492 ms ± 77 µs | 491 ms ± 102 µs | 0.998 | 8 |  |  |  | 222 ms | 286 ms | 1.291 | 1.5 MB | 1.6 MB | 2f |
| fib/bend-par/fib § | 27.1 ms ± 481 µs | 1.0 ms ± 27 µs | 0.037 | 90 | 5.8 ms ± 70 µs | 1.4 ms ± 62 µs | 0.240 | 218 ms | 301 ms | 1.380 | 1.5 MB | 1.6 MB | 59 |
| fib/bend/fib § | 23.8 ms ± 427 µs | 989 µs ± 27 µs | 0.041 | 94 |  |  |  | 217 ms | 296 ms | 1.363 | 1.5 MB | 1.6 MB | 44 |
| gcdsum/bend-par/gcdsum | 69.9 ms ± 72 µs | 69.7 ms ± 60 µs | 0.997 | 44 | 23.5 ms ± 879 µs | 15.4 ms ± 231 µs | 0.658 | 223 ms | 315 ms | 1.417 | 1.5 MB | 1.6 MB | 0c |
| gcdsum/bend/gcdsum | 70.2 ms ± 54 µs | 69.4 ms ± 47 µs | 0.988 | 44 |  |  |  | 217 ms | 272 ms | 1.251 | 1.5 MB | 1.6 MB | 3c |
| hanoi/bend/hanoi | 43.8 ms ± 543 µs | 18.6 ms ± 292 µs | 0.422 | 66 |  |  |  | 218 ms | 302 ms | 1.386 | 1.5 MB | 1.6 MB | 38 |
| isqrt/bend-par/isqrt | 14.2 ms ± 42 µs | 8.0 ms ± 22 µs | 0.568 | 126 | 6.1 ms ± 123 µs | 3.3 ms ± 46 µs | 0.536 | 225 ms | 320 ms | 1.419 | 1.5 MB | 1.6 MB | 5b |
| isqrt/bend/isqrt | 13.2 ms ± 37 µs | 8.0 ms ± 28 µs | 0.606 | 128 |  |  |  | 220 ms | 274 ms | 1.247 | 1.5 MB | 1.6 MB | 0b |
| josephus/bend/josephus | 29.0 ms ± 38 µs | 29.0 ms ± 36 µs | 1.000 | 82 |  |  |  | 216 ms | 272 ms | 1.257 | 1.5 MB | 1.6 MB | 48 |
| listops/bend/listops-array | 1.0 ms ± 28 µs | 1.0 ms ± 21 µs | 0.993 | 300 |  |  |  | 226 ms | 312 ms | 1.384 | 1.6 MB | 1.6 MB | 3f |
| listops/bend/listops | 1.1 ms ± 30 µs | 1.0 ms ± 21 µs | 0.981 | 298 |  |  |  | 231 ms | 323 ms | 1.402 | 1.6 MB | 1.6 MB | 50 |
| mutual/bend-par/mutual | 2.7 ms ± 48 µs | 2.7 ms ± 55 µs | 1.001 | 240 | 1.9 ms ± 42 µs | 1.8 ms ± 31 µs | 0.924 | 228 ms | 325 ms | 1.428 | 1.5 MB | 1.6 MB | 5c |
| mutual/bend/mutual | 2.7 ms ± 47 µs | 2.7 ms ± 45 µs | 1.002 | 228 |  |  |  | 222 ms | 306 ms | 1.375 | 1.5 MB | 1.6 MB | 2e |
| nestedloop/bend-par/nestedloop | 37.1 ms ± 45 µs | 36.9 ms ± 34 µs | 0.995 | 72 | 12.5 ms ± 1.0 ms | 7.6 ms ± 62 µs | 0.627 | 230 ms | 333 ms | 1.450 | 1.5 MB | 1.6 MB | 5d |
| nestedloop/bend/nestedloop | 37.1 ms ± 64 µs | 33.3 ms ± 29 µs | 0.898 | 74 |  |  |  | 234 ms | 296 ms | 1.266 | 1.5 MB | 1.6 MB | 2f |
| pascal/bend-par/pascal § | 131 ms ± 872 µs | 1.1 ms ± 35 µs | 0.008 | 24 | 23.5 ms ± 195 µs | 1.4 ms ± 49 µs | 0.058 | 223 ms | 319 ms | 1.430 | 1.5 MB | 1.6 MB | 0d |
| pascal/bend/pascal § | 106 ms ± 1.8 ms | 1.1 ms ± 28 µs | 0.010 | 30 |  |  |  | 220 ms | 302 ms | 1.370 | 1.5 MB | 1.6 MB | 2e |
| powmod/bend-par/powmod | 813 ms ± 75 µs | 817 ms ± 175 µs | 1.005 | 6 | 237 ms ± 449 µs | 139 ms ± 780 µs | 0.585 | 247 ms | 362 ms | 1.464 | 1.5 MB | 1.6 MB | 5f |
| powmod/bend/powmod | 813 ms ± 198 µs | 817 ms ± 101 µs | 1.005 | 6 |  |  |  | 241 ms | 315 ms | 1.308 | 1.5 MB | 1.6 MB | 41 |
| primes/bend-par/primes | 5.5 ms ± 32 µs | 4.9 ms ± 22 µs | 0.893 | 210 | 3.0 ms ± 65 µs | 2.6 ms ± 68 µs | 0.863 | 230 ms | 335 ms | 1.459 | 1.5 MB | 1.6 MB | 60 |
| primes/bend/primes | 5.5 ms ± 71 µs | 5.0 ms ± 80 µs | 0.902 | 206 |  |  |  | 230 ms | 294 ms | 1.280 | 1.5 MB | 1.6 MB | 18 |
| tak/bend-par/tak § | 38.1 ms ± 279 µs | 1.0 ms ± 27 µs | 0.027 | 74 | 8.8 ms ± 366 µs | 1.4 ms ± 51 µs | 0.161 | 222 ms | 295 ms | 1.326 | 1.5 MB | 1.9 MB | 61 |
| tak/bend/tak § | 41.4 ms ± 465 µs | 1.0 ms ± 28 µs | 0.025 | 70 |  |  |  | 222 ms | 293 ms | 1.320 | 1.5 MB | 1.9 MB | 2a |
| textstats/bend-par/textstats | 3.6 ms ± 95 µs | 1.2 ms ± 16 µs | 0.321 | 214 | 1.9 ms ± 34 µs | 1.4 ms ± 39 µs | 0.755 | 246 ms | 327 ms | 1.327 | 1.5 MB | 1.6 MB | 38 |
| textstats/bend/textstats | 3.5 ms ± 91 µs | 1.2 ms ± 17 µs | 0.333 | 220 |  |  |  | 241 ms | 291 ms | 1.208 | 1.5 MB | 1.6 MB | 53 |
| wordfreq/bend-par/wordfreq | 1.2 ms ± 29 µs | 1.2 ms ± 23 µs | 0.969 | 296 | 1.4 ms ± 43 µs | 1.4 ms ± 49 µs | 1.018 | 245 ms | 324 ms | 1.323 | 1.5 MB | 1.6 MB | 32 |
| wordfreq/bend/wordfreq | 1.2 ms ± 29 µs | 1.2 ms ± 20 µs | 0.997 | 298 |  |  |  | 225 ms | 295 ms | 1.309 | 1.5 MB | 1.6 MB | 1f |

</details>

<details><summary>perceus (7 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cfold | 43.7 ms ± 557 µs | 23.3 ms ± 910 µs | 0.530 | 68 | 271 ms | 353 ms | 1.302 | 33.5 MB | 33.5 MB | 51 |
| deriv | 602 ms ± 6.5 ms | 381 ms ± 4.3 ms | 0.632 | 6 | 5.09 s | 11.77 s | 2.312 | 384 MB | 273 MB | 29 |
| nqueens | 918 ms ± 3.6 ms | 736 ms ± 2.9 ms | 0.800 | 6 | 248 ms | 371 ms | 1.495 | 94.9 MB | 78.2 MB | 39 |
| rbtree-ck-unsafe † | 2.39 s ± 5.8 ms | 438 ms ± 3.6 ms | 0.183 | 6 | 328 ms | 374 ms | 1.139 | 2581 MB | 130 MB | 04 |
| rbtree-ck † | 3.42 s ± 17.8 ms | 433 ms ± 3.5 ms | 0.126 | 6 | 404 ms | 413 ms | 1.022 | 3677 MB | 130 MB | 34 |
| rbtree-unsafe | 656 ms ± 2.1 ms | 440 ms ± 2.5 ms | 0.670 | 6 | 277 ms | 365 ms | 1.315 | 258 MB | 130 MB | 23 |
| rbtree | 1.87 s ± 10.2 ms | 440 ms ± 5.3 ms | 0.234 | 6 | 318 ms | 408 ms | 1.284 | 258 MB | 130 MB | 60 |

</details>

<details><summary>koka-extra (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binarytrees-fbip † | 2.87 s ± 1.8 ms | 86.6 ms ± 215 µs | 0.030 | 6 | 276 ms | 411 ms | 1.490 | 65.5 MB | 65.7 MB | 29 |
| finger-tree-fip | 448 ms ± 12.5 ms | 331 ms ± 5.4 ms | 0.739 | 8 | 284 ms | 368 ms | 1.292 | 3.1 MB | 3.1 MB | 61 |
| finger-tree | 405 ms ± 6.3 ms | 311 ms ± 6.5 ms | 0.768 | 8 | 280 ms | 359 ms | 1.284 | 3.1 MB | 3.1 MB | 26 |
| hamming | 333 ms ± 3.3 ms | 333 ms ± 2.7 ms | 1.003 | 10 | 231 ms | 300 ms | 1.302 | 1.5 MB | 1.5 MB | 2a |
| lookup † | 529 ms ± 8.6 ms | 5.2 ms ± 288 µs | 0.010 | 6 | 235 ms | 329 ms | 1.403 | 32.0 MB | 16.8 MB | 27 |
| msort-fip † | 1.85 s ± 13.3 ms | 10.0 ms ± 206 µs | 0.005 | 6 | 320 ms | 439 ms | 1.372 | 7.6 MB | 5.7 MB | 3f |
| msort † | 2.85 s ± 6.8 ms | 10.5 ms ± 217 µs | 0.004 | 6 | 297 ms | 420 ms | 1.415 | 8.6 MB | 6.0 MB | 05 |
| pyth | 526 ms ± 2.1 ms | 527 ms ± 1.1 ms | 1.003 | 6 | 242 ms | 319 ms | 1.318 | 1.5 MB | 1.6 MB | 0c |
| qsort-fip † | 1.81 s ± 11.4 ms | 15.3 ms ± 268 µs | 0.008 | 6 | 280 ms | 396 ms | 1.414 | 7.6 MB | 5.8 MB | 50 |
| qsort † | 2.52 s ± 21.4 ms | 10.9 ms ± 279 µs | 0.004 | 6 | 259 ms | 368 ms | 1.422 | 8.4 MB | 7.7 MB | 51 |
| rbtree-clrs † | 1.44 s ± 305 µs | 15.7 ms ± 924 µs | 0.011 | 6 | 286 ms | 418 ms | 1.460 | 7.7 MB | 4.6 MB | 0b |
| rbtree-del | 1.16 s ± 6.2 ms | 571 ms ± 4.1 ms | 0.491 | 6 | 393 ms | 489 ms | 1.242 | 194 MB | 97.7 MB | 18 |
| rbtree-fip † | 1.06 s ± 545 µs | 11.6 ms ± 410 µs | 0.011 | 6 | 272 ms | 368 ms | 1.350 | 7.7 MB | 4.6 MB | 02 |
| sfib | 589 ms ± 16.8 ms | 576 ms ± 1.6 ms | 0.989 | 6 | 242 ms | 318 ms | 1.312 | 1.5 MB | 1.6 MB | 19 |
| splay | 384 ms ± 7.0 ms | 302 ms ± 5.7 ms | 0.779 | 8 | 285 ms | 454 ms | 1.592 | 45.9 MB | 45.9 MB | 37 |
| tmap-std † | 525 ms ± 4.9 ms | 2.2 ms ± 41 µs | 0.004 | 6 | 254 ms | 344 ms | 1.353 | 7.7 MB | 7.7 MB | 2d |
| tmap † | 1.30 s ± 1.7 ms | 3.5 ms ± 62 µs | 0.003 | 6 | 260 ms | 365 ms | 1.403 | 9.2 MB | 8.5 MB | 38 |

</details>

<details><summary>awfy (15 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bounce † | 356 ms ± 3.6 ms | 1.1 ms ± 31 µs | 0.003 | 10 | 257 ms | 358 ms | 1.395 | 1.5 MB | 1.6 MB | 4e |
| cd † | 725 ms ± 4.0 ms | 22.1 ms ± 41 µs | 0.030 | 6 | 565 ms | 648 ms | 1.147 | 1.8 MB | 1.7 MB | 44 |
| deltablue † | 807 ms ± 15.7 ms | 19.2 ms ± 113 µs | 0.024 | 6 | 588 ms | 878 ms | 1.494 | 8.7 MB | 8.6 MB | 34 |
| havlak † | 778 ms ± 6.9 ms | 34.3 ms ± 487 µs | 0.044 | 6 | 634 ms | 887 ms | 1.398 | 5.8 MB | 5.5 MB | 24 |
| json/list † | 882 ms ± 5.8 ms | 1.3 ms ± 44 µs | 0.001 | 6 | 1.58 s | 1.99 s | 1.261 | 3.4 MB | 2.1 MB | 2b |
| json † | 229 ms ± 1.6 ms | 78.2 ms ± 724 µs | 0.341 | 14 | 1.50 s | 2.05 s | 1.364 | 4.5 MB | 3.5 MB | 2c |
| list † | 712 ms ± 2.0 ms | 1.1 ms ± 46 µs | 0.002 | 6 | 272 ms | 389 ms | 1.432 | 1.5 MB | 1.6 MB | 3c |
| mandelbrot † | 839 ms ± 471 µs | 18.2 ms ± 41 µs | 0.022 | 6 | 239 ms | 318 ms | 1.328 | 1.5 MB | 1.5 MB | 4a |
| nbody † | 845 ms ± 1.8 ms | 23.0 ms ± 119 µs | 0.027 | 6 | 299 ms | 365 ms | 1.223 | 1.6 MB | 1.6 MB | 0a |
| permute † | 761 ms ± 6.6 ms | 1.1 ms ± 38 µs | 0.001 | 6 | 252 ms | 343 ms | 1.364 | 1.5 MB | 1.6 MB | 1e |
| queens † | 437 ms ± 10.8 ms | 1.1 ms ± 44 µs | 0.002 | 8 | 259 ms | 318 ms | 1.231 | 1.6 MB | 1.6 MB | 20 |
| richards † | 647 ms ± 2.9 ms | 1.3 ms ± 29 µs | 0.002 | 6 | 381 ms | 603 ms | 1.580 | 1.6 MB | 1.7 MB | 4c |
| sieve † | 844 ms ± 9.4 ms | 1.1 ms ± 22 µs | 0.001 | 6 | 247 ms | 343 ms | 1.387 | 1.6 MB | 1.6 MB | 41 |
| storage † | 743 ms ± 12.2 ms | 1.1 ms ± 40 µs | 0.002 | 6 | 257 ms | 345 ms | 1.341 | 1.7 MB | 1.7 MB | 4f |
| towers † | 630 ms ± 6.1 ms | 1.1 ms ± 29 µs | 0.002 | 6 | 262 ms | 378 ms | 1.444 | 1.5 MB | 1.6 MB | 35 |

</details>

<details><summary>kostya (6 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| base64 | 810 ms ± 1.2 ms | 712 ms ± 2.5 ms | 0.878 | 6 | 466 ms | 771 ms | 1.656 | 5.2 MB | 5.2 MB | 2a |
| bf | 4.29 s ± 21.3 ms | 1.07 s ± 2.8 ms | 0.251 | 6 | 302 ms | 432 ms | 1.430 | 1.5 MB | 1.6 MB | 3d |
| json/list | 681 ms ± 2.6 ms | 541 ms ± 3.6 ms | 0.793 | 6 | 1.24 s | 4.53 s | 3.647 | 1380 MB | 1060 MB | 43 |
| json | 104 ms ± 1.2 ms | 90.9 ms ± 692 µs | 0.872 | 30 | 784 ms | 1.55 s | 1.973 | 258 MB | 258 MB | 03 |
| matmul | 1.93 s ± 201 µs | 376 ms ± 1.0 ms | 0.195 | 6 | 277 ms | 458 ms | 1.651 | 49.7 MB | 49.8 MB | 3e |
| primes | 863 ms ± 3.7 ms | 690 ms ± 4.5 ms | 0.798 | 6 | 407 ms | 592 ms | 1.452 | 114 MB | 114 MB | 39 |

</details>

<details><summary>clbg (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binary-trees † | 1.90 s ± 10.8 ms | 14.4 ms ± 134 µs | 0.008 | 6 | 280 ms | 425 ms | 1.519 | 65.5 MB | 33.7 MB | 23 |
| fannkuch-redux | 2.14 s ± 6.3 ms | 2.07 s ± 4.7 ms | 0.966 | 6 | 295 ms | 413 ms | 1.400 | 1.5 MB | 1.6 MB | 31 |
| fasta | 1.22 s ± 19.4 ms | 1.13 s ± 7.0 ms | 0.929 | 6 | 312 ms | 489 ms | 1.570 | 1.6 MB | 1.6 MB | 3c |
| k-nucleotide | 1.13 s ± 8.4 ms | 289 ms ± 8.8 ms | 0.257 | 6 | 410 ms | 671 ms | 1.638 | 72.4 MB | 24.5 MB | 4a |
| mandelbrot | 1.07 s ± 1.7 ms | 1.07 s ± 95 µs | 0.991 | 6 | 257 ms | 362 ms | 1.405 | 1.5 MB | 1.6 MB | 44 |
| n-body | 563 ms ± 3.6 ms | 205 ms ± 1.4 ms | 0.363 | 6 | 289 ms | 382 ms | 1.324 | 1.6 MB | 1.6 MB | 25 |
| pidigits | 1.87 s ± 2.3 ms | 1.06 s ± 3.8 ms | 0.565 | 6 | 825 ms | 1.42 s | 1.727 | 2.6 MB | 2.3 MB | 1e |
| regex-redux | 1.38 s ± 2.5 ms | 1.15 s ± 2.9 ms | 0.834 | 6 | 476 ms | 863 ms | 1.814 | 81.6 MB | 81.8 MB | 29 |
| reverse-complement | 559 ms ± 2.0 ms | 549 ms ± 1.4 ms | 0.983 | 6 | 383 ms | 538 ms | 1.406 | 450 MB | 450 MB | 34 |
| spectral-norm | 747 ms ± 533 µs | 308 ms ± 1.6 ms | 0.411 | 6 | 301 ms | 450 ms | 1.496 | 1.6 MB | 1.7 MB | 0a |

</details>

<details><summary>parallel-ml (81 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs-delayed | 1.04 s ± 9.2 ms | 850 ms ± 4.3 ms | 0.817 | 6 | 630 ms ± 3.9 ms | 274 ms ± 929 µs | 0.435 | 693 ms | 1.07 s | 1.545 | 814 MB | 814 MB | 42 |
| bfs-det-dedup | 1.34 s ± 7.0 ms | 1.04 s ± 2.5 ms | 0.776 | 6 | 942 ms ± 4.3 ms | 341 ms ± 853 µs | 0.362 | 1.11 s | 1.66 s | 1.503 | 1106 MB | 1106 MB | 0f |
| bfs-det-priority | 1.75 s ± 80.0 ms | 1.05 s ± 1.4 ms | 0.611 | 6 | 1.63 s ± 134 ms | 356 ms ± 3.8 ms | 0.224 | 803 ms | 1.19 s | 1.484 | 830 MB | 830 MB | 14 |
| bfs-tree-entangled-fixed | 915 ms ± 5.2 ms | 625 ms ± 2.4 ms | 0.684 | 6 | 735 ms ± 6.8 ms | 267 ms ± 703 µs | 0.363 | 810 ms | 1.23 s | 1.518 | 473 MB | 473 MB | 35 |
| bfs | 1.11 s ± 2.6 ms | 878 ms ± 3.2 ms | 0.790 | 6 | 706 ms ± 874 µs | 284 ms ± 1.0 ms | 0.403 | 772 ms | 1.13 s | 1.464 | 814 MB | 814 MB | 40 |
| bignum-add-opt | 412 ms ± 2.2 ms | 292 ms ± 3.0 ms | 0.705 | 8 | 179 ms ± 1.9 ms | 157 ms ± 1.8 ms | 0.875 | 409 ms | 616 ms | 1.509 | 1538 MB | 1538 MB | 15 |
| bignum-add | 397 ms ± 2.5 ms | 281 ms ± 1.8 ms | 0.710 | 8 | 175 ms ± 1.3 ms | 153 ms ± 1.1 ms | 0.879 | 381 ms | 586 ms | 1.538 | 1538 MB | 1538 MB | 25 |
| centrality | 1.32 s ± 4.4 ms | 963 ms ± 2.2 ms | 0.728 | 6 | 916 ms ± 4.4 ms | 336 ms ± 1.8 ms | 0.367 | 1.03 s | 1.56 s | 1.506 | 616 MB | 616 MB | 23 |
| collect | 975 ms ± 1.8 ms | 468 ms ± 3.0 ms | 0.480 | 6 | 173 ms ± 969 µs | 97.5 ms ± 185 µs | 0.562 | 608 ms | 931 ms | 1.531 | 258 MB | 258 MB | 4b |
| dedup-entangled-fixed | 572 ms ± 2.0 ms | 415 ms ± 2.1 ms | 0.727 | 6 | 208 ms ± 5.9 ms | 162 ms ± 1.9 ms | 0.770 | 460 ms | 678 ms | 1.473 | 1282 MB | 1282 MB | 1f |
| dedup-entangled | 556 ms ± 1.3 ms | 403 ms ± 1.9 ms | 0.725 | 6 | 201 ms ± 4.3 ms | 154 ms ± 441 µs | 0.763 | 444 ms | 649 ms | 1.463 | 1154 MB | 1154 MB | 45 |
| dedup | 1.45 s ± 3.4 ms | 1.24 s ± 5.0 ms | 0.848 | 6 | 287 ms ± 1.8 ms | 252 ms ± 968 µs | 0.878 | 700 ms | 1.05 s | 1.506 | 1159 MB | 1159 MB | 2e |
| delaunay-animation | 1.70 s ± 4.6 ms | 1.22 s ± 1.8 ms | 0.713 | 6 | 384 ms ± 5.3 ms | 251 ms ± 4.2 ms | 0.652 | 2.39 s | 3.15 s | 1.321 | 181 MB | 180 MB | 1c |
| delaunay | 2.74 s ± 11.8 ms | 1.96 s ± 6.0 ms | 0.718 | 6 | 838 ms ± 15.4 ms | 607 ms ± 31.8 ms | 0.742 | 1.33 s | 1.79 s | 1.352 | 91.2 MB | 91.2 MB | 3c |
| dense-matmul | 535 ms ± 2.8 ms | 296 ms ± 1.1 ms | 0.553 | 6 | 98.0 ms ± 814 µs | 55.2 ms ± 304 µs | 0.564 | 348 ms | 521 ms | 1.497 | 17.6 MB | 17.7 MB | 5c |
| fib § | 657 ms ± 4.2 ms | 1.1 ms ± 34 µs | 0.002 | 6 | 118 ms ± 1.7 ms | 1.4 ms ± 52 µs | 0.012 | 251 ms | 378 ms | 1.507 | 1.5 MB | 1.6 MB | 31 |
| flatten | 989 ms ± 2.7 ms | 650 ms ± 1.1 ms | 0.657 | 6 | 193 ms ± 857 µs | 133 ms ± 401 µs | 0.685 | 586 ms | 907 ms | 1.547 | 706 MB | 706 MB | 20 |
| graphio | 454 ms ± 2.9 ms | 307 ms ± 2.5 ms | 0.674 | 8 | 133 ms ± 788 µs | 104 ms ± 300 µs | 0.781 | 799 ms | 1.20 s | 1.504 | 654 MB | 654 MB | 3c |
| grep-old | 325 ms ± 1.9 ms | 188 ms ± 328 µs | 0.578 | 10 | 71.3 ms ± 531 µs | 45.2 ms ± 499 µs | 0.633 | 638 ms | 988 ms | 1.549 | 331 MB | 331 MB | 43 |
| grep | 337 ms ± 2.5 ms | 207 ms ± 819 µs | 0.615 | 10 | 70.1 ms ± 245 µs | 48.4 ms ± 274 µs | 0.690 | 510 ms | 733 ms | 1.437 | 355 MB | 355 MB | 37 |
| high-frag | 636 ms ± 4.4 ms | 610 ms ± 3.2 ms | 0.960 | 6 | 173 ms ± 900 µs | 171 ms ± 1.4 ms | 0.988 | 262 ms | 391 ms | 1.492 | 1527 MB | 1528 MB | 4e |
| integrate-opt | 503 ms ± 95 µs | 503 ms ± 110 µs | 1.000 | 6 | 75.3 ms ± 292 µs | 74.7 ms ± 339 µs | 0.991 | 264 ms | 369 ms | 1.401 | 1.5 MB | 1.6 MB | 1c |
| integrate | 512 ms ± 19.7 ms | 503 ms ± 494 µs | 0.999 | 6 | 77.3 ms ± 3.8 ms | 75.4 ms ± 966 µs | 0.994 | 264 ms | 385 ms | 1.463 | 1.6 MB | 1.7 MB | 60 |
| interval-tree-old | 597 ms ± 4.6 ms | 458 ms ± 3.4 ms | 0.770 | 6 | 123 ms ± 1.1 ms | 92.9 ms ± 658 µs | 0.755 | 594 ms | 883 ms | 1.485 | 103 MB | 72.1 MB | 2c |
| interval-tree | 443 ms ± 4.9 ms | 226 ms ± 3.3 ms | 0.515 | 8 | 80.7 ms ± 373 µs | 44.0 ms ± 212 µs | 0.545 | 537 ms | 846 ms | 1.575 | 20.8 MB | 20.6 MB | 3f |
| linearrec-opt | 647 ms ± 1.5 ms | 394 ms ± 1.9 ms | 0.609 | 6 | 198 ms ± 1.2 ms | 168 ms ± 790 µs | 0.849 | 344 ms | 528 ms | 1.535 | 1538 MB | 1538 MB | 34 |
| linearrec | 647 ms ± 1.0 ms | 395 ms ± 959 µs | 0.612 | 6 | 195 ms ± 764 µs | 167 ms ± 453 µs | 0.856 | 342 ms | 524 ms | 1.534 | 1538 MB | 1538 MB | 1d |
| linefit-opt | 491 ms ± 2.1 ms | 416 ms ± 1.8 ms | 0.847 | 8 | 193 ms ± 868 µs | 167 ms ± 1.5 ms | 0.864 | 290 ms | 432 ms | 1.492 | 2050 MB | 2050 MB | 1d |
| linefit | 481 ms ± 2.8 ms | 406 ms ± 1.4 ms | 0.845 | 8 | 192 ms ± 1.2 ms | 166 ms ± 1.9 ms | 0.865 | 290 ms | 434 ms | 1.497 | 2050 MB | 2050 MB | 2b |
| low-d-decomp | 838 ms ± 2.7 ms | 665 ms ± 1.7 ms | 0.794 | 6 | 282 ms ± 1.9 ms | 245 ms ± 584 µs | 0.868 | 1.11 s | 1.72 s | 1.556 | 640 MB | 640 MB | 5b |
| lu | 994 ms ± 2.8 ms | 788 ms ± 4.1 ms | 0.793 | 6 | 305 ms ± 1.4 ms | 240 ms ± 7.6 ms | 0.778 | 386 ms | 603 ms | 1.563 | 17.6 MB | 17.6 MB | 57 |
| max-indep-set | 1.08 s ± 5.8 ms | 843 ms ± 3.3 ms | 0.784 | 6 | 348 ms ± 1.8 ms | 280 ms ± 1.6 ms | 0.805 | 1.24 s | 1.89 s | 1.526 | 614 MB | 614 MB | 26 |
| mcss-opt | 622 ms ± 399 µs | 227 ms ± 421 µs | 0.365 | 6 | 89.2 ms ± 565 µs | 54.9 ms ± 560 µs | 0.615 | 295 ms | 425 ms | 1.440 | 514 MB | 514 MB | 5e |
| mcss | 621 ms ± 421 µs | 227 ms ± 208 µs | 0.365 | 6 | 89.5 ms ± 483 µs | 55.0 ms ± 503 µs | 0.614 | 269 ms | 387 ms | 1.437 | 514 MB | 514 MB | 55 |
| msort-int32 | 1.73 s ± 1.8 ms | 1.06 s ± 289 µs | 0.612 | 6 | 294 ms ± 1.1 ms | 183 ms ± 941 µs | 0.622 | 395 ms | 601 ms | 1.522 | 386 MB | 386 MB | 46 |
| msort-strings | 1.28 s ± 4.5 ms | 814 ms ± 2.2 ms | 0.637 | 6 | 345 ms ± 1.5 ms | 250 ms ± 781 µs | 0.727 | 447 ms | 649 ms | 1.451 | 306 MB | 306 MB | 1e |
| msort | 1.72 s ± 1.5 ms | 1.06 s ± 601 µs | 0.615 | 6 | 296 ms ± 2.3 ms | 184 ms ± 1.6 ms | 0.622 | 394 ms | 587 ms | 1.489 | 386 MB | 386 MB | 1f |
| nearest-nbrs | 487 ms ± 2.9 ms | 436 ms ± 1.2 ms | 0.897 | 8 | 134 ms ± 1.8 ms | 108 ms ± 1.4 ms | 0.806 | 596 ms | 863 ms | 1.448 | 50.1 MB | 48.2 MB | 4c |
| nqueens-simple | 1.12 s ± 7.1 ms | 1.08 s ± 760 µs | 0.973 | 6 | 180 ms ± 1.3 ms | 169 ms ± 878 µs | 0.941 | 261 ms | 404 ms | 1.548 | 1.5 MB | 1.6 MB | 54 |
| nqueens | 1.13 s ± 1.1 ms | 1.08 s ± 1.6 ms | 0.951 | 6 | 189 ms ± 1.7 ms | 174 ms ± 1.4 ms | 0.919 | 264 ms | 397 ms | 1.506 | 1.5 MB | 1.6 MB | 53 |
| ocaml-binarytrees5 † | 1.89 s ± 17.6 ms | 22.1 ms ± 411 µs | 0.012 | 6 | 551 ms ± 5.3 ms | 18.3 ms ± 317 µs | 0.033 | 303 ms | 466 ms | 1.539 | 65.6 MB | 33.6 MB | 22 |
| ocaml-game-of-life-pure | 1.08 s ± 2.0 ms | 210 ms ± 1.9 ms | 0.194 | 6 | 211 ms ± 464 µs | 51.3 ms ± 197 µs | 0.244 | 301 ms | 526 ms | 1.744 | 9.6 MB | 9.7 MB | 4f |
| ocaml-game-of-life | 1.21 s ± 2.5 ms | 197 ms ± 440 µs | 0.163 | 6 | 236 ms ± 367 µs | 44.5 ms ± 383 µs | 0.189 | 302 ms | 517 ms | 1.709 | 9.6 MB | 9.7 MB | 20 |
| ocaml-lu-decomp | 1.46 s ± 1.8 ms | 236 ms ± 3.2 ms | 0.161 | 6 | 379 ms ± 495 µs | 119 ms ± 554 µs | 0.313 | 312 ms | 511 ms | 1.636 | 33.5 MB | 33.6 MB | 32 |
| ocaml-mandelbrot | 1.96 s ± 114 µs | 1.86 s ± 170 µs | 0.950 | 6 | 354 ms ± 596 µs | 337 ms ± 408 µs | 0.952 | 285 ms | 439 ms | 1.544 | 33.5 MB | 33.6 MB | 38 |
| ocaml-nbody-imm | 1.51 s ± 215 µs | 673 ms ± 142 µs | 0.447 | 6 | 208 ms ± 1.5 ms | 150 ms ± 382 µs | 0.722 | 324 ms | 482 ms | 1.486 | 1.6 MB | 1.6 MB | 56 |
| ocaml-nbody-packed | 1.53 s ± 297 µs | 781 ms ± 673 µs | 0.512 | 6 | 305 ms ± 578 µs | 175 ms ± 401 µs | 0.574 | 319 ms | 552 ms | 1.730 | 1.6 MB | 1.6 MB | 48 |
| ocaml-nbody | 1.55 s ± 2.8 ms | 830 ms ± 875 µs | 0.537 | 6 | 269 ms ± 1.2 ms | 171 ms ± 1.2 ms | 0.632 | 376 ms | 622 ms | 1.655 | 1.6 MB | 1.6 MB | 29 |
| palindrome | 586 ms ± 2.9 ms | 126 ms ± 1.5 ms | 0.214 | 6 | 90.8 ms ± 1.1 ms | 26.6 ms ± 117 µs | 0.293 | 608 ms | 937 ms | 1.542 | 17.7 MB | 17.7 MB | 2f |
| parens | 138 ms ± 1.0 ms | 127 ms ± 362 µs | 0.923 | 22 | 45.9 ms ± 273 µs | 43.3 ms ± 300 µs | 0.944 | 273 ms | 402 ms | 1.472 | 514 MB | 514 MB | 58 |
| primes-blocked | 420 ms ± 2.4 ms | 299 ms ± 1.7 ms | 0.710 | 8 | 143 ms ± 628 µs | 117 ms ± 392 µs | 0.814 | 413 ms | 628 ms | 1.522 | 1090 MB | 1090 MB | 52 |
| primes-segmented | 558 ms ± 1.6 ms | 516 ms ± 3.8 ms | 0.924 | 6 | 124 ms ± 530 µs | 119 ms ± 530 µs | 0.962 | 344 ms | 546 ms | 1.588 | 141 MB | 142 MB | 49 |
| primes-simple-bool | 660 ms ± 814 µs | 609 ms ± 1.7 ms | 0.923 | 6 | 660 ms ± 1.7 ms | 283 ms ± 3.7 ms | 0.428 | 405 ms | 628 ms | 1.549 | 546 MB | 546 MB | 21 |
| primes | 926 ms ± 4.9 ms | 861 ms ± 13.0 ms | 0.927 | 6 | 926 ms ± 3.4 ms | 285 ms ± 2.5 ms | 0.309 | 402 ms | 624 ms | 1.552 | 546 MB | 546 MB | 51 |
| pure-msort-int32 | 798 ms ± 862 µs | 494 ms ± 204 µs | 0.619 | 6 | 135 ms ± 1.0 ms | 89.3 ms ± 405 µs | 0.663 | 384 ms | 590 ms | 1.537 | 194 MB | 194 MB | 31 |
| pure-msort-strings | 1.31 s ± 4.5 ms | 812 ms ± 2.8 ms | 0.623 | 6 | 343 ms ± 2.5 ms | 246 ms ± 878 µs | 0.717 | 450 ms | 661 ms | 1.467 | 306 MB | 306 MB | 3d |
| pure-msort | 798 ms ± 658 µs | 495 ms ± 449 µs | 0.620 | 6 | 136 ms ± 2.5 ms | 90.3 ms ± 724 µs | 0.667 | 401 ms | 616 ms | 1.536 | 194 MB | 194 MB | 25 |
| pure-nn | 491 ms ± 4.9 ms | 423 ms ± 4.5 ms | 0.859 | 8 | 191 ms ± 7.4 ms | 144 ms ± 5.6 ms | 0.739 | 633 ms | 931 ms | 1.471 | 66.2 MB | 58.2 MB | 17 |
| pure-quickhull | 739 ms ± 1.7 ms | 511 ms ± 1.9 ms | 0.693 | 6 | 166 ms ± 487 µs | 131 ms ± 545 µs | 0.790 | 476 ms | 830 ms | 1.744 | 734 MB | 734 MB | 5c |
| pure-skyline | 878 ms ± 4.3 ms | 622 ms ± 8.6 ms | 0.709 | 6 | 203 ms ± 2.6 ms | 178 ms ± 2.0 ms | 0.879 | 759 ms | 1.28 s | 1.682 | 250 MB | 250 MB | 24 |
| quickhull | 737 ms ± 3.5 ms | 508 ms ± 2.3 ms | 0.689 | 6 | 168 ms ± 5.4 ms | 131 ms ± 606 µs | 0.786 | 457 ms | 760 ms | 1.662 | 734 MB | 734 MB | 27 |
| random | 220 ms ± 1.4 ms | 202 ms ± 1.1 ms | 0.916 | 14 | 158 ms ± 1.1 ms | 154 ms ± 576 µs | 0.979 | 287 ms | 461 ms | 1.604 | 1026 MB | 1026 MB | 45 |
| range-tree | 2.21 s ± 7.4 ms | 1.65 s ± 9.0 ms | 0.749 | 6 | 700 ms ± 4.6 ms | 561 ms ± 3.2 ms | 0.800 | 743 ms | 1.56 s | 2.097 | 1330 MB | 1331 MB | 1f |
| raytracer | 936 ms ± 3.7 ms | 733 ms ± 2.6 ms | 0.784 | 6 | 162 ms ± 881 µs | 125 ms ± 788 µs | 0.775 | 420 ms | 630 ms | 1.499 | 5.7 MB | 5.7 MB | 2d |
| reverb | 711 ms ± 2.1 ms | 518 ms ± 1.6 ms | 0.729 | 6 | 230 ms ± 2.0 ms | 201 ms ± 1.2 ms | 0.874 | 477 ms | 838 ms | 1.756 | 781 MB | 781 MB | 05 |
| samplesort | 860 ms ± 6.7 ms | 760 ms ± 4.0 ms | 0.884 | 6 | 139 ms ± 445 µs | 121 ms ± 325 µs | 0.873 | 623 ms | 897 ms | 1.440 | 162 MB | 162 MB | 03 |
| seam-carve-index | 717 ms ± 2.5 ms | 616 ms ± 3.9 ms | 0.859 | 6 | 400 ms ± 1.5 ms | 363 ms ± 2.1 ms | 0.907 | 396 ms | 671 ms | 1.696 | 33.6 MB | 33.7 MB | 37 |
| seam-carve | 888 ms ± 1.5 ms | 810 ms ± 11.0 ms | 0.907 | 6 | 288 ms ± 1.8 ms | 239 ms ± 1.1 ms | 0.831 | 390 ms | 662 ms | 1.697 | 25.6 MB | 25.7 MB | 43 |
| shuf | 509 ms ± 1.5 ms | 431 ms ± 1.2 ms | 0.849 | 6 | 261 ms ± 977 µs | 213 ms ± 785 µs | 0.817 | 659 ms | 979 ms | 1.485 | 678 MB | 678 MB | 3f |
| skyline | 874 ms ± 2.3 ms | 603 ms ± 3.9 ms | 0.690 | 6 | 202 ms ± 1.7 ms | 174 ms ± 2.1 ms | 0.862 | 758 ms | 1.28 s | 1.689 | 250 MB | 250 MB | 04 |
| sparse-mxv-opt | 450 ms ± 4.8 ms | 325 ms ± 4.7 ms | 0.720 | 8 | 176 ms ± 1.2 ms | 147 ms ± 2.3 ms | 0.827 | 320 ms | 459 ms | 1.433 | 2066 MB | 2066 MB | 06 |
| sparse-mxv | 467 ms ± 5.7 ms | 344 ms ± 5.3 ms | 0.735 | 8 | 182 ms ± 1.4 ms | 160 ms ± 1.3 ms | 0.877 | 331 ms | 477 ms | 1.439 | 2066 MB | 2066 MB | 22 |
| subset-sum | 597 ms ± 2.0 ms | 525 ms ± 1.4 ms | 0.880 | 6 | 301 ms ± 916 µs | 280 ms ± 1.1 ms | 0.929 | 353 ms | 532 ms | 1.505 | 2050 MB | 2050 MB | 50 |
| suffix-array | 1.13 s ± 3.9 ms | 785 ms ± 2.1 ms | 0.696 | 6 | 216 ms ± 625 µs | 162 ms ± 728 µs | 0.750 | 611 ms | 977 ms | 1.600 | 514 MB | 514 MB | 07 |
| tape-delay | 520 ms ± 1.6 ms | 456 ms ± 1.1 ms | 0.877 | 6 | 320 ms ± 1.6 ms | 291 ms ± 449 µs | 0.911 | 382 ms | 679 ms | 1.777 | 1027 MB | 1027 MB | 23 |
| tinykaboom | 706 ms ± 3.4 ms | 699 ms ± 2.1 ms | 0.991 | 6 | 116 ms ± 1.2 ms | 114 ms ± 354 µs | 0.985 | 325 ms | 558 ms | 1.717 | 2.1 MB | 2.2 MB | 0b |
| to-gif | 1.26 s ± 16.7 ms | 875 ms ± 14.7 ms | 0.692 | 6 | 667 ms ± 17.8 ms | 557 ms ± 11.2 ms | 0.833 | 542 ms | 1.09 s | 2.008 | 130 MB | 130 MB | 55 |
| tokens | 286 ms ± 1.9 ms | 230 ms ± 1.3 ms | 0.805 | 12 | 128 ms ± 803 µs | 103 ms ± 577 µs | 0.802 | 334 ms | 539 ms | 1.613 | 578 MB | 578 MB | 5e |
| triangle-count | 456 ms ± 3.8 ms | 416 ms ± 4.1 ms | 0.910 | 8 | 158 ms ± 964 µs | 144 ms ± 795 µs | 0.910 | 375 ms | 567 ms | 1.511 | 138 MB | 138 MB | 0c |
| wc-opt | 202 ms ± 1.1 ms | 129 ms ± 1.2 ms | 0.638 | 16 | 56.1 ms ± 480 µs | 42.6 ms ± 312 µs | 0.760 | 283 ms | 429 ms | 1.513 | 514 MB | 514 MB | 1d |
| wc | 204 ms ± 1.0 ms | 129 ms ± 1.2 ms | 0.632 | 16 | 56.6 ms ± 331 µs | 43.2 ms ± 337 µs | 0.763 | 285 ms | 431 ms | 1.510 | 514 MB | 514 MB | 4b |

</details>

<details><summary>polybench (30 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2mm | 988 ms ± 5.3 ms | 931 ms ± 4.8 ms | 0.944 | 6 | 319 ms | 496 ms | 1.554 | 25.6 MB | 25.6 MB | 19 |
| 3mm | 1.54 s ± 3.4 ms | 1.45 s ± 214 µs | 0.942 | 6 | 304 ms | 467 ms | 1.533 | 37.6 MB | 37.6 MB | 03 |
| adi | 867 ms ± 60 µs | 868 ms ± 349 µs | 1.002 | 6 | 285 ms | 428 ms | 1.499 | 17.6 MB | 17.6 MB | 05 |
| atax | 101 ms ± 886 µs | 76.8 ms ± 141 µs | 0.763 | 30 | 270 ms | 393 ms | 1.455 | 258 MB | 258 MB | 54 |
| bicg | 80.9 ms ± 901 µs | 72.5 ms ± 133 µs | 0.899 | 38 | 279 ms | 407 ms | 1.460 | 258 MB | 258 MB | 3e |
| cholesky | 639 ms ± 1.5 ms | 189 ms ± 733 µs | 0.295 | 6 | 274 ms | 486 ms | 1.771 | 9.5 MB | 9.6 MB | 0c |
| correlation | 790 ms ± 32.9 ms | 237 ms ± 11.2 ms | 0.293 | 6 | 284 ms | 538 ms | 1.897 | 17.6 MB | 17.6 MB | 02 |
| covariance | 825 ms ± 18.2 ms | 248 ms ± 11.5 ms | 0.303 | 6 | 284 ms | 524 ms | 1.843 | 17.5 MB | 17.6 MB | 22 |
| deriche | 448 ms ± 13.5 ms | 435 ms ± 15.7 ms | 0.969 | 8 | 288 ms | 432 ms | 1.498 | 514 MB | 514 MB | 21 |
| doitgen | 1.74 s ± 4.0 ms | 601 ms ± 11.1 ms | 0.345 | 6 | 277 ms | 462 ms | 1.668 | 66.1 MB | 66.1 MB | 5e |
| durbin | 839 ms ± 3.1 ms | 504 ms ± 1.4 ms | 0.603 | 6 | 271 ms | 399 ms | 1.476 | 2.3 MB | 2.3 MB | 3f |
| fdtd-2d | 707 ms ± 2.7 ms | 210 ms ± 1.8 ms | 0.296 | 6 | 292 ms | 469 ms | 1.606 | 25.6 MB | 25.7 MB | 37 |
| floyd-warshall | 1.07 s ± 2.0 ms | 245 ms ± 2.2 ms | 0.229 | 6 | 258 ms | 391 ms | 1.513 | 17.6 MB | 17.6 MB | 31 |
| gemm | 368 ms ± 1.6 ms | 84.6 ms ± 459 µs | 0.230 | 10 | 280 ms | 440 ms | 1.574 | 25.6 MB | 25.6 MB | 44 |
| gemver | 399 ms ± 9.4 ms | 339 ms ± 11.1 ms | 0.857 | 8 | 294 ms | 477 ms | 1.622 | 514 MB | 514 MB | 1e |
| gesummv | 124 ms ± 1.1 ms | 114 ms ± 715 µs | 0.926 | 26 | 273 ms | 404 ms | 1.478 | 514 MB | 514 MB | 50 |
| gramschmidt | 701 ms ± 15.8 ms | 677 ms ± 13.9 ms | 0.967 | 6 | 285 ms | 426 ms | 1.493 | 25.6 MB | 25.6 MB | 0b |
| heat-3d | 1.45 s ± 616 µs | 455 ms ± 1.1 ms | 0.313 | 6 | 284 ms | 427 ms | 1.500 | 17.5 MB | 17.6 MB | 38 |
| jacobi-1d | 794 ms ± 2.1 ms | 256 ms ± 2.5 ms | 0.322 | 6 | 267 ms | 387 ms | 1.453 | 2.0 MB | 2.1 MB | 24 |
| jacobi-2d | 830 ms ± 4.2 ms | 198 ms ± 1.5 ms | 0.239 | 6 | 270 ms | 410 ms | 1.516 | 17.5 MB | 17.6 MB | 48 |
| lu | 803 ms ± 341 µs | 288 ms ± 822 µs | 0.359 | 6 | 300 ms | 527 ms | 1.755 | 9.6 MB | 9.6 MB | 36 |
| ludcmp | 745 ms ± 2.7 ms | 277 ms ± 2.7 ms | 0.370 | 6 | 296 ms | 529 ms | 1.788 | 9.6 MB | 9.6 MB | 17 |
| mvt | 191 ms ± 6.9 ms | 183 ms ± 6.9 ms | 0.996 | 16 | 285 ms | 432 ms | 1.515 | 258 MB | 258 MB | 3c |
| nussinov | 986 ms ± 7.0 ms | 984 ms ± 8.2 ms | 0.999 | 6 | 264 ms | 379 ms | 1.435 | 33.6 MB | 33.6 MB | 4c |
| seidel-2d | 972 ms ± 138 µs | 954 ms ± 86 µs | 0.982 | 6 | 264 ms | 395 ms | 1.497 | 5.5 MB | 5.6 MB | 2e |
| symm | 385 ms ± 2.5 ms | 395 ms ± 19.1 ms | 1.010 | 8 | 282 ms | 429 ms | 1.522 | 21.5 MB | 21.6 MB | 33 |
| syr2k | 534 ms ± 2.6 ms | 494 ms ± 3.0 ms | 0.928 | 6 | 282 ms | 439 ms | 1.555 | 25.5 MB | 25.6 MB | 1b |
| syrk | 751 ms ± 5.1 ms | 741 ms ± 5.0 ms | 0.987 | 6 | 275 ms | 419 ms | 1.524 | 33.6 MB | 33.6 MB | 30 |
| trisolv | 41.1 ms ± 227 µs | 34.5 ms ± 221 µs | 0.841 | 70 | 265 ms | 377 ms | 1.424 | 258 MB | 258 MB | 07 |
| trmm | 365 ms ± 45.8 ms | 303 ms ± 216 µs | 0.856 | 10 | 272 ms | 407 ms | 1.497 | 13.6 MB | 13.6 MB | 31 |

</details>

<details><summary>respelled (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| exprtree | 3.1 ms ± 45 µs | 2.1 ms ± 24 µs | 0.688 | 230 | 243 ms | 342 ms | 1.405 | 1.8 MB | 1.6 MB | 53 |
| factorial | 48.8 ms ± 62 µs | 48.8 ms ± 50 µs | 1.000 | 60 | 219 ms | 289 ms | 1.321 | 1.5 MB | 1.6 MB | 5a |
| isqrt | 10.7 ms ± 35 µs | 8.0 ms ± 21 µs | 0.749 | 146 | 219 ms | 272 ms | 1.241 | 1.5 MB | 1.6 MB | 1f |
| listops | 1.1 ms ± 31 µs | 1.1 ms ± 18 µs | 0.975 | 292 | 226 ms | 297 ms | 1.314 | 1.6 MB | 1.6 MB | 2a |
| mutual | 11.1 ms ± 206 µs | 10.2 ms ± 96 µs | 0.914 | 106 | 220 ms | 293 ms | 1.335 | 1.5 MB | 1.6 MB | 06 |
| pascal § | 43.5 ms ± 577 µs | 1.0 ms ± 27 µs | 0.023 | 68 | 220 ms | 317 ms | 1.438 | 1.5 MB | 1.6 MB | 47 |
| powmod | 55.2 ms ± 73 µs | 54.7 ms ± 33 µs | 0.991 | 54 | 277 ms | 311 ms | 1.123 | 1.5 MB | 1.6 MB | 5c |
| queens/r1 | 4.42 s ± 12.8 ms | 3.66 s ± 1.7 ms | 0.828 | 6 | 261 ms | 359 ms | 1.375 | 1.7 MB | 1.7 MB | 45 |
| queens/r2 | 4.58 s ± 9.3 ms | 3.87 s ± 7.0 ms | 0.846 | 6 | 259 ms | 353 ms | 1.363 | 1.7 MB | 1.6 MB | 42 |
| queens/r3 | 4.31 s ± 6.5 ms | 3.66 s ± 2.6 ms | 0.849 | 6 | 255 ms | 350 ms | 1.369 | 1.7 MB | 1.6 MB | 30 |

</details>

<details><summary>closures (14 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cps/helpers | 313 ms ± 662 µs | 300 ms ± 163 µs | 0.959 | 10 | 245 ms | 353 ms | 1.442 | 1.5 MB | 1.6 MB | 20 |
| cps | 328 ms ± 1.5 ms | 299 ms ± 179 µs | 0.914 | 10 | 251 ms | 356 ms | 1.417 | 1.5 MB | 1.6 MB | 4b |
| delaunay-animation | 4.61 s ± 7.1 ms | 1.15 s ± 544 µs | 0.249 | 6 | 2.28 s | 2.97 s | 1.304 | 185 MB | 180 MB | 1d |
| mapfold | 187 ms ± 2.1 ms | 45.9 ms ± 509 µs | 0.246 | 18 | 250 ms | 329 ms | 1.318 | 1.5 MB | 1.6 MB | 30 |
| palindrome | 3.35 s ± 17.0 ms | 124 ms ± 1.5 ms | 0.037 | 6 | 667 ms | 981 ms | 1.471 | 17.9 MB | 17.6 MB | 28 |
| pfor/helpers | 63.3 ms ± 565 µs | 32.4 ms ± 326 µs | 0.513 | 48 | 268 ms | 392 ms | 1.464 | 258 MB | 258 MB | 5c |
| pfor | 824 ms ± 1.6 ms | 32.2 ms ± 224 µs | 0.039 | 6 | 267 ms | 394 ms | 1.476 | 258 MB | 258 MB | 35 |
| pipeline/helpers | 49.1 ms ± 1.1 ms | 47.7 ms ± 637 µs | 0.976 | 62 | 246 ms | 338 ms | 1.374 | 1.5 MB | 1.6 MB | 06 |
| pipeline | 368 ms ± 1.9 ms | 46.3 ms ± 256 µs | 0.126 | 10 | 254 ms | 343 ms | 1.350 | 1.6 MB | 1.6 MB | 4d |
| search/helpers | 170 ms ± 1.8 ms | 101 ms ± 798 µs | 0.597 | 18 | 253 ms | 394 ms | 1.559 | 1.5 MB | 1.6 MB | 4c |
| search | 461 ms ± 2.6 ms | 101 ms ± 182 µs | 0.219 | 8 | 269 ms | 396 ms | 1.475 | 1.5 MB | 1.6 MB | 5e |
| twolevel/helpers | 68.9 ms ± 627 µs | 69.0 ms ± 587 µs | 1.002 | 44 | 234 ms | 311 ms | 1.325 | 1.5 MB | 1.6 MB | 4f |
| twolevel | 416 ms ± 9.0 ms | 68.7 ms ± 533 µs | 0.166 | 8 | 240 ms | 311 ms | 1.293 | 1.6 MB | 1.6 MB | 5f |
| wc | 2.27 s ± 8.0 ms | 127 ms ± 631 µs | 0.056 | 6 | 291 ms | 430 ms | 1.478 | 514 MB | 514 MB | 41 |

</details>

<details><summary>calx (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| csv | 177 ms ± 514 µs | 90.5 ms ± 643 µs | 0.510 | 18 |  |  |  | 468 ms | 731 ms | 1.560 | 65.8 MB | 65.8 MB | 1b |
| hashmap | 329 ms ± 8.6 ms | 296 ms ± 4.7 ms | 0.910 | 10 |  |  |  | 470 ms | 731 ms | 1.556 | 214 MB | 214 MB | 46 |
| logs | 163 ms ± 2.0 ms | 137 ms ± 1.3 ms | 0.841 | 20 |  |  |  | 828 ms | 1.13 s | 1.365 | 142 MB | 142 MB | 56 |
| objects | 660 ms ± 12.7 ms | 211 ms ± 1.6 ms | 0.319 | 6 |  |  |  | 280 ms | 388 ms | 1.388 | 124 MB | 65.7 MB | 5b |
| parmandel | 1.10 s ± 837 µs | 1.09 s ± 127 µs | 0.999 | 6 | 200 ms ± 333 µs | 200 ms ± 399 µs | 1.002 | 293 ms | 435 ms | 1.485 | 33.5 MB | 33.6 MB | 50 |
| parspectral | 677 ms ± 376 µs | 640 ms ± 587 µs | 0.946 | 6 | 106 ms ± 1.4 ms | 98.1 ms ± 248 µs | 0.927 | 323 ms | 492 ms | 1.522 | 1.6 MB | 1.7 MB | 51 |
| parsum | 530 ms ± 117 µs | 530 ms ± 134 µs | 1.000 | 6 | 77.5 ms ± 259 µs | 77.9 ms ± 1.1 ms | 1.003 | 285 ms | 418 ms | 1.465 | 1.5 MB | 1.6 MB | 52 |
| sort | 1.14 s ± 4.2 ms | 1.14 s ± 4.6 ms | 1.002 | 6 |  |  |  | 457 ms | 762 ms | 1.667 | 222 MB | 222 MB | 48 |
| text | 125 ms ± 4.2 ms | 129 ms ± 2.0 ms | 1.035 | 24 |  |  |  | 355 ms | 522 ms | 1.468 | 386 MB | 386 MB | 27 |
| wordcount | 120 ms ± 1.3 ms | 115 ms ± 1.4 ms | 0.958 | 26 |  |  |  | 412 ms | 615 ms | 1.492 | 71.6 MB | 71.8 MB | 45 |

</details>

<details><summary>scimark (5 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fft | 928 ms ± 2.5 ms | 903 ms ± 3.1 ms | 0.975 | 6 | 291 ms | 452 ms | 1.552 | 1.6 MB | 1.6 MB | 46 |
| lu | 882 ms ± 2.8 ms | 251 ms ± 1.7 ms | 0.284 | 6 | 366 ms | 595 ms | 1.626 | 1.7 MB | 1.8 MB | 2f |
| monte-carlo | 623 ms ± 2.4 ms | 619 ms ± 1.6 ms | 0.993 | 6 | 281 ms | 414 ms | 1.475 | 1.6 MB | 1.6 MB | 5f |
| sor | 888 ms ± 1.2 ms | 836 ms ± 96 µs | 0.943 | 6 | 279 ms | 439 ms | 1.573 | 1.6 MB | 1.7 MB | 28 |
| sparse-matmult | 1.01 s ± 2.0 ms | 937 ms ± 1.9 ms | 0.924 | 6 | 292 ms | 467 ms | 1.595 | 1.6 MB | 1.7 MB | 25 |

</details>

<details><summary>tacle (57 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| adpcm_dec | 1.05 s ± 585 µs | 498 ms ± 1.4 ms | 0.474 | 6 | 419 ms | 667 ms | 1.593 | 1.6 MB | 1.6 MB | 4d |
| adpcm_enc | 1.07 s ± 3.2 ms | 586 ms ± 2.6 ms | 0.548 | 6 | 451 ms | 738 ms | 1.638 | 1.6 MB | 1.6 MB | 5b |
| ammunition | 955 ms ± 5.6 ms | 494 ms ± 3.3 ms | 0.516 | 6 | 1.31 s | 3.86 s | 2.941 | 1.7 MB | 1.7 MB | 32 |
| anagram | 972 ms ± 1.7 ms | 462 ms ± 2.2 ms | 0.475 | 6 | 946 ms | 998 ms | 1.055 | 2.2 MB | 1.9 MB | 33 |
| audiobeam | 981 ms ± 3.4 ms | 740 ms ± 2.5 ms | 0.756 | 6 | 1.57 s | 1.19 s | 0.755 | 3.1 MB | 1.8 MB | 34 |
| binarysearch | 1.01 s ± 9.1 ms | 659 ms ± 2.2 ms | 0.651 | 6 | 264 ms | 389 ms | 1.473 | 1.6 MB | 1.6 MB | 09 |
| bitcount | 1.00 s ± 5.1 ms | 903 ms ± 6.2 ms | 0.901 | 6 | 315 ms | 426 ms | 1.353 | 1.6 MB | 1.6 MB | 54 |
| bitonic | 988 ms ± 12.6 ms | 618 ms ± 7.7 ms | 0.623 | 6 | 277 ms | 391 ms | 1.413 | 1.6 MB | 1.6 MB | 3e |
| bsort | 1.01 s ± 5.0 ms | 283 ms ± 2.6 ms | 0.280 | 6 | 274 ms | 428 ms | 1.562 | 1.6 MB | 1.6 MB | 40 |
| cjpeg_transupp | 944 ms ± 3.3 ms | 580 ms ± 4.1 ms | 0.616 | 6 | 1.27 s | 2.17 s | 1.717 | 1.7 MB | 1.7 MB | 61 |
| cjpeg_wrbmp | 1.06 s ± 2.2 ms | 699 ms ± 10.7 ms | 0.658 | 6 | 375 ms | 512 ms | 1.365 | 1.6 MB | 1.6 MB | 16 |
| complex_updates | 888 ms ± 3.1 ms | 490 ms ± 12.6 ms | 0.548 | 6 | 295 ms | 467 ms | 1.580 | 1.5 MB | 1.6 MB | 4a |
| cosf | 920 ms ± 2.7 ms | 785 ms ± 2.6 ms | 0.852 | 6 | 301 ms | 413 ms | 1.372 | 1.6 MB | 1.6 MB | 2d |
| countnegative | 1.05 s ± 2.1 ms | 320 ms ± 5.0 ms | 0.303 | 6 | 264 ms | 464 ms | 1.760 | 1.5 MB | 1.6 MB | 0c |
| cubic | 899 ms ± 2.3 ms | 751 ms ± 1.1 ms | 0.835 | 6 | 426 ms | 576 ms | 1.353 | 1.6 MB | 1.6 MB | 2c |
| debie | 1.07 s ± 29.2 ms | 123 ms ± 912 µs | 0.116 | 6 | 13.61 s | 26.46 s | 1.944 | 3.6 MB | 3.5 MB | 41 |
| deg2rad | 849 ms ± 130 µs | 849 ms ± 87 µs | 1.000 | 6 | 242 ms | 339 ms | 1.400 | 1.5 MB | 1.6 MB | 26 |
| dijkstra | 1.07 s ± 2.3 ms | 763 ms ± 1.8 ms | 0.714 | 6 | 917 ms | 736 ms | 0.802 | 2.2 MB | 1.7 MB | 23 |
| fac | 1.07 s ± 22.2 ms | 1.03 s ± 11.0 ms | 0.964 | 6 | 249 ms | 346 ms | 1.389 | 1.5 MB | 1.6 MB | 44 |
| fft | 909 ms ± 2.7 ms | 562 ms ± 3.6 ms | 0.618 | 6 | 780 ms | 851 ms | 1.091 | 2.2 MB | 1.8 MB | 0a |
| filterbank | 799 ms ± 174 µs | 138 ms ± 1.6 ms | 0.172 | 6 | 368 ms | 746 ms | 2.026 | 1.6 MB | 1.7 MB | 4e |
| fir2dim | 998 ms ± 5.0 ms | 182 ms ± 767 µs | 0.181 | 6 | 300 ms | 499 ms | 1.666 | 1.6 MB | 1.6 MB | 53 |
| fmref | 1.00 s ± 3.2 ms | 755 ms ± 31.1 ms | 0.742 | 6 | 541 ms | 828 ms | 1.530 | 1.7 MB | 1.7 MB | 02 |
| g723_enc | 1.07 s ± 2.2 ms | 390 ms ± 2.3 ms | 0.363 | 6 | 424 ms | 701 ms | 1.652 | 1.5 MB | 1.6 MB | 50 |
| gsm_dec | 1.09 s ± 645 µs | 921 ms ± 243 µs | 0.846 | 6 | 932 ms | 1.46 s | 1.563 | 2.0 MB | 1.7 MB | 22 |
| gsm_enc | 1.03 s ± 9.8 ms | 471 ms ± 3.6 ms | 0.456 | 6 | 1.04 s | 2.18 s | 2.101 | 2.3 MB | 1.9 MB | 20 |
| h264_dec | 1.03 s ± 3.7 ms | 1.01 s ± 3.3 ms | 0.979 | 6 | 580 ms | 877 ms | 1.510 | 2.0 MB | 1.8 MB | 2a |
| huff_dec | 1.02 s ± 2.0 ms | 696 ms ± 6.2 ms | 0.679 | 6 | 365 ms | 547 ms | 1.500 | 1.6 MB | 1.6 MB | 1e |
| huff_enc | 961 ms ± 8.0 ms | 860 ms ± 6.1 ms | 0.895 | 6 | 408 ms | 540 ms | 1.323 | 1.6 MB | 1.6 MB | 58 |
| iir | 1.07 s ± 1.2 ms | 420 ms ± 1.1 ms | 0.394 | 6 | 275 ms | 444 ms | 1.614 | 1.6 MB | 1.6 MB | 21 |
| insertsort | 1.01 s ± 6.0 ms | 517 ms ± 2.8 ms | 0.511 | 6 | 270 ms | 416 ms | 1.541 | 1.6 MB | 1.6 MB | 06 |
| isqrt | 1.01 s ± 430 µs | 817 ms ± 1.2 ms | 0.809 | 6 | 251 ms | 354 ms | 1.409 | 1.5 MB | 1.6 MB | 37 |
| jfdctint | 986 ms ± 5.1 ms | 1.02 s ± 11.0 ms | 1.030 | 6 | 329 ms | 587 ms | 1.787 | 1.6 MB | 1.6 MB | 1f |
| lift | 990 ms ± 1.5 ms | 291 ms ± 1.3 ms | 0.295 | 6 | 527 ms | 839 ms | 1.591 | 1.6 MB | 1.6 MB | 39 |
| lms | 933 ms ± 2.4 ms | 735 ms ± 524 µs | 0.788 | 6 | 316 ms | 559 ms | 1.768 | 1.6 MB | 1.6 MB | 47 |
| ludcmp | 917 ms ± 11.6 ms | 280 ms ± 1.6 ms | 0.305 | 6 | 319 ms | 483 ms | 1.516 | 1.6 MB | 1.6 MB | 3d |
| matrix1 | 1.05 s ± 1.2 ms | 533 ms ± 2.2 ms | 0.505 | 6 | 267 ms | 433 ms | 1.623 | 1.6 MB | 1.6 MB | 07 |
| md5 | 983 ms ± 24.6 ms | 751 ms ± 3.1 ms | 0.771 | 6 | 418 ms | 756 ms | 1.808 | 1.6 MB | 1.6 MB | 4b |
| minver | 989 ms ± 3.4 ms | 601 ms ± 1.5 ms | 0.607 | 6 | 341 ms | 582 ms | 1.708 | 1.6 MB | 1.6 MB | 3c |
| mpeg2 | 964 ms ± 2.2 ms | 920 ms ± 1.6 ms | 0.954 | 6 | 5.30 s | 5.04 s | 0.951 | 7.6 MB | 2.5 MB | 2b |
| ndes | 1.01 s ± 4.2 ms | 831 ms ± 2.7 ms | 0.827 | 6 | 424 ms | 656 ms | 1.546 | 1.6 MB | 1.7 MB | 35 |
| papabench/autopilot | 1.01 s ± 10.9 ms | 186 ms ± 946 µs | 0.185 | 6 | 5.13 s | 9.68 s | 1.886 | 2.2 MB | 1.8 MB | 31 |
| papabench/fly_by_wire | 835 ms ± 2.6 ms | 338 ms ± 3.1 ms | 0.404 | 6 | 2.18 s | 2.29 s | 1.053 | 1.6 MB | 1.6 MB | 3f |
| petrinet | 1.00 s ± 6.2 ms | 251 ms ± 1.3 ms | 0.251 | 6 | 308 ms | 464 ms | 1.508 | 1.5 MB | 1.6 MB | 05 |
| pm | 1.02 s ± 1.7 ms | 732 ms ± 3.6 ms | 0.718 | 6 | 782 ms | 1.55 s | 1.978 | 1.9 MB | 1.8 MB | 0f |
| powerwindow | 989 ms ± 4.5 ms | 1.01 s ± 2.8 ms | 1.024 | 6 | 1.51 s | 2.34 s | 1.551 | 2.0 MB | 1.8 MB | 48 |
| prime | 1.00 s ± 38.6 ms | 651 ms ± 29.1 ms | 0.656 | 6 | 247 ms | 349 ms | 1.411 | 1.5 MB | 1.6 MB | 5c |
| quicksort | 1.11 s ± 1.8 ms | 848 ms ± 2.3 ms | 0.764 | 6 | 1.20 s | 952 ms | 0.790 | 2.6 MB | 1.8 MB | 36 |
| rad2deg | 838 ms ± 75 µs | 820 ms ± 2.3 ms | 0.978 | 6 | 244 ms | 345 ms | 1.416 | 1.5 MB | 1.6 MB | 24 |
| recursion | 1.01 s ± 21.6 ms | 852 ms ± 21.5 ms | 0.840 | 6 | 250 ms | 348 ms | 1.393 | 1.5 MB | 1.6 MB | 33 |
| rijndael_dec | 1.04 s ± 2.4 ms | 837 ms ± 3.1 ms | 0.800 | 6 | 2.25 s | 1.78 s | 0.791 | 3.9 MB | 2.0 MB | 36 |
| rijndael_enc | 1.07 s ± 1.2 ms | 969 ms ± 44.9 ms | 0.886 | 6 | 1.49 s | 1.28 s | 0.858 | 2.8 MB | 1.8 MB | 17 |
| rosace/thread1 | 654 ms ± 26.7 ms | 676 ms ± 7.8 ms | 1.027 | 6 | 306 ms | 427 ms | 1.394 | 1.5 MB | 1.6 MB | 19 |
| rosace/thread2 | 763 ms ± 3.9 ms | 571 ms ± 675 µs | 0.749 | 6 | 862 ms | 635 ms | 0.736 | 1.6 MB | 1.6 MB | 37 |
| sha | 866 ms ± 2.9 ms | 568 ms ± 8.2 ms | 0.652 | 6 | 1.30 s | 1.47 s | 1.135 | 2.8 MB | 1.9 MB | 0b |
| st | 904 ms ± 144 µs | 896 ms ± 119 µs | 0.991 | 6 | 287 ms | 413 ms | 1.443 | 1.5 MB | 1.6 MB | 1b |
| statemate | 1.11 s ± 6.0 ms | 900 ms ± 8.6 ms | 0.808 | 6 | 3.67 s | 2.33 s | 0.634 | 1.6 MB | 1.6 MB | 39 |

</details>

<details><summary>operf-micro (37 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| almabench | 1.11 s ± 3.1 ms | 771 ms ± 755 µs | 0.696 | 6 | 528 ms | 648 ms | 1.228 | 1.6 MB | 1.7 MB | 24 |
| bdd | 1.56 s ± 6.9 ms | 1.25 s ± 3.3 ms | 0.802 | 6 | 429 ms | 640 ms | 1.492 | 3.6 MB | 3.7 MB | 09 |
| bigarray_rev | 968 ms ± 7.1 ms | 359 ms ± 1.1 ms | 0.370 | 6 | 262 ms | 405 ms | 1.545 | 65.6 MB | 65.6 MB | 04 |
| boyer | 1.68 s ± 11.0 ms | 1.48 s ± 6.7 ms | 0.883 | 6 | 411 ms | 585 ms | 1.423 | 2.8 MB | 2.8 MB | 2c |
| fft | 1.08 s ± 2.1 ms | 1.07 s ± 1.6 ms | 0.987 | 6 | 314 ms | 497 ms | 1.584 | 17.6 MB | 17.6 MB | 07 |
| fibonnaci | 1.00 s ± 10.7 ms | 1.00 s ± 9.5 ms | 1.002 | 6 | 247 ms | 348 ms | 1.409 | 1.5 MB | 1.6 MB | 1b |
| hamming | 1.08 s ± 3.0 ms | 834 ms ± 7.7 ms | 0.776 | 6 | 365 ms | 563 ms | 1.543 | 2.6 MB | 2.8 MB | 33 |
| kahan_sum/array_fold | 1.17 s ± 274 µs | 1.16 s ± 421 µs | 0.987 | 6 | 258 ms | 387 ms | 1.499 | 5.6 MB | 5.6 MB | 5b |
| kahan_sum/baseline | 1.17 s ± 372 µs | 1.20 s ± 53.0 ms | 1.006 | 6 | 255 ms | 383 ms | 1.501 | 5.6 MB | 5.6 MB | 5d |
| kb | 1.84 s ± 4.8 ms | 1.54 s ± 3.5 ms | 0.839 | 6 | 577 ms | 738 ms | 1.280 | 1.7 MB | 1.8 MB | 2b |
| lens/lens | 980 ms ± 5.2 ms | 1.02 s ± 4.1 ms | 1.041 | 6 | 286 ms | 410 ms | 1.435 | 1.5 MB | 1.6 MB | 30 |
| list/fold_left | 976 ms ± 10.6 ms | 975 ms ± 13.3 ms | 0.998 | 6 | 250 ms | 374 ms | 1.497 | 16.8 MB | 16.9 MB | 45 |
| list/fold_left_float | 969 ms ± 6.3 ms | 973 ms ± 8.4 ms | 1.001 | 6 | 252 ms | 371 ms | 1.473 | 16.8 MB | 16.9 MB | 5c |
| list/interval/direct | 1.25 s ± 27.4 ms | 713 ms ± 6.1 ms | 0.562 | 6 | 258 ms | 386 ms | 1.498 | 32.1 MB | 16.9 MB | 46 |
| list/interval/tail_rec | 1.07 s ± 19.8 ms | 606 ms ± 4.5 ms | 0.566 | 6 | 256 ms | 385 ms | 1.502 | 16.8 MB | 16.9 MB | 4c |
| list/map/direct | 1.32 s ± 15.8 ms | 777 ms ± 4.8 ms | 0.585 | 6 | 259 ms | 391 ms | 1.507 | 47.3 MB | 32.2 MB | 4d |
| list/map/tail_rec | 1.27 s ± 7.6 ms | 807 ms ± 8.6 ms | 0.635 | 6 | 258 ms | 383 ms | 1.485 | 32.1 MB | 32.2 MB | 25 |
| list/rev | 1.15 s ± 28.2 ms | 707 ms ± 2.0 ms | 0.606 | 6 | 256 ms | 381 ms | 1.486 | 32.1 MB | 32.1 MB | 06 |
| list/rev_map | 1.15 s ± 26.2 ms | 685 ms ± 8.3 ms | 0.595 | 6 | 259 ms | 380 ms | 1.467 | 32.1 MB | 32.2 MB | 47 |
| nucleic | 767 ms ± 2.1 ms | 337 ms ± 1.6 ms | 0.440 | 6 | 4.06 s | 1.35 s | 0.332 | 2.6 MB | 2.1 MB | 4f |
| nullable_array | 813 ms ± 9.5 ms | 282 ms ± 930 µs | 0.348 | 6 | 267 ms | 430 ms | 1.608 | 4.1 MB | 4.1 MB | 5e |
| nullable_array/walk/walk | 903 ms ± 31.1 ms | 869 ms ± 34.7 ms | 0.968 | 6 | 267 ms | 401 ms | 1.503 | 4.1 MB | 4.1 MB | 2b |
| nullable_array/walk/walk_k | 2.08 s ± 21.4 ms | 867 ms ± 11.2 ms | 0.413 | 6 | 273 ms | 405 ms | 1.481 | 5.6 MB | 4.1 MB | 20 |
| num_analysis/fft | 1.52 s ± 8.2 ms | 1.45 s ± 2.2 ms | 0.959 | 6 | 303 ms | 436 ms | 1.438 | 21.6 MB | 21.7 MB | 4b |
| num_analysis/k_means | 1.07 s ± 2.5 ms | 1.06 s ± 1.1 ms | 0.991 | 6 | 2.08 s | 2.33 s | 1.119 | 2.2 MB | 2.4 MB | 56 |
| num_analysis/levinson_durbin | 1.10 s ± 1.2 ms | 836 ms ± 284 µs | 0.763 | 6 | 7.00 s | 4.70 s | 0.671 | 2.9 MB | 2.9 MB | 35 |
| num_analysis/lu_decomposition | 1.03 s ± 6.0 ms | 946 ms ± 1.8 ms | 0.916 | 6 | 2.74 s | 2.88 s | 1.048 | 35.1 MB | 35.3 MB | 55 |
| num_analysis/naive_multilayer | 730 ms ± 3.5 ms | 644 ms ± 2.5 ms | 0.884 | 6 | 3.28 s | 3.33 s | 1.016 | 2.8 MB | 2.8 MB | 27 |
| num_analysis/rnd_access | 759 ms ± 3.9 ms | 698 ms ± 2.5 ms | 0.919 | 6 | 282 ms | 429 ms | 1.521 | 5.6 MB | 5.6 MB | 1c |
| num_analysis/simple_access | 1.03 s ± 2.2 ms | 678 ms ± 1.3 ms | 0.660 | 6 | 257 ms | 377 ms | 1.466 | 65.5 MB | 65.6 MB | 28 |
| sequence/flat_map_fold | 873 ms ± 2.9 ms | 874 ms ± 2.1 ms | 0.999 | 6 | 238 ms | 323 ms | 1.353 | 1.5 MB | 1.6 MB | 0a |
| sieve | 1.17 s ± 2.1 ms | 1.17 s ± 2.9 ms | 1.002 | 6 | 271 ms | 401 ms | 1.481 | 3.5 MB | 3.6 MB | 26 |
| vector_functor/vec2_record/direct | 1.04 s ± 608 µs | 1.04 s ± 509 µs | 1.000 | 6 | 241 ms | 323 ms | 1.340 | 1.5 MB | 1.6 MB | 2c |
| vector_functor/vec2_record/functor | 1.04 s ± 288 µs | 1.04 s ± 91 µs | 1.000 | 6 | 242 ms | 332 ms | 1.372 | 1.5 MB | 1.6 MB | 40 |
| vector_functor/vec2_tuple | 1.07 s ± 7.7 ms | 1.07 s ± 3.4 ms | 1.003 | 6 | 260 ms | 356 ms | 1.368 | 1.5 MB | 1.6 MB | 16 |
| vector_functor/vec3_record | 1.06 s ± 112 µs | 1.06 s ± 86 µs | 1.000 | 6 | 242 ms | 334 ms | 1.378 | 1.5 MB | 1.5 MB | 4a |
| vector_functor/vec3_tuple | 1.06 s ± 145 µs | 1.06 s ± 116 µs | 1.000 | 6 | 245 ms | 335 ms | 1.371 | 1.5 MB | 1.6 MB | 2d |

</details>

## Demos

[bend2-tar-demo](https://github.com/nicolas-abril/bend2-tar-demo) `d1fe1e3d` (with bend2-libs `c3edbabb`), and its later version `2e91a8b0` (with `1b21f76f`), on the Silesia corpus (12 files, 202 MB; both builds write the same 68,215,186-byte archive, and extraction restores the corpus). [CardDemo](https://github.com/nicolas-abril/bend-migrations) (bend-migrations `427257ad`): the batch chain on its b40k and b250k datasets, every output file identical; step times are medians of the chain's own step log over 8 chains per side.

| demo | run time | peak RSS | compile (emit + clang) | binary |
|---|---:|---:|---:|---:|
| tar `d1fe1e3d`: create, list, extract at 1 and 10 threads | 0.67× | 1.03× | 1.67× (emit 2.78×, clang 1.53×) | 1.45× |
| tar `2e91a8b0`: create at 1 and 10 threads, list, extract | 0.35× | 1.03× | 1.67× (emit 2.84×, clang 1.52×) | 1.47× |
| CardDemo chain, b40k / b250k | 0.73× / 0.70× | 1.00× | 1.33× (emit 3.85×, clang 0.89×) | 0.91× |
| CardDemo Bend steps, b40k / b250k (4 steps each) | 0.52× / 0.51× | 1.00× | | |

<details><summary>All demo cells</summary>

| demo | cell | main | int | × | runs/side | RSS main | RSS int | node |
|---|---|---:|---:|---:|---:|---:|---:|---|
| card | b250k | 10.74 s ± 248 ms | 7.54 s ± 138 ms | 0.703 | 6 | 2211 MB | 2211 MB | cluster-0e |
| card | b250k 1-posttran | 1.26 s | 734 ms | 0.582 | 8 | | | cluster-0e |
| card | b250k 2-intcalc | 155 ms | 112 ms | 0.724 | 8 | | | cluster-0e |
| card | b250k 5-creastmt | 3.29 s | 1.41 s | 0.429 | 8 | | | cluster-0e |
| card | b250k 6-tranrept | 1.12 s | 430 ms | 0.386 | 8 | | | cluster-0e |
| card | b250k posttran peak RSS | 2211 MB | 2211 MB | 1.000 | 1 | | | cluster-0e |
| card | b250k intcalc peak RSS | 516 MB | 516 MB | 1.000 | 1 | | | cluster-0e |
| card | b250k creastmt peak RSS | 1082 MB | 1082 MB | 1.000 | 1 | | | cluster-0e |
| card | b250k tranrept peak RSS | 1732 MB | 1732 MB | 1.000 | 1 | | | cluster-0e |
| card | b40k | 3.26 s ± 68.3 ms | 2.39 s ± 106 ms | 0.731 | 6 | 432 MB | 432 MB | cluster-0f |
| card | b40k 1-posttran | 221 ms | 124 ms | 0.561 | 8 | | | cluster-0f |
| card | b40k 2-intcalc | 66.6 ms | 49.0 ms | 0.735 | 8 | | | cluster-0f |
| card | b40k 5-creastmt | 1.13 s | 559 ms | 0.493 | 8 | | | cluster-0f |
| card | b40k 6-tranrept | 336 ms | 122 ms | 0.365 | 8 | | | cluster-0f |
| card | b40k posttran peak RSS | 231 MB | 231 MB | 1.000 | 1 | | | cluster-0f |
| card | b40k intcalc peak RSS | 157 MB | 157 MB | 1.000 | 1 | | | cluster-0f |
| card | b40k creastmt peak RSS | 314 MB | 314 MB | 1.000 | 1 | | | cluster-0f |
| card | b40k tranrept peak RSS | 432 MB | 432 MB | 1.000 | 1 | | | cluster-0f |
| card | emit | 477 ms ± 7.2 ms | 1.84 s ± 13.6 ms | 3.847 | 6 | 397 MB | 942 MB | cluster-12 |
| card | cc | 2.75 s ± 7.3 ms | 2.45 s ± 12.4 ms | 0.888 | 6 | 436 MB | 395 MB | cluster-12 |
| card | binary size | 645496 B | 585960 B | 0.908 | | | | |
| card | C size | 2348636 B | 2339344 B | 0.996 | | | | |
| tar | emit | 1.20 s ± 8.7 ms | 3.34 s ± 32.5 ms | 2.777 | 6 | 891 MB | 1293 MB | cluster-02 |
| tar | cc | 9.91 s ± 43.0 ms | 15.20 s ± 23.4 ms | 1.534 | 6 | 792 MB | 981 MB | cluster-02 |
| tar | binary size | 1517128 B | 2201400 B | 1.451 | | | | |
| tar | C size | 4458298 B | 4409554 B | 0.989 | | | | |
| tar | create1 | 3.30 s ± 12.9 ms | 2.28 s ± 11.4 ms | 0.691 | 6 | 8.7 MB | 8.9 MB | cluster-02 |
| tar | create10 | 721 ms ± 6.5 ms | 505 ms ± 1.2 ms | 0.701 | 6 | 59.8 MB | 60.5 MB | cluster-03 |
| tar | extract1 | 786 ms ± 2.7 ms | 520 ms ± 1.0 ms | 0.662 | 6 | 4.7 MB | 4.9 MB | cluster-06 |
| tar | extract10 | 787 ms ± 2.3 ms | 521 ms ± 1.2 ms | 0.662 | 6 | 4.7 MB | 4.9 MB | cluster-07 |
| tar | list1 | 770 ms ± 3.9 ms | 505 ms ± 1.6 ms | 0.657 | 6 | 4.6 MB | 4.7 MB | cluster-04 |
| tar | list10 | 765 ms ± 4.4 ms | 506 ms ± 1.6 ms | 0.662 | 6 | 4.6 MB | 4.7 MB | cluster-05 |
| tar `2e91a8b0` | emit | 1.30 s ± 28.9 ms | 3.68 s ± 39.8 ms | 2.842 | 6 | 989 MB | 1497 MB | cluster-0d |
| tar `2e91a8b0` | cc | 9.99 s ± 37.4 ms | 15.22 s ± 27.7 ms | 1.524 | 6 | 797 MB | 981 MB | cluster-0d |
| tar `2e91a8b0` | binary size | 1501208 B | 2201064 B | 1.466 | | | | |
| tar `2e91a8b0` | C size | 4660808 B | 4590488 B | 0.985 | | | | |
| tar `2e91a8b0` | create1 | 3.93 s ± 12.4 ms | 2.22 s ± 9.2 ms | 0.566 | 6 | 8.7 MB | 8.9 MB | cluster-09 |
| tar `2e91a8b0` | create10 | 1.37 s ± 1.6 ms | 446 ms ± 1.9 ms | 0.324 | 6 | 59.9 MB | 60.4 MB | cluster-0a |
| tar `2e91a8b0` | extract1 | 1.08 s ± 1.5 ms | 305 ms ± 1.3 ms | 0.283 | 6 | 4.7 MB | 4.9 MB | cluster-0c |
| tar `2e91a8b0` | list1 | 1.06 s ± 312 µs | 289 ms ± 924 µs | 0.273 | 6 | 4.5 MB | 4.7 MB | cluster-0b |

</details>

## Method

- Machines: Cluster Mac minis (Apple M4, 4 performance + 6 efficiency cores, 16 GB), macOS 26.5.2, Apple clang 21.0.0, bun 1.3.14. 91 nodes; nodes with a 1-minute load ≥ 2 or another user's process over 50% CPU were skipped. The 44 jobs with a cell whose σ passed 5% of its median (15% under 20 ms) were rerun once and the rerun is the one kept.
- Timing: [hyperfine](https://github.com/sharkdp/hyperfine) 1.20.0, `-N --warmup 1 --export-json`. Each benchmark is one job on one node: both compilers build there, then four rounds in the order main, integration, integration, main. At least 6 runs per side; cells under 0.3 s get at least 10 runs and 3 s. Peak RSS is hyperfine's per-run `ru_maxrss`, median. Placement sweeps build each side 16 times with 4 to 64 bytes of `nop`s before the segments, run them interleaved, and take the median over the positions of the ratio. Causes are from timing commits of integration's first-parent history on one node.
- Commands: Collection: emit `bun bend2/main.ts P.bend -o x.c`, clang `cc -std=c11 -O3 -w x.c -lpthread -lm` (bend-benchmarks' `tools/run.py`), run `./x +RTS --threads 1 --gpu off` (and `--threads 10` for the parallel ports), outputs checked against `expected.txt` up to trailing newlines. Perf gate: `gates/perf.ts`'s builds and flags (16 threads for PAR, the Metal build for GPU). Demos: built as `bend x.bend -o x` builds them; tar with `BENDRTS="--threads 1|10"`; CardDemo with `bend/run-chain.sh` on one thread.
- Data and scripts: [`bench/integration-data/`](bench/integration-data/): `data.json` (every timed run), `cells.json` (summaries, checks, node, load, instructions), `sweeps.jsonl` (the sweeps, the checker benches and the timed commits), `oldnew.jsonl` (every program at `19ec90a3` and `624fe96d`, side by side), `nodes.txt`, and the scripts `drive.ts` (packs both compilers, hyperfine and the programs and sends jobs through `gates/_lib.ts`), `nodejob.py` (one job on a node), `cmp.ts`, `nodecmp.py` and `cmpsum.py` (sweeps and commits), `analyze.py` and `make_doc.py` (these tables), `cleanup.ts`.

## Changes

Every open fork PR in `opt/integration`, by area. Each is on `main`; PRs folded into a later one are in parentheses after it.

### Calls, returns and spins
- [#81](https://github.com/nicolas-abril/bend/pull/81) segments with the same code are one segment, of any kind (closures, continuations, def entries), to a fixpoint (replaces #14, continuations only). On `main` the device keeps the copies' cases, since symreg's Metal program is 1.10x slower without them; here its switch is split in parts and that makes no difference, so only the tests are in.
- [#64](https://github.com/nicolas-abril/bend/pull/64) call returns: a call its callee answers at once runs the continuation in place; fork-free segments drop the seq test; answering arms copied where the jump they save is a call (replaces #19, #20, #45).
- [#17](https://github.com/nicolas-abril/bend/pull/17) a statement's call unfolds into a def that is not flat. It keeps the answer of each reach test between two defs (folded in from #99).
- [#22](https://github.com/nicolas-abril/bend/pull/22) defs that tail-call each other in a cycle run as one loop; a flat call among arguments is cut ahead of its statement (2026-12-17: on integration kostya/bf 0.28x and clbg/k-nucleotide 0.62x the cycles, the collection 0.993x). It carries #33's change on `main`. Its rule that the host inlines a spin short for the words its call passes through memory is not here: HOT does that, and on top of it an earlier form of the rule cost ocaml-nbody 1.13x and gsm_enc 4.5x of clang's time. Since 2026-12-17 its hidden count is here too (a literal Nat count entering an innermost tail cycle goes through an empty asm when it times the cycle's terms passes 12288, so clang runtime-unrolls the loop): 15 programs emit other C, 0.982x the cycles over them at 1 thread (tacle/filterbank 0.867x, pm 0.900x, lms 0.967x), none slower by over 3%, 0.996x at 10 threads over the 4 ports among them; device C unchanged. Since 2026-12-17 (`90ae217c`) a cycle's calls are counted by the rows the emitter makes, so a call in the default arm of a match on one U32 literal counts once, not 32 times (tacle/debie's `Read_AD` cycle now has a head: 1.6x of its gain with #53's fix of the same day).
- [#36](https://github.com/nicolas-abril/bend/pull/36) parameters a cycle passes along unchanged go as one node. A def's cycle is its strongly connected component (folded in from #93).
- [#18](https://github.com/nicolas-abril/bend/pull/18) a def whose tail adds calls to itself carries the sum in a parameter.
- [#30](https://github.com/nicolas-abril/bend/pull/30) tail recursion modulo context: a constructor field filled by the call, and any associative op carried; a filter's step, and a hole behind a call that may drop nodes, keep their frames.
- [#21](https://github.com/nicolas-abril/bend/pull/21) a call whose arguments a recursion never changes is computed once (this is the #2180 harness hoist; see "set apart").
- [#25](https://github.com/nicolas-abril/bend/pull/25) a let of U32 operations moves below a non-tail call that does not read it.
- [#53](https://github.com/nicolas-abril/bend/pull/53) one specializer, forced inlining and splits. A call copies its callee for the lambdas and constants it passes. A loop's large or looping spin calls are HOT, as are the one-site calls in the spins they copy, under a growth cap per segment; no HOT call copies a spin of over 96 words, and a body of over 2,048 lines, or a loop grown past 4,096, stays a call; so does, in a worklist segment, a spin grown past 4,096 lines with every HOT call under it (2026-12-18, `2602c111`: tar's clang 17.7 to 14.9 s, binary 2.51 to 2.22 MB, run time 1.00x, archives identical; pidigits and mpeg2 emit other C at 1.00x). A call on a Bool or a record of Bools whose match does work is split (replaces #2, #31, #52; folds in #59, which replaced #13, #38, #40, and #60 with #73). In the worklist switch, a one-site callee of over 16,384 terms stays a call; into a spin it is still inlined (a24e3db6 with 3a9585ea, ported as a whole). A def's copies stop at 4,096 terms in all, counted as the emitter meets them (a literal match is its rows), with no cap on their count or the def's size (2026-12-17, `65a909e3`: tacle/debie's bind combinators, 83 and 73 sites, and a four-line U32 match of 9,201 term nodes kept their closures before; with #22's fix of the same day debie runs 0.214x the cycles over 16 positions; regex-redux and delaunay-animation emit other C at 1.00x, tar's C changes at 1.00x with identical archives, CardDemo's C is unchanged). Since 2026-12-23 (`62aeffbb`) a copy for the lambdas of a def of at most 64 lines that does not call itself and names each lambda once is made outside that bound: it has one call, which clang inlines (bend-assist's `br(T, c, u => A, u => B)`, 28 lines and about 13k sites, had about 146 copies and left the rest closures; structural_search_drv's C 11.20 to 9.73 MB, closures 878 to 120, its corpora 0.948x the instructions; deduce_cand_eq_drv's C 23.18 to 18.81 MB, 0.836x the instructions, its front end 1.10x the CPU and 2.73 to 2.98 GB). Put in place as a term instead, a match in an operand is a closure and a field substituted for a `+` binder loses its copies (debie). The benchmarks' C is unchanged. A U32 literal match keeps one row for its default when its levels hold copies of the same def (folded in from #94), and a def's sites are listed in place (folded in from #98). Since 2026-12-25 (`44b16465`) a HOT copy that costs clang more than a call costs the run stays a call (`hot_same`): a spin of several sites whose whole passes 16,384 lines, and one of up to eight words that its caller calls again past 4,096 lines in all, or that would leave a body over four copies of some spin and 256 lines of them. A run of over eight one-site spins, each most of its caller, is inlined at once and not link by link (tacle/pm: half of clang's time).
- [#66](https://github.com/nicolas-abril/bend/pull/66) calls on closed arguments run at compile time; a call through a match of constants takes a copy answering its values (replaces #47). Since 2026-12-18 a call folds only if a strict run of it would not stop: the compile-time run is lazy, so a Nat past 2^48-1 it read in part (a comparison, a low digit, a sub's right side) answered on the C lane where main and the other lanes stop (452 of 15,555 fuzz runs). Every cell the run makes or passes on is now read in full, Nats to their end, with fuel of its own, skipping cells that reach no def that builds a Nat. #53 is what exposes it here: its closure pass gives cf_book typed bodies, whose plain annotation types pass cf_call's type test (on #66 alone the types are cells and almost no call runs). Fuzz (178 programs, 15,555 runs, C/JS/interpreter) and 1,600 closed U32/Nat/F32 edge cases: integration equals main on every lane. No benchmark, tar or CardDemo C changes; 4 tests fold less (nat_native, nat_min_max, drop_fall, literal_rows_cubic: same output). Emit 1.01x over the benchmarks (autopilot 1.11x). Since 2026-12-18 (later) a value nobody reads does not stop the fold (the owner's call: the termination checker takes it as not run): a cell the run did not read, taken only by lambdas that never name it (an argument its def ignores, a field its match drops), is skipped; an argument a match passes on to its arms is still read in full. Fuzz: the C lane now answers on 2 of the 15,555 runs where main stops, both an argument the callee never names (b3_f37_1, `h0(w64m(), w48())`); genu's 1,600 runs equal main. Only the dropped tests' C changes. Since 2026-12-25 the folder reads a U32 or String literal as one, not bit by bit (same C; tacle/h264_dec's emit 11% shorter). Its lowered bodies are dropped when the pass ends (folded in from #100).
- [#104](https://github.com/nicolas-abril/bend/pull/104) memoize pure self-recursive defs on small word domains through a table (replaces #68, which was stacked on #63, and #54). Here it keeps #68's form, which sizes its tables from #63's Nat ranges and so also tables osprey tak (both), coins/bend-par and nestedloop/bend-par. On `main` alone every Nat gets a window, for a third of the tokens.
- [#90](https://github.com/nicolas-abril/bend/pull/90) a flat generic def called at closed type arguments that make a parameter or its result a record runs as a copy at that instance, elaborated again, so it takes and returns the record's words (#1588's per-instance spins, lost in #1817: bendlang/bend#2375); copies of copies stop at 2 generations, a word instance gets none. Here the copies were made after the book passes, which then ran again over the book that holds them; since 2026-12-25 they are found and made before the passes, which run once. 2026-12-17 on integration `357d2457`, 5 runs at 1 thread: 94 of 2,260 programs and tests emit other C; calx/csv 0.92x, and with #91 tacle/papabench/autopilot's boxed port 0.67x the cycles over 16 positions; none slower by over 3% at 1 or 10 threads, no device C changes; tar and CardDemo same output, within 0.8%. Emit time then was 1.04x geomean (tar 1.35x, CardDemo 1.17x). It finds the constructors nothing builds in one walk a def (folded in from #97), and runs one full collection before the passes on a heap over 64 MB (folded in from #95).
- [#3](https://github.com/nicolas-abril/bend/pull/3) deforestation: a recursive consumer fused with the recursive producer it consumes.

### Memory, reuse and borrowing
- [#89](https://github.com/nicolas-abril/bend/pull/89) a constant array is not a bare operand in C, so Array.clone builds it once (it was built twice and one copy leaked: one block a clone; gralha-bignum's dec.read, and 3 reg tests on main). Merged upstream on 2026-12-18 as bendlang/bend#2428 (`6dda2093`); the fork PR is closed.
- [#7](https://github.com/nicolas-abril/bend/pull/7) a spin that meets a shared cell borrows the rest instead of taking it apart.
- [#8](https://github.com/nicolas-abril/bend/pull/8) a value read from an Array is borrowed or moved; a def may answer a borrowed part of its argument; a small sum's unpack into words whose arms only put words is a select per word.
- [#69](https://github.com/nicolas-abril/bend/pull/69) a def that hands a parameter back borrows it (bendlang/bend#2073).
- [#113](https://github.com/nicolas-abril/bend/pull/113) a getter of a getter (`Two.xs(Mid.l(m))`) is a place in its root variable: a call that borrows is lent it, and no record between is copied (from bendlang/bend#2411). Here `anf` leaves such an argument uncut, and an array group has no place. The collection and the bend-assist port are level; a walk that reads a list through getters of a kept record runs 2 to 7x faster here.
- [#109](https://github.com/nicolas-abril/bend/pull/109) a site that lets a box go calls an owned copy (`k~oi`) of a borrowing walker, which frees each cell as it reads it; no copy of a walker that returns where it took its list apart, that hands a part on in a tail call, or (here only, with #71) that walks a packed list, which one free drops whole (replaces #103).
- [#12](https://github.com/nicolas-abril/bend/pull/12) `term_drop` frees a node whose only box is its last field as it walks.
- [#23](https://github.com/nicolas-abril/bend/pull/23) datatype nodes: an arm that re-forms its owned node keeps it whole (a lent one is rebuilt); take inline, wrap a call (inline, it kept deltablue's small spin out of its caller); recursive drop; flat defs lent a box; a list is freed in one loop, and a free tests the sign of its chain count (from #16).
- [#67](https://github.com/nicolas-abril/bend/pull/67) frozen nodes and in-place field updates (replaces #55, #58).
- [#78](https://github.com/nicolas-abril/bend/pull/78) seal a value when it is first shared, not when it is built.
- [#77](https://github.com/nicolas-abril/bend/pull/77) `Array.clone` of a flat array copies with memcpy.

### Representation and matching
- [#62](https://github.com/nicolas-abril/bend/pull/62) field packing: U32 and tag fields share words, two U32s a raw 64-bit word, where that drops the size class (replaces #26, #56).
- [#106](https://github.com/nicolas-abril/bend/pull/106) a frame or a closure past 247 words keeps its widest records as nodes, where the build stopped with `an arity over 247`.
- [#71](https://github.com/nicolas-abril/bend/pull/71) packed lists: a String's chars (and literals) in one block, read in place, shared as slices (ported commit by commit). Since 2026-12-25 a literal's token holds its first char and its tail's token: each suffix kept all its chars, and tacle/mpeg2's emit peaked at 6.6 GB. Only String packs unless `BEND_PACK=all`, and the readers in C now know its layout (`27e5db46`, 3.5% of a small program's clang). Since 2026-12-29 a loop, a match or a compare reads a String's bytes by a cursor in a register, a short rest of a long String is copied, Strings in records are read where they are, and on Metal a String's cons, and all drops past 32 a program, are calls. Against `5e9802d2`: kostya/json (list) 0.52, k-nucleotide 0.84, lexer on the GPU 0.62, geomean 0.98 over 380 programs; it loses on the lexer at one and ten threads (1.09, 1.16), closures/mapfold (1.14, cause not found) and work on short Strings just built or put together (up to 1.8).
- [#24](https://github.com/nicolas-abril/bend/pull/24) a match tests a later enumeration first and does not open a node every arm re-forms.
- [#29](https://github.com/nicolas-abril/bend/pull/29) a default constructor that matches treat as zeros is dropped, and values nobody reads are not built; a constructor nothing builds is cut from its datatype (from #90).
- [#28](https://github.com/nicolas-abril/bend/pull/28) an arm computes a checked Nat operation or a division once.
- [#49](https://github.com/nicolas-abril/bend/pull/49) a word funnel compiles to one 64-bit shift.
- [#92](https://github.com/nicolas-abril/bend/pull/92) a def that spells the high word of a U32 product from 16-bit halves is one 64-bit multiply in C (the limb products of clbg/pidigits, the hash of calx/hashmap); a reflected CRC bit loop of 8, 16 or 32 steps is one CRC instruction, or a table off ARM (from #82). Here it asks for a def's facts before the drop passes (#29) run, so these empty every cache an old body went into (`book_facts`).
- [#76](https://github.com/nicolas-abril/bend/pull/76) a match on an enumeration whose arms are words is a select per word (a branch in C that puts the pick's own word when no arm is a literal, one line as a select, an F32 in a float register, records field-wise) or a table of constants, inline or through any pick def; or, when it gives a loop's next index (the index or the index moved by a constant) or next state on a predictable test, a branch. One function decides (`pick_form`). A signed shift and C's `(int)x` of an F32, written as picks on a sign, are one instruction each.
- [#91](https://github.com/nicolas-abril/bend/pull/91) a datatype that enters itself only through constructors nothing reached builds (in Bend or a foreign def's C) loses them and is laid out as what is left, a record; reached matches lose those arms and are elaborated again (folded into #90 on 2026-12-18). tacle/papabench/autopilot's boxed port (`32487a3`, the reference) wraps its state in `Box{v: T}` beside a `BoxRec` nothing builds: with #90 it runs in 0.184 s here (0.276 s before), level with the hand-edited flat port `edbc73a` (0.184 s, an upper bound; cycles 1.004x over 16 positions, instructions 0.998x). No other program's C changes.

### Arrays and loops
- [#61](https://github.com/nicolas-abril/bend/pull/61) array loops: index-bound copies without masks, helper bounds, countdown lanes, side-by-side turns, vectorized spins, array runs (replaces #9, #11, #15, #32, #41, #42). Since 2026-12-23 bounds also reach a loop from outside it: a native's checks are tested once by the loop that calls it, over all its turns, and an inner loop runs its own mask-free copy under an outer one. A loop gets a copy only for a reason: clang can then run its turns side by side or unroll it whole, it reads arrays through their own bases, runs lanes, checks once for a callee of a few turns, or drops five masks a turn. A loop around a long inner loop gets none, nor does a search or a loop past a size cap, and a copy that can be seen never to run is not emitted. Against integration `86507985` at 1 thread the 174 programs whose C changes run in 0.936x the time (tacle/bsort 0.28x, parallel-ml/ocaml-lu-decomp 0.31x, clbg/spectral-norm 0.40x, tacle/gsm_enc 0.53x; 45 faster by over 3%), at 10 threads 0.945x; tar's create 0.88x, list and extract 0.96x; the GPU programs whose C changes 1.00x. No loss over 5% (time over 16 positions): the largest are scimark/lu 1.04x, tacle/complex_updates 1.03x and parallel-ml/grep 1.03x. The first version (`4fe55ad9`) lost 1.10x on tacle/ludcmp and 1.14x on parallel-ml/ocaml-nbody; they run at 1.00x now. Emit takes 1.04x `86507985`'s time over the collection, 1.00x over programs past 1 s (was 1.08x and 1.19x; tacle/debie 2.8x). Only here: the call to the masked loop, taken where a hoisted check fails, keeps its HOT, `ix_keep` runs after `segs_base`, and #53's size bound counts a loop and its mask-free copy once.
- [#84](https://github.com/nicolas-abril/bend/pull/84) a returned Array handle is tested against the spin's array words first to last.

### Parallel runtime and GPU
- [#34](https://github.com/nicolas-abril/bend/pull/34) a hungry drain splits the oldest fork a sequential task has open.
- [#33](https://github.com/nicolas-abril/bend/pull/33) a task's heap continuation runs in turns, not in the finished task's sequence (also in #22, which loses 3.2x on parallel-ml/delaunay at 10 threads without it).
- [#43](https://github.com/nicolas-abril/bend/pull/43) a grow defers a forking def's leaf loop instead of running it whole (merged into `opt/integration`; no main-based PR).
- [#44](https://github.com/nicolas-abril/bend/pull/44) adaptive yield budget for idle pool workers.
- [#65](https://github.com/nicolas-abril/bend/pull/65) the IO wake pipe opens with the first IO helper, not at startup (replaces #46, whose other parts went to #16 and #34).
- [#6](https://github.com/nicolas-abril/bend/pull/6) the device's dispatch is cut into parts where lanes would drift apart (bendlang/bend#1979): a recursive def called from outside its cycle has a part of its own, unless its number of turns is the same in every lane, by a constant or by an argument handed down unchanged; any other def goes with its first caller. A grouped copy of a cycle (`d~grp`) is a cycle of its own to this. The number of segments decides no cut; it only caps a part at 16 (32 for one def), for Metal's compile time. A part keeps the stop flag itself and hands it back as it leaves.
- [#87](https://github.com/nicolas-abril/bend/pull/87) a native spin on the device polls the error word between runs of 4096 turns, not in every turn (histogram on the GPU 0.88 of integration before it).
- [#39](https://github.com/nicolas-abril/bend/pull/39) `--gpu-build` makes its Metal pipeline before archiving it, so a rebuild reads Metal's shader cache (replaces #37).

### Compile time and checker
- [#63](https://github.com/nicolas-abril/bend/pull/63) compile time: Nat ranges proved once, match literals and arm walks memoized, emission memos that drop dead terms (replaces #48, #50).
- [#107](https://github.com/nicolas-abril/bend/pull/107) clang's time: a program with no fork is compiled without the pool, the rings and the seq tests; the ladders that load a task's and a closure's words stop at the widest of each; what runs once (`main`, the heap's setup, the poll loop) is not optimized.
- [#111](https://github.com/nicolas-abril/bend/pull/111) the units and the dead segments are freed before the C text is built: bend-assist's decompose worker peaks at 3.37 GB, from 3.48.
- [#108](https://github.com/nicolas-abril/bend/pull/108) a match on word literals is an arm per literal and one default from `lits_book` on, where its copied defaults say the same. The checker still builds the match per bit, and a def's `v` and the bodies elaborated again are opened to it (`lits_open`).
- [#83](https://github.com/nicolas-abril/bend/pull/83) a def is a unit once something names it, and a fact re-emits only the units that read it absent.
- [#96](https://github.com/nicolas-abril/bend/pull/96) `term_any` walks a node's kids in place, with no array per node.
- [#85](https://github.com/nicolas-abril/bend/pull/85) a word a match has decided is rebuilt as one literal, U32 (bendlang/bend #2433) and F32, so a checked body never spells one bit by bit, and `lits_book` has only #108's rows to make (checker).
- [#80](https://github.com/nicolas-abril/bend/pull/80) an imported Base checks and parses only the defs the program reads (checker and parser).
- [#105](https://github.com/nicolas-abril/bend/pull/105) less work in every emit: node's modules load on first use, a term with nothing to raise or lower is returned as it is, and a memo hit makes no closure. Emit 0.93x on main alone; the C does not change.
- [bendlang/bend#2433](https://github.com/bendlang/bend/pull/2433) a word a match has decided is rebuilt as one literal, not as its 32 bits (upstream, open; checker). Eight 10-character keywords whose default returns the string: 1.09 GB of memory to 0.29, 1.31 s to 0.56.
- [bendlang/bend#2406](https://github.com/bendlang/bend/pull/2406) on the host a call's frame waits on the stack until its work goes to another thread; only then do the stacked frames become tasks (upstream, open; its second commit, with fixes). parallel calls of small tasks 0.17x the time at 4 and 10 threads (#2382), i2376_tree 0.56x (#2376), the collection level. A def that may fork now has the depth of one thread at any thread count: 60M frames of 2 words run, 160M overflow the 2 GB stack; before, 2 threads and up took them from the heap.
- [#70](https://github.com/nicolas-abril/bend/pull/70) lazy delta in conversion (checker).
- [#5](https://github.com/nicolas-abril/bend/pull/5) a `+` binder reads its type's kind off the head (checker).
- [#112](https://github.com/nicolas-abril/bend/pull/112) a deep term is checked without running out of stack: what is left of a comparison waits on the heap, under a limit of 32,768 parts a path, and a constructor nested in a source takes one small frame a level (checker; the first commit is a shorter form of bendlang/bend #2384 to #2387). Checking deflate/PROOF 44.0 s to 39.8, gzip-frame/PROOF 50.5 to 45.2, compute_1600 0.89x, trees_400 0.82x, proofs_3200 1.02x; ustar/tests spec_tar, spec_tar2, spec_tar3 and spec_mtar2, and gzip-frame/PROOF-ENDS, no longer overflow. Endless `@unsafe` comparisons, all rejected, may take 1.5 to 2.4 times longer to stop and 2.6 times the memory.

### Gates and tools
- [#75](https://github.com/nicolas-abril/bend/pull/75) perf cells stop at 3 minutes, and a node without bun leaves the pool.
- [#110](https://github.com/nicolas-abril/bend/pull/110) a test's `#c+` and `#c-` lines say what its emitted C holds and does not.
- [bendlang/bend#2360](https://github.com/bendlang/bend/pull/2360) a long hoc script goes up as a staged file (upstream, open).

Not in integration: [#1](https://github.com/nicolas-abril/bend/pull/1) array views (recorded with `-s ours`, no content: left out after a fannkuch placement loss). [#88](https://github.com/nicolas-abril/bend/pull/88) wide Nat words (reverted 2026-12-18: integration keeps main's Nat semantics, every lane stops a Nat past 2^48; past 2^48 #88 with #21 and #66 made the lanes disagree, and gralha-bignum now runs on U32 words with #92). Closed without merging: #10 same-borrow (redone as #69), #27 e-graph (its rules live on as #28 and #29), #35 par-leaf, #51 unswitch, #57 spec-pick (part of #53), #101 memo-free (its change was reverted), #72 `File.read_array`, #79 word-pick (covered by #76), #74 branch picks (part of #76).
