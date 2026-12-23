# opt/integration vs main

[`opt/integration`](https://github.com/nicolas-abril/bend/tree/opt/integration) (`e5873c28`) is bendlang/bend `main` (`21512514`) plus the optimisation drafts listed under [Changes](#changes). Both commits are pinned: later commits on either branch are not measured here, except the perf gate's GPU cells, re-measured at `fa80db7a` (#87 and #6's fix) with both builds again on one machine. Measured on 2026-12-16 on the cluster's M4 Mac minis with hyperfine, both builds of each benchmark on the same machine. Every output is identical to main's.

| | integration / main |
|---|---:|
| Benchmark collection, 325 programs, 1 thread | 0.61× (249 faster, 3 slower) |
| Parallel ports, 99 programs, 10 threads | 0.64× (90 faster, none slower) |
| Perf gate, 1 thread / 16 threads / GPU | 0.81× / 0.81× / 0.85× |
| Perf gate peak memory, 1 thread / 16 threads / GPU | 0.995× / 1.09× / 1.03× |
| Checker benches (at `839d8b5a`) | 1.03× |
| tar on Silesia (create, list, extract) | 0.72× |
| CardDemo batch chain | 0.72× |
| Compile time (emit + clang), collection | 1.45× |

Ratios are integration time over main time (below 1 is faster); summary rows are geometric means of per-benchmark median ratios. Faster/slower means beyond ±3%.

## Benchmark collection

The 356 programs of [bend-benchmarks](https://github.com/nicolas-abril/bend-benchmarks) (`ba2da983`). Averages leave out two groups, which are still in the tables:
- † set apart (31): programs where #21 computes the benchmark's repeated loop once (all of awfy, 9 of koka-extra, the 5 binarytrees ports) and perceus rbtree-ck(-unsafe), whose trees nothing reads. Their ratios (0.001–0.34×) say nothing general. None of tacle and operf-micro is here: each was also run with three times its work, and on both builds its instructions tripled (nine times in the quadratic flat_map_fold), so no build computes the loop once.
- § (10, kept in the averages; the last row leaves them out): osprey fib, tak, coins and pascal (sequential and parallel), respelled/pascal and parallel-ml/fib, which integration computes at compile time (#66) or memoizes (#68). The rule: integration's run is start-up only (under 2 ms, and under a tenth of main's). No program of tacle or operf-micro meets it.

| suite | programs | † | run, 1 thread | run, 10 threads (ports) | compile | emit | clang | peak RSS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bend-runtime | 17 | 0 | 0.812 | - | 1.480 | 1.661 | 1.397 | 0.995 |
| osprey | 40 | 2 | 0.364 | 0.470 | 1.441 | 1.610 | 1.360 | 1.033 |
| perceus | 7 | 2 | 0.532 | - | 1.506 | 1.749 | 1.383 | 0.683 |
| koka-extra | 17 | 10 | 0.806 | - | 1.402 | 1.677 | 1.285 | 0.915 |
| awfy | 15 | 15 | - | - | - | - | - | - |
| kostya | 6 | 0 | 0.657 | - | 1.775 | 1.904 | 1.743 | 0.964 |
| clbg | 10 | 1 | 0.783 | - | 1.500 | 1.780 | 1.372 | 0.912 |
| parallel-ml | 81 | 1 | 0.649 | 0.664 | 1.485 | 1.935 | 1.313 | 1.002 |
| polybench | 30 | 0 | 0.580 | - | 1.600 | 1.825 | 1.495 | 1.003 |
| respelled | 10 | 0 | 0.602 | - | 1.412 | 1.633 | 1.309 | 0.997 |
| closures | 14 | 0 | 0.278 | - | 1.428 | 1.732 | 1.308 | 1.010 |
| calx | 10 | 0 | 0.816 | 0.977 | 1.558 | 1.884 | 1.431 | 0.944 |
| scimark | 5 | 0 | 0.756 | - | 1.576 | 1.931 | 1.382 | 1.029 |
| tacle | 57 | 0 | 0.682 | - | 1.317 | 1.986 | 1.021 | 0.925 |
| operf-micro | 37 | 0 | 0.803 | - | 1.364 | 1.671 | 1.258 | 0.975 |
| all | 356 | 31 | 0.614 | 0.635 | 1.447 | 1.813 | 1.287 | 0.976 |
| all without § | 335 | 20 | 0.687 | 0.706 | 1.446 | 1.817 | 1.285 | 0.973 |

Slower than main at one thread by over 3%: tacle/st (1.039), tacle/jfdctint (1.035), calx/text (1.034). In a 16-position placement sweep their medians are 1.040, 1.035 and 1.037. operf-micro/lens is 1.030 in the table and 1.032 in the sweep. None passes 5%. Other losses:
- Perf gate, GPU (re-measured at `fa80db7a`): tree-bitonic 1.04 (1.02 on three more nodes) and terrain 1.03 (1.02 on six). raytrace is 1.02 here and 1.04 on four more nodes, 3 points of it from #87. histogram, 1.10 before #87 and #6's fix, is 0.96.
- Perf gate, CPU: tree-bitonic at 16 threads, 1.06, is 1.03 in the sweep (0.99 to 1.05 over the positions).
- Checker benches, 1.01 to 1.04 at `839d8b5a` (1.01 to 1.09 at `e5873c28`). What is left is #70's failed tries, about 2 points on compute_1600 and proofs_3200, and loading a comp.ts three times the size of main's, 1 to 2 points.
- Emit, re-measured at `839d8b5a` (its C is that of `ea20ba3d`, the head it merges): 1.50 over the collection, 1.80 at `e5873c28` in the same runs, 11 a side. gameoflife 1.59 to 1.15, kmeans 2.17 to 1.39, tar 1.89 to 1.84, CardDemo 3.04 to 2.95. #85 no longer walks the Base defs #80 leaves unread, and #76 no longer folds a match's arms whose type is boxed. The compile and emit columns of the tables, and the compile time row above, are from `e5873c28`.
- clang on tar: 1.52 (14.9 s against main's 9.8), 1.80 before #53's change of 2026-12-18 (worklist segments call spins grown past 4,096 lines).

Per program (× is the run-time ratio; "runs" = timed runs per side of the 1-thread cell; compile = emit + clang medians; RSS = peak at one thread):

<details><summary>bend-runtime (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 3.49 s ± 3.0 ms | 3.45 s ± 2.0 ms | 0.990 | 6 | 252 ms | 366 ms | 1.449 | 1.6 MB | 1.7 MB | 4c |
| editdist | 2.40 s ± 4.9 ms | 1.89 s ± 232 µs | 0.786 | 6 | 284 ms | 393 ms | 1.382 | 1.6 MB | 1.7 MB | 0d |
| gameoflife | 7.19 s ± 3.8 ms | 5.31 s ± 3.4 ms | 0.738 | 6 | 255 ms | 408 ms | 1.603 | 1.7 MB | 1.7 MB | 0b |
| hashmap | 2.20 s ± 13.6 ms | 947 ms ± 7.5 ms | 0.430 | 6 | 251 ms | 370 ms | 1.471 | 2.0 MB | 1.9 MB | 1b |
| histogram | 1.53 s ± 1.7 ms | 1.22 s ± 551 µs | 0.801 | 6 | 335 ms | 519 ms | 1.549 | 67.8 MB | 67.8 MB | 49 |
| kmeans | 3.91 s ± 17.0 ms | 4.00 s ± 8.4 ms | 1.023 | 6 | 295 ms | 475 ms | 1.608 | 9.3 MB | 8.0 MB | 3b |
| lexer | 2.07 s ± 27.5 ms | 1.63 s ± 2.8 ms | 0.791 | 6 | 255 ms | 399 ms | 1.568 | 1.6 MB | 1.7 MB | 54 |
| mandelbrot | 4.43 s ± 3.1 ms | 2.54 s ± 1.2 ms | 0.573 | 6 | 271 ms | 409 ms | 1.511 | 1.8 MB | 1.8 MB | 41 |
| merkle | 4.16 s ± 336 µs | 4.16 s ± 839 µs | 1.000 | 6 | 290 ms | 401 ms | 1.381 | 130 MB | 130 MB | 32 |
| nbody | 4.82 s ± 633 µs | 4.81 s ± 958 µs | 0.998 | 6 | 311 ms | 435 ms | 1.401 | 1.8 MB | 1.8 MB | 1e |
| queens | 5.09 s ± 4.2 ms | 3.71 s ± 5.0 ms | 0.729 | 6 | 271 ms | 377 ms | 1.391 | 1.7 MB | 1.6 MB | 19 |
| raytrace | 4.17 s ± 6.9 ms | 4.25 s ± 4.2 ms | 1.021 | 6 | 294 ms | 410 ms | 1.394 | 1.7 MB | 1.7 MB | 3c |
| symreg | 2.73 s ± 673 µs | 1.78 s ± 7.8 ms | 0.650 | 6 | 269 ms | 393 ms | 1.460 | 1.7 MB | 1.7 MB | 12 |
| terrain | 2.07 s ± 5.9 ms | 2.02 s ± 3.6 ms | 0.978 | 6 | 272 ms | 422 ms | 1.553 | 1.7 MB | 1.7 MB | 3f |
| tree-bitonic | 4.83 s ± 4.4 ms | 4.83 s ± 9.3 ms | 1.000 | 6 | 253 ms | 360 ms | 1.423 | 132 MB | 132 MB | 1d |
| tree-matmul | 2.00 s ± 8.3 ms | 1.41 s ± 3.2 ms | 0.707 | 6 | 302 ms | 434 ms | 1.441 | 2.4 MB | 2.4 MB | 15 |
| tree-radix | 3.56 s ± 5.4 ms | 3.34 s ± 12.1 ms | 0.939 | 6 | 261 ms | 421 ms | 1.614 | 651 MB | 651 MB | 2b |


Perf gate cells (`gates/perf.ts`: its build and flags; COMPILER is `bend main.bend -o main`, which for these benches also builds the Metal lane, so it is not the collection's emit + clang). Times are mean ± σ, × is the ratio of medians.

| bench | compiler main | compiler int | × | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 583 ms ± 6.3 ms | 633 ms ± 5.5 ms | 1.087 | 3.47 s ± 997 µs | 3.44 s ± 922 µs | 0.991 | 487 ms ± 1.3 ms | 477 ms ± 1.2 ms | 0.977 | 949 ms ± 9.5 ms | 929 ms ± 40.4 ms | 0.984 |
| editdist | 627 ms ± 5.4 ms | 651 ms ± 3.7 ms | 1.034 | 2.38 s ± 3.5 ms | 1.89 s ± 137 µs | 0.793 | 436 ms ± 1.4 ms | 277 ms ± 811 µs | 0.635 | 508 ms ± 13.8 ms | 500 ms ± 26.6 ms | 0.997 |
| gameoflife | 596 ms ± 3.2 ms | 672 ms ± 3.7 ms | 1.130 | 7.20 s ± 50.0 ms | 5.21 s ± 6.2 ms | 0.727 | 1.17 s ± 12.2 ms | 896 ms ± 1.1 ms | 0.771 | 80.8 ms ± 4.6 ms | 79.0 ms ± 2.0 ms | 0.985 |
| hashmap | 623 ms ± 16.5 ms | 648 ms ± 10.4 ms | 1.052 | 2.18 s ± 6.1 ms | 949 ms ± 10.3 ms | 0.434 | 354 ms ± 1.6 ms | 161 ms ± 1.8 ms | 0.452 | 1.21 s ± 21.3 ms | 589 ms ± 18.6 ms | 0.493 |
| histogram | 1.04 s ± 14.8 ms | 790 ms ± 5.5 ms | 0.761 | 1.47 s ± 3.7 ms | 1.19 s ± 4.5 ms | 0.807 | 312 ms ± 2.5 ms | 279 ms ± 3.0 ms | 0.899 | 1.37 s ± 3.4 ms | 1.32 s ± 4.3 ms | 0.961 |
| kmeans | 790 ms ± 6.2 ms | 752 ms ± 4.6 ms | 0.952 | 3.87 s ± 26.8 ms | 3.95 s ± 10.3 ms | 1.022 | 781 ms ± 4.0 ms | 777 ms ± 4.0 ms | 0.995 | 646 ms ± 7.6 ms | 656 ms ± 6.2 ms | 1.016 |
| lexer | 633 ms ± 10.8 ms | 670 ms ± 8.2 ms | 1.056 | 1.99 s ± 45.6 ms | 1.56 s ± 3.6 ms | 0.787 | 348 ms ± 2.3 ms | 265 ms ± 3.5 ms | 0.760 | 2.58 s ± 26.6 ms | 611 ms ± 10.3 ms | 0.234 |
| mandelbrot | 649 ms ± 3.1 ms | 677 ms ± 5.4 ms | 1.040 | 4.43 s ± 515 µs | 2.54 s ± 2.8 ms | 0.573 | 659 ms ± 1.6 ms | 381 ms ± 726 µs | 0.578 | 60.3 ms ± 3.0 ms | 54.7 ms ± 376 µs | 0.917 |
| merkle | 677 ms ± 4.3 ms | 669 ms ± 4.0 ms | 0.990 | 4.19 s ± 33.5 ms | 4.16 s ± 582 µs | 0.998 | 752 ms ± 1.5 ms | 747 ms ± 1.7 ms | 0.993 | 72.0 ms ± 2.8 ms | 72.0 ms ± 657 µs | 1.007 |
| nbody | 677 ms ± 6.7 ms | 705 ms ± 8.8 ms | 1.035 | 4.83 s ± 31.0 ms | 4.81 s ± 1.9 ms | 0.998 | 709 ms ± 1.5 ms | 704 ms ± 1.0 ms | 0.991 | 58.0 ms ± 2.0 ms | 57.6 ms ± 923 µs | 0.996 |
| queens | 528 ms ± 5.7 ms | 647 ms ± 4.1 ms | 1.226 | 5.05 s ± 44.3 ms | 3.70 s ± 5.8 ms | 0.732 | 786 ms ± 6.7 ms | 546 ms ± 1.4 ms | 0.696 | 2.51 s ± 29.2 ms | 1.95 s ± 28.7 ms | 0.776 |
| raytrace | 677 ms ± 6.8 ms | 678 ms ± 5.5 ms | 1.000 | 4.16 s ± 3.0 ms | 4.25 s ± 781 µs | 1.021 | 702 ms ± 4.0 ms | 709 ms ± 1.7 ms | 1.012 | 280 ms ± 10.9 ms | 285 ms ± 5.9 ms | 1.022 |
| symreg | 746 ms ± 10.1 ms | 673 ms ± 11.6 ms | 0.899 | 2.73 s ± 2.2 ms | 1.76 s ± 16.5 ms | 0.644 | 448 ms ± 1.1 ms | 291 ms ± 2.9 ms | 0.649 | 603 ms ± 11.8 ms | 592 ms ± 6.3 ms | 0.981 |
| terrain | 622 ms ± 8.2 ms | 689 ms ± 4.3 ms | 1.104 | 2.00 s ± 11.0 ms | 1.96 s ± 1.7 ms | 0.979 | 330 ms ± 774 µs | 319 ms ± 645 µs | 0.968 | 292 ms ± 33.2 ms | 311 ms ± 14.3 ms | 1.030 |
| tree-bitonic | 677 ms ± 15.1 ms | 634 ms ± 15.7 ms | 0.930 | 4.83 s ± 31.5 ms | 4.83 s ± 18.0 ms | 0.998 | 1.14 s ± 32.0 ms | 1.21 s ± 34.0 ms | 1.057 | 1.69 s ± 91.9 ms | 1.76 s ± 50.7 ms | 1.038 |
| tree-matmul | 1.05 s ± 7.0 ms | 717 ms ± 6.2 ms | 0.685 | 1.96 s ± 14.1 ms | 1.41 s ± 43.9 ms | 0.707 | 380 ms ± 1.9 ms | 274 ms ± 1.5 ms | 0.719 | 923 ms ± 29.4 ms | 764 ms ± 18.3 ms | 0.839 |
| tree-radix | 716 ms ± 6.4 ms | 692 ms ± 4.7 ms | 0.967 | 3.56 s ± 4.8 ms | 3.35 s ± 7.4 ms | 0.941 | 641 ms ± 4.0 ms | 591 ms ± 1.7 ms | 0.924 | 1.15 s ± 12.5 ms | 955 ms ± 17.9 ms | 0.825 |
| geomean | | | 0.988 | | | 0.812 | | | 0.807 | | | 0.845 |

| bench | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × | output (both) | nodes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| bfs | 1.6 MB | 1.7 MB | 1.029 | 2.3 MB | 2.7 MB | 1.141 | 14.0 MB | 14.2 MB | 1.015 | 651176970 | 15,16,92 |
| editdist | 1.6 MB | 1.7 MB | 1.010 | 2.7 MB | 3.0 MB | 1.121 | 13.9 MB | 14.1 MB | 1.013 | 2229810577 | 19,0e,93 |
| gameoflife | 1.7 MB | 1.7 MB | 1.000 | 2.2 MB | 2.6 MB | 1.147 | 14.0 MB | 14.0 MB | 1.002 | 2016151040 | 1c,1d,94 |
| hashmap | 2.0 MB | 1.9 MB | 0.961 | 8.6 MB | 6.9 MB | 0.803 | 14.1 MB | 14.1 MB | 1.001 | 1307803744 | 1f,20,96 |
| histogram | 67.8 MB | 67.8 MB | 1.000 | 74.8 MB | 75.1 MB | 1.004 | 80.4 MB | 81.3 MB | 1.011 | 122845198 | 22,23,97 |
| kmeans | 9.3 MB | 7.9 MB | 0.857 | 11.1 MB | 10.5 MB | 0.938 | 14.2 MB | 16.2 MB | 1.137 | 1616398086 | 25,26,98 |
| lexer | 1.6 MB | 1.7 MB | 1.048 | 2.6 MB | 3.4 MB | 1.313 | 13.9 MB | 14.6 MB | 1.048 | 2401049475 | 28,29,99 |
| mandelbrot | 1.8 MB | 1.8 MB | 1.009 | 2.5 MB | 3.0 MB | 1.234 | 14.0 MB | 14.3 MB | 1.020 | 3101455856 | 2b,2c,a8 |
| merkle | 130 MB | 130 MB | 1.000 | 130 MB | 131 MB | 1.004 | 14.3 MB | 14.4 MB | 1.005 | 3104235417 | 2e,2f,a9 |
| nbody | 1.7 MB | 1.8 MB | 1.018 | 2.3 MB | 2.8 MB | 1.223 | 14.0 MB | 14.1 MB | 1.004 | 3516450380 | 31,32,aa |
| queens | 1.6 MB | 1.6 MB | 1.000 | 2.2 MB | 2.8 MB | 1.264 | 14.0 MB | 14.0 MB | 1.003 | 2063750025 | 34,35,ab |
| raytrace | 1.6 MB | 1.7 MB | 1.010 | 2.2 MB | 2.5 MB | 1.141 | 14.1 MB | 14.1 MB | 1.002 | 1924309504 | 37,38,ac |
| symreg | 1.6 MB | 1.7 MB | 1.010 | 2.6 MB | 2.9 MB | 1.120 | 14.2 MB | 14.6 MB | 1.031 | 2383953211 | 3a,3b,ad |
| terrain | 1.7 MB | 1.7 MB | 0.991 | 3.0 MB | 3.3 MB | 1.106 | 14.0 MB | 14.3 MB | 1.018 | 2572468224 | 3d,3e,ae |
| tree-bitonic | 132 MB | 132 MB | 1.000 | 142 MB | 142 MB | 0.995 | 14.1 MB | 14.5 MB | 1.028 | 3787129428 | 40,41,af |
| tree-matmul | 2.4 MB | 2.4 MB | 0.994 | 14.5 MB | 15.3 MB | 1.052 | 14.3 MB | 15.4 MB | 1.076 | 3797651056 | 43,45,b0 |
| tree-radix | 651 MB | 651 MB | 1.000 | 656 MB | 657 MB | 1.001 | 14.1 MB | 14.8 MB | 1.050 | 1998173798 | 47,48,b1 |
| geomean | | | 0.995 | | | 1.087 | | | 1.027 | | |

Checker benches (`bench/checker`), re-measured on 2026-12-16 at `839d8b5a`: 15 interleaved runs a side on each of 5 nodes, × the geomean over the nodes of the ratio of medians.

| bench | main | int | × | runs/side | nodes |
|---|---:|---:|---:|---:|---|
| compute_1600 | 497 ms ± 5.8 ms | 512 ms ± 3.9 ms | 1.027 | 75 | 02, 03, 04, 05, 06 |
| defs_12800 | 285 ms ± 4.3 ms | 292 ms ± 3.8 ms | 1.025 | 75 | 07, 09, 0a, 0b, 0c |
| generics_3200 | 369 ms ± 2.9 ms | 377 ms ± 2.4 ms | 1.023 | 75 | 0d, 0e, 0f, 12, 13 |
| proofs_3200 | 751 ms ± 24.0 ms | 788 ms ± 30.5 ms | 1.041 | 75 | 14, 15, 16, 17, 18 |
| trees_400 | 596 ms ± 5.0 ms | 604 ms ± 4.9 ms | 1.014 | 75 | 19, 1b, 1c, 1d, 1e |
| geomean | | | 1.026 | | |

</details>

<details><summary>osprey (40 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ackermann/bend/ackermann | 25.8 ms ± 1.8 ms | 16.3 ms ± 101 µs | 0.615 | 80 |  |  |  | 217 ms | 316 ms | 1.455 | 1.6 MB | 1.7 MB | 26 |
| binarytrees/bend-par/binarytrees † | 62.2 ms ± 882 µs | 1.0 ms ± 25 µs | 0.017 | 48 | 184 ms ± 4.1 ms | 1.1 ms ± 43 µs | 0.006 | 233 ms | 340 ms | 1.461 | 1.6 MB | 1.6 MB | 4e |
| binarytrees/bend/binarytrees † | 65.2 ms ± 1.1 ms | 1.0 ms ± 17 µs | 0.016 | 46 |  |  |  | 227 ms | 328 ms | 1.442 | 1.6 MB | 1.6 MB | 34 |
| coins/bend-par/coins § | 32.6 ms ± 128 µs | 1.1 ms ± 27 µs | 0.032 | 80 | 8.2 ms ± 255 µs | 1.5 ms ± 38 µs | 0.190 | 223 ms | 331 ms | 1.483 | 1.5 MB | 2.0 MB | 4f |
| coins/bend/coins § | 33.4 ms ± 391 µs | 1.0 ms ± 18 µs | 0.031 | 80 |  |  |  | 220 ms | 315 ms | 1.429 | 1.5 MB | 1.6 MB | 4f |
| collatz/bend-par/collatz | 20.5 ms ± 64 µs | 11.4 ms ± 29 µs | 0.556 | 96 | 5.2 ms ± 122 µs | 3.6 ms ± 67 µs | 0.691 | 231 ms | 351 ms | 1.522 | 1.5 MB | 1.6 MB | 50 |
| collatz/bend/collatz | 20.8 ms ± 61 µs | 11.9 ms ± 71 µs | 0.572 | 94 |  |  |  | 226 ms | 307 ms | 1.357 | 1.5 MB | 1.6 MB | 47 |
| coprime/bend-par/coprime | 58.0 ms ± 65 µs | 57.9 ms ± 51 µs | 0.998 | 52 | 20.6 ms ± 680 µs | 15.2 ms ± 249 µs | 0.749 | 227 ms | 348 ms | 1.532 | 1.5 MB | 1.6 MB | 51 |
| coprime/bend/coprime | 57.7 ms ± 69 µs | 58.0 ms ± 95 µs | 1.006 | 52 |  |  |  | 221 ms | 306 ms | 1.383 | 1.5 MB | 1.6 MB | 37 |
| digitsum/bend-par/digitsum | 12.3 ms ± 167 µs | 5.0 ms ± 25 µs | 0.406 | 128 | 3.9 ms ± 114 µs | 2.4 ms ± 57 µs | 0.592 | 226 ms | 345 ms | 1.525 | 1.5 MB | 1.6 MB | 52 |
| digitsum/bend/digitsum | 13.1 ms ± 144 µs | 4.6 ms ± 60 µs | 0.351 | 126 |  |  |  | 223 ms | 300 ms | 1.348 | 1.5 MB | 1.6 MB | 3c |
| exprtree/bend/exprtree | 6.8 ms ± 34 µs | 6.2 ms ± 26 µs | 0.923 | 142 |  |  |  | 249 ms | 361 ms | 1.449 | 1.8 MB | 1.6 MB | 25 |
| factorial/bend-par/factorial | 497 ms ± 195 µs | 496 ms ± 413 µs | 0.997 | 8 | 148 ms ± 1.1 ms | 88.9 ms ± 1.2 ms | 0.598 | 229 ms | 349 ms | 1.528 | 1.5 MB | 1.6 MB | 53 |
| factorial/bend/factorial | 492 ms ± 130 µs | 491 ms ± 63 µs | 0.998 | 8 |  |  |  | 222 ms | 307 ms | 1.386 | 1.5 MB | 1.6 MB | 0d |
| fib/bend-par/fib § | 27.2 ms ± 478 µs | 1.0 ms ± 24 µs | 0.037 | 90 | 5.8 ms ± 75 µs | 1.4 ms ± 62 µs | 0.235 | 217 ms | 321 ms | 1.476 | 1.5 MB | 1.6 MB | 54 |
| fib/bend/fib § | 24.3 ms ± 429 µs | 1.0 ms ± 25 µs | 0.042 | 94 |  |  |  | 219 ms | 319 ms | 1.458 | 1.5 MB | 1.6 MB | 54 |
| gcdsum/bend-par/gcdsum | 70.0 ms ± 113 µs | 69.7 ms ± 55 µs | 0.996 | 44 | 23.7 ms ± 1.3 ms | 15.4 ms ± 229 µs | 0.660 | 225 ms | 336 ms | 1.495 | 1.5 MB | 1.6 MB | 55 |
| gcdsum/bend/gcdsum | 70.3 ms ± 91 µs | 69.4 ms ± 50 µs | 0.987 | 44 |  |  |  | 218 ms | 296 ms | 1.363 | 1.5 MB | 1.6 MB | 3e |
| hanoi/bend/hanoi | 42.2 ms ± 373 µs | 18.0 ms ± 309 µs | 0.425 | 70 |  |  |  | 218 ms | 325 ms | 1.490 | 1.5 MB | 1.6 MB | 1c |
| isqrt/bend-par/isqrt | 14.2 ms ± 38 µs | 8.0 ms ± 24 µs | 0.568 | 126 | 6.1 ms ± 114 µs | 3.2 ms ± 46 µs | 0.536 | 224 ms | 341 ms | 1.525 | 1.5 MB | 1.6 MB | 56 |
| isqrt/bend/isqrt | 13.2 ms ± 45 µs | 8.0 ms ± 22 µs | 0.605 | 130 |  |  |  | 218 ms | 300 ms | 1.375 | 1.5 MB | 1.6 MB | 05 |
| josephus/bend/josephus | 29.0 ms ± 36 µs | 29.0 ms ± 36 µs | 1.000 | 84 |  |  |  | 217 ms | 298 ms | 1.376 | 1.5 MB | 1.6 MB | 0f |
| listops/bend/listops-array | 1.0 ms ± 26 µs | 1.0 ms ± 27 µs | 0.997 | 300 |  |  |  | 229 ms | 332 ms | 1.451 | 1.5 MB | 1.6 MB | 04 |
| listops/bend/listops | 1.1 ms ± 33 µs | 1.0 ms ± 25 µs | 0.981 | 300 |  |  |  | 230 ms | 333 ms | 1.447 | 1.6 MB | 1.6 MB | 15 |
| mutual/bend-par/mutual | 2.7 ms ± 53 µs | 2.6 ms ± 49 µs | 0.999 | 224 | 1.9 ms ± 41 µs | 1.8 ms ± 32 µs | 0.926 | 229 ms | 345 ms | 1.505 | 1.5 MB | 1.6 MB | 57 |
| mutual/bend/mutual | 2.6 ms ± 50 µs | 2.6 ms ± 45 µs | 0.997 | 230 |  |  |  | 223 ms | 324 ms | 1.452 | 1.5 MB | 1.6 MB | 02 |
| nestedloop/bend-par/nestedloop | 37.1 ms ± 45 µs | 36.9 ms ± 40 µs | 0.995 | 72 | 12.5 ms ± 983 µs | 7.6 ms ± 70 µs | 0.625 | 231 ms | 356 ms | 1.543 | 1.5 MB | 1.6 MB | 58 |
| nestedloop/bend/nestedloop | 37.1 ms ± 47 µs | 33.3 ms ± 39 µs | 0.898 | 74 |  |  |  | 236 ms | 321 ms | 1.364 | 1.5 MB | 1.6 MB | 0e |
| pascal/bend-par/pascal § | 131 ms ± 1.6 ms | 1.0 ms ± 20 µs | 0.008 | 24 | 23.5 ms ± 137 µs | 1.3 ms ± 60 µs | 0.057 | 224 ms | 337 ms | 1.507 | 1.5 MB | 1.6 MB | 5c |
| pascal/bend/pascal § | 106 ms ± 1.2 ms | 1.0 ms ± 17 µs | 0.010 | 28 |  |  |  | 220 ms | 328 ms | 1.487 | 1.5 MB | 1.6 MB | 2f |
| powmod/bend-par/powmod | 813 ms ± 153 µs | 817 ms ± 130 µs | 1.005 | 6 | 237 ms ± 602 µs | 138 ms ± 715 µs | 0.584 | 248 ms | 382 ms | 1.539 | 1.5 MB | 1.6 MB | 0f |
| powmod/bend/powmod | 813 ms ± 255 µs | 817 ms ± 158 µs | 1.006 | 6 |  |  |  | 241 ms | 340 ms | 1.410 | 1.5 MB | 1.6 MB | 3f |
| primes/bend-par/primes | 5.5 ms ± 33 µs | 4.9 ms ± 23 µs | 0.892 | 208 | 3.0 ms ± 75 µs | 2.5 ms ± 65 µs | 0.855 | 230 ms | 351 ms | 1.527 | 1.5 MB | 1.6 MB | 2d |
| primes/bend/primes | 5.5 ms ± 33 µs | 4.9 ms ± 40 µs | 0.899 | 204 |  |  |  | 223 ms | 309 ms | 1.389 | 1.5 MB | 1.6 MB | 36 |
| tak/bend-par/tak § | 38.0 ms ± 150 µs | 1.0 ms ± 18 µs | 0.026 | 74 | 8.8 ms ± 362 µs | 1.4 ms ± 59 µs | 0.154 | 221 ms | 316 ms | 1.429 | 1.5 MB | 1.9 MB | 1e |
| tak/bend/tak § | 42.3 ms ± 968 µs | 1.0 ms ± 25 µs | 0.024 | 70 |  |  |  | 222 ms | 318 ms | 1.429 | 1.5 MB | 1.9 MB | 40 |
| textstats/bend-par/textstats | 3.6 ms ± 91 µs | 1.2 ms ± 29 µs | 0.322 | 206 | 1.9 ms ± 39 µs | 1.4 ms ± 42 µs | 0.750 | 248 ms | 336 ms | 1.355 | 1.5 MB | 1.6 MB | 3b |
| textstats/bend/textstats | 3.4 ms ± 85 µs | 1.2 ms ± 23 µs | 0.335 | 234 |  |  |  | 241 ms | 304 ms | 1.264 | 1.5 MB | 1.6 MB | 21 |
| wordfreq/bend-par/wordfreq | 1.2 ms ± 27 µs | 1.2 ms ± 27 µs | 0.977 | 278 | 1.4 ms ± 43 µs | 1.4 ms ± 49 µs | 1.022 | 245 ms | 340 ms | 1.391 | 1.5 MB | 1.6 MB | 33 |
| wordfreq/bend/wordfreq | 1.2 ms ± 31 µs | 1.2 ms ± 19 µs | 0.995 | 276 |  |  |  | 225 ms | 309 ms | 1.372 | 1.5 MB | 1.6 MB | 27 |

</details>

<details><summary>perceus (7 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cfold | 43.1 ms ± 430 µs | 23.0 ms ± 249 µs | 0.536 | 68 | 271 ms | 370 ms | 1.367 | 33.5 MB | 33.6 MB | 12 |
| deriv | 599 ms ± 2.7 ms | 382 ms ± 2.8 ms | 0.638 | 6 | 5.06 s | 9.80 s | 1.936 | 384 MB | 273 MB | 29 |
| nqueens | 913 ms ± 4.5 ms | 733 ms ± 3.2 ms | 0.803 | 6 | 247 ms | 388 ms | 1.566 | 94.9 MB | 78.2 MB | 30 |
| rbtree-ck-unsafe † | 2.34 s ± 3.9 ms | 429 ms ± 4.4 ms | 0.183 | 6 | 328 ms | 387 ms | 1.179 | 2581 MB | 130 MB | 26 |
| rbtree-ck † | 3.41 s ± 10.8 ms | 431 ms ± 2.3 ms | 0.127 | 6 | 399 ms | 425 ms | 1.063 | 3677 MB | 130 MB | 34 |
| rbtree-unsafe | 655 ms ± 6.2 ms | 437 ms ± 2.9 ms | 0.668 | 6 | 276 ms | 385 ms | 1.392 | 258 MB | 130 MB | 2d |
| rbtree | 1.86 s ± 1.7 ms | 435 ms ± 3.2 ms | 0.233 | 6 | 314 ms | 421 ms | 1.341 | 258 MB | 130 MB | 18 |

</details>

<details><summary>koka-extra (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binarytrees-fbip † | 2.86 s ± 4.8 ms | 86.6 ms ± 92 µs | 0.030 | 6 | 276 ms | 429 ms | 1.556 | 65.5 MB | 65.7 MB | 21 |
| finger-tree-fip | 446 ms ± 6.9 ms | 335 ms ± 5.1 ms | 0.750 | 8 | 289 ms | 395 ms | 1.367 | 3.1 MB | 3.1 MB | 56 |
| finger-tree | 413 ms ± 6.2 ms | 316 ms ± 4.8 ms | 0.768 | 8 | 283 ms | 381 ms | 1.348 | 3.1 MB | 3.1 MB | 3b |
| hamming | 344 ms ± 3.1 ms | 344 ms ± 1.7 ms | 1.002 | 10 | 230 ms | 323 ms | 1.405 | 1.5 MB | 1.6 MB | 28 |
| lookup † | 507 ms ± 41.4 ms | 5.1 ms ± 50 µs | 0.010 | 6 | 234 ms | 346 ms | 1.481 | 32.0 MB | 16.8 MB | 09 |
| msort-fip † | 1.85 s ± 13.1 ms | 10.0 ms ± 184 µs | 0.005 | 6 | 322 ms | 453 ms | 1.409 | 7.6 MB | 5.7 MB | 25 |
| msort † | 2.86 s ± 19.9 ms | 10.5 ms ± 237 µs | 0.004 | 6 | 297 ms | 442 ms | 1.487 | 8.6 MB | 6.0 MB | 27 |
| pyth | 534 ms ± 4.3 ms | 535 ms ± 2.5 ms | 1.000 | 6 | 241 ms | 341 ms | 1.414 | 1.5 MB | 1.6 MB | 46 |
| qsort-fip † | 1.81 s ± 16.7 ms | 15.1 ms ± 203 µs | 0.008 | 6 | 281 ms | 416 ms | 1.480 | 7.6 MB | 5.8 MB | 3e |
| qsort † | 2.53 s ± 25.8 ms | 10.9 ms ± 328 µs | 0.004 | 6 | 260 ms | 388 ms | 1.489 | 8.4 MB | 7.7 MB | 36 |
| rbtree-clrs † | 1.45 s ± 1.7 ms | 15.5 ms ± 1.1 ms | 0.011 | 6 | 288 ms | 436 ms | 1.516 | 7.7 MB | 4.6 MB | 37 |
| rbtree-del | 1.12 s ± 1.7 ms | 544 ms ± 5.3 ms | 0.484 | 6 | 377 ms | 487 ms | 1.293 | 194 MB | 97.7 MB | 05 |
| rbtree-fip † | 1.06 s ± 341 µs | 11.5 ms ± 353 µs | 0.011 | 6 | 271 ms | 389 ms | 1.435 | 7.7 MB | 4.6 MB | 35 |
| sfib | 581 ms ± 3.6 ms | 578 ms ± 1.5 ms | 0.998 | 6 | 235 ms | 325 ms | 1.382 | 1.5 MB | 1.6 MB | 34 |
| splay | 386 ms ± 12.2 ms | 303 ms ± 7.1 ms | 0.792 | 8 | 283 ms | 460 ms | 1.625 | 45.9 MB | 45.9 MB | 2e |
| tmap-std † | 519 ms ± 11.5 ms | 2.3 ms ± 59 µs | 0.004 | 6 | 255 ms | 365 ms | 1.431 | 7.7 MB | 7.7 MB | 3d |
| tmap † | 1.29 s ± 4.9 ms | 3.5 ms ± 41 µs | 0.003 | 6 | 260 ms | 386 ms | 1.486 | 9.2 MB | 8.5 MB | 3c |

</details>

<details><summary>awfy (15 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bounce † | 354 ms ± 4.4 ms | 1.1 ms ± 33 µs | 0.003 | 10 | 256 ms | 376 ms | 1.469 | 1.5 MB | 1.6 MB | 19 |
| cd † | 736 ms ± 3.9 ms | 22.4 ms ± 53 µs | 0.030 | 6 | 571 ms | 658 ms | 1.151 | 1.8 MB | 1.7 MB | 4f |
| deltablue † | 809 ms ± 15.6 ms | 19.4 ms ± 164 µs | 0.024 | 6 | 586 ms | 802 ms | 1.369 | 8.7 MB | 8.7 MB | 52 |
| havlak † | 791 ms ± 22.8 ms | 34.4 ms ± 381 µs | 0.044 | 6 | 638 ms | 875 ms | 1.372 | 5.8 MB | 5.5 MB | 2f |
| json/list † | 875 ms ± 6.8 ms | 1.3 ms ± 41 µs | 0.002 | 6 | 1.56 s | 1.89 s | 1.211 | 3.4 MB | 2.1 MB | 39 |
| json † | 240 ms ± 51.6 ms | 80.5 ms ± 15.4 ms | 0.338 | 14 | 1.48 s | 1.53 s | 1.033 | 4.5 MB | 3.5 MB | 3a |
| list † | 694 ms ± 2.1 ms | 1.1 ms ± 36 µs | 0.002 | 6 | 271 ms | 412 ms | 1.521 | 1.5 MB | 1.6 MB | 20 |
| mandelbrot † | 840 ms ± 574 µs | 18.2 ms ± 34 µs | 0.022 | 6 | 242 ms | 338 ms | 1.400 | 1.5 MB | 1.6 MB | 5c |
| nbody † | 863 ms ± 2.4 ms | 23.2 ms ± 18 µs | 0.027 | 6 | 300 ms | 388 ms | 1.292 | 1.6 MB | 1.5 MB | 55 |
| permute † | 766 ms ± 2.3 ms | 1.1 ms ± 34 µs | 0.001 | 6 | 253 ms | 360 ms | 1.423 | 1.5 MB | 1.6 MB | 2d |
| queens † | 451 ms ± 8.6 ms | 1.1 ms ± 28 µs | 0.002 | 8 | 259 ms | 339 ms | 1.310 | 1.6 MB | 1.6 MB | 51 |
| richards † | 652 ms ± 2.5 ms | 1.4 ms ± 42 µs | 0.002 | 6 | 383 ms | 597 ms | 1.558 | 1.7 MB | 1.7 MB | 45 |
| sieve † | 869 ms ± 7.9 ms | 1.1 ms ± 30 µs | 0.001 | 6 | 248 ms | 363 ms | 1.466 | 1.6 MB | 1.6 MB | 3b |
| storage † | 755 ms ± 14.8 ms | 1.2 ms ± 36 µs | 0.002 | 6 | 259 ms | 371 ms | 1.432 | 1.7 MB | 1.7 MB | 4b |
| towers † | 638 ms ± 3.9 ms | 1.1 ms ± 47 µs | 0.002 | 6 | 263 ms | 399 ms | 1.513 | 1.5 MB | 1.6 MB | 50 |

</details>

<details><summary>kostya (6 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| base64 | 818 ms ± 1.7 ms | 719 ms ± 583 µs | 0.878 | 6 | 474 ms | 771 ms | 1.625 | 5.2 MB | 5.2 MB | 02 |
| bf | 4.35 s ± 32.6 ms | 3.75 s ± 10.9 ms | 0.865 | 6 | 305 ms | 473 ms | 1.550 | 1.5 MB | 1.6 MB | 24 |
| json/list | 684 ms ± 4.8 ms | 546 ms ± 2.9 ms | 0.797 | 6 | 1.24 s | 4.27 s | 3.438 | 1380 MB | 1060 MB | 3a |
| json | 103 ms ± 879 µs | 89.2 ms ± 702 µs | 0.863 | 30 | 777 ms | 1.15 s | 1.480 | 258 MB | 258 MB | 0e |
| matmul | 1.93 s ± 1.2 ms | 376 ms ± 1.5 ms | 0.195 | 6 | 280 ms | 471 ms | 1.684 | 49.7 MB | 49.8 MB | 29 |
| primes | 870 ms ± 6.1 ms | 691 ms ± 8.1 ms | 0.793 | 6 | 406 ms | 589 ms | 1.449 | 114 MB | 114 MB | 40 |

</details>

<details><summary>clbg (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binary-trees † | 1.93 s ± 12.2 ms | 14.7 ms ± 342 µs | 0.008 | 6 | 281 ms | 445 ms | 1.583 | 65.6 MB | 33.7 MB | 53 |
| fannkuch-redux | 2.15 s ± 8.9 ms | 2.08 s ± 3.4 ms | 0.969 | 6 | 296 ms | 425 ms | 1.435 | 1.6 MB | 1.6 MB | 18 |
| fasta | 1.20 s ± 18.4 ms | 1.15 s ± 3.7 ms | 0.957 | 6 | 313 ms | 489 ms | 1.562 | 1.6 MB | 1.6 MB | 4f |
| k-nucleotide | 1.13 s ± 8.8 ms | 468 ms ± 6.9 ms | 0.417 | 6 | 412 ms | 657 ms | 1.596 | 72.5 MB | 27.8 MB | 52 |
| mandelbrot | 1.07 s ± 1.4 ms | 1.06 s ± 440 µs | 0.995 | 6 | 258 ms | 378 ms | 1.466 | 1.5 MB | 1.6 MB | 26 |
| n-body | 584 ms ± 3.0 ms | 211 ms ± 1.7 ms | 0.359 | 6 | 297 ms | 415 ms | 1.396 | 1.6 MB | 1.6 MB | 57 |
| pidigits | 3.60 s ± 12.5 ms | 3.59 s ± 4.5 ms | 0.998 | 6 | 351 ms | 604 ms | 1.722 | 3.9 MB | 3.9 MB | 5c |
| regex-redux | 1.37 s ± 1.8 ms | 1.16 s ± 4.1 ms | 0.848 | 6 | 473 ms | 760 ms | 1.606 | 81.6 MB | 81.8 MB | 2f |
| reverse-complement | 556 ms ± 1.7 ms | 547 ms ± 1.7 ms | 0.984 | 6 | 384 ms | 547 ms | 1.424 | 450 MB | 450 MB | 22 |
| spectral-norm | 753 ms ± 5.5 ms | 723 ms ± 4.3 ms | 0.961 | 6 | 302 ms | 404 ms | 1.338 | 1.6 MB | 1.7 MB | 4a |

</details>

<details><summary>parallel-ml (81 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs-delayed | 1.04 s ± 2.4 ms | 834 ms ± 2.5 ms | 0.799 | 6 | 629 ms ± 3.4 ms | 273 ms ± 2.5 ms | 0.433 | 697 ms | 973 ms | 1.396 | 814 MB | 814 MB | 5c |
| bfs-det-dedup | 1.35 s ± 2.6 ms | 1.04 s ± 4.4 ms | 0.771 | 6 | 944 ms ± 3.3 ms | 348 ms ± 1.3 ms | 0.368 | 1.11 s | 1.41 s | 1.267 | 1106 MB | 1106 MB | 23 |
| bfs-det-priority | 1.69 s ± 5.0 ms | 1.03 s ± 1.5 ms | 0.609 | 6 | 1.29 s ± 3.4 ms | 312 ms ± 752 µs | 0.243 | 797 ms | 1.06 s | 1.334 | 830 MB | 830 MB | 12 |
| bfs-tree-entangled-fixed | 910 ms ± 6.7 ms | 612 ms ± 4.8 ms | 0.674 | 6 | 737 ms ± 4.3 ms | 265 ms ± 1.2 ms | 0.360 | 812 ms | 1.11 s | 1.367 | 473 MB | 473 MB | 20 |
| bfs | 1.12 s ± 2.1 ms | 869 ms ± 3.6 ms | 0.777 | 6 | 709 ms ± 4.0 ms | 284 ms ± 937 µs | 0.400 | 769 ms | 1.02 s | 1.324 | 814 MB | 814 MB | 45 |
| bignum-add-opt | 396 ms ± 3.7 ms | 281 ms ± 2.1 ms | 0.707 | 8 | 170 ms ± 1.1 ms | 152 ms ± 422 µs | 0.891 | 384 ms | 569 ms | 1.484 | 1538 MB | 1538 MB | 34 |
| bignum-add | 394 ms ± 3.8 ms | 280 ms ± 1.5 ms | 0.711 | 8 | 175 ms ± 657 µs | 152 ms ± 359 µs | 0.872 | 381 ms | 576 ms | 1.512 | 1538 MB | 1538 MB | 30 |
| centrality | 1.33 s ± 3.4 ms | 966 ms ± 3.4 ms | 0.727 | 6 | 923 ms ± 4.3 ms | 334 ms ± 2.7 ms | 0.364 | 1.03 s | 1.35 s | 1.307 | 616 MB | 616 MB | 3f |
| collect | 982 ms ± 14.3 ms | 471 ms ± 3.9 ms | 0.482 | 6 | 174 ms ± 527 µs | 96.7 ms ± 378 µs | 0.555 | 611 ms | 882 ms | 1.444 | 258 MB | 258 MB | 29 |
| dedup-entangled-fixed | 570 ms ± 2.5 ms | 420 ms ± 2.2 ms | 0.737 | 6 | 207 ms ± 5.4 ms | 158 ms ± 3.8 ms | 0.768 | 460 ms | 654 ms | 1.421 | 1282 MB | 1282 MB | 39 |
| dedup-entangled | 552 ms ± 1.5 ms | 411 ms ± 1.8 ms | 0.743 | 6 | 198 ms ± 6.6 ms | 153 ms ± 557 µs | 0.763 | 444 ms | 634 ms | 1.428 | 1154 MB | 1154 MB | 16 |
| dedup | 1.46 s ± 3.0 ms | 1.23 s ± 1.4 ms | 0.845 | 6 | 288 ms ± 1.3 ms | 253 ms ± 760 µs | 0.877 | 700 ms | 994 ms | 1.421 | 1159 MB | 1159 MB | 1b |
| delaunay-animation | 1.61 s ± 3.3 ms | 1.14 s ± 896 µs | 0.706 | 6 | 379 ms ± 1.5 ms | 249 ms ± 2.5 ms | 0.659 | 2.22 s | 2.75 s | 1.237 | 181 MB | 180 MB | 14 |
| delaunay | 2.73 s ± 10.1 ms | 1.98 s ± 37.4 ms | 0.720 | 6 | 841 ms ± 23.3 ms | 587 ms ± 26.3 ms | 0.695 | 1.33 s | 1.66 s | 1.253 | 91.2 MB | 91.2 MB | 2c |
| dense-matmul | 541 ms ± 4.1 ms | 330 ms ± 16.3 ms | 0.610 | 6 | 97.3 ms ± 384 µs | 62.3 ms ± 1.2 ms | 0.640 | 348 ms | 515 ms | 1.481 | 17.6 MB | 17.7 MB | 3c |
| fib § | 669 ms ± 9.1 ms | 1.1 ms ± 29 µs | 0.002 | 6 | 118 ms ± 1.1 ms | 1.4 ms ± 54 µs | 0.012 | 253 ms | 395 ms | 1.560 | 1.5 MB | 1.6 MB | 32 |
| flatten | 1.02 s ± 3.3 ms | 639 ms ± 931 µs | 0.627 | 6 | 193 ms ± 788 µs | 132 ms ± 312 µs | 0.684 | 591 ms | 865 ms | 1.463 | 706 MB | 706 MB | 38 |
| graphio | 451 ms ± 3.5 ms | 293 ms ± 2.5 ms | 0.648 | 8 | 133 ms ± 681 µs | 104 ms ± 432 µs | 0.780 | 800 ms | 1.07 s | 1.334 | 654 MB | 654 MB | 48 |
| grep-old | 330 ms ± 1.6 ms | 184 ms ± 375 µs | 0.558 | 10 | 70.6 ms ± 660 µs | 44.8 ms ± 326 µs | 0.632 | 641 ms | 888 ms | 1.384 | 331 MB | 331 MB | 35 |
| grep | 337 ms ± 1.7 ms | 202 ms ± 821 µs | 0.602 | 10 | 70.2 ms ± 521 µs | 48.6 ms ± 180 µs | 0.693 | 510 ms | 709 ms | 1.391 | 355 MB | 355 MB | 13 |
| high-frag | 667 ms ± 3.5 ms | 637 ms ± 4.2 ms | 0.955 | 6 | 178 ms ± 428 µs | 176 ms ± 663 µs | 0.986 | 263 ms | 413 ms | 1.567 | 1527 MB | 1528 MB | 57 |
| integrate-opt | 503 ms ± 198 µs | 503 ms ± 150 µs | 1.000 | 6 | 75.7 ms ± 311 µs | 75.6 ms ± 1.7 ms | 0.992 | 256 ms | 373 ms | 1.456 | 1.5 MB | 1.6 MB | 35 |
| integrate | 503 ms ± 170 µs | 503 ms ± 51 µs | 1.000 | 6 | 75.7 ms ± 542 µs | 75.1 ms ± 275 µs | 0.993 | 265 ms | 410 ms | 1.549 | 1.6 MB | 1.6 MB | 0e |
| interval-tree-old | 597 ms ± 6.6 ms | 472 ms ± 5.8 ms | 0.788 | 6 | 123 ms ± 800 µs | 89.6 ms ± 436 µs | 0.728 | 595 ms | 797 ms | 1.341 | 103 MB | 72.1 MB | 2f |
| interval-tree | 445 ms ± 3.3 ms | 292 ms ± 4.5 ms | 0.658 | 8 | 80.8 ms ± 325 µs | 53.5 ms ± 262 µs | 0.662 | 538 ms | 788 ms | 1.466 | 20.9 MB | 20.6 MB | 46 |
| linearrec-opt | 644 ms ± 752 µs | 394 ms ± 774 µs | 0.612 | 6 | 199 ms ± 787 µs | 170 ms ± 508 µs | 0.855 | 344 ms | 536 ms | 1.557 | 1538 MB | 1538 MB | 26 |
| linearrec | 644 ms ± 1.3 ms | 397 ms ± 5.8 ms | 0.614 | 6 | 197 ms ± 847 µs | 168 ms ± 489 µs | 0.853 | 344 ms | 535 ms | 1.554 | 1538 MB | 1538 MB | 52 |
| linefit-opt | 511 ms ± 4.6 ms | 415 ms ± 4.5 ms | 0.816 | 6 | 195 ms ± 1.4 ms | 169 ms ± 2.3 ms | 0.859 | 290 ms | 441 ms | 1.521 | 2050 MB | 2050 MB | 56 |
| linefit | 478 ms ± 2.9 ms | 387 ms ± 1.3 ms | 0.809 | 8 | 190 ms ± 1.1 ms | 165 ms ± 1.6 ms | 0.867 | 290 ms | 438 ms | 1.510 | 2050 MB | 2050 MB | 4f |
| low-d-decomp | 844 ms ± 1.3 ms | 657 ms ± 2.6 ms | 0.778 | 6 | 282 ms ± 1.4 ms | 243 ms ± 1.8 ms | 0.863 | 1.11 s | 1.46 s | 1.313 | 640 MB | 640 MB | 54 |
| lu | 1.01 s ± 11.9 ms | 857 ms ± 5.4 ms | 0.856 | 6 | 307 ms ± 2.7 ms | 249 ms ± 5.8 ms | 0.821 | 390 ms | 563 ms | 1.444 | 17.6 MB | 17.6 MB | 50 |
| max-indep-set | 1.09 s ± 4.2 ms | 843 ms ± 3.5 ms | 0.769 | 6 | 350 ms ± 4.1 ms | 278 ms ± 1.2 ms | 0.792 | 1.25 s | 1.61 s | 1.285 | 614 MB | 614 MB | 18 |
| mcss-opt | 623 ms ± 413 µs | 225 ms ± 417 µs | 0.361 | 6 | 90.6 ms ± 1.6 ms | 56.3 ms ± 1.2 ms | 0.622 | 295 ms | 441 ms | 1.494 | 514 MB | 514 MB | 21 |
| mcss | 621 ms ± 691 µs | 228 ms ± 192 µs | 0.366 | 6 | 89.8 ms ± 513 µs | 55.3 ms ± 377 µs | 0.618 | 271 ms | 398 ms | 1.466 | 514 MB | 514 MB | 4e |
| msort-int32 | 1.73 s ± 2.3 ms | 1.07 s ± 431 µs | 0.618 | 6 | 293 ms ± 1.9 ms | 184 ms ± 574 µs | 0.628 | 395 ms | 593 ms | 1.502 | 386 MB | 386 MB | 1d |
| msort-strings | 1.30 s ± 1.9 ms | 818 ms ± 3.9 ms | 0.631 | 6 | 348 ms ± 2.6 ms | 250 ms ± 2.5 ms | 0.716 | 447 ms | 633 ms | 1.416 | 306 MB | 306 MB | 49 |
| msort | 1.78 s ± 4.7 ms | 1.07 s ± 921 µs | 0.601 | 6 | 295 ms ± 1.4 ms | 185 ms ± 369 µs | 0.628 | 395 ms | 581 ms | 1.469 | 386 MB | 386 MB | 58 |
| nearest-nbrs | 498 ms ± 2.9 ms | 441 ms ± 4.8 ms | 0.880 | 8 | 134 ms ± 1.0 ms | 108 ms ± 1.5 ms | 0.803 | 600 ms | 826 ms | 1.376 | 50.1 MB | 48.2 MB | 51 |
| nqueens-simple | 1.13 s ± 2.2 ms | 1.09 s ± 1.8 ms | 0.966 | 6 | 180 ms ± 1.3 ms | 169 ms ± 960 µs | 0.936 | 264 ms | 421 ms | 1.597 | 1.5 MB | 1.6 MB | 41 |
| nqueens | 1.14 s ± 3.9 ms | 1.08 s ± 1.2 ms | 0.946 | 6 | 189 ms ± 2.1 ms | 173 ms ± 1.7 ms | 0.914 | 264 ms | 414 ms | 1.567 | 1.5 MB | 1.6 MB | 33 |
| ocaml-binarytrees5 † | 1.82 s ± 9.5 ms | 21.0 ms ± 182 µs | 0.012 | 6 | 543 ms ± 3.8 ms | 18.3 ms ± 346 µs | 0.034 | 291 ms | 465 ms | 1.598 | 65.6 MB | 33.7 MB | 3b |
| ocaml-game-of-life-pure | 1.10 s ± 1.5 ms | 214 ms ± 1.6 ms | 0.194 | 6 | 211 ms ± 683 µs | 53.8 ms ± 245 µs | 0.256 | 303 ms | 501 ms | 1.657 | 9.6 MB | 9.7 MB | 55 |
| ocaml-game-of-life | 1.21 s ± 1.2 ms | 199 ms ± 1.1 ms | 0.163 | 6 | 236 ms ± 859 µs | 44.6 ms ± 229 µs | 0.189 | 302 ms | 501 ms | 1.659 | 9.6 MB | 9.7 MB | 2d |
| ocaml-lu-decomp | 1.46 s ± 3.3 ms | 758 ms ± 1.9 ms | 0.521 | 6 | 381 ms ± 508 µs | 206 ms ± 1.4 ms | 0.541 | 314 ms | 491 ms | 1.562 | 33.6 MB | 49.6 MB | 1e |
| ocaml-mandelbrot | 1.96 s ± 2.6 ms | 1.86 s ± 178 µs | 0.949 | 6 | 354 ms ± 426 µs | 337 ms ± 833 µs | 0.953 | 285 ms | 451 ms | 1.582 | 33.5 MB | 33.6 MB | 24 |
| ocaml-nbody-imm | 1.51 s ± 257 µs | 686 ms ± 208 µs | 0.456 | 6 | 207 ms ± 671 µs | 150 ms ± 363 µs | 0.724 | 325 ms | 481 ms | 1.479 | 1.6 MB | 1.6 MB | 2a |
| ocaml-nbody-packed | 1.53 s ± 86 µs | 780 ms ± 493 µs | 0.511 | 6 | 307 ms ± 2.1 ms | 175 ms ± 795 µs | 0.571 | 321 ms | 555 ms | 1.731 | 1.6 MB | 1.6 MB | 53 |
| ocaml-nbody | 1.58 s ± 5.0 ms | 835 ms ± 1.9 ms | 0.529 | 6 | 269 ms ± 1.1 ms | 171 ms ± 688 µs | 0.636 | 374 ms | 619 ms | 1.653 | 1.6 MB | 1.6 MB | 42 |
| palindrome | 586 ms ± 3.3 ms | 212 ms ± 2.8 ms | 0.364 | 6 | 90.9 ms ± 920 µs | 39.0 ms ± 192 µs | 0.429 | 610 ms | 818 ms | 1.342 | 17.7 MB | 17.7 MB | 4c |
| parens | 140 ms ± 1.0 ms | 128 ms ± 482 µs | 0.916 | 22 | 46.5 ms ± 295 µs | 44.1 ms ± 261 µs | 0.947 | 275 ms | 413 ms | 1.503 | 514 MB | 514 MB | 4b |
| primes-blocked | 433 ms ± 1.9 ms | 342 ms ± 2.0 ms | 0.788 | 8 | 147 ms ± 966 µs | 121 ms ± 564 µs | 0.826 | 414 ms | 627 ms | 1.516 | 1090 MB | 1090 MB | 32 |
| primes-segmented | 556 ms ± 4.0 ms | 550 ms ± 3.4 ms | 0.990 | 6 | 124 ms ± 630 µs | 123 ms ± 683 µs | 0.999 | 345 ms | 537 ms | 1.557 | 141 MB | 141 MB | 1f |
| primes-simple-bool | 921 ms ± 7.1 ms | 876 ms ± 5.9 ms | 0.947 | 6 | 918 ms ± 7.6 ms | 284 ms ± 6.6 ms | 0.308 | 404 ms | 624 ms | 1.545 | 546 MB | 546 MB | 36 |
| primes | 907 ms ± 21.3 ms | 865 ms ± 3.3 ms | 0.947 | 6 | 930 ms ± 6.5 ms | 285 ms ± 3.5 ms | 0.305 | 405 ms | 623 ms | 1.540 | 546 MB | 546 MB | 36 |
| pure-msort-int32 | 799 ms ± 1.1 ms | 497 ms ± 234 µs | 0.622 | 6 | 136 ms ± 1.5 ms | 91.3 ms ± 599 µs | 0.673 | 384 ms | 573 ms | 1.494 | 194 MB | 194 MB | 30 |
| pure-msort-strings | 1.32 s ± 2.9 ms | 812 ms ± 4.5 ms | 0.618 | 6 | 342 ms ± 2.4 ms | 246 ms ± 617 µs | 0.720 | 450 ms | 639 ms | 1.420 | 306 MB | 306 MB | 3c |
| pure-msort | 798 ms ± 1.4 ms | 496 ms ± 445 µs | 0.623 | 6 | 137 ms ± 1.9 ms | 90.8 ms ± 495 µs | 0.666 | 400 ms | 598 ms | 1.496 | 194 MB | 194 MB | 22 |
| pure-nn | 445 ms ± 3.4 ms | 378 ms ± 2.8 ms | 0.851 | 8 | 178 ms ± 3.0 ms | 141 ms ± 1.8 ms | 0.795 | 579 ms | 801 ms | 1.385 | 66.2 MB | 58.2 MB | 4a |
| pure-quickhull | 736 ms ± 2.4 ms | 566 ms ± 2.4 ms | 0.767 | 6 | 167 ms ± 1.5 ms | 142 ms ± 857 µs | 0.845 | 476 ms | 767 ms | 1.611 | 734 MB | 734 MB | 16 |
| pure-skyline | 885 ms ± 4.0 ms | 629 ms ± 6.9 ms | 0.711 | 6 | 202 ms ± 1.8 ms | 176 ms ± 2.0 ms | 0.875 | 764 ms | 1.11 s | 1.451 | 250 MB | 250 MB | 35 |
| quickhull | 740 ms ± 2.7 ms | 571 ms ± 2.5 ms | 0.772 | 6 | 167 ms ± 1.7 ms | 141 ms ± 696 µs | 0.842 | 459 ms | 707 ms | 1.541 | 734 MB | 734 MB | 13 |
| random | 223 ms ± 2.1 ms | 203 ms ± 2.0 ms | 0.910 | 14 | 158 ms ± 1.0 ms | 155 ms ± 922 µs | 0.975 | 289 ms | 466 ms | 1.613 | 1026 MB | 1026 MB | 39 |
| range-tree | 2.18 s ± 5.0 ms | 1.99 s ± 3.7 ms | 0.910 | 6 | 693 ms ± 2.9 ms | 593 ms ± 3.6 ms | 0.857 | 740 ms | 1.44 s | 1.949 | 1330 MB | 1331 MB | 0f |
| raytracer | 935 ms ± 3.2 ms | 733 ms ± 2.1 ms | 0.785 | 6 | 161 ms ± 1.0 ms | 125 ms ± 440 µs | 0.778 | 420 ms | 633 ms | 1.508 | 5.7 MB | 5.7 MB | 28 |
| reverb | 712 ms ± 3.2 ms | 544 ms ± 1.4 ms | 0.765 | 6 | 228 ms ± 1.3 ms | 193 ms ± 2.1 ms | 0.842 | 481 ms | 784 ms | 1.631 | 781 MB | 781 MB | 04 |
| samplesort | 837 ms ± 5.5 ms | 748 ms ± 936 µs | 0.893 | 6 | 138 ms ± 497 µs | 121 ms ± 451 µs | 0.874 | 620 ms | 849 ms | 1.371 | 162 MB | 162 MB | 05 |
| seam-carve-index | 704 ms ± 6.8 ms | 634 ms ± 3.8 ms | 0.904 | 6 | 400 ms ± 1.2 ms | 364 ms ± 1.3 ms | 0.911 | 396 ms | 652 ms | 1.646 | 33.6 MB | 33.7 MB | 37 |
| seam-carve | 886 ms ± 703 µs | 814 ms ± 2.0 ms | 0.918 | 6 | 289 ms ± 792 µs | 242 ms ± 903 µs | 0.837 | 392 ms | 631 ms | 1.608 | 25.6 MB | 25.7 MB | 3d |
| shuf | 512 ms ± 2.8 ms | 439 ms ± 1.9 ms | 0.857 | 6 | 262 ms ± 2.2 ms | 215 ms ± 1.0 ms | 0.822 | 660 ms | 898 ms | 1.361 | 678 MB | 678 MB | 07 |
| skyline | 866 ms ± 3.2 ms | 607 ms ± 7.5 ms | 0.703 | 6 | 202 ms ± 2.4 ms | 175 ms ± 2.1 ms | 0.871 | 757 ms | 1.10 s | 1.458 | 250 MB | 250 MB | 0e |
| sparse-mxv-opt | 461 ms ± 2.4 ms | 335 ms ± 4.1 ms | 0.724 | 8 | 181 ms ± 1.6 ms | 156 ms ± 1.5 ms | 0.861 | 320 ms | 463 ms | 1.447 | 2066 MB | 2066 MB | 03 |
| sparse-mxv | 447 ms ± 2.3 ms | 326 ms ± 4.2 ms | 0.728 | 8 | 176 ms ± 1.5 ms | 149 ms ± 2.6 ms | 0.842 | 324 ms | 467 ms | 1.439 | 2066 MB | 2066 MB | 4e |
| subset-sum | 591 ms ± 2.1 ms | 518 ms ± 1.6 ms | 0.877 | 6 | 299 ms ± 3.0 ms | 277 ms ± 1.0 ms | 0.930 | 353 ms | 546 ms | 1.549 | 2050 MB | 2050 MB | 09 |
| suffix-array | 1.14 s ± 3.7 ms | 795 ms ± 2.4 ms | 0.700 | 6 | 217 ms ± 597 µs | 163 ms ± 692 µs | 0.751 | 617 ms | 881 ms | 1.428 | 514 MB | 514 MB | 29 |
| tape-delay | 524 ms ± 3.2 ms | 461 ms ± 1.2 ms | 0.882 | 6 | 321 ms ± 1.0 ms | 293 ms ± 677 µs | 0.913 | 384 ms | 623 ms | 1.621 | 1027 MB | 1027 MB | 21 |
| tinykaboom | 721 ms ± 3.7 ms | 715 ms ± 2.6 ms | 0.992 | 6 | 116 ms ± 1.3 ms | 114 ms ± 256 µs | 0.983 | 326 ms | 564 ms | 1.732 | 2.1 MB | 2.2 MB | 46 |
| to-gif | 1.26 s ± 10.5 ms | 903 ms ± 15.0 ms | 0.716 | 6 | 669 ms ± 18.0 ms | 565 ms ± 15.1 ms | 0.854 | 539 ms | 916 ms | 1.701 | 130 MB | 130 MB | 43 |
| tokens | 287 ms ± 2.5 ms | 244 ms ± 1.6 ms | 0.852 | 12 | 130 ms ± 740 µs | 107 ms ± 445 µs | 0.823 | 338 ms | 523 ms | 1.548 | 578 MB | 578 MB | 48 |
| triangle-count | 472 ms ± 8.1 ms | 419 ms ± 2.8 ms | 0.894 | 8 | 162 ms ± 793 µs | 146 ms ± 984 µs | 0.900 | 382 ms | 572 ms | 1.499 | 138 MB | 138 MB | 56 |
| wc-opt | 202 ms ± 1.2 ms | 129 ms ± 1.3 ms | 0.641 | 16 | 58.0 ms ± 516 µs | 44.6 ms ± 462 µs | 0.768 | 286 ms | 441 ms | 1.539 | 514 MB | 514 MB | 26 |
| wc | 202 ms ± 1.1 ms | 129 ms ± 1.3 ms | 0.640 | 16 | 56.9 ms ± 347 µs | 43.4 ms ± 231 µs | 0.763 | 285 ms | 440 ms | 1.540 | 514 MB | 514 MB | 38 |

</details>

<details><summary>polybench (30 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2mm | 951 ms ± 1.6 ms | 905 ms ± 770 µs | 0.952 | 6 | 300 ms | 496 ms | 1.651 | 25.6 MB | 25.6 MB | 25 |
| 3mm | 1.53 s ± 3.3 ms | 1.45 s ± 2.6 ms | 0.946 | 6 | 305 ms | 477 ms | 1.567 | 37.6 MB | 37.6 MB | 4f |
| adi | 867 ms ± 110 µs | 862 ms ± 154 µs | 0.995 | 6 | 287 ms | 438 ms | 1.526 | 17.5 MB | 17.6 MB | 3c |
| atax | 99.6 ms ± 874 µs | 76.5 ms ± 174 µs | 0.770 | 30 | 270 ms | 408 ms | 1.509 | 258 MB | 258 MB | 47 |
| bicg | 83.1 ms ± 837 µs | 72.9 ms ± 392 µs | 0.881 | 36 | 279 ms | 429 ms | 1.539 | 258 MB | 258 MB | 54 |
| cholesky | 642 ms ± 1.9 ms | 195 ms ± 2.3 ms | 0.305 | 6 | 278 ms | 491 ms | 1.766 | 9.6 MB | 9.6 MB | 4b |
| correlation | 717 ms ± 21.4 ms | 227 ms ± 11.0 ms | 0.311 | 6 | 282 ms | 547 ms | 1.935 | 17.6 MB | 17.6 MB | 3f |
| covariance | 800 ms ± 45.6 ms | 230 ms ± 9.2 ms | 0.298 | 6 | 272 ms | 517 ms | 1.898 | 17.5 MB | 17.6 MB | 40 |
| deriche | 440 ms ± 13.8 ms | 429 ms ± 12.5 ms | 0.970 | 8 | 285 ms | 425 ms | 1.494 | 514 MB | 514 MB | 37 |
| doitgen | 1.71 s ± 3.1 ms | 577 ms ± 4.0 ms | 0.338 | 6 | 276 ms | 470 ms | 1.704 | 66.1 MB | 66.1 MB | 05 |
| durbin | 851 ms ± 5.0 ms | 504 ms ± 1.6 ms | 0.592 | 6 | 274 ms | 417 ms | 1.522 | 2.3 MB | 2.3 MB | 02 |
| fdtd-2d | 696 ms ± 2.0 ms | 206 ms ± 2.0 ms | 0.296 | 6 | 290 ms | 482 ms | 1.665 | 25.6 MB | 25.7 MB | 1c |
| floyd-warshall | 1.08 s ± 1.8 ms | 253 ms ± 3.0 ms | 0.232 | 6 | 264 ms | 410 ms | 1.552 | 17.5 MB | 17.6 MB | 57 |
| gemm | 368 ms ± 788 µs | 85.1 ms ± 457 µs | 0.231 | 10 | 279 ms | 447 ms | 1.601 | 25.6 MB | 25.6 MB | 3e |
| gemver | 399 ms ± 9.4 ms | 337 ms ± 11.6 ms | 0.845 | 8 | 298 ms | 498 ms | 1.670 | 514 MB | 514 MB | 38 |
| gesummv | 122 ms ± 1.1 ms | 114 ms ± 665 µs | 0.937 | 26 | 275 ms | 416 ms | 1.515 | 514 MB | 514 MB | 0f |
| gramschmidt | 696 ms ± 9.9 ms | 672 ms ± 12.8 ms | 0.969 | 6 | 285 ms | 445 ms | 1.560 | 25.5 MB | 25.6 MB | 14 |
| heat-3d | 1.43 s ± 1.2 ms | 450 ms ± 2.0 ms | 0.314 | 6 | 281 ms | 428 ms | 1.525 | 17.6 MB | 17.6 MB | 28 |
| jacobi-1d | 785 ms ± 3.0 ms | 253 ms ± 1.4 ms | 0.323 | 6 | 264 ms | 400 ms | 1.514 | 2.0 MB | 2.1 MB | 31 |
| jacobi-2d | 827 ms ± 2.2 ms | 196 ms ± 985 µs | 0.236 | 6 | 273 ms | 420 ms | 1.537 | 17.5 MB | 17.6 MB | 4e |
| lu | 722 ms ± 3.9 ms | 268 ms ± 5.7 ms | 0.369 | 6 | 274 ms | 488 ms | 1.779 | 9.5 MB | 9.6 MB | 2f |
| ludcmp | 721 ms ± 2.9 ms | 269 ms ± 2.8 ms | 0.372 | 6 | 288 ms | 517 ms | 1.798 | 9.6 MB | 9.6 MB | 07 |
| mvt | 191 ms ± 6.8 ms | 183 ms ± 7.4 ms | 0.966 | 16 | 291 ms | 460 ms | 1.583 | 258 MB | 258 MB | 58 |
| nussinov | 995 ms ± 3.4 ms | 988 ms ± 7.5 ms | 0.991 | 6 | 265 ms | 398 ms | 1.501 | 33.6 MB | 33.6 MB | 36 |
| seidel-2d | 973 ms ± 1.8 ms | 954 ms ± 107 µs | 0.982 | 6 | 264 ms | 406 ms | 1.536 | 5.6 MB | 5.6 MB | 43 |
| symm | 380 ms ± 2.5 ms | 378 ms ± 3.2 ms | 0.994 | 8 | 282 ms | 433 ms | 1.536 | 21.6 MB | 21.6 MB | 2c |
| syr2k | 543 ms ± 2.0 ms | 504 ms ± 2.2 ms | 0.929 | 6 | 286 ms | 456 ms | 1.595 | 25.5 MB | 25.6 MB | 42 |
| syrk | 771 ms ± 2.6 ms | 754 ms ± 1.5 ms | 0.978 | 6 | 277 ms | 433 ms | 1.567 | 33.5 MB | 33.6 MB | 45 |
| trisolv | 41.4 ms ± 168 µs | 34.7 ms ± 193 µs | 0.838 | 68 | 264 ms | 386 ms | 1.463 | 258 MB | 258 MB | 21 |
| trmm | 365 ms ± 51.3 ms | 303 ms ± 123 µs | 0.853 | 8 | 272 ms | 415 ms | 1.525 | 13.6 MB | 13.6 MB | 41 |

</details>

<details><summary>respelled (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| exprtree | 3.1 ms ± 44 µs | 2.1 ms ± 99 µs | 0.690 | 238 | 244 ms | 352 ms | 1.445 | 1.8 MB | 1.6 MB | 4c |
| factorial | 48.7 ms ± 61 µs | 48.7 ms ± 33 µs | 1.000 | 60 | 219 ms | 312 ms | 1.425 | 1.5 MB | 1.6 MB | 1f |
| isqrt | 10.7 ms ± 38 µs | 8.0 ms ± 19 µs | 0.749 | 144 | 219 ms | 300 ms | 1.371 | 1.5 MB | 1.6 MB | 0e |
| listops | 1.1 ms ± 30 µs | 1.1 ms ± 21 µs | 0.977 | 290 | 228 ms | 320 ms | 1.400 | 1.6 MB | 1.6 MB | 40 |
| mutual | 11.2 ms ± 229 µs | 10.2 ms ± 72 µs | 0.910 | 106 | 220 ms | 319 ms | 1.453 | 1.5 MB | 1.6 MB | 48 |
| pascal § | 44.6 ms ± 5.3 ms | 1.0 ms ± 24 µs | 0.023 | 66 | 220 ms | 342 ms | 1.551 | 1.5 MB | 1.6 MB | 13 |
| powmod | 55.2 ms ± 40 µs | 54.7 ms ± 37 µs | 0.992 | 54 | 278 ms | 337 ms | 1.215 | 1.5 MB | 1.6 MB | 0d |
| queens/r1 | 4.44 s ± 13.3 ms | 3.68 s ± 5.0 ms | 0.828 | 6 | 264 ms | 376 ms | 1.425 | 1.6 MB | 1.6 MB | 03 |
| queens/r2 | 4.48 s ± 6.5 ms | 3.78 s ± 3.5 ms | 0.845 | 6 | 260 ms | 371 ms | 1.429 | 1.6 MB | 1.7 MB | 20 |
| queens/r3 | 4.40 s ± 19.2 ms | 3.73 s ± 7.8 ms | 0.847 | 6 | 261 ms | 373 ms | 1.427 | 1.7 MB | 1.7 MB | 4a |

</details>

<details><summary>closures (14 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cps/helpers | 313 ms ± 687 µs | 300 ms ± 45 µs | 0.957 | 10 | 247 ms | 358 ms | 1.448 | 1.5 MB | 1.6 MB | 48 |
| cps | 330 ms ± 3.8 ms | 299 ms ± 713 µs | 0.911 | 10 | 253 ms | 365 ms | 1.442 | 1.5 MB | 1.6 MB | 42 |
| delaunay-animation | 4.67 s ± 11.1 ms | 1.16 s ± 954 µs | 0.247 | 6 | 2.31 s | 2.82 s | 1.222 | 185 MB | 180 MB | 51 |
| mapfold | 190 ms ± 1.8 ms | 46.7 ms ± 358 µs | 0.247 | 16 | 251 ms | 351 ms | 1.396 | 1.5 MB | 1.6 MB | 4e |
| palindrome | 3.40 s ± 4.4 ms | 126 ms ± 1.8 ms | 0.037 | 6 | 668 ms | 835 ms | 1.250 | 17.9 MB | 17.6 MB | 2d |
| pfor/helpers | 63.5 ms ± 342 µs | 53.6 ms ± 310 µs | 0.842 | 48 | 268 ms | 402 ms | 1.499 | 258 MB | 258 MB | 03 |
| pfor | 837 ms ± 1.5 ms | 53.4 ms ± 406 µs | 0.064 | 6 | 269 ms | 404 ms | 1.500 | 258 MB | 258 MB | 55 |
| pipeline/helpers | 48.5 ms ± 1.0 ms | 46.9 ms ± 439 µs | 0.973 | 62 | 245 ms | 358 ms | 1.464 | 1.5 MB | 1.6 MB | 16 |
| pipeline | 374 ms ± 2.0 ms | 47.3 ms ± 562 µs | 0.126 | 10 | 257 ms | 360 ms | 1.404 | 1.6 MB | 1.6 MB | 45 |
| search/helpers | 172 ms ± 1.7 ms | 104 ms ± 1.6 ms | 0.611 | 18 | 253 ms | 409 ms | 1.615 | 1.5 MB | 1.6 MB | 13 |
| search | 464 ms ± 1.7 ms | 103 ms ± 841 µs | 0.222 | 8 | 273 ms | 415 ms | 1.519 | 1.5 MB | 1.6 MB | 50 |
| twolevel/helpers | 69.4 ms ± 650 µs | 69.5 ms ± 566 µs | 1.001 | 44 | 234 ms | 330 ms | 1.414 | 1.5 MB | 1.6 MB | 07 |
| twolevel | 422 ms ± 8.1 ms | 70.5 ms ± 385 µs | 0.168 | 8 | 244 ms | 330 ms | 1.352 | 1.6 MB | 1.6 MB | 4b |
| wc | 2.29 s ± 7.4 ms | 126 ms ± 874 µs | 0.055 | 6 | 291 ms | 441 ms | 1.517 | 514 MB | 514 MB | 04 |

</details>

<details><summary>calx (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| csv | 179 ms ± 1.8 ms | 99.1 ms ± 940 µs | 0.552 | 18 |  |  |  | 472 ms | 733 ms | 1.553 | 65.8 MB | 65.8 MB | 39 |
| hashmap | 326 ms ± 2.4 ms | 312 ms ± 3.2 ms | 0.951 | 10 |  |  |  | 468 ms | 903 ms | 1.932 | 214 MB | 214 MB | 1f |
| logs | 165 ms ± 2.2 ms | 138 ms ± 1.4 ms | 0.830 | 20 |  |  |  | 840 ms | 999 ms | 1.189 | 142 MB | 142 MB | 58 |
| objects | 657 ms ± 10.4 ms | 210 ms ± 2.5 ms | 0.317 | 6 |  |  |  | 281 ms | 412 ms | 1.468 | 124 MB | 65.7 MB | 2a |
| parmandel | 1.09 s ± 489 µs | 1.09 s ± 905 µs | 0.999 | 6 | 200 ms ± 349 µs | 200 ms ± 327 µs | 1.003 | 295 ms | 453 ms | 1.539 | 33.5 MB | 33.6 MB | 4a |
| parspectral | 677 ms ± 533 µs | 640 ms ± 689 µs | 0.945 | 6 | 106 ms ± 533 µs | 98.0 ms ± 268 µs | 0.928 | 324 ms | 515 ms | 1.589 | 1.6 MB | 1.7 MB | 4b |
| parsum | 531 ms ± 349 µs | 530 ms ± 158 µs | 1.000 | 6 | 77.6 ms ± 277 µs | 77.8 ms ± 501 µs | 1.001 | 285 ms | 435 ms | 1.524 | 1.5 MB | 1.6 MB | 4c |
| sort | 1.14 s ± 4.5 ms | 1.15 s ± 948 µs | 1.004 | 6 |  |  |  | 459 ms | 816 ms | 1.779 | 222 MB | 222 MB | 47 |
| text | 123 ms ± 1.6 ms | 128 ms ± 2.0 ms | 1.034 | 24 |  |  |  | 356 ms | 541 ms | 1.521 | 386 MB | 386 MB | 3d |
| wordcount | 118 ms ± 1.3 ms | 115 ms ± 1.2 ms | 0.971 | 26 |  |  |  | 412 ms | 657 ms | 1.594 | 71.6 MB | 71.8 MB | 20 |

</details>

<details><summary>scimark (5 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fft | 918 ms ± 3.8 ms | 899 ms ± 2.7 ms | 0.978 | 6 | 290 ms | 454 ms | 1.564 | 1.6 MB | 1.6 MB | 12 |
| lu | 885 ms ± 3.9 ms | 241 ms ± 1.2 ms | 0.272 | 6 | 369 ms | 612 ms | 1.660 | 1.7 MB | 1.8 MB | 41 |
| monte-carlo | 633 ms ± 1.4 ms | 632 ms ± 1.1 ms | 0.999 | 6 | 284 ms | 425 ms | 1.499 | 1.6 MB | 1.6 MB | 39 |
| sor | 888 ms ± 831 µs | 836 ms ± 51 µs | 0.941 | 6 | 278 ms | 440 ms | 1.584 | 1.6 MB | 1.7 MB | 2e |
| sparse-matmult | 999 ms ± 2.4 ms | 1.00 s ± 42.1 ms | 0.989 | 6 | 291 ms | 458 ms | 1.576 | 1.6 MB | 1.7 MB | 2b |

</details>

<details><summary>tacle (57 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| adpcm_dec | 1.05 s ± 880 µs | 540 ms ± 2.3 ms | 0.512 | 6 | 420 ms | 656 ms | 1.560 | 1.6 MB | 1.6 MB | 47 |
| adpcm_enc | 1.08 s ± 2.3 ms | 635 ms ± 2.0 ms | 0.589 | 6 | 454 ms | 682 ms | 1.504 | 1.6 MB | 1.6 MB | 46 |
| ammunition | 965 ms ± 6.9 ms | 510 ms ± 2.4 ms | 0.527 | 6 | 1.35 s | 3.28 s | 2.437 | 1.7 MB | 1.7 MB | 49 |
| anagram | 982 ms ± 1.7 ms | 586 ms ± 1.6 ms | 0.596 | 6 | 952 ms | 889 ms | 0.934 | 2.2 MB | 1.9 MB | 2a |
| audiobeam | 988 ms ± 2.0 ms | 745 ms ± 1.7 ms | 0.753 | 6 | 1.59 s | 1.15 s | 0.720 | 3.1 MB | 1.8 MB | 1b |
| binarysearch | 1.01 s ± 5.6 ms | 632 ms ± 3.7 ms | 0.628 | 6 | 266 ms | 393 ms | 1.480 | 1.6 MB | 1.6 MB | 09 |
| bitcount | 1.01 s ± 3.3 ms | 908 ms ± 1.9 ms | 0.900 | 6 | 317 ms | 441 ms | 1.388 | 1.6 MB | 1.6 MB | 54 |
| bitonic | 972 ms ± 8.3 ms | 618 ms ± 8.7 ms | 0.639 | 6 | 278 ms | 409 ms | 1.470 | 1.6 MB | 1.6 MB | 35 |
| bsort | 1.00 s ± 8.6 ms | 1.01 s ± 7.1 ms | 1.006 | 6 | 270 ms | 425 ms | 1.571 | 1.6 MB | 1.6 MB | 3f |
| cjpeg_transupp | 939 ms ± 2.6 ms | 696 ms ± 3.6 ms | 0.742 | 6 | 1.26 s | 1.73 s | 1.367 | 1.7 MB | 1.7 MB | 52 |
| cjpeg_wrbmp | 1.05 s ± 3.9 ms | 918 ms ± 5.4 ms | 0.877 | 6 | 359 ms | 478 ms | 1.334 | 1.6 MB | 1.6 MB | 53 |
| complex_updates | 891 ms ± 8.1 ms | 501 ms ± 2.4 ms | 0.564 | 6 | 296 ms | 461 ms | 1.558 | 1.6 MB | 1.6 MB | 2d |
| cosf | 937 ms ± 3.0 ms | 801 ms ± 2.8 ms | 0.855 | 6 | 304 ms | 439 ms | 1.446 | 1.6 MB | 1.6 MB | 40 |
| countnegative | 1.05 s ± 3.6 ms | 647 ms ± 3.1 ms | 0.618 | 6 | 263 ms | 412 ms | 1.565 | 1.5 MB | 1.6 MB | 4c |
| cubic | 913 ms ± 4.0 ms | 758 ms ± 2.4 ms | 0.830 | 6 | 430 ms | 602 ms | 1.400 | 1.6 MB | 1.6 MB | 4b |
| debie | 1.08 s ± 30.4 ms | 594 ms ± 1.4 ms | 0.554 | 6 | 13.82 s | 19.65 s | 1.421 | 3.6 MB | 3.1 MB | 55 |
| deg2rad | 849 ms ± 127 µs | 849 ms ± 575 µs | 1.000 | 6 | 242 ms | 359 ms | 1.482 | 1.5 MB | 1.6 MB | 3a |
| dijkstra | 1.07 s ± 2.5 ms | 760 ms ± 1.6 ms | 0.713 | 6 | 916 ms | 733 ms | 0.801 | 2.2 MB | 1.7 MB | 33 |
| fac | 1.06 s ± 18.2 ms | 1.04 s ± 21.6 ms | 0.976 | 6 | 248 ms | 365 ms | 1.471 | 1.5 MB | 1.6 MB | 48 |
| fft | 913 ms ± 1.9 ms | 837 ms ± 2.8 ms | 0.916 | 6 | 780 ms | 847 ms | 1.085 | 2.2 MB | 1.8 MB | 0e |
| filterbank | 799 ms ± 108 µs | 258 ms ± 2.0 ms | 0.323 | 6 | 369 ms | 647 ms | 1.754 | 1.6 MB | 1.6 MB | 04 |
| fir2dim | 984 ms ± 21.6 ms | 227 ms ± 2.1 ms | 0.227 | 6 | 297 ms | 476 ms | 1.604 | 1.6 MB | 1.6 MB | 3e |
| fmref | 1.00 s ± 1.9 ms | 849 ms ± 5.3 ms | 0.848 | 6 | 542 ms | 805 ms | 1.484 | 1.7 MB | 1.7 MB | 13 |
| g723_enc | 1.06 s ± 3.3 ms | 386 ms ± 2.3 ms | 0.363 | 6 | 425 ms | 665 ms | 1.564 | 1.5 MB | 1.6 MB | 30 |
| gsm_dec | 1.05 s ± 4.7 ms | 914 ms ± 4.0 ms | 0.868 | 6 | 896 ms | 1.16 s | 1.290 | 2.0 MB | 1.7 MB | 0f |
| gsm_enc | 1.02 s ± 7.4 ms | 900 ms ± 1.7 ms | 0.883 | 6 | 1.06 s | 1.65 s | 1.564 | 2.3 MB | 1.8 MB | 15 |
| h264_dec | 1.03 s ± 3.8 ms | 1.02 s ± 3.5 ms | 0.990 | 6 | 581 ms | 746 ms | 1.283 | 2.0 MB | 1.8 MB | 16 |
| huff_dec | 1.01 s ± 8.8 ms | 692 ms ± 9.0 ms | 0.685 | 6 | 365 ms | 549 ms | 1.505 | 1.6 MB | 1.6 MB | 1c |
| huff_enc | 942 ms ± 3.6 ms | 842 ms ± 4.7 ms | 0.892 | 6 | 404 ms | 576 ms | 1.425 | 1.6 MB | 1.6 MB | 21 |
| iir | 1.04 s ± 2.6 ms | 698 ms ± 3.1 ms | 0.668 | 6 | 268 ms | 424 ms | 1.583 | 1.6 MB | 1.6 MB | 42 |
| insertsort | 1.01 s ± 8.3 ms | 529 ms ± 1.5 ms | 0.525 | 6 | 268 ms | 409 ms | 1.527 | 1.6 MB | 1.6 MB | 5c |
| isqrt | 1.01 s ± 353 µs | 816 ms ± 502 µs | 0.807 | 6 | 250 ms | 364 ms | 1.459 | 1.5 MB | 1.6 MB | 1f |
| jfdctint | 980 ms ± 329 µs | 1.01 s ± 128 µs | 1.035 | 6 | 327 ms | 580 ms | 1.773 | 1.6 MB | 1.6 MB | 43 |
| lift | 981 ms ± 2.6 ms | 307 ms ± 1.8 ms | 0.311 | 6 | 518 ms | 747 ms | 1.443 | 1.6 MB | 1.6 MB | 32 |
| lms | 905 ms ± 3.9 ms | 810 ms ± 122 ms | 0.839 | 6 | 316 ms | 515 ms | 1.629 | 1.6 MB | 1.7 MB | 44 |
| ludcmp | 923 ms ± 8.2 ms | 282 ms ± 3.5 ms | 0.304 | 6 | 320 ms | 480 ms | 1.502 | 1.6 MB | 1.6 MB | 2c |
| matrix1 | 1.05 s ± 2.1 ms | 531 ms ± 5.7 ms | 0.506 | 6 | 267 ms | 433 ms | 1.626 | 1.6 MB | 1.6 MB | 2f |
| md5 | 949 ms ± 3.7 ms | 777 ms ± 4.2 ms | 0.820 | 6 | 413 ms | 774 ms | 1.872 | 1.6 MB | 1.6 MB | 0d |
| minver | 991 ms ± 2.3 ms | 659 ms ± 3.0 ms | 0.664 | 6 | 341 ms | 518 ms | 1.522 | 1.6 MB | 1.6 MB | 3c |
| mpeg2 | 965 ms ± 2.3 ms | 907 ms ± 1.8 ms | 0.940 | 6 | 5.32 s | 4.83 s | 0.908 | 7.6 MB | 2.5 MB | 31 |
| ndes | 1.03 s ± 2.1 ms | 868 ms ± 2.3 ms | 0.845 | 6 | 430 ms | 684 ms | 1.592 | 1.6 MB | 1.6 MB | 4e |
| papabench/autopilot | 1.02 s ± 16.5 ms | 285 ms ± 1.2 ms | 0.280 | 6 | 5.17 s | 4.55 s | 0.881 | 2.2 MB | 1.8 MB | 07 |
| papabench/fly_by_wire | 833 ms ± 5.2 ms | 335 ms ± 4.2 ms | 0.401 | 6 | 2.17 s | 2.24 s | 1.031 | 1.6 MB | 1.6 MB | 27 |
| petrinet | 1.02 s ± 1.7 ms | 255 ms ± 2.9 ms | 0.249 | 6 | 313 ms | 473 ms | 1.512 | 1.5 MB | 1.6 MB | 02 |
| pm | 1.02 s ± 2.8 ms | 977 ms ± 2.9 ms | 0.959 | 6 | 788 ms | 1.06 s | 1.347 | 1.9 MB | 1.8 MB | 23 |
| powerwindow | 969 ms ± 3.8 ms | 993 ms ± 1.7 ms | 1.023 | 6 | 1.50 s | 2.18 s | 1.459 | 2.0 MB | 1.9 MB | 45 |
| prime | 1.02 s ± 34.6 ms | 648 ms ± 28.0 ms | 0.638 | 6 | 252 ms | 370 ms | 1.470 | 1.5 MB | 1.6 MB | 57 |
| quicksort | 1.06 s ± 3.1 ms | 787 ms ± 3.3 ms | 0.746 | 6 | 1.14 s | 894 ms | 0.784 | 2.6 MB | 1.8 MB | 42 |
| rad2deg | 838 ms ± 161 µs | 818 ms ± 342 µs | 0.975 | 6 | 243 ms | 360 ms | 1.480 | 1.5 MB | 1.6 MB | 18 |
| recursion | 985 ms ± 15.2 ms | 831 ms ± 8.1 ms | 0.842 | 6 | 248 ms | 361 ms | 1.458 | 1.5 MB | 1.6 MB | 14 |
| rijndael_dec | 1.04 s ± 3.8 ms | 943 ms ± 4.3 ms | 0.908 | 6 | 2.24 s | 1.46 s | 0.652 | 3.9 MB | 2.0 MB | 19 |
| rijndael_enc | 1.06 s ± 2.6 ms | 955 ms ± 4.7 ms | 0.897 | 6 | 1.47 s | 1.26 s | 0.856 | 2.8 MB | 1.8 MB | 50 |
| rosace/thread1 | 624 ms ± 311 µs | 618 ms ± 80 µs | 0.990 | 6 | 285 ms | 411 ms | 1.445 | 1.5 MB | 1.6 MB | 45 |
| rosace/thread2 | 774 ms ± 27.5 ms | 571 ms ± 498 µs | 0.753 | 6 | 863 ms | 613 ms | 0.710 | 1.6 MB | 1.6 MB | 26 |
| sha | 867 ms ± 1.8 ms | 673 ms ± 5.0 ms | 0.777 | 6 | 1.30 s | 1.10 s | 0.848 | 2.8 MB | 1.9 MB | 05 |
| st | 905 ms ± 259 µs | 940 ms ± 108 µs | 1.039 | 6 | 288 ms | 411 ms | 1.426 | 1.5 MB | 1.6 MB | 46 |
| statemate | 1.11 s ± 9.4 ms | 923 ms ± 5.0 ms | 0.830 | 6 | 3.70 s | 2.25 s | 0.608 | 1.6 MB | 1.6 MB | 43 |

</details>

<details><summary>operf-micro (37 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| almabench | 1.10 s ± 1.1 ms | 772 ms ± 460 µs | 0.701 | 6 | 524 ms | 655 ms | 1.251 | 1.6 MB | 1.7 MB | 14 |
| bdd | 1.59 s ± 10.3 ms | 1.27 s ± 3.5 ms | 0.802 | 6 | 434 ms | 658 ms | 1.517 | 3.6 MB | 3.7 MB | 39 |
| bigarray_rev | 963 ms ± 6.7 ms | 367 ms ± 798 µs | 0.381 | 6 | 262 ms | 420 ms | 1.606 | 65.6 MB | 65.7 MB | 30 |
| boyer | 1.67 s ± 11.8 ms | 1.47 s ± 8.3 ms | 0.879 | 6 | 411 ms | 597 ms | 1.452 | 2.8 MB | 2.8 MB | 2a |
| fft | 1.08 s ± 1.5 ms | 1.07 s ± 2.4 ms | 0.987 | 6 | 314 ms | 497 ms | 1.582 | 17.6 MB | 17.6 MB | 4e |
| fibonnaci | 1.03 s ± 16.8 ms | 1.02 s ± 4.6 ms | 0.998 | 6 | 252 ms | 368 ms | 1.462 | 1.5 MB | 1.6 MB | 38 |
| hamming | 1.06 s ± 12.3 ms | 939 ms ± 5.6 ms | 0.887 | 6 | 358 ms | 548 ms | 1.529 | 2.6 MB | 2.8 MB | 31 |
| kahan_sum/array_fold | 1.17 s ± 516 µs | 1.19 s ± 1.2 ms | 1.017 | 6 | 260 ms | 397 ms | 1.529 | 5.6 MB | 5.6 MB | 03 |
| kahan_sum/baseline | 1.17 s ± 585 µs | 1.16 s ± 521 µs | 0.991 | 6 | 259 ms | 395 ms | 1.525 | 5.6 MB | 5.6 MB | 20 |
| kb | 1.82 s ± 7.6 ms | 1.53 s ± 2.5 ms | 0.838 | 6 | 577 ms | 749 ms | 1.298 | 1.6 MB | 1.8 MB | 16 |
| lens/lens | 970 ms ± 5.0 ms | 1000 ms ± 4.3 ms | 1.030 | 6 | 287 ms | 425 ms | 1.481 | 1.5 MB | 1.6 MB | 3e |
| list/fold_left | 995 ms ± 12.2 ms | 986 ms ± 14.1 ms | 0.988 | 6 | 250 ms | 387 ms | 1.548 | 16.8 MB | 16.9 MB | 45 |
| list/fold_left_float | 977 ms ± 5.3 ms | 976 ms ± 8.0 ms | 1.002 | 6 | 252 ms | 384 ms | 1.522 | 16.8 MB | 16.9 MB | 2c |
| list/interval/direct | 1.25 s ± 18.7 ms | 713 ms ± 6.4 ms | 0.571 | 6 | 259 ms | 404 ms | 1.558 | 32.1 MB | 16.9 MB | 43 |
| list/interval/tail_rec | 1.08 s ± 21.6 ms | 623 ms ± 2.4 ms | 0.573 | 6 | 260 ms | 410 ms | 1.574 | 16.8 MB | 16.9 MB | 57 |
| list/map/direct | 1.32 s ± 19.1 ms | 780 ms ± 4.7 ms | 0.592 | 6 | 260 ms | 408 ms | 1.569 | 47.3 MB | 32.2 MB | 13 |
| list/map/tail_rec | 1.28 s ± 12.8 ms | 816 ms ± 10.8 ms | 0.636 | 6 | 260 ms | 399 ms | 1.532 | 32.1 MB | 32.2 MB | 48 |
| list/rev | 1.17 s ± 16.0 ms | 716 ms ± 5.4 ms | 0.613 | 6 | 260 ms | 400 ms | 1.540 | 32.1 MB | 32.1 MB | 42 |
| list/rev_map | 1.17 s ± 8.0 ms | 681 ms ± 4.8 ms | 0.584 | 6 | 257 ms | 397 ms | 1.547 | 32.1 MB | 32.1 MB | 07 |
| nucleic | 773 ms ± 2.1 ms | 346 ms ± 985 µs | 0.447 | 6 | 4.11 s | 1.33 s | 0.323 | 2.6 MB | 2.1 MB | 50 |
| nullable_array | 816 ms ± 5.5 ms | 534 ms ± 1.4 ms | 0.655 | 6 | 270 ms | 437 ms | 1.617 | 4.1 MB | 4.1 MB | 4b |
| nullable_array/walk/walk | 916 ms ± 39.3 ms | 868 ms ± 6.0 ms | 0.937 | 6 | 269 ms | 420 ms | 1.557 | 4.1 MB | 4.1 MB | 58 |
| nullable_array/walk/walk_k | 2.08 s ± 13.4 ms | 878 ms ± 21.8 ms | 0.421 | 6 | 272 ms | 414 ms | 1.523 | 5.6 MB | 4.1 MB | 09 |
| num_analysis/fft | 1.52 s ± 2.6 ms | 1.46 s ± 2.4 ms | 0.964 | 6 | 305 ms | 455 ms | 1.494 | 21.6 MB | 21.7 MB | 55 |
| num_analysis/k_means | 1.06 s ± 1.5 ms | 1.05 s ± 2.0 ms | 0.987 | 6 | 2.07 s | 2.30 s | 1.110 | 2.2 MB | 2.3 MB | 3b |
| num_analysis/levinson_durbin | 1.10 s ± 1.8 ms | 836 ms ± 258 µs | 0.763 | 6 | 6.91 s | 4.47 s | 0.647 | 2.9 MB | 2.9 MB | 22 |
| num_analysis/lu_decomposition | 1.06 s ± 1.0 ms | 967 ms ± 2.6 ms | 0.910 | 6 | 2.82 s | 2.90 s | 1.028 | 35.1 MB | 35.2 MB | 56 |
| num_analysis/naive_multilayer | 730 ms ± 2.0 ms | 649 ms ± 1.9 ms | 0.888 | 6 | 3.27 s | 3.31 s | 1.015 | 2.8 MB | 2.8 MB | 3d |
| num_analysis/rnd_access | 715 ms ± 232 µs | 661 ms ± 989 µs | 0.924 | 6 | 267 ms | 417 ms | 1.561 | 5.5 MB | 5.6 MB | 28 |
| num_analysis/simple_access | 1.04 s ± 1.6 ms | 790 ms ± 3.1 ms | 0.761 | 6 | 258 ms | 389 ms | 1.512 | 65.6 MB | 65.6 MB | 4a |
| sequence/flat_map_fold | 891 ms ± 1.6 ms | 892 ms ± 2.3 ms | 1.001 | 6 | 239 ms | 344 ms | 1.437 | 1.5 MB | 1.6 MB | 53 |
| sieve | 1.19 s ± 4.2 ms | 1.19 s ± 4.8 ms | 0.999 | 6 | 274 ms | 418 ms | 1.527 | 3.5 MB | 3.6 MB | 52 |
| vector_functor/vec2_record/direct | 1.04 s ± 712 µs | 1.04 s ± 825 µs | 0.999 | 6 | 242 ms | 345 ms | 1.425 | 1.5 MB | 1.6 MB | 2e |
| vector_functor/vec2_record/functor | 1.04 s ± 469 µs | 1.04 s ± 270 µs | 1.000 | 6 | 243 ms | 348 ms | 1.431 | 1.5 MB | 1.6 MB | 46 |
| vector_functor/vec2_tuple | 1.04 s ± 725 µs | 1.04 s ± 3.0 ms | 1.000 | 6 | 245 ms | 350 ms | 1.431 | 1.5 MB | 1.6 MB | 49 |
| vector_functor/vec3_record | 1.06 s ± 237 µs | 1.06 s ± 3.3 ms | 1.000 | 6 | 243 ms | 346 ms | 1.425 | 1.5 MB | 1.6 MB | 1b |
| vector_functor/vec3_tuple | 1.06 s ± 1.3 ms | 1.06 s ± 640 µs | 1.002 | 6 | 246 ms | 348 ms | 1.412 | 1.5 MB | 1.6 MB | 35 |

</details>

## Demos

[bend2-tar-demo](https://github.com/nicolas-abril/bend2-tar-demo) `d1fe1e3d` (with bend2-libs `c3edbabb`) on the Silesia corpus (12 files, 202 MB; both builds write the same 68,215,186-byte archive, and extraction restores the corpus). [CardDemo](https://github.com/nicolas-abril/bend-migrations) (bend-migrations `427257ad`): the batch chain on its b40k and b250k datasets, every output file identical; step times are medians of the chain's own step log over 8 chains per side.

| demo | run time | peak RSS | compile (emit + clang) | binary |
|---|---:|---:|---:|---:|
| tar: create, list, extract at 1 and 10 threads | 0.72× | 1.02× | 1.90× (emit 1.79×, clang 1.91×) | 1.79× |
| CardDemo chain, b40k / b250k | 0.73× / 0.72× | 1.00× | 1.20× (emit 3.02×, clang 0.87×) | 0.91× |
| CardDemo Bend steps, b40k / b250k (4 steps each) | 0.53× / 0.52× | 1.00× | | |

<details><summary>All demo cells</summary>

| demo | cell | main | int | × | runs/side | RSS main | RSS int | node |
|---|---|---:|---:|---:|---:|---:|---:|---|
| card | b250k | 10.82 s ± 264 ms | 7.72 s ± 125 ms | 0.718 | 6 | 2211 MB | 2211 MB | cluster-0a |
| card | b250k 1-posttran | 1.26 s | 738 ms | 0.585 | 8 | | | cluster-0a |
| card | b250k 2-intcalc | 156 ms | 113 ms | 0.721 | 8 | | | cluster-0a |
| card | b250k 5-creastmt | 3.30 s | 1.43 s | 0.433 | 8 | | | cluster-0a |
| card | b250k 6-tranrept | 1.12 s | 434 ms | 0.387 | 8 | | | cluster-0a |
| card | b250k posttran peak RSS | 2211 MB | 2211 MB | 1.000 | 1 | | | cluster-0a |
| card | b250k intcalc peak RSS | 516 MB | 516 MB | 1.000 | 1 | | | cluster-0a |
| card | b250k creastmt peak RSS | 1082 MB | 1082 MB | 1.000 | 1 | | | cluster-0a |
| card | b250k tranrept peak RSS | 1732 MB | 1732 MB | 1.000 | 1 | | | cluster-0a |
| card | b40k | 3.25 s ± 58.4 ms | 2.35 s ± 63.8 ms | 0.727 | 6 | 432 MB | 432 MB | cluster-0b |
| card | b40k 1-posttran | 222 ms | 125 ms | 0.562 | 8 | | | cluster-0b |
| card | b40k 2-intcalc | 66.9 ms | 49.1 ms | 0.735 | 8 | | | cluster-0b |
| card | b40k 5-creastmt | 1.13 s | 570 ms | 0.504 | 8 | | | cluster-0b |
| card | b40k 6-tranrept | 335 ms | 123 ms | 0.368 | 8 | | | cluster-0b |
| card | b40k posttran peak RSS | 231 MB | 231 MB | 1.000 | 1 | | | cluster-0b |
| card | b40k intcalc peak RSS | 157 MB | 157 MB | 1.000 | 1 | | | cluster-0b |
| card | b40k creastmt peak RSS | 314 MB | 314 MB | 1.000 | 1 | | | cluster-0b |
| card | b40k tranrept peak RSS | 432 MB | 432 MB | 1.000 | 1 | | | cluster-0b |
| card | emit | 479 ms ± 7.4 ms | 1.45 s ± 19.0 ms | 3.019 | 6 | 398 MB | 905 MB | cluster-0d |
| card | cc | 2.71 s ± 8.6 ms | 2.37 s ± 8.3 ms | 0.875 | 6 | 437 MB | 394 MB | cluster-0d |
| card | binary size | 645496 B | 585800 B | 0.908 | | | | |
| card | C size | 2348636 B | 2300764 B | 0.980 | | | | |
| tar | emit | 1.19 s ± 9.9 ms | 2.15 s ± 22.3 ms | 1.793 | 6 | 893 MB | 1121 MB | cluster-0c |
| tar | cc | 9.90 s ± 68.9 ms | 18.92 s ± 47.6 ms | 1.910 | 6 | 783 MB | 1075 MB | cluster-0c |
| tar | binary size | 1517128 B | 2713240 B | 1.788 | | | | |
| tar | C size | 4458298 B | 4336756 B | 0.973 | | | | |
| tar | create1 | 3.30 s ± 16.2 ms | 2.58 s ± 8.5 ms | 0.782 | 6 | 8.6 MB | 8.8 MB | cluster-32 |
| tar | create10 | 712 ms ± 5.3 ms | 570 ms ± 2.3 ms | 0.801 | 6 | 59.9 MB | 60.4 MB | cluster-03 |
| tar | extract1 | 786 ms ± 2.7 ms | 539 ms ± 1.1 ms | 0.686 | 6 | 4.7 MB | 4.9 MB | cluster-07 |
| tar | extract10 | 786 ms ± 13.0 ms | 538 ms ± 1.8 ms | 0.688 | 6 | 4.7 MB | 4.9 MB | cluster-09 |
| tar | list1 | 766 ms ± 4.1 ms | 522 ms ± 2.7 ms | 0.681 | 6 | 4.6 MB | 4.6 MB | cluster-33 |
| tar | list10 | 767 ms ± 6.1 ms | 523 ms ± 575 µs | 0.683 | 6 | 4.6 MB | 4.7 MB | cluster-05 |

</details>

## Method

- Machines: Cluster Mac minis (Apple M4, 4 performance + 6 efficiency cores, 16 GB), macOS 26.5.2, Apple clang 21.0.0, bun 1.3.14. 82 nodes; nodes with a 1-minute load ≥ 2 or another user's process over 50% CPU were skipped. 21 jobs that met other load, were noisy or showed a loss were rerun and the rerun is the one kept (run times agreed within 3%, except polybench trmm, 0.76 then 0.85, and covariance, 0.32 then 0.30).
- Timing: [hyperfine](https://github.com/sharkdp/hyperfine) 1.20.0, `-N --warmup 1 --export-json`. Each benchmark is one job on one node: both compilers build there, then four rounds in the order main, integration, integration, main. At least 6 runs per side; cells under 0.3 s get at least 10 runs and 3 s. Peak RSS is hyperfine's per-run `ru_maxrss`, median. Placement sweeps build each side 16 times with 4 to 64 bytes of `nop`s before the segments, run them interleaved, and take the median over the positions of the ratio. Causes are from timing commits of integration's first-parent history on one node.
- Commands: Collection: emit `bun bend2/main.ts P.bend -o x.c`, clang `cc -std=c11 -O3 -w x.c -lpthread -lm` (bend-benchmarks' `tools/run.py`), run `./x +RTS --threads 1 --gpu off` (and `--threads 10` for the parallel ports), outputs checked against `expected.txt` up to trailing newlines. Perf gate: `gates/perf.ts`'s builds and flags (16 threads for PAR, the Metal build for GPU). Demos: built as `bend x.bend -o x` builds them; tar with `BENDRTS="--threads 1|10"`; CardDemo with `bend/run-chain.sh` on one thread.
- Data and scripts: [`bench/integration-data/`](bench/integration-data/): `data.json` (every timed run), `cells.json` (summaries, checks, node, load, instructions), `sweeps.jsonl` (the sweeps and the timed commits), `compile.json` (the checker and emit runs at `839d8b5a`), `nodes.txt`, and the scripts `drive.ts` (packs both compilers, hyperfine and the programs and sends jobs through `gates/_lib.ts`), `nodejob.py` (one job on a node), `cmp.ts`, `nodecmp.py` and `cmpsum.py` (sweeps and commits), `analyze.py` and `make_doc.py` (these tables), `cleanup.ts`.

## Changes

Every open fork PR in `opt/integration`, by area. Each is on `main` unless marked stacked; PRs folded into a later one are in parentheses after it.

### Calls, returns and spins
- [#14](https://github.com/nicolas-abril/bend/pull/14) continuations with the same code are one segment, so a return through them has one target. On `main` the device keeps the copies' cases (symreg's Metal program is 1.10x slower without them); here its switch is split in parts and that makes no difference, so only the test is in.
- [#81](https://github.com/nicolas-abril/bend/pull/81) segments with the same code are one segment, of any kind (closures, continuations, def entries), to a fixpoint.
- [#64](https://github.com/nicolas-abril/bend/pull/64) call returns: a call its callee answers at once runs the continuation in place; fork-free segments drop the seq test; answering arms copied where the jump they save is a call (replaces #19, #20, #45).
- [#17](https://github.com/nicolas-abril/bend/pull/17) a statement's call unfolds into a def that is not flat.
- [#22](https://github.com/nicolas-abril/bend/pull/22) defs that tail-call each other in a cycle run as one loop; a flat call among arguments is cut ahead of its statement (2026-12-17: on integration kostya/bf 0.28x and clbg/k-nucleotide 0.62x the cycles, the collection 0.993x; the tables above predate it). It carries #33's change on `main`. Its rule that the host inlines a spin short for the words its call passes through memory is not here: HOT does that, and on top of it an earlier form of the rule cost ocaml-nbody 1.13x and gsm_enc 4.5x of clang's time. Since 2026-12-17 its hidden count is here too (a literal Nat count entering an innermost tail cycle goes through an empty asm when it times the cycle's terms passes 12288, so clang runtime-unrolls the loop): 15 programs emit other C, 0.982x the cycles over them at 1 thread (tacle/filterbank 0.867x, pm 0.900x, lms 0.967x), none slower by over 3%, 0.996x at 10 threads over the 4 ports among them; device C unchanged. Since 2026-12-17 (`90ae217c`) a cycle's calls are counted by the rows the emitter makes, so a call in the default arm of a match on one U32 literal counts once, not 32 times (tacle/debie's `Read_AD` cycle now has a head: 1.6x of its gain with #53's fix of the same day).
- [#36](https://github.com/nicolas-abril/bend/pull/36) parameters a cycle passes along unchanged go as one node.
- [#18](https://github.com/nicolas-abril/bend/pull/18) a def whose tail adds calls to itself carries the sum in a parameter.
- [#30](https://github.com/nicolas-abril/bend/pull/30) tail recursion modulo context: a constructor field filled by the call, and any associative op carried; a filter's step, and a hole behind a call that may drop nodes, keep their frames.
- [#21](https://github.com/nicolas-abril/bend/pull/21) a call whose arguments a recursion never changes is computed once (this is the #2180 harness hoist; see "set apart").
- [#25](https://github.com/nicolas-abril/bend/pull/25) a let of U32 operations moves below a non-tail call that does not read it.
- [#53](https://github.com/nicolas-abril/bend/pull/53) one specializer, forced inlining and splits. A call copies its callee for the lambdas and constants it passes. A loop's large or looping spin calls are HOT, as are the one-site calls in the spins they copy, under a growth cap per segment; no HOT call copies a spin of over 96 words, and a body of over 2,048 lines, or a loop grown past 4,096, stays a call; so does, in a worklist segment, a spin grown past 4,096 lines with every HOT call under it (2026-12-18, `2602c111`: tar's clang 17.7 to 14.9 s, binary 2.51 to 2.22 MB, run time 1.00x, archives identical; pidigits and mpeg2 emit other C at 1.00x). A call on a Bool or a record of Bools whose match does work is split (replaces #2, #31, #52; folds in #59, which replaced #13, #38, #40, and #60 with #73). In the worklist switch, a one-site callee of over 16,384 terms stays a call; into a spin it is still inlined (a24e3db6 with 3a9585ea, ported as a whole). A def's copies stop at 4,096 terms in all, counted as the emitter meets them (a literal match is its rows), with no cap on their count or the def's size (2026-12-17, `65a909e3`: tacle/debie's bind combinators, 83 and 73 sites, and a four-line U32 match of 9,201 term nodes kept their closures before; with #22's fix of the same day debie runs 0.214x the cycles over 16 positions; regex-redux and delaunay-animation emit other C at 1.00x, tar's C changes at 1.00x with identical archives, CardDemo's C is unchanged). Since 2026-12-23 (`62aeffbb`) a copy for the lambdas of a def of at most 64 lines that does not call itself and names each lambda once is made outside that bound: it has one call, which clang inlines (bend-assist's `br(T, c, u => A, u => B)`, 28 lines and about 13k sites, had about 146 copies and left the rest closures; structural_search_drv's C 11.20 to 9.73 MB, closures 878 to 120, its corpora 0.948x the instructions; deduce_cand_eq_drv's C 23.18 to 18.81 MB, 0.836x the instructions, its front end 1.10x the CPU and 2.73 to 2.98 GB). Put in place as a term instead, a match in an operand is a closure and a field substituted for a `+` binder loses its copies (debie). The benchmarks' C is unchanged.
- [#66](https://github.com/nicolas-abril/bend/pull/66) calls on closed arguments run at compile time; a call through a match of constants takes a copy answering its values (replaces #47). Since 2026-12-18 a call folds only if a strict run of it would not stop: the compile-time run is lazy, so a Nat past 2^48-1 it read in part (a comparison, a low digit, a sub's right side) answered on the C lane where main and the other lanes stop (452 of 15,555 fuzz runs). Every cell the run makes or passes on is now read in full, Nats to their end, with fuel of its own, skipping cells that reach no def that builds a Nat. #53 is what exposes it here: its closure pass gives cf_book typed bodies, whose plain annotation types pass cf_call's type test (on #66 alone the types are cells and almost no call runs). Fuzz (178 programs, 15,555 runs, C/JS/interpreter) and 1,600 closed U32/Nat/F32 edge cases: integration equals main on every lane. No benchmark, tar or CardDemo C changes; 4 tests fold less (nat_native, nat_min_max, drop_fall, literal_rows_cubic: same output). Emit 1.01x over the benchmarks (autopilot 1.11x). Since 2026-12-18 (later) a value nobody reads does not stop the fold (the owner's call: the termination checker takes it as not run): a cell the run did not read, taken only by lambdas that never name it (an argument its def ignores, a field its match drops), is skipped; an argument a match passes on to its arms is still read in full. Fuzz: the C lane now answers on 2 of the 15,555 runs where main stops, both an argument the callee never names (b3_f37_1, `h0(w64m(), w48())`); genu's 1,600 runs equal main. Only the dropped tests' C changes.
- [#68](https://github.com/nicolas-abril/bend/pull/68) memoize pure self-recursive defs on small word domains through a table (stacked on #63; replaces #54).
- [#90](https://github.com/nicolas-abril/bend/pull/90) a flat generic def called at closed type arguments that make a parameter or its result a record runs as a copy at that instance, elaborated again, so it takes and returns the record's words (#1588's per-instance spins, lost in #1817: bendlang/bend#2375); copies of copies stop at 2 generations, a word instance gets none. Here the copies are made after the book passes and, if any, the passes run again over the book that holds them. 2026-12-17 on integration `357d2457`, 5 runs at 1 thread: 94 of 2,260 programs and tests emit other C; calx/csv 0.92x, and with #91 tacle/papabench/autopilot's boxed port 0.67x the cycles over 16 positions; none slower by over 3% at 1 or 10 threads, no device C changes; tar and CardDemo same output, within 0.8%. Emit time 1.04x geomean (tar 1.35x, CardDemo 1.17x: their copies run the passes twice).
- [#3](https://github.com/nicolas-abril/bend/pull/3) deforestation: a recursive consumer fused with the recursive producer it consumes.

### Memory, reuse and borrowing
- [#89](https://github.com/nicolas-abril/bend/pull/89) a constant array is not a bare operand in C, so Array.clone builds it once (it was built twice and one copy leaked: one block a clone; gralha-bignum's dec.read, and 3 reg tests on main). Since 2026-12-18 it is on main as bendlang/bend#2428 (`6dda2093`, merged here with no change).
- [#7](https://github.com/nicolas-abril/bend/pull/7) a spin that meets a shared cell borrows the rest instead of taking it apart.
- [#8](https://github.com/nicolas-abril/bend/pull/8) a value read from an Array is borrowed or moved; a def may answer a borrowed part of its argument; a small sum's unpack into words whose arms only put words is a select per word.
- [#69](https://github.com/nicolas-abril/bend/pull/69) a def that hands a parameter back borrows it (bendlang/bend#2073).
- [#12](https://github.com/nicolas-abril/bend/pull/12) `term_drop` frees a node whose only box is its last field as it walks.
- [#16](https://github.com/nicolas-abril/bend/pull/16) a host lane's chain count is kept less KEEP_WORDS, so a free tests its sign.
- [#23](https://github.com/nicolas-abril/bend/pull/23) datatype nodes: an arm that re-forms its owned node keeps it whole (a lent one is rebuilt); take and wrap inline; recursive drop; flat defs lent a box.
- [#67](https://github.com/nicolas-abril/bend/pull/67) frozen nodes and in-place field updates (replaces #55, #58).
- [#78](https://github.com/nicolas-abril/bend/pull/78) seal a value when it is first shared, not when it is built.
- [#77](https://github.com/nicolas-abril/bend/pull/77) `Array.clone` of a flat array copies with memcpy.

### Representation and matching
- [#62](https://github.com/nicolas-abril/bend/pull/62) field packing: U32 and tag fields share words, two U32s a raw 64-bit word, where that drops the size class (replaces #26, #56).
- [#71](https://github.com/nicolas-abril/bend/pull/71) packed lists: a String's chars (and literals) in one block, read in place, shared as slices (ported commit by commit).
- [#24](https://github.com/nicolas-abril/bend/pull/24) a match tests a later enumeration first and does not open a node every arm re-forms.
- [#29](https://github.com/nicolas-abril/bend/pull/29) a default constructor that matches treat as zeros is dropped, and values nobody reads are not built.
- [#28](https://github.com/nicolas-abril/bend/pull/28) an arm computes a checked Nat operation or a division once.
- [#49](https://github.com/nicolas-abril/bend/pull/49) a word funnel compiles to one 64-bit shift.
- [#74](https://github.com/nicolas-abril/bend/pull/74) a pick, through any pick def, of a scan's next index (the index or the index moved by a constant) or a state machine's next state, on a predictable test, is a branch.
- [#76](https://github.com/nicolas-abril/bend/pull/76) a match on an enumeration whose arms are words is a select per word (a branch in C that puts the pick's own word when no arm is a literal, one line as a select, an F32 in a float register, records field-wise) or a table of constants, inline or through any pick def.
- [#91](https://github.com/nicolas-abril/bend/pull/91) a datatype that enters itself only through constructors nothing reached builds (in Bend or a foreign def's C) loses them and is laid out as what is left, a record; reached matches lose those arms and are elaborated again (stacked on #90). tacle/papabench/autopilot's boxed port (`32487a3`, the reference) wraps its state in `Box{v: T}` beside a `BoxRec` nothing builds: with #90 it runs in 0.184 s here (0.276 s before), level with the hand-edited flat port `edbc73a` (0.184 s, an upper bound; cycles 1.004x over 16 positions, instructions 0.998x). No other program's C changes.

### Arrays and loops
- [#61](https://github.com/nicolas-abril/bend/pull/61) array loops: index-bound copies without masks, helper bounds, countdown lanes, side-by-side turns, vectorized spins, array runs (replaces #9, #11, #15, #32, #41, #42). Since 2026-12-23 bounds also reach a loop from outside it: a native's checks are tested once by the loop that calls it, over all its turns, and an inner loop runs its own mask-free copy under an outer one. A loop gets a copy only for a reason: clang can then run its turns side by side or unroll it whole, it reads arrays through their own bases, runs lanes, checks once for a callee of a few turns, or drops five masks a turn. A loop around a long inner loop gets none, nor does a search or a loop past a size cap, and a copy that can be seen never to run is not emitted. Against integration `86507985` at 1 thread the 174 programs whose C changes run in 0.936x the time (tacle/bsort 0.28x, parallel-ml/ocaml-lu-decomp 0.31x, clbg/spectral-norm 0.40x, tacle/gsm_enc 0.53x; 45 faster by over 3%), at 10 threads 0.945x; tar's create 0.88x, list and extract 0.96x; the GPU programs whose C changes 1.00x. The tables above predate it. No loss over 5% (time over 16 positions): the largest are scimark/lu 1.04x, tacle/complex_updates 1.03x and parallel-ml/grep 1.03x. The first version (`4fe55ad9`) lost 1.10x on tacle/ludcmp and 1.14x on parallel-ml/ocaml-nbody; they run at 1.00x now. Emit takes 1.04x `86507985`'s time over the collection, 1.00x over programs past 1 s (was 1.08x and 1.19x; tacle/debie 2.8x). Only here: the call to the masked loop, taken where a hoisted check fails, keeps its HOT, `ix_keep` runs after `segs_base`, and #53's size bound counts a loop and its mask-free copy once.
- [#84](https://github.com/nicolas-abril/bend/pull/84) a returned Array handle is tested against the spin's array words first to last.
- [#82](https://github.com/nicolas-abril/bend/pull/82) a reflected CRC bit loop of 8, 16 or 32 steps is one CRC instruction, or a table off ARM.

### Parallel runtime and GPU
- [#34](https://github.com/nicolas-abril/bend/pull/34) a hungry drain splits the oldest fork a sequential task has open.
- [#33](https://github.com/nicolas-abril/bend/pull/33) a task's heap continuation runs in turns, not in the finished task's sequence (also in #22, which loses 3.2x on parallel-ml/delaunay at 10 threads without it).
- [#43](https://github.com/nicolas-abril/bend/pull/43) a grow defers a forking def's leaf loop instead of running it whole (merged into `opt/integration`; no main-based PR).
- [#44](https://github.com/nicolas-abril/bend/pull/44) adaptive yield budget for idle pool workers.
- [#65](https://github.com/nicolas-abril/bend/pull/65) the IO wake pipe opens with the first IO helper, not at startup (replaces #46, whose other parts went to #16 and #34).
- [#6](https://github.com/nicolas-abril/bend/pull/6) a large device program splits its dispatch into parts by call order (bendlang/bend#1979); a part takes the stop flag as a restrict pointer.
- [#87](https://github.com/nicolas-abril/bend/pull/87) a native spin on the device polls the error word between runs of 4096 turns, not in every turn (histogram on the GPU 0.88 of integration before it).
- [#39](https://github.com/nicolas-abril/bend/pull/39) `--gpu-build` makes its Metal pipeline before archiving it, so a rebuild reads Metal's shader cache (replaces #37).

### Compile time and checker
- [#63](https://github.com/nicolas-abril/bend/pull/63) compile time: Nat ranges proved once, match literals and arm walks memoized, emission memos that drop dead terms (replaces #48, #50).
- [#83](https://github.com/nicolas-abril/bend/pull/83) a def is a unit once something names it, and a fact re-emits only the units that read it absent.
- [#85](https://github.com/nicolas-abril/bend/pull/85) a checked body's word literals are literals again before the passes walk it.
- [#80](https://github.com/nicolas-abril/bend/pull/80) an imported Base checks and parses only the defs the program reads (checker and parser).
- [#70](https://github.com/nicolas-abril/bend/pull/70) lazy delta in conversion (checker).
- [#5](https://github.com/nicolas-abril/bend/pull/5) a `+` binder reads its type's kind off the head (checker).
- [#4](https://github.com/nicolas-abril/bend/pull/4) a fit compares datatype arguments by their variance, so `List<&2, A>` fits `List<&1, A>` (checker).

### Gates and tools
- [#75](https://github.com/nicolas-abril/bend/pull/75) perf cells stop at 3 minutes, and a node without bun leaves the pool.
- [bendlang/bend#2360](https://github.com/bendlang/bend/pull/2360) a long hoc script goes up as a staged file (upstream, open).

Not in integration: [#1](https://github.com/nicolas-abril/bend/pull/1) array views (recorded with `-s ours`, no content: left out after a fannkuch placement loss). [#88](https://github.com/nicolas-abril/bend/pull/88) wide Nat words (reverted 2026-12-18: integration keeps main's Nat semantics, every lane stops a Nat past 2^48; past 2^48 #88 with #21 and #66 made the lanes disagree, and gralha-bignum now runs on U32 words with #92). Closed without merging: #10 same-borrow (redone as #69), #27 e-graph (its rules live on as #28 and #29), #35 par-leaf, #51 unswitch, #57 spec-pick (part of #53), #72 `File.read_array`, #79 word-pick (covered by #76).
