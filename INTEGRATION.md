# opt/integration vs main

[`opt/integration`](https://github.com/nicolas-abril/bend/tree/opt/integration) (`3db49ed4`) is bendlang/bend `main` (`6dda2093`) plus the optimisation drafts listed under [Changes](#changes). Both were measured on 2026-12-29 on the cluster's M4 Mac minis, both builds of a program on the same machine. Every output is the same as main's.

All numbers are integration / main (below 1 is faster or smaller): the geometric mean of per-program ratios of medians. Run time is wall time at every thread count. Faster and slower mean by over 3%.

| | integration / main |
|---|---:|
| Benchmark collection, 325 programs, 1 thread | 0.57 (259 faster, 1 slower) |
| Parallel ports, 99 programs, 10 threads | 0.62 (91 faster, none slower) |
| Perf gate, 1 thread / 16 threads / GPU | 0.82 / 0.81 / 0.81 |
| tar on Silesia, first version / latest | 0.67 / 0.35 |
| CardDemo batch chain | 0.72 |
| Checker benches | 0.93 |
| Compile time of the collection: emit + clang (emit, clang) | 1.29 (1.61, 1.15) |
| Peak memory: run at 1 thread / emit / clang | 0.97 / 1.08 / 0.98 |
| Peak memory in the perf gate, 1 thread / 16 threads / GPU | 0.99 / 1.08 / 1.03 |

comp.ts is 232,122 tokens against main's 65,998, base.bend 35,356 against 35,325 (`ttok -m gpt-3.5-turbo`).

## Averages per suite

The 356 programs of [bend-benchmarks](https://github.com/nicolas-abril/bend-benchmarks) (`5cc91a37`).

| suite | programs | † | run, 1 thread | run, 10 threads (ports) | emit + clang | emit | clang | memory, run | memory, emit | memory, clang |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bend-runtime | 17 | 0 | 0.813 | - | 1.372 | 1.410 | 1.353 | 0.994 | 1.012 | 1.092 |
| osprey | 40 | 2 | 0.361 | 0.471 | 1.176 | 1.229 | 1.149 | 1.011 | 0.947 | 1.046 |
| perceus | 7 | 2 | 0.500 | - | 0.880 | 1.015 | 0.895 | 0.683 | 0.756 | 0.922 |
| koka-extra | 17 | 10 | 0.804 | - | 1.137 | 1.375 | 1.033 | 0.919 | 0.985 | 1.008 |
| awfy | 15 | 15 | - | - | - | - | - | - | - | - |
| kostya | 6 | 0 | 0.477 | - | 1.216 | 1.356 | 1.185 | 0.754 | 0.982 | 1.038 |
| clbg | 10 | 1 | 0.621 | - | 1.302 | 1.610 | 1.172 | 0.933 | 1.093 | 1.042 |
| parallel-ml | 81 | 1 | 0.624 | 0.645 | 1.512 | 1.926 | 1.351 | 0.999 | 1.185 | 1.046 |
| polybench | 30 | 0 | 0.580 | - | 1.342 | 1.580 | 1.230 | 1.003 | 1.070 | 1.050 |
| respelled | 10 | 0 | 0.601 | - | 1.136 | 1.265 | 1.073 | 0.984 | 0.984 | 1.036 |
| closures | 14 | 0 | 0.258 | - | 1.254 | 1.476 | 1.164 | 1.010 | 1.023 | 1.006 |
| calx | 10 | 0 | 0.783 | 0.978 | 1.372 | 1.789 | 1.200 | 0.923 | 1.121 | 1.081 |
| scimark | 5 | 0 | 0.750 | - | 1.378 | 1.811 | 1.143 | 1.009 | 1.145 | 1.044 |
| tacle | 57 | 0 | 0.581 | - | 1.174 | 1.829 | 0.907 | 0.922 | 1.121 | 0.765 |
| operf-micro | 37 | 0 | 0.749 | - | 1.182 | 1.485 | 1.076 | 0.973 | 1.075 | 0.993 |
| all | 356 | 31 | 0.575 | 0.621 | 1.286 | 1.606 | 1.149 | 0.967 | 1.077 | 0.983 |
| all without § | 335 | 20 | 0.643 | 0.690 | 1.288 | 1.617 | 1.148 | 0.964 | 1.080 | 0.981 |

- † are 31 programs left out of every average, in the tables below all the same: those where #21 computes the benchmark's repeated loop once (all of awfy, 9 of koka-extra, the 5 binarytrees ports), and perceus rbtree-ck and rbtree-ck-unsafe, whose trees nothing reads. Their ratios say nothing general.
- § are 10 programs that integration computes at compile time (#66) or through a table (#104), so its run is start-up only: osprey fib, tak, coins and pascal (sequential and parallel), respelled/pascal and parallel-ml/fib. The averages count them; the last row does not.

## What is slower than main

Run time:
- Collection and perf gate: over 16 code positions nothing is slower by over 5%, in 356 programs at one thread, the 101 ports at 10 and the 17 of the gate at 16. The highest are tree-bitonic at 16 threads, 1.034 (1.03 to 1.04 on three machines; 1.065 in the table), kmeans, 1.023 (the one counted slower above), and raytrace, 1.021, both at one thread. Every other program is at 1.02 or less.
- GPU, on 8 more machines: terrain 1.04 (1.02 to 1.06; its runs vary by about 10%) and raytrace 1.02 (1.00 to 1.05).
- Small String programs (#71), written to look for losses and not in the collection. Of 196, over 16 code positions on two machines or more, 149 run faster than main by over 5% and 24 slower by over 5%; the average is 0.58. The largest losses: a String of one char or none, made and read once, 1.11 to 1.83 with 5 of 11 readers; two chars put in front of a shared String and then ordered against another, 1.68; `String.contains` in a loop, 1.17 to 1.49 in 4 of 7 kinds of String; `String.is_lt` on shared short Strings, 1.09 to 1.34. All 24 are in the [table](#small-string-programs) below. Measured when #71 went in, against integration just before it, and not again: two chars put in front of a shared String, then compared or matched, 1.4 to 1.8; a String of 40-odd chars built and read once, 1.15 to 1.25; a loop that looks for a char in such Strings, 1.35.
- Checker benches: proofs_3200 1.03 and defs_12800 1.02. The others are level or faster.

Compile time:
- emit is 1.61 on average, 83 s against main's 52 over the collection. The 293 programs under 0.15 s on main average 1.53, median 128 ms against 85. Highest: tacle/ammunition 3.42 (0.40 s to 1.36 s), tacle/statemate 2.96 (0.36 s to 1.07 s), closures/palindrome 2.85 (0.14 s to 0.40 s). tar is 2.29 and CardDemo 3.45.
- clang is 1.15 on average, 138 s against main's 140. Highest: tacle/ammunition 1.82 (0.92 s to 1.68 s), parallel-ml/to-gif 1.77 (0.38 s to 0.67 s), tacle/filterbank 1.74 (0.22 s to 0.39 s). tar is 1.03 and CardDemo 0.85.
- #71's change of 2026-12-29 raised both. Timed side by side, emit went from 1.52 of main to 1.59 (79 s to 86 in all; tacle/papabench/autopilot 1.05 s to 1.85, tacle/statemate 0.69 s to 1.06, tacle/debie 1.95 s to 2.96) and clang from 1.09 to 1.14 (134 s to 138). At `ccec2c29` (2026-12-25) they were 1.51 and 1.08. These averages count every program, so they differ a little from the table's.
- emit's peak memory is 1.08 on average; the highest are tacle/mpeg2 1416 MB (main 1307), perceus/deriv 1135 MB (main 4908), tacle/debie 1110 MB (main 1102), and the largest ratios parallel-ml/dedup 1.68 (187 to 314 MB), tacle/gsm_enc 1.60 (265 to 423 MB), parallel-ml/range-tree 1.57 (184 to 288 MB). tar's is 1.17 and CardDemo's 2.31 (923 MB against 399).
- bend-assist's eight largest programs, at `ccec2c29` and not measured again: 109 s of emit against main's 65.

Peak memory of a run:
- 30 cells are over 5% more than main's, each by under 1 MB but parallel-ml/nearest-nbrs at 10 threads (1.09, +6.3 MB in the table, 1.05 over 19 runs on another machine) and kmeans on the GPU (1.13, +2.0 MB). At `624fe96d` the causes were #104's table in osprey coins and tak, #34's runtime at 16 threads, and `term_drop` inline on Metal.

<details><summary>The 30 cells</summary>

- 1 thread, 8 programs: osprey/coins/bend-par/coins 1.27 (+0.4 MB), osprey/tak/bend-par/tak 1.20 (+0.3 MB), osprey/tak/bend/tak 1.18 (+0.3 MB), parallel-ml/fib 1.09 (+0.1 MB), parallel-ml/integrate 1.09 (+0.1 MB), operf-micro/kb 1.09 (+0.1 MB), parallel-ml/integrate-opt 1.06 (+0.1 MB), parallel-ml/nqueens-simple 1.05 (+0.1 MB).
- 10 threads, 9 programs: osprey/coins/bend-par/coins 1.31 (+0.7 MB), parallel-ml/nqueens-simple 1.16 (+0.4 MB), parallel-ml/integrate-opt 1.14 (+0.3 MB), parallel-ml/integrate 1.13 (+0.3 MB), parallel-ml/tinykaboom 1.12 (+0.3 MB), parallel-ml/fib 1.11 (+0.2 MB), calx/parsum 1.11 (+0.2 MB), parallel-ml/nearest-nbrs 1.09 (+6.3 MB), parallel-ml/nqueens 1.07 (+0.2 MB).
- 16 threads, 10 programs: mandelbrot 1.29 (+0.7 MB), queens 1.27 (+0.6 MB), nbody 1.26 (+0.6 MB), raytrace 1.15 (+0.3 MB), gameoflife 1.14 (+0.3 MB), bfs 1.13 (+0.3 MB), lexer 1.13 (+0.3 MB), symreg 1.11 (+0.3 MB), editdist 1.10 (+0.3 MB), terrain 1.08 (+0.2 MB).
- GPU, 3 programs: kmeans 1.13 (+2.0 MB), tree-matmul 1.05 (+0.8 MB), tree-radix 1.05 (+0.8 MB).

</details>

## Tables

Each cell is one job on one machine. × is integration / main of the medians, times are mean ± σ, "runs" is timed runs a side at one thread, compile is emit + clang, RSS is the peak at one thread, node is the machine.

<details><summary>bend-runtime (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 3.51 s ± 8.8 ms | 3.46 s ± 2.1 ms | 0.986 | 6 | 251 ms | 345 ms | 1.378 | 1.402 | 1.366 | 1.6 MB | 1.6 MB | ab |
| editdist | 2.46 s ± 9.7 ms | 1.89 s ± 4.1 ms | 0.767 | 6 | 283 ms | 362 ms | 1.277 | 1.070 | 1.419 | 1.6 MB | 1.7 MB | 93 |
| gameoflife | 7.31 s ± 12.5 ms | 5.39 s ± 2.6 ms | 0.738 | 6 | 254 ms | 372 ms | 1.464 | 1.230 | 1.574 | 1.7 MB | 1.7 MB | 25 |
| hashmap | 2.25 s ± 12.7 ms | 970 ms ± 11.6 ms | 0.431 | 6 | 251 ms | 343 ms | 1.364 | 1.429 | 1.334 | 2.0 MB | 1.9 MB | b4 |
| histogram | 1.52 s ± 1.0 ms | 1.15 s ± 793 µs | 0.754 | 6 | 332 ms | 479 ms | 1.443 | 1.702 | 1.338 | 67.8 MB | 67.8 MB | ae |
| kmeans | 3.94 s ± 35.9 ms | 4.06 s ± 4.0 ms | 1.034 | 6 | 296 ms | 405 ms | 1.368 | 1.461 | 1.329 | 9.3 MB | 7.9 MB | 16 |
| lexer | 2.03 s ± 27.3 ms | 1.73 s ± 2.5 ms | 0.857 | 6 | 254 ms | 372 ms | 1.463 | 1.463 | 1.463 | 1.6 MB | 1.7 MB | 2a |
| mandelbrot | 4.43 s ± 791 µs | 2.54 s ± 696 µs | 0.573 | 6 | 268 ms | 370 ms | 1.379 | 1.397 | 1.371 | 1.8 MB | 1.8 MB | c1 |
| merkle | 4.16 s ± 1.1 ms | 4.16 s ± 432 µs | 1.000 | 6 | 290 ms | 394 ms | 1.357 | 1.427 | 1.318 | 130 MB | 130 MB | 14 |
| nbody | 4.82 s ± 1.3 ms | 4.80 s ± 850 µs | 0.996 | 6 | 313 ms | 406 ms | 1.294 | 1.459 | 1.220 | 1.8 MB | 1.8 MB | aa |
| queens | 5.11 s ± 7.0 ms | 3.71 s ± 5.0 ms | 0.726 | 6 | 269 ms | 345 ms | 1.282 | 1.361 | 1.246 | 1.7 MB | 1.7 MB | 1d |
| raytrace | 4.19 s ± 4.1 ms | 4.28 s ± 1.0 ms | 1.020 | 6 | 301 ms | 399 ms | 1.327 | 1.401 | 1.289 | 1.6 MB | 1.7 MB | b5 |
| symreg | 2.76 s ± 49.0 ms | 1.80 s ± 16.6 ms | 0.657 | 6 | 268 ms | 356 ms | 1.327 | 1.425 | 1.286 | 1.6 MB | 1.7 MB | ba |
| terrain | 2.04 s ± 2.0 ms | 1.99 s ± 2.6 ms | 0.975 | 6 | 273 ms | 409 ms | 1.498 | 1.761 | 1.368 | 1.7 MB | 1.7 MB | 92 |
| tree-bitonic | 4.84 s ± 7.3 ms | 4.92 s ± 5.8 ms | 1.016 | 6 | 252 ms | 328 ms | 1.301 | 1.229 | 1.332 | 132 MB | 132 MB | 17 |
| tree-matmul | 1.98 s ± 9.6 ms | 1.43 s ± 30.6 ms | 0.716 | 6 | 302 ms | 402 ms | 1.333 | 1.367 | 1.320 | 2.4 MB | 2.4 MB | 0d |
| tree-radix | 3.57 s ± 12.9 ms | 3.36 s ± 9.7 ms | 0.943 | 6 | 260 ms | 389 ms | 1.498 | 1.539 | 1.481 | 651 MB | 651 MB | b1 |

</details>

<details><summary>osprey (40 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ackermann/bend/ackermann | 24.9 ms ± 2.3 ms | 16.4 ms ± 24 µs | 0.620 | 88 |  |  |  | 217 ms | 230 ms | 1.064 | 1.164 | 1.019 | 1.7 MB | 1.7 MB | 12 |
| binarytrees/bend-par/binarytrees † | 62.6 ms ± 806 µs | 979 µs ± 22 µs | 0.016 | 48 | 187 ms ± 2.3 ms | 1.0 ms ± 32 µs | 0.005 | 231 ms | 256 ms | 1.106 | 1.369 | 0.992 | 1.6 MB | 1.5 MB | b5 |
| binarytrees/bend/binarytrees † | 64.7 ms ± 1.1 ms | 984 µs ± 17 µs | 0.015 | 48 |  |  |  | 226 ms | 247 ms | 1.090 | 1.320 | 0.990 | 1.6 MB | 1.5 MB | b8 |
| coins/bend-par/coins § | 32.6 ms ± 143 µs | 1.0 ms ± 18 µs | 0.032 | 82 | 8.2 ms ± 241 µs | 1.5 ms ± 45 µs | 0.187 | 224 ms | 295 ms | 1.316 | 1.236 | 1.353 | 1.5 MB | 2.0 MB | b6 |
| coins/bend/coins § | 33.4 ms ± 266 µs | 993 µs ± 25 µs | 0.030 | 80 |  |  |  | 220 ms | 234 ms | 1.064 | 1.130 | 1.033 | 1.5 MB | 1.6 MB | 9f |
| collatz/bend-par/collatz | 20.5 ms ± 92 µs | 11.7 ms ± 24 µs | 0.569 | 96 | 5.2 ms ± 245 µs | 3.6 ms ± 48 µs | 0.702 | 229 ms | 323 ms | 1.409 | 1.587 | 1.329 | 1.5 MB | 1.5 MB | b7 |
| collatz/bend/collatz | 20.8 ms ± 55 µs | 11.7 ms ± 48 µs | 0.563 | 92 |  |  |  | 226 ms | 233 ms | 1.033 | 1.091 | 1.007 | 1.5 MB | 1.5 MB | 15 |
| coprime/bend-par/coprime | 57.9 ms ± 62 µs | 57.9 ms ± 57 µs | 0.999 | 52 | 20.5 ms ± 667 µs | 15.1 ms ± 279 µs | 0.749 | 226 ms | 314 ms | 1.388 | 1.456 | 1.356 | 1.5 MB | 1.5 MB | b8 |
| coprime/bend/coprime | 57.7 ms ± 68 µs | 58.0 ms ± 75 µs | 1.005 | 52 |  |  |  | 220 ms | 233 ms | 1.063 | 1.124 | 1.035 | 1.5 MB | 1.5 MB | 9b |
| digitsum/bend-par/digitsum | 12.2 ms ± 104 µs | 5.0 ms ± 31 µs | 0.407 | 128 | 3.9 ms ± 126 µs | 2.3 ms ± 54 µs | 0.591 | 225 ms | 312 ms | 1.384 | 1.478 | 1.342 | 1.5 MB | 1.5 MB | b9 |
| digitsum/bend/digitsum | 13.1 ms ± 144 µs | 4.6 ms ± 57 µs | 0.349 | 128 |  |  |  | 222 ms | 219 ms | 0.989 | 0.942 | 1.011 | 1.5 MB | 1.5 MB | b2 |
| exprtree/bend/exprtree | 6.8 ms ± 32 µs | 6.2 ms ± 20 µs | 0.919 | 142 |  |  |  | 248 ms | 282 ms | 1.136 | 1.528 | 0.958 | 1.9 MB | 1.5 MB | bf |
| factorial/bend-par/factorial | 496 ms ± 181 µs | 495 ms ± 177 µs | 0.998 | 8 | 147 ms ± 647 µs | 89.1 ms ± 992 µs | 0.606 | 228 ms | 316 ms | 1.387 | 1.453 | 1.357 | 1.5 MB | 1.5 MB | ba |
| factorial/bend/factorial | 492 ms ± 46 µs | 491 ms ± 74 µs | 0.998 | 8 |  |  |  | 222 ms | 232 ms | 1.046 | 1.087 | 1.026 | 1.5 MB | 1.5 MB | af |
| fib/bend-par/fib § | 27.1 ms ± 453 µs | 1.0 ms ± 22 µs | 0.037 | 90 | 5.8 ms ± 71 µs | 1.4 ms ± 62 µs | 0.236 | 218 ms | 287 ms | 1.317 | 1.214 | 1.364 | 1.5 MB | 1.5 MB | bb |
| fib/bend/fib § | 24.0 ms ± 437 µs | 976 µs ± 24 µs | 0.041 | 94 |  |  |  | 218 ms | 236 ms | 1.082 | 1.207 | 1.026 | 1.5 MB | 1.5 MB | a2 |
| gcdsum/bend-par/gcdsum | 70.0 ms ± 91 µs | 69.5 ms ± 54 µs | 0.994 | 44 | 23.7 ms ± 1.3 ms | 15.4 ms ± 263 µs | 0.660 | 223 ms | 305 ms | 1.364 | 1.344 | 1.373 | 1.5 MB | 1.5 MB | 09 |
| gcdsum/bend/gcdsum | 70.2 ms ± 48 µs | 69.8 ms ± 48 µs | 0.995 | 44 |  |  |  | 217 ms | 219 ms | 1.010 | 0.951 | 1.038 | 1.5 MB | 1.5 MB | b7 |
| hanoi/bend/hanoi | 43.2 ms ± 492 µs | 18.3 ms ± 301 µs | 0.421 | 68 |  |  |  | 217 ms | 239 ms | 1.099 | 1.248 | 1.030 | 1.5 MB | 1.5 MB | bc |
| isqrt/bend-par/isqrt | 14.2 ms ± 42 µs | 8.1 ms ± 25 µs | 0.569 | 124 | 6.1 ms ± 122 µs | 3.3 ms ± 50 µs | 0.538 | 226 ms | 310 ms | 1.373 | 1.405 | 1.358 | 1.5 MB | 1.5 MB | bd |
| isqrt/bend/isqrt | 13.2 ms ± 40 µs | 8.0 ms ± 25 µs | 0.602 | 130 |  |  |  | 219 ms | 220 ms | 1.001 | 0.947 | 1.027 | 1.5 MB | 1.5 MB | 1f |
| josephus/bend/josephus | 29.0 ms ± 27 µs | 29.0 ms ± 33 µs | 0.999 | 82 |  |  |  | 216 ms | 218 ms | 1.011 | 0.965 | 1.033 | 1.5 MB | 1.5 MB | 94 |
| listops/bend/listops-array | 1.1 ms ± 28 µs | 1.0 ms ± 19 µs | 0.963 | 300 |  |  |  | 226 ms | 260 ms | 1.147 | 1.245 | 1.099 | 1.6 MB | 1.6 MB | a5 |
| listops/bend/listops | 1.1 ms ± 34 µs | 1.0 ms ± 19 µs | 0.961 | 296 |  |  |  | 231 ms | 264 ms | 1.142 | 1.306 | 1.064 | 1.6 MB | 1.6 MB | a4 |
| mutual/bend-par/mutual | 2.6 ms ± 43 µs | 2.7 ms ± 50 µs | 1.004 | 226 | 1.9 ms ± 50 µs | 1.8 ms ± 32 µs | 0.932 | 228 ms | 315 ms | 1.383 | 1.427 | 1.364 | 1.5 MB | 1.5 MB | be |
| mutual/bend/mutual | 2.7 ms ± 48 µs | 2.6 ms ± 43 µs | 0.976 | 228 |  |  |  | 223 ms | 252 ms | 1.131 | 1.350 | 1.031 | 1.5 MB | 1.5 MB | ad |
| nestedloop/bend-par/nestedloop | 37.1 ms ± 34 µs | 36.9 ms ± 27 µs | 0.995 | 72 | 12.4 ms ± 982 µs | 7.6 ms ± 96 µs | 0.627 | 231 ms | 317 ms | 1.370 | 1.458 | 1.329 | 1.5 MB | 1.6 MB | bf |
| nestedloop/bend/nestedloop | 37.1 ms ± 41 µs | 33.3 ms ± 32 µs | 0.897 | 72 |  |  |  | 235 ms | 242 ms | 1.031 | 1.032 | 1.030 | 1.5 MB | 1.5 MB | a9 |
| pascal/bend-par/pascal § | 131 ms ± 2.3 ms | 1.0 ms ± 30 µs | 0.008 | 24 | 23.5 ms ± 191 µs | 1.3 ms ± 61 µs | 0.058 | 223 ms | 306 ms | 1.370 | 1.411 | 1.351 | 1.5 MB | 1.6 MB | c0 |
| pascal/bend/pascal § | 109 ms ± 1.5 ms | 1.0 ms ± 26 µs | 0.009 | 28 |  |  |  | 220 ms | 249 ms | 1.129 | 1.349 | 1.028 | 1.5 MB | 1.5 MB | c0 |
| powmod/bend-par/powmod | 813 ms ± 79 µs | 817 ms ± 436 µs | 1.005 | 6 | 237 ms ± 637 µs | 138 ms ± 709 µs | 0.584 | 247 ms | 347 ms | 1.406 | 1.502 | 1.359 | 1.5 MB | 1.5 MB | c1 |
| powmod/bend/powmod | 813 ms ± 165 µs | 816 ms ± 78 µs | 1.005 | 6 |  |  |  | 241 ms | 261 ms | 1.083 | 1.143 | 1.053 | 1.5 MB | 1.5 MB | 1e |
| primes/bend-par/primes | 5.5 ms ± 32 µs | 4.9 ms ± 21 µs | 0.894 | 204 | 3.0 ms ± 70 µs | 2.6 ms ± 69 µs | 0.855 | 228 ms | 323 ms | 1.412 | 1.533 | 1.356 | 1.5 MB | 1.5 MB | 94 |
| primes/bend/primes | 5.5 ms ± 46 µs | 4.9 ms ± 59 µs | 0.892 | 206 |  |  |  | 223 ms | 234 ms | 1.050 | 1.076 | 1.037 | 1.5 MB | 1.5 MB | 03 |
| tak/bend-par/tak § | 38.2 ms ± 360 µs | 1.0 ms ± 20 µs | 0.027 | 74 | 8.9 ms ± 352 µs | 1.4 ms ± 61 µs | 0.157 | 220 ms | 283 ms | 1.284 | 1.149 | 1.347 | 1.5 MB | 1.8 MB | 93 |
| tak/bend/tak § | 42.8 ms ± 539 µs | 995 µs ± 29 µs | 0.023 | 68 |  |  |  | 223 ms | 238 ms | 1.068 | 1.163 | 1.024 | 1.5 MB | 1.8 MB | b6 |
| textstats/bend-par/textstats | 3.6 ms ± 97 µs | 1.2 ms ± 17 µs | 0.325 | 218 | 1.9 ms ± 34 µs | 1.4 ms ± 51 µs | 0.748 | 245 ms | 311 ms | 1.269 | 1.343 | 1.236 | 1.5 MB | 1.5 MB | 2a |
| textstats/bend/textstats | 3.5 ms ± 92 µs | 1.1 ms ± 16 µs | 0.330 | 214 |  |  |  | 241 ms | 233 ms | 0.968 | 1.072 | 0.921 | 1.5 MB | 1.5 MB | 9d |
| wordfreq/bend-par/wordfreq | 1.2 ms ± 30 µs | 1.2 ms ± 16 µs | 0.973 | 294 | 1.4 ms ± 48 µs | 1.4 ms ± 54 µs | 1.014 | 243 ms | 302 ms | 1.244 | 1.102 | 1.307 | 1.5 MB | 1.5 MB | 25 |
| wordfreq/bend/wordfreq | 1.2 ms ± 29 µs | 1.2 ms ± 23 µs | 0.973 | 292 |  |  |  | 224 ms | 234 ms | 1.042 | 1.018 | 1.054 | 1.5 MB | 1.5 MB | a7 |

</details>

<details><summary>perceus (7 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cfold | 44.1 ms ± 587 µs | 22.9 ms ± 321 µs | 0.520 | 68 | 271 ms | 299 ms | 1.103 | 1.311 | 1.023 | 33.5 MB | 33.6 MB | 07 |
| deriv | 591 ms ± 6.4 ms | 284 ms ± 4.0 ms | 0.479 | 6 | 4.99 s | 1.47 s | 0.294 | 0.264 | 0.482 | 384 MB | 273 MB | 98 |
| nqueens | 915 ms ± 4.8 ms | 737 ms ± 2.7 ms | 0.804 | 6 | 246 ms | 312 ms | 1.267 | 1.316 | 1.247 | 94.9 MB | 78.2 MB | 19 |
| rbtree-ck-unsafe † | 2.40 s ± 3.9 ms | 438 ms ± 1.6 ms | 0.183 | 6 | 329 ms | 322 ms | 0.976 | 1.417 | 0.821 | 2581 MB | 130 MB | bd |
| rbtree-ck † | 3.41 s ± 5.1 ms | 434 ms ± 2.9 ms | 0.127 | 6 | 403 ms | 364 ms | 0.904 | 1.781 | 0.653 | 3677 MB | 130 MB | 18 |
| rbtree-unsafe | 655 ms ± 4.2 ms | 436 ms ± 2.9 ms | 0.666 | 6 | 276 ms | 316 ms | 1.144 | 1.401 | 1.033 | 258 MB | 130 MB | 1c |
| rbtree | 1.87 s ± 8.0 ms | 438 ms ± 3.9 ms | 0.234 | 6 | 315 ms | 354 ms | 1.124 | 1.683 | 0.906 | 258 MB | 130 MB | bb |

</details>

<details><summary>koka-extra (17 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binarytrees-fbip † | 2.87 s ± 2.7 ms | 86.5 ms ± 176 µs | 0.030 | 6 | 277 ms | 373 ms | 1.346 | 1.427 | 1.312 | 65.5 MB | 65.7 MB | 02 |
| finger-tree-fip | 436 ms ± 10.0 ms | 317 ms ± 6.2 ms | 0.727 | 8 | 284 ms | 317 ms | 1.116 | 1.338 | 1.030 | 3.1 MB | 3.1 MB | 97 |
| finger-tree | 406 ms ± 7.1 ms | 303 ms ± 5.2 ms | 0.748 | 8 | 280 ms | 307 ms | 1.095 | 1.284 | 1.021 | 3.1 MB | 3.1 MB | 27 |
| hamming | 342 ms ± 1.8 ms | 343 ms ± 2.5 ms | 0.999 | 10 | 230 ms | 250 ms | 1.089 | 1.154 | 1.061 | 1.5 MB | 1.6 MB | 12 |
| lookup † | 536 ms ± 21.6 ms | 4.5 ms ± 245 µs | 0.008 | 8 | 236 ms | 266 ms | 1.129 | 1.194 | 1.101 | 32.0 MB | 16.8 MB | bb |
| msort-fip † | 1.88 s ± 24.5 ms | 9.6 ms ± 39 µs | 0.005 | 6 | 319 ms | 392 ms | 1.227 | 1.473 | 1.130 | 7.6 MB | 5.7 MB | 24 |
| msort † | 2.85 s ± 15.5 ms | 10.2 ms ± 255 µs | 0.004 | 6 | 295 ms | 366 ms | 1.239 | 1.352 | 1.193 | 8.6 MB | 6.0 MB | 95 |
| pyth | 528 ms ± 3.1 ms | 528 ms ± 2.8 ms | 1.000 | 6 | 241 ms | 268 ms | 1.110 | 1.262 | 1.043 | 1.5 MB | 1.6 MB | a0 |
| qsort-fip † | 1.81 s ± 10.1 ms | 15.5 ms ± 31 µs | 0.009 | 6 | 285 ms | 348 ms | 1.222 | 1.300 | 1.188 | 7.6 MB | 5.8 MB | 99 |
| qsort † | 2.52 s ± 23.2 ms | 11.0 ms ± 51 µs | 0.004 | 6 | 262 ms | 315 ms | 1.200 | 1.242 | 1.183 | 8.4 MB | 7.7 MB | 2c |
| rbtree-clrs † | 1.44 s ± 788 µs | 16.2 ms ± 972 µs | 0.012 | 6 | 284 ms | 353 ms | 1.242 | 1.664 | 1.062 | 7.7 MB | 4.6 MB | 30 |
| rbtree-del | 1.13 s ± 2.0 ms | 549 ms ± 2.6 ms | 0.487 | 6 | 379 ms | 426 ms | 1.125 | 1.926 | 0.836 | 194 MB | 97.7 MB | 0d |
| rbtree-fip † | 1.06 s ± 644 µs | 11.5 ms ± 345 µs | 0.011 | 6 | 270 ms | 320 ms | 1.185 | 1.561 | 1.019 | 7.7 MB | 4.6 MB | ac |
| sfib | 579 ms ± 1.8 ms | 584 ms ± 2.0 ms | 1.009 | 6 | 237 ms | 255 ms | 1.075 | 1.191 | 1.025 | 1.5 MB | 1.6 MB | 29 |
| splay | 390 ms ± 9.6 ms | 315 ms ± 7.8 ms | 0.814 | 8 | 283 ms | 389 ms | 1.374 | 1.618 | 1.255 | 45.9 MB | 45.9 MB | 0b |
| tmap-std † | 520 ms ± 16.0 ms | 2.3 ms ± 36 µs | 0.004 | 6 | 254 ms | 286 ms | 1.127 | 1.258 | 1.073 | 7.6 MB | 7.6 MB | b3 |
| tmap † | 1.29 s ± 4.8 ms | 3.4 ms ± 31 µs | 0.003 | 6 | 258 ms | 308 ms | 1.194 | 1.245 | 1.172 | 9.2 MB | 8.4 MB | 2f |

</details>

<details><summary>awfy (15 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bounce † | 363 ms ± 2.1 ms | 1.0 ms ± 34 µs | 0.003 | 10 | 257 ms | 309 ms | 1.199 | 1.412 | 1.102 | 1.5 MB | 1.6 MB | b0 |
| cd † | 731 ms ± 4.2 ms | 22.3 ms ± 76 µs | 0.030 | 6 | 568 ms | 598 ms | 1.052 | 1.731 | 0.829 | 1.8 MB | 1.7 MB | 2d |
| deltablue † | 799 ms ± 8.0 ms | 18.3 ms ± 169 µs | 0.023 | 6 | 586 ms | 819 ms | 1.399 | 2.176 | 1.152 | 8.7 MB | 8.5 MB | 1e |
| havlak † | 788 ms ± 5.8 ms | 35.1 ms ± 425 µs | 0.044 | 6 | 639 ms | 826 ms | 1.293 | 2.243 | 1.014 | 5.8 MB | 5.5 MB | 9d |
| json/list † | 880 ms ± 6.3 ms | 1.3 ms ± 23 µs | 0.001 | 6 | 1.58 s | 997 ms | 0.633 | 0.938 | 0.443 | 3.4 MB | 2.0 MB | 96 |
| json † | 231 ms ± 4.1 ms | 66.5 ms ± 720 µs | 0.290 | 14 | 1.50 s | 964 ms | 0.644 | 1.118 | 0.402 | 4.5 MB | 3.5 MB | 30 |
| list † | 708 ms ± 2.5 ms | 1.1 ms ± 28 µs | 0.002 | 6 | 270 ms | 336 ms | 1.244 | 1.347 | 1.205 | 1.5 MB | 1.6 MB | b9 |
| mandelbrot † | 839 ms ± 364 µs | 18.2 ms ± 31 µs | 0.022 | 6 | 240 ms | 269 ms | 1.121 | 1.239 | 1.065 | 1.5 MB | 1.6 MB | a4 |
| nbody † | 847 ms ± 1.3 ms | 23.0 ms ± 185 µs | 0.027 | 6 | 299 ms | 298 ms | 0.994 | 1.183 | 0.918 | 1.6 MB | 1.5 MB | b7 |
| permute † | 767 ms ± 6.2 ms | 1.1 ms ± 50 µs | 0.001 | 6 | 251 ms | 289 ms | 1.152 | 1.348 | 1.069 | 1.5 MB | 1.6 MB | a2 |
| queens † | 441 ms ± 12.3 ms | 1.0 ms ± 40 µs | 0.002 | 8 | 256 ms | 263 ms | 1.028 | 1.263 | 0.923 | 1.6 MB | 1.6 MB | 1c |
| richards † | 643 ms ± 1.9 ms | 1.3 ms ± 26 µs | 0.002 | 6 | 380 ms | 560 ms | 1.473 | 1.688 | 1.384 | 1.6 MB | 1.6 MB | 12 |
| sieve † | 871 ms ± 5.4 ms | 1.1 ms ± 37 µs | 0.001 | 6 | 248 ms | 291 ms | 1.176 | 1.348 | 1.101 | 1.6 MB | 1.6 MB | 24 |
| storage † | 734 ms ± 12.4 ms | 1.1 ms ± 26 µs | 0.002 | 6 | 256 ms | 292 ms | 1.138 | 1.282 | 1.074 | 1.7 MB | 1.7 MB | 27 |
| towers † | 633 ms ± 3.5 ms | 1.1 ms ± 27 µs | 0.002 | 6 | 261 ms | 322 ms | 1.236 | 1.519 | 1.113 | 1.5 MB | 1.6 MB | 97 |

</details>

<details><summary>kostya (6 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| base64 | 816 ms ± 1.2 ms | 716 ms ± 1.5 ms | 0.877 | 6 | 469 ms | 701 ms | 1.495 | 1.883 | 1.231 | 5.2 MB | 5.2 MB | a1 |
| bf | 4.35 s ± 35.9 ms | 1.08 s ± 2.9 ms | 0.248 | 6 | 304 ms | 352 ms | 1.156 | 1.517 | 1.003 | 1.6 MB | 1.6 MB | 0c |
| json/list | 675 ms ± 5.3 ms | 275 ms ± 3.2 ms | 0.406 | 6 | 1.25 s | 1.18 s | 0.946 | 0.584 | 1.559 | 1380 MB | 251 MB | 0a |
| json | 104 ms ± 4.7 ms | 88.3 ms ± 867 µs | 0.860 | 30 | 780 ms | 802 ms | 1.029 | 1.044 | 1.014 | 258 MB | 258 MB | 2e |
| matmul | 1.93 s ± 1.7 ms | 376 ms ± 2.1 ms | 0.194 | 6 | 280 ms | 411 ms | 1.465 | 1.536 | 1.432 | 49.7 MB | 49.8 MB | 9e |
| primes | 864 ms ± 1.9 ms | 686 ms ± 1.6 ms | 0.795 | 6 | 407 ms | 534 ms | 1.313 | 2.324 | 0.988 | 114 MB | 114 MB | 96 |

</details>

<details><summary>clbg (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| binary-trees † | 1.94 s ± 18.0 ms | 14.7 ms ± 174 µs | 0.008 | 6 | 280 ms | 388 ms | 1.383 | 1.538 | 1.325 | 65.6 MB | 33.7 MB | a3 |
| fannkuch-redux | 2.15 s ± 3.3 ms | 2.11 s ± 12.4 ms | 0.982 | 6 | 295 ms | 356 ms | 1.207 | 1.453 | 1.104 | 1.6 MB | 1.6 MB | b9 |
| fasta | 1.19 s ± 23.1 ms | 1.14 s ± 10.2 ms | 0.960 | 6 | 313 ms | 445 ms | 1.422 | 1.686 | 1.291 | 1.6 MB | 1.6 MB | 9a |
| k-nucleotide | 1.14 s ± 30.4 ms | 240 ms ± 4.7 ms | 0.212 | 6 | 413 ms | 571 ms | 1.382 | 1.915 | 1.184 | 72.4 MB | 37.2 MB | 2b |
| mandelbrot | 1.07 s ± 3.8 ms | 1.06 s ± 287 µs | 0.992 | 6 | 257 ms | 303 ms | 1.177 | 1.278 | 1.132 | 1.5 MB | 1.6 MB | be |
| n-body | 567 ms ± 1.9 ms | 207 ms ± 2.2 ms | 0.366 | 6 | 288 ms | 339 ms | 1.177 | 1.367 | 1.096 | 1.6 MB | 1.6 MB | a4 |
| pidigits | 1.90 s ± 4.5 ms | 1.07 s ± 3.3 ms | 0.562 | 6 | 834 ms | 1.26 s | 1.509 | 2.282 | 1.276 | 2.6 MB | 2.4 MB | 06 |
| regex-redux | 1.38 s ± 4.3 ms | 1.15 s ± 3.8 ms | 0.835 | 6 | 471 ms | 608 ms | 1.289 | 1.511 | 1.166 | 81.6 MB | 81.7 MB | 2d |
| reverse-complement | 559 ms ± 1.9 ms | 549 ms ± 1.4 ms | 0.980 | 6 | 383 ms | 487 ms | 1.273 | 1.693 | 1.086 | 450 MB | 450 MB | 31 |
| spectral-norm | 748 ms ± 823 µs | 309 ms ± 1.3 ms | 0.412 | 6 | 298 ms | 393 ms | 1.318 | 1.521 | 1.238 | 1.6 MB | 1.7 MB | 1c |

</details>

<details><summary>parallel-ml (81 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs-delayed | 1.04 s ± 6.3 ms | 846 ms ± 3.2 ms | 0.818 | 6 | 632 ms ± 5.2 ms | 274 ms ± 872 µs | 0.434 | 696 ms | 1.01 s | 1.446 | 2.333 | 1.156 | 814 MB | 814 MB | 27 |
| bfs-det-dedup | 1.35 s ± 3.2 ms | 1.05 s ± 1.9 ms | 0.774 | 6 | 945 ms ± 2.9 ms | 345 ms ± 2.2 ms | 0.364 | 1.11 s | 1.52 s | 1.377 | 2.592 | 1.034 | 1106 MB | 1106 MB | be |
| bfs-det-priority | 1.70 s ± 6.6 ms | 1.04 s ± 2.7 ms | 0.611 | 6 | 1.29 s ± 2.2 ms | 312 ms ± 1.0 ms | 0.242 | 794 ms | 1.08 s | 1.360 | 2.369 | 1.055 | 830 MB | 830 MB | 9a |
| bfs-tree-entangled-fixed | 914 ms ± 9.6 ms | 627 ms ± 6.9 ms | 0.685 | 6 | 736 ms ± 7.2 ms | 268 ms ± 566 µs | 0.362 | 814 ms | 1.14 s | 1.397 | 2.324 | 1.123 | 473 MB | 473 MB | 97 |
| bfs | 1.11 s ± 4.1 ms | 879 ms ± 5.0 ms | 0.793 | 6 | 703 ms ± 4.6 ms | 283 ms ± 667 µs | 0.403 | 770 ms | 1.04 s | 1.353 | 2.335 | 1.055 | 814 MB | 814 MB | 16 |
| bignum-add-opt | 397 ms ± 1.7 ms | 280 ms ± 2.0 ms | 0.708 | 8 | 168 ms ± 1.1 ms | 150 ms ± 598 µs | 0.891 | 384 ms | 589 ms | 1.536 | 1.911 | 1.390 | 1538 MB | 1538 MB | 1f |
| bignum-add | 407 ms ± 2.3 ms | 286 ms ± 1.7 ms | 0.700 | 8 | 177 ms ± 1.1 ms | 155 ms ± 885 µs | 0.876 | 382 ms | 588 ms | 1.537 | 1.906 | 1.392 | 1538 MB | 1538 MB | ad |
| centrality | 1.34 s ± 7.7 ms | 970 ms ± 2.0 ms | 0.728 | 6 | 917 ms ± 3.9 ms | 338 ms ± 3.5 ms | 0.367 | 1.03 s | 1.43 s | 1.388 | 2.398 | 1.083 | 616 MB | 616 MB | a3 |
| collect | 968 ms ± 5.4 ms | 463 ms ± 3.7 ms | 0.477 | 6 | 173 ms ± 1.4 ms | 96.9 ms ± 726 µs | 0.558 | 607 ms | 917 ms | 1.512 | 2.182 | 1.263 | 258 MB | 258 MB | 30 |
| dedup-entangled-fixed | 568 ms ± 4.0 ms | 410 ms ± 1.9 ms | 0.724 | 6 | 202 ms ± 7.6 ms | 157 ms ± 3.2 ms | 0.767 | 456 ms | 677 ms | 1.484 | 2.058 | 1.282 | 1282 MB | 1282 MB | 19 |
| dedup-entangled | 553 ms ± 2.2 ms | 401 ms ± 1.7 ms | 0.726 | 6 | 200 ms ± 628 µs | 151 ms ± 534 µs | 0.755 | 445 ms | 650 ms | 1.463 | 1.988 | 1.272 | 1154 MB | 1154 MB | 15 |
| dedup | 1.46 s ± 1.8 ms | 1.26 s ± 6.5 ms | 0.861 | 6 | 288 ms ± 1.7 ms | 254 ms ± 1.1 ms | 0.883 | 700 ms | 1.06 s | 1.516 | 2.487 | 1.177 | 1159 MB | 1159 MB | 17 |
| delaunay-animation | 1.62 s ± 2.4 ms | 1.14 s ± 6.2 ms | 0.706 | 6 | 384 ms ± 10.6 ms | 251 ms ± 2.6 ms | 0.662 | 2.23 s | 2.94 s | 1.322 | 2.392 | 1.032 | 181 MB | 180 MB | a7 |
| delaunay | 2.74 s ± 11.4 ms | 1.95 s ± 6.9 ms | 0.712 | 6 | 853 ms ± 13.5 ms | 578 ms ± 24.9 ms | 0.672 | 1.32 s | 1.77 s | 1.341 | 2.173 | 1.088 | 91.2 MB | 91.2 MB | a6 |
| dense-matmul | 540 ms ± 3.1 ms | 297 ms ± 2.9 ms | 0.549 | 6 | 97.3 ms ± 426 µs | 55.1 ms ± 275 µs | 0.568 | 345 ms | 512 ms | 1.481 | 1.755 | 1.381 | 17.6 MB | 17.7 MB | 21 |
| fib § | 652 ms ± 7.2 ms | 1.1 ms ± 24 µs | 0.002 | 6 | 117 ms ± 1.0 ms | 1.4 ms ± 54 µs | 0.012 | 251 ms | 364 ms | 1.447 | 1.588 | 1.388 | 1.5 MB | 1.7 MB | a1 |
| flatten | 986 ms ± 1.9 ms | 646 ms ± 516 µs | 0.655 | 6 | 190 ms ± 956 µs | 130 ms ± 461 µs | 0.683 | 586 ms | 916 ms | 1.562 | 2.266 | 1.293 | 706 MB | 706 MB | 1c |
| graphio | 452 ms ± 3.1 ms | 304 ms ± 1.8 ms | 0.673 | 8 | 133 ms ± 1.1 ms | 103 ms ± 709 µs | 0.779 | 802 ms | 1.12 s | 1.403 | 2.377 | 1.093 | 654 MB | 654 MB | a4 |
| grep-old | 324 ms ± 2.2 ms | 187 ms ± 196 µs | 0.578 | 10 | 70.6 ms ± 500 µs | 44.1 ms ± 285 µs | 0.622 | 638 ms | 936 ms | 1.468 | 2.516 | 1.142 | 331 MB | 331 MB | 2e |
| grep | 338 ms ± 1.9 ms | 206 ms ± 1.0 ms | 0.609 | 10 | 69.8 ms ± 331 µs | 48.0 ms ± 308 µs | 0.688 | 510 ms | 729 ms | 1.430 | 2.145 | 1.182 | 355 MB | 355 MB | 99 |
| high-frag | 641 ms ± 3.2 ms | 611 ms ± 4.2 ms | 0.953 | 6 | 172 ms ± 418 µs | 169 ms ± 770 µs | 0.980 | 263 ms | 371 ms | 1.412 | 1.260 | 1.478 | 1527 MB | 1528 MB | 0a |
| integrate-opt | 503 ms ± 118 µs | 503 ms ± 84 µs | 1.000 | 6 | 75.9 ms ± 787 µs | 75.0 ms ± 256 µs | 0.991 | 255 ms | 348 ms | 1.368 | 1.211 | 1.434 | 1.5 MB | 1.6 MB | c0 |
| integrate | 503 ms ± 71 µs | 503 ms ± 82 µs | 1.000 | 6 | 76.4 ms ± 901 µs | 75.1 ms ± 377 µs | 0.988 | 262 ms | 387 ms | 1.476 | 1.275 | 1.561 | 1.5 MB | 1.7 MB | a0 |
| interval-tree-old | 608 ms ± 3.6 ms | 457 ms ± 4.6 ms | 0.752 | 6 | 123 ms ± 1.3 ms | 92.1 ms ± 1.0 ms | 0.750 | 591 ms | 864 ms | 1.462 | 1.877 | 1.282 | 103 MB | 72.0 MB | 9d |
| interval-tree | 445 ms ± 4.5 ms | 226 ms ± 4.2 ms | 0.508 | 8 | 81.2 ms ± 724 µs | 44.3 ms ± 525 µs | 0.544 | 536 ms | 806 ms | 1.504 | 1.762 | 1.378 | 20.8 MB | 20.6 MB | 18 |
| linearrec-opt | 638 ms ± 671 µs | 386 ms ± 387 µs | 0.605 | 6 | 193 ms ± 918 µs | 164 ms ± 1.3 ms | 0.851 | 343 ms | 517 ms | 1.506 | 1.770 | 1.401 | 1538 MB | 1538 MB | 2d |
| linearrec | 643 ms ± 1.6 ms | 387 ms ± 755 µs | 0.604 | 6 | 193 ms ± 603 µs | 164 ms ± 881 µs | 0.849 | 344 ms | 514 ms | 1.496 | 1.738 | 1.399 | 1538 MB | 1538 MB | 96 |
| linefit-opt | 487 ms ± 2.9 ms | 412 ms ± 839 µs | 0.848 | 8 | 188 ms ± 1.2 ms | 167 ms ± 2.6 ms | 0.885 | 290 ms | 420 ms | 1.452 | 1.454 | 1.450 | 2050 MB | 2050 MB | b7 |
| linefit | 492 ms ± 3.4 ms | 414 ms ± 804 µs | 0.843 | 8 | 188 ms ± 1.4 ms | 166 ms ± 1.9 ms | 0.882 | 289 ms | 422 ms | 1.461 | 1.462 | 1.460 | 2050 MB | 2050 MB | b9 |
| low-d-decomp | 838 ms ± 2.8 ms | 663 ms ± 3.0 ms | 0.790 | 6 | 279 ms ± 1.1 ms | 242 ms ± 884 µs | 0.866 | 1.10 s | 1.59 s | 1.446 | 2.628 | 1.101 | 639 MB | 640 MB | bf |
| lu | 994 ms ± 2.0 ms | 786 ms ± 5.9 ms | 0.790 | 6 | 306 ms ± 4.7 ms | 239 ms ± 5.2 ms | 0.775 | 385 ms | 595 ms | 1.546 | 1.919 | 1.406 | 17.6 MB | 17.6 MB | ae |
| max-indep-set | 1.09 s ± 2.3 ms | 852 ms ± 1.6 ms | 0.779 | 6 | 349 ms ± 2.9 ms | 281 ms ± 1.5 ms | 0.808 | 1.25 s | 1.77 s | 1.421 | 2.691 | 1.076 | 614 MB | 614 MB | bb |
| mcss-opt | 621 ms ± 449 µs | 223 ms ± 327 µs | 0.360 | 6 | 89.0 ms ± 516 µs | 55.0 ms ± 461 µs | 0.616 | 293 ms | 418 ms | 1.427 | 1.445 | 1.419 | 514 MB | 514 MB | 28 |
| mcss | 620 ms ± 602 µs | 223 ms ± 630 µs | 0.359 | 6 | 89.2 ms ± 672 µs | 54.8 ms ± 411 µs | 0.614 | 271 ms | 380 ms | 1.401 | 1.351 | 1.423 | 514 MB | 514 MB | b6 |
| msort-int32 | 1.74 s ± 3.0 ms | 1.07 s ± 600 µs | 0.616 | 6 | 293 ms ± 1.6 ms | 184 ms ± 480 µs | 0.625 | 393 ms | 593 ms | 1.507 | 1.767 | 1.389 | 386 MB | 386 MB | bd |
| msort-strings | 1.28 s ± 5.4 ms | 809 ms ± 1.7 ms | 0.631 | 6 | 345 ms ± 2.2 ms | 248 ms ± 1.0 ms | 0.718 | 445 ms | 648 ms | 1.455 | 1.785 | 1.303 | 306 MB | 306 MB | 1d |
| msort | 1.74 s ± 2.8 ms | 1.07 s ± 2.2 ms | 0.616 | 6 | 293 ms ± 591 µs | 183 ms ± 410 µs | 0.625 | 393 ms | 579 ms | 1.473 | 1.774 | 1.337 | 386 MB | 386 MB | 94 |
| nearest-nbrs | 498 ms ± 3.6 ms | 439 ms ± 4.4 ms | 0.883 | 8 | 134 ms ± 1.3 ms | 106 ms ± 1.6 ms | 0.794 | 597 ms | 838 ms | 1.405 | 2.060 | 1.181 | 50.1 MB | 48.2 MB | 24 |
| nqueens-simple | 1.12 s ± 2.2 ms | 1.06 s ± 968 µs | 0.950 | 6 | 179 ms ± 1.5 ms | 168 ms ± 658 µs | 0.934 | 259 ms | 406 ms | 1.567 | 1.324 | 1.674 | 1.5 MB | 1.6 MB | b5 |
| nqueens | 1.14 s ± 2.3 ms | 1.08 s ± 2.1 ms | 0.946 | 6 | 190 ms ± 2.9 ms | 172 ms ± 1.5 ms | 0.910 | 266 ms | 394 ms | 1.480 | 1.326 | 1.548 | 1.5 MB | 1.6 MB | b1 |
| ocaml-binarytrees5 † | 1.80 s ± 14.5 ms | 20.9 ms ± 453 µs | 0.012 | 6 | 537 ms ± 7.2 ms | 18.3 ms ± 350 µs | 0.034 | 290 ms | 442 ms | 1.522 | 1.677 | 1.460 | 65.5 MB | 33.7 MB | 2a |
| ocaml-game-of-life-pure | 1.09 s ± 871 µs | 212 ms ± 1.1 ms | 0.194 | 6 | 211 ms ± 355 µs | 53.8 ms ± 139 µs | 0.256 | 301 ms | 499 ms | 1.656 | 1.800 | 1.593 | 9.6 MB | 9.6 MB | 93 |
| ocaml-game-of-life | 1.22 s ± 1.2 ms | 199 ms ± 1.2 ms | 0.162 | 6 | 235 ms ± 377 µs | 44.5 ms ± 268 µs | 0.189 | 302 ms | 488 ms | 1.617 | 1.781 | 1.546 | 9.6 MB | 9.6 MB | 25 |
| ocaml-lu-decomp | 1.48 s ± 338 µs | 241 ms ± 3.2 ms | 0.162 | 6 | 418 ms ± 1.4 ms | 119 ms ± 830 µs | 0.286 | 313 ms | 503 ms | 1.606 | 1.746 | 1.547 | 33.6 MB | 33.6 MB | aa |
| ocaml-mandelbrot | 1.95 s ± 323 µs | 1.86 s ± 349 µs | 0.952 | 6 | 355 ms ± 4.4 ms | 337 ms ± 663 µs | 0.953 | 283 ms | 436 ms | 1.539 | 1.593 | 1.516 | 33.5 MB | 33.6 MB | b8 |
| ocaml-nbody-imm | 1.51 s ± 160 µs | 673 ms ± 106 µs | 0.447 | 6 | 207 ms ± 694 µs | 151 ms ± 3.2 ms | 0.722 | 325 ms | 477 ms | 1.470 | 1.735 | 1.358 | 1.6 MB | 1.7 MB | bc |
| ocaml-nbody-packed | 1.53 s ± 191 µs | 781 ms ± 649 µs | 0.511 | 6 | 304 ms ± 881 µs | 175 ms ± 262 µs | 0.576 | 319 ms | 558 ms | 1.748 | 1.931 | 1.668 | 1.6 MB | 1.7 MB | 31 |
| ocaml-nbody | 1.54 s ± 1.3 ms | 685 ms ± 1.7 ms | 0.445 | 6 | 270 ms ± 736 µs | 140 ms ± 402 µs | 0.518 | 372 ms | 614 ms | 1.649 | 2.038 | 1.503 | 1.6 MB | 1.7 MB | 2b |
| palindrome | 584 ms ± 4.5 ms | 127 ms ± 1.6 ms | 0.217 | 6 | 90.6 ms ± 813 µs | 26.3 ms ± 108 µs | 0.290 | 610 ms | 873 ms | 1.432 | 2.408 | 1.137 | 17.7 MB | 17.7 MB | b4 |
| parens | 139 ms ± 1.4 ms | 123 ms ± 640 µs | 0.886 | 22 | 44.7 ms ± 337 µs | 42.2 ms ± 359 µs | 0.943 | 273 ms | 398 ms | 1.456 | 1.440 | 1.464 | 514 MB | 514 MB | ab |
| primes-blocked | 422 ms ± 1.7 ms | 298 ms ± 2.0 ms | 0.707 | 8 | 143 ms ± 861 µs | 116 ms ± 533 µs | 0.808 | 411 ms | 624 ms | 1.519 | 1.913 | 1.373 | 1090 MB | 1090 MB | c1 |
| primes-segmented | 558 ms ± 1.8 ms | 514 ms ± 4.6 ms | 0.922 | 6 | 124 ms ± 676 µs | 119 ms ± 692 µs | 0.964 | 345 ms | 544 ms | 1.575 | 1.740 | 1.510 | 141 MB | 142 MB | ba |
| primes-simple-bool | 922 ms ± 7.5 ms | 871 ms ± 4.2 ms | 0.945 | 6 | 924 ms ± 11.1 ms | 288 ms ± 3.7 ms | 0.311 | 403 ms | 614 ms | 1.523 | 1.869 | 1.392 | 546 MB | 546 MB | b3 |
| primes | 930 ms ± 8.6 ms | 875 ms ± 9.3 ms | 0.941 | 6 | 931 ms ± 11.7 ms | 290 ms ± 4.3 ms | 0.310 | 402 ms | 616 ms | 1.533 | 1.896 | 1.398 | 546 MB | 546 MB | a1 |
| pure-msort-int32 | 813 ms ± 2.9 ms | 495 ms ± 1.1 ms | 0.608 | 6 | 134 ms ± 600 µs | 88.5 ms ± 523 µs | 0.659 | 387 ms | 593 ms | 1.533 | 1.902 | 1.371 | 194 MB | 194 MB | 03 |
| pure-msort-strings | 1.30 s ± 2.2 ms | 808 ms ± 2.5 ms | 0.624 | 6 | 340 ms ± 1.5 ms | 247 ms ± 1.1 ms | 0.726 | 449 ms | 657 ms | 1.462 | 1.953 | 1.245 | 306 MB | 306 MB | 0b |
| pure-msort | 801 ms ± 1.9 ms | 494 ms ± 454 µs | 0.617 | 6 | 135 ms ± 928 µs | 88.8 ms ± 583 µs | 0.659 | 399 ms | 611 ms | 1.532 | 1.940 | 1.359 | 194 MB | 194 MB | 06 |
| pure-nn | 442 ms ± 4.4 ms | 372 ms ± 4.4 ms | 0.842 | 8 | 177 ms ± 1.6 ms | 139 ms ± 1.9 ms | 0.781 | 575 ms | 816 ms | 1.418 | 2.094 | 1.181 | 66.2 MB | 58.2 MB | 09 |
| pure-quickhull | 740 ms ± 2.0 ms | 511 ms ± 3.1 ms | 0.690 | 6 | 165 ms ± 641 µs | 129 ms ± 385 µs | 0.786 | 479 ms | 824 ms | 1.721 | 2.217 | 1.511 | 734 MB | 734 MB | 1f |
| pure-skyline | 880 ms ± 4.7 ms | 586 ms ± 8.6 ms | 0.668 | 6 | 203 ms ± 1.7 ms | 176 ms ± 2.6 ms | 0.861 | 760 ms | 1.22 s | 1.605 | 2.617 | 1.322 | 250 MB | 250 MB | 9e |
| quickhull | 744 ms ± 4.7 ms | 513 ms ± 3.4 ms | 0.691 | 6 | 165 ms ± 635 µs | 130 ms ± 523 µs | 0.785 | 457 ms | 754 ms | 1.651 | 2.142 | 1.438 | 734 MB | 734 MB | 07 |
| random | 225 ms ± 1.6 ms | 205 ms ± 1.4 ms | 0.909 | 14 | 160 ms ± 1.2 ms | 155 ms ± 1.0 ms | 0.976 | 287 ms | 463 ms | 1.613 | 1.635 | 1.603 | 1026 MB | 1026 MB | ad |
| range-tree | 2.18 s ± 2.7 ms | 1.61 s ± 4.3 ms | 0.740 | 6 | 696 ms ± 5.5 ms | 555 ms ± 3.3 ms | 0.799 | 743 ms | 1.24 s | 1.665 | 2.208 | 1.488 | 1330 MB | 1331 MB | 26 |
| raytracer | 954 ms ± 3.3 ms | 739 ms ± 3.5 ms | 0.774 | 6 | 162 ms ± 963 µs | 127 ms ± 704 µs | 0.787 | 422 ms | 621 ms | 1.473 | 1.895 | 1.318 | 5.7 MB | 5.7 MB | 29 |
| reverb | 715 ms ± 1.7 ms | 537 ms ± 2.0 ms | 0.751 | 6 | 225 ms ± 1.6 ms | 193 ms ± 1.9 ms | 0.860 | 477 ms | 855 ms | 1.791 | 2.438 | 1.527 | 781 MB | 781 MB | 21 |
| samplesort | 851 ms ± 7.1 ms | 749 ms ± 2.0 ms | 0.883 | 6 | 139 ms ± 476 µs | 121 ms ± 601 µs | 0.873 | 625 ms | 897 ms | 1.435 | 2.227 | 1.162 | 162 MB | 162 MB | 0c |
| seam-carve-index | 711 ms ± 2.4 ms | 608 ms ± 1.0 ms | 0.856 | 6 | 403 ms ± 1.4 ms | 284 ms ± 2.2 ms | 0.707 | 394 ms | 681 ms | 1.731 | 2.166 | 1.551 | 33.6 MB | 33.7 MB | 0d |
| seam-carve | 885 ms ± 806 µs | 802 ms ± 703 µs | 0.907 | 6 | 288 ms ± 658 µs | 229 ms ± 1.2 ms | 0.797 | 390 ms | 654 ms | 1.676 | 2.154 | 1.476 | 25.6 MB | 25.7 MB | 2e |
| shuf | 511 ms ± 2.7 ms | 444 ms ± 1.2 ms | 0.870 | 6 | 260 ms ± 1.3 ms | 215 ms ± 769 µs | 0.826 | 657 ms | 984 ms | 1.497 | 2.513 | 1.178 | 678 MB | 678 MB | 99 |
| skyline | 885 ms ± 3.4 ms | 583 ms ± 8.0 ms | 0.656 | 6 | 200 ms ± 3.1 ms | 172 ms ± 1.7 ms | 0.866 | 762 ms | 1.23 s | 1.611 | 2.613 | 1.330 | 250 MB | 250 MB | 15 |
| sparse-mxv-opt | 452 ms ± 4.5 ms | 327 ms ± 4.5 ms | 0.724 | 8 | 177 ms ± 1.1 ms | 150 ms ± 765 µs | 0.846 | 318 ms | 451 ms | 1.417 | 1.631 | 1.331 | 2066 MB | 2066 MB | 19 |
| sparse-mxv | 457 ms ± 5.0 ms | 331 ms ± 4.4 ms | 0.722 | 8 | 177 ms ± 2.9 ms | 150 ms ± 1.2 ms | 0.859 | 324 ms | 463 ms | 1.428 | 1.645 | 1.342 | 2066 MB | 2066 MB | c0 |
| subset-sum | 608 ms ± 1.7 ms | 548 ms ± 2.7 ms | 0.902 | 6 | 301 ms ± 2.7 ms | 279 ms ± 2.0 ms | 0.929 | 353 ms | 532 ms | 1.504 | 1.700 | 1.430 | 2050 MB | 2050 MB | ac |
| suffix-array | 1.13 s ± 2.9 ms | 787 ms ± 2.9 ms | 0.693 | 6 | 218 ms ± 2.2 ms | 164 ms ± 2.9 ms | 0.746 | 612 ms | 977 ms | 1.598 | 2.272 | 1.316 | 514 MB | 514 MB | b2 |
| tape-delay | 527 ms ± 2.7 ms | 456 ms ± 2.1 ms | 0.863 | 6 | 322 ms ± 1.7 ms | 290 ms ± 1.1 ms | 0.901 | 385 ms | 682 ms | 1.771 | 2.241 | 1.573 | 1027 MB | 1027 MB | a0 |
| tinykaboom | 708 ms ± 4.5 ms | 704 ms ± 3.8 ms | 0.996 | 6 | 116 ms ± 1.3 ms | 114 ms ± 315 µs | 0.987 | 323 ms | 557 ms | 1.726 | 1.724 | 1.727 | 2.1 MB | 2.2 MB | 2f |
| to-gif | 1.27 s ± 25.0 ms | 881 ms ± 12.5 ms | 0.697 | 6 | 658 ms ± 8.4 ms | 559 ms ± 12.8 ms | 0.843 | 540 ms | 1.07 s | 1.974 | 2.441 | 1.774 | 130 MB | 130 MB | 18 |
| tokens | 289 ms ± 1.8 ms | 232 ms ± 639 µs | 0.804 | 12 | 129 ms ± 591 µs | 103 ms ± 410 µs | 0.794 | 336 ms | 544 ms | 1.616 | 1.904 | 1.491 | 578 MB | 578 MB | b6 |
| triangle-count | 457 ms ± 2.3 ms | 414 ms ± 3.3 ms | 0.905 | 8 | 158 ms ± 1.0 ms | 143 ms ± 702 µs | 0.909 | 376 ms | 561 ms | 1.493 | 1.859 | 1.334 | 138 MB | 138 MB | 0b |
| wc-opt | 201 ms ± 1.3 ms | 127 ms ± 858 µs | 0.632 | 16 | 55.4 ms ± 342 µs | 41.9 ms ± 318 µs | 0.757 | 284 ms | 425 ms | 1.494 | 1.487 | 1.496 | 514 MB | 514 MB | 28 |
| wc | 202 ms ± 1.2 ms | 127 ms ± 719 µs | 0.631 | 16 | 55.8 ms ± 342 µs | 42.3 ms ± 373 µs | 0.757 | 286 ms | 425 ms | 1.486 | 1.487 | 1.486 | 514 MB | 514 MB | a5 |

</details>

<details><summary>polybench (30 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2mm | 949 ms ± 477 µs | 906 ms ± 799 µs | 0.955 | 6 | 300 ms | 413 ms | 1.376 | 1.710 | 1.226 | 25.6 MB | 25.6 MB | a6 |
| 3mm | 1.53 s ± 2.8 ms | 1.45 s ± 59 µs | 0.947 | 6 | 302 ms | 404 ms | 1.336 | 1.672 | 1.193 | 37.5 MB | 37.6 MB | b3 |
| adi | 867 ms ± 50 µs | 866 ms ± 53 µs | 1.000 | 6 | 285 ms | 363 ms | 1.271 | 1.638 | 1.096 | 17.6 MB | 17.6 MB | 27 |
| atax | 98.3 ms ± 678 µs | 75.7 ms ± 219 µs | 0.771 | 32 | 268 ms | 334 ms | 1.248 | 1.498 | 1.130 | 258 MB | 258 MB | 12 |
| bicg | 81.5 ms ± 717 µs | 72.1 ms ± 161 µs | 0.886 | 38 | 276 ms | 352 ms | 1.277 | 1.534 | 1.160 | 258 MB | 258 MB | 97 |
| cholesky | 641 ms ± 1.7 ms | 190 ms ± 873 µs | 0.296 | 6 | 276 ms | 419 ms | 1.515 | 1.587 | 1.482 | 9.5 MB | 9.6 MB | ae |
| correlation | 752 ms ± 27.8 ms | 237 ms ± 11.8 ms | 0.313 | 6 | 283 ms | 475 ms | 1.676 | 1.690 | 1.669 | 17.6 MB | 17.6 MB | 05 |
| covariance | 785 ms ± 29.9 ms | 231 ms ± 9.9 ms | 0.286 | 6 | 272 ms | 446 ms | 1.638 | 1.602 | 1.655 | 17.5 MB | 17.6 MB | 2b |
| deriche | 445 ms ± 13.5 ms | 424 ms ± 11.2 ms | 0.946 | 8 | 284 ms | 373 ms | 1.310 | 1.631 | 1.162 | 514 MB | 514 MB | 31 |
| doitgen | 1.72 s ± 5.9 ms | 578 ms ± 5.0 ms | 0.338 | 6 | 276 ms | 398 ms | 1.445 | 1.591 | 1.378 | 66.1 MB | 66.1 MB | b8 |
| durbin | 844 ms ± 2.1 ms | 503 ms ± 252 µs | 0.595 | 6 | 271 ms | 347 ms | 1.278 | 1.522 | 1.162 | 2.3 MB | 2.3 MB | b4 |
| fdtd-2d | 703 ms ± 3.8 ms | 208 ms ± 1.3 ms | 0.296 | 6 | 291 ms | 407 ms | 1.401 | 1.732 | 1.249 | 25.6 MB | 25.6 MB | 0b |
| floyd-warshall | 1.07 s ± 1.2 ms | 246 ms ± 2.1 ms | 0.229 | 6 | 260 ms | 324 ms | 1.247 | 1.445 | 1.157 | 17.5 MB | 17.6 MB | a0 |
| gemm | 370 ms ± 1.2 ms | 84.9 ms ± 252 µs | 0.229 | 10 | 280 ms | 382 ms | 1.364 | 1.611 | 1.253 | 25.5 MB | 25.6 MB | a3 |
| gemver | 398 ms ± 10.8 ms | 336 ms ± 11.0 ms | 0.853 | 8 | 298 ms | 427 ms | 1.435 | 1.687 | 1.313 | 514 MB | 514 MB | 9f |
| gesummv | 124 ms ± 948 µs | 115 ms ± 638 µs | 0.925 | 26 | 275 ms | 346 ms | 1.260 | 1.533 | 1.133 | 514 MB | 514 MB | ac |
| gramschmidt | 708 ms ± 10.0 ms | 681 ms ± 12.1 ms | 0.959 | 6 | 286 ms | 364 ms | 1.272 | 1.615 | 1.120 | 25.6 MB | 25.6 MB | 15 |
| heat-3d | 1.45 s ± 1.0 ms | 453 ms ± 1.1 ms | 0.313 | 6 | 283 ms | 362 ms | 1.278 | 1.561 | 1.150 | 17.5 MB | 17.6 MB | b2 |
| jacobi-1d | 792 ms ± 1.2 ms | 256 ms ± 976 µs | 0.322 | 6 | 266 ms | 327 ms | 1.230 | 1.454 | 1.124 | 2.1 MB | 2.1 MB | 29 |
| jacobi-2d | 840 ms ± 2.0 ms | 198 ms ± 819 µs | 0.236 | 6 | 274 ms | 348 ms | 1.274 | 1.524 | 1.157 | 17.5 MB | 17.6 MB | bf |
| lu | 720 ms ± 3.0 ms | 269 ms ± 2.8 ms | 0.373 | 6 | 273 ms | 420 ms | 1.535 | 1.579 | 1.515 | 9.5 MB | 9.6 MB | 30 |
| ludcmp | 719 ms ± 1.3 ms | 267 ms ± 2.2 ms | 0.371 | 6 | 288 ms | 449 ms | 1.557 | 1.672 | 1.505 | 9.6 MB | 9.6 MB | 2f |
| mvt | 190 ms ± 7.0 ms | 181 ms ± 6.8 ms | 0.921 | 16 | 285 ms | 373 ms | 1.309 | 1.621 | 1.163 | 258 MB | 258 MB | 2a |
| nussinov | 983 ms ± 6.3 ms | 969 ms ± 8.9 ms | 0.982 | 6 | 264 ms | 320 ms | 1.211 | 1.474 | 1.090 | 33.6 MB | 33.6 MB | 9b |
| seidel-2d | 972 ms ± 66 µs | 954 ms ± 80 µs | 0.982 | 6 | 264 ms | 331 ms | 1.254 | 1.527 | 1.132 | 5.5 MB | 5.6 MB | be |
| symm | 383 ms ± 3.6 ms | 381 ms ± 2.1 ms | 0.997 | 8 | 279 ms | 365 ms | 1.306 | 1.630 | 1.155 | 21.6 MB | 21.6 MB | a5 |
| syr2k | 538 ms ± 2.8 ms | 536 ms ± 5.4 ms | 0.992 | 6 | 282 ms | 378 ms | 1.338 | 1.601 | 1.215 | 25.5 MB | 25.6 MB | a2 |
| syrk | 766 ms ± 3.0 ms | 758 ms ± 1.2 ms | 0.988 | 6 | 276 ms | 359 ms | 1.300 | 1.508 | 1.206 | 33.6 MB | 33.6 MB | 9a |
| trisolv | 41.1 ms ± 179 µs | 34.1 ms ± 143 µs | 0.831 | 70 | 263 ms | 320 ms | 1.218 | 1.467 | 1.104 | 258 MB | 258 MB | a4 |
| trmm | 344 ms ± 30.9 ms | 303 ms ± 241 µs | 0.908 | 8 | 272 ms | 341 ms | 1.254 | 1.532 | 1.126 | 13.6 MB | 13.6 MB | 13 |

</details>

<details><summary>respelled (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| exprtree | 3.0 ms ± 32 µs | 2.1 ms ± 29 µs | 0.680 | 220 | 241 ms | 270 ms | 1.117 | 1.459 | 0.964 | 1.8 MB | 1.5 MB | 26 |
| factorial | 48.8 ms ± 47 µs | 48.7 ms ± 32 µs | 0.999 | 60 | 218 ms | 236 ms | 1.085 | 1.183 | 1.039 | 1.5 MB | 1.5 MB | 99 |
| isqrt | 10.7 ms ± 36 µs | 8.0 ms ± 22 µs | 0.746 | 144 | 220 ms | 222 ms | 1.006 | 0.962 | 1.026 | 1.5 MB | 1.5 MB | ad |
| listops | 1.1 ms ± 26 µs | 1.0 ms ± 23 µs | 0.961 | 300 | 225 ms | 242 ms | 1.075 | 1.104 | 1.062 | 1.6 MB | 1.6 MB | 1b |
| mutual | 11.1 ms ± 268 µs | 10.3 ms ± 225 µs | 0.918 | 112 | 218 ms | 240 ms | 1.102 | 1.265 | 1.026 | 1.5 MB | 1.5 MB | 0d |
| pascal § | 42.6 ms ± 727 µs | 990 µs ± 22 µs | 0.023 | 68 | 220 ms | 259 ms | 1.180 | 1.541 | 1.016 | 1.5 MB | 1.5 MB | 14 |
| powmod | 55.2 ms ± 48 µs | 54.7 ms ± 40 µs | 0.991 | 54 | 278 ms | 255 ms | 0.918 | 1.211 | 0.806 | 1.5 MB | 1.5 MB | 1f |
| queens/r1 | 4.41 s ± 15.5 ms | 3.66 s ± 4.0 ms | 0.830 | 6 | 260 ms | 345 ms | 1.326 | 1.362 | 1.309 | 1.7 MB | 1.7 MB | a7 |
| queens/r2 | 4.57 s ± 19.6 ms | 3.88 s ± 5.5 ms | 0.849 | 6 | 261 ms | 340 ms | 1.302 | 1.333 | 1.288 | 1.7 MB | 1.7 MB | 9d |
| queens/r3 | 4.41 s ± 16.8 ms | 3.75 s ± 9.3 ms | 0.850 | 6 | 257 ms | 339 ms | 1.319 | 1.336 | 1.311 | 1.6 MB | 1.6 MB | c0 |

</details>

<details><summary>closures (14 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cps/helpers | 317 ms ± 2.5 ms | 300 ms ± 787 µs | 0.947 | 10 | 249 ms | 289 ms | 1.161 | 1.262 | 1.119 | 1.5 MB | 1.5 MB | 03 |
| cps | 327 ms ± 522 µs | 299 ms ± 76 µs | 0.915 | 10 | 249 ms | 288 ms | 1.158 | 1.288 | 1.103 | 1.5 MB | 1.6 MB | 1e |
| delaunay-animation | 4.63 s ± 9.3 ms | 1.15 s ± 2.5 ms | 0.249 | 6 | 2.29 s | 2.98 s | 1.301 | 2.372 | 1.015 | 185 MB | 180 MB | 09 |
| mapfold | 192 ms ± 1.9 ms | 53.3 ms ± 346 µs | 0.278 | 16 | 250 ms | 277 ms | 1.107 | 1.390 | 0.989 | 1.5 MB | 1.6 MB | a2 |
| palindrome | 3.40 s ± 9.8 ms | 124 ms ± 1.2 ms | 0.037 | 6 | 667 ms | 934 ms | 1.401 | 2.853 | 1.010 | 17.9 MB | 17.7 MB | 28 |
| pfor/helpers | 62.6 ms ± 559 µs | 31.4 ms ± 182 µs | 0.504 | 48 | 266 ms | 394 ms | 1.479 | 1.479 | 1.478 | 258 MB | 258 MB | b7 |
| pfor | 831 ms ± 2.5 ms | 31.5 ms ± 213 µs | 0.038 | 6 | 267 ms | 399 ms | 1.494 | 1.476 | 1.502 | 258 MB | 258 MB | 19 |
| pipeline/helpers | 49.0 ms ± 999 µs | 47.7 ms ± 714 µs | 0.972 | 62 | 247 ms | 290 ms | 1.175 | 1.263 | 1.135 | 1.5 MB | 1.6 MB | a5 |
| pipeline | 375 ms ± 1.4 ms | 48.2 ms ± 922 µs | 0.127 | 8 | 258 ms | 290 ms | 1.126 | 1.305 | 1.049 | 1.6 MB | 1.6 MB | 1f |
| search/helpers | 173 ms ± 1.6 ms | 99.6 ms ± 1.1 ms | 0.575 | 18 | 255 ms | 345 ms | 1.351 | 1.399 | 1.331 | 1.5 MB | 1.6 MB | c0 |
| search | 463 ms ± 1.7 ms | 99.2 ms ± 968 µs | 0.214 | 8 | 270 ms | 346 ms | 1.280 | 1.412 | 1.227 | 1.5 MB | 1.6 MB | 07 |
| twolevel/helpers | 69.8 ms ± 617 µs | 69.9 ms ± 622 µs | 1.003 | 44 | 235 ms | 260 ms | 1.106 | 1.177 | 1.073 | 1.5 MB | 1.6 MB | 9d |
| twolevel | 422 ms ± 1.8 ms | 70.9 ms ± 499 µs | 0.168 | 8 | 243 ms | 262 ms | 1.077 | 1.198 | 1.025 | 1.6 MB | 1.6 MB | b6 |
| wc | 2.31 s ± 4.8 ms | 126 ms ± 847 µs | 0.054 | 6 | 293 ms | 425 ms | 1.449 | 1.521 | 1.418 | 514 MB | 514 MB | 21 |

</details>

<details><summary>calx (10 programs)</summary>

| program | run 1T main | run 1T int | × | runs | run 10T main | run 10T int | × | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| csv | 179 ms ± 1.3 ms | 92.0 ms ± 843 µs | 0.513 | 18 |  |  |  | 472 ms | 624 ms | 1.321 | 1.926 | 1.081 | 65.8 MB | 65.8 MB | bf |
| hashmap | 328 ms ± 2.5 ms | 293 ms ± 3.6 ms | 0.899 | 10 |  |  |  | 471 ms | 684 ms | 1.452 | 2.165 | 1.167 | 214 MB | 214 MB | ad |
| logs | 157 ms ± 1.8 ms | 132 ms ± 1.3 ms | 0.839 | 20 |  |  |  | 819 ms | 974 ms | 1.189 | 2.198 | 0.920 | 142 MB | 142 MB | 0e |
| objects | 654 ms ± 10.6 ms | 168 ms ± 1.2 ms | 0.256 | 6 |  |  |  | 280 ms | 338 ms | 1.209 | 1.283 | 1.180 | 124 MB | 52.3 MB | bc |
| parmandel | 1.09 s ± 762 µs | 1.10 s ± 1.1 ms | 1.003 | 6 | 201 ms ± 1.4 ms | 201 ms ± 608 µs | 1.005 | 292 ms | 428 ms | 1.468 | 1.573 | 1.421 | 33.5 MB | 33.6 MB | b2 |
| parspectral | 677 ms ± 334 µs | 640 ms ± 86 µs | 0.946 | 6 | 106 ms ± 614 µs | 98.1 ms ± 275 µs | 0.930 | 322 ms | 483 ms | 1.498 | 1.662 | 1.427 | 1.6 MB | 1.7 MB | b3 |
| parsum | 530 ms ± 131 µs | 530 ms ± 54 µs | 1.000 | 6 | 77.6 ms ± 330 µs | 77.8 ms ± 391 µs | 1.002 | 284 ms | 416 ms | 1.463 | 1.447 | 1.470 | 1.5 MB | 1.6 MB | b4 |
| sort | 1.14 s ± 3.6 ms | 1.13 s ± 4.3 ms | 0.997 | 6 |  |  |  | 458 ms | 683 ms | 1.491 | 2.222 | 1.237 | 222 MB | 222 MB | 1b |
| text | 127 ms ± 2.5 ms | 123 ms ± 1.7 ms | 0.971 | 26 |  |  |  | 356 ms | 455 ms | 1.280 | 1.859 | 1.027 | 386 MB | 386 MB | af |
| wordcount | 120 ms ± 1.0 ms | 115 ms ± 1.2 ms | 0.957 | 26 |  |  |  | 412 ms | 573 ms | 1.392 | 1.833 | 1.190 | 71.6 MB | 71.7 MB | 94 |

</details>

<details><summary>scimark (5 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fft | 928 ms ± 2.9 ms | 901 ms ± 2.1 ms | 0.971 | 6 | 290 ms | 390 ms | 1.347 | 1.765 | 1.114 | 1.6 MB | 1.6 MB | 93 |
| lu | 907 ms ± 6.1 ms | 255 ms ± 2.2 ms | 0.281 | 6 | 373 ms | 545 ms | 1.462 | 1.941 | 1.217 | 1.7 MB | 1.7 MB | 03 |
| monte-carlo | 625 ms ± 3.7 ms | 621 ms ± 3.5 ms | 0.996 | 6 | 281 ms | 362 ms | 1.286 | 1.605 | 1.115 | 1.6 MB | 1.6 MB | 2e |
| sor | 888 ms ± 916 µs | 836 ms ± 102 µs | 0.942 | 6 | 278 ms | 384 ms | 1.381 | 1.845 | 1.132 | 1.6 MB | 1.6 MB | 94 |
| sparse-matmult | 1.01 s ± 2.1 ms | 941 ms ± 23.6 ms | 0.924 | 6 | 290 ms | 411 ms | 1.418 | 1.921 | 1.143 | 1.6 MB | 1.7 MB | b7 |

</details>

<details><summary>tacle (57 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| adpcm_dec | 1.04 s ± 2.1 ms | 487 ms ± 3.0 ms | 0.466 | 6 | 416 ms | 617 ms | 1.484 | 2.173 | 1.161 | 1.6 MB | 1.6 MB | 78 |
| adpcm_enc | 1.07 s ± 2.6 ms | 585 ms ± 1.9 ms | 0.544 | 6 | 452 ms | 699 ms | 1.545 | 2.387 | 1.189 | 1.6 MB | 1.6 MB | 80 |
| ammunition | 961 ms ± 6.7 ms | 515 ms ± 2.4 ms | 0.535 | 6 | 1.32 s | 3.04 s | 2.302 | 3.423 | 1.821 | 1.7 MB | 1.7 MB | 7d |
| anagram | 982 ms ± 3.4 ms | 465 ms ± 1.2 ms | 0.474 | 6 | 946 ms | 883 ms | 0.933 | 1.620 | 0.665 | 2.2 MB | 1.8 MB | 6f |
| audiobeam | 986 ms ± 1.9 ms | 752 ms ± 3.0 ms | 0.763 | 6 | 1.59 s | 983 ms | 0.620 | 1.544 | 0.304 | 3.1 MB | 1.8 MB | 62 |
| binarysearch | 1.01 s ± 9.2 ms | 625 ms ± 3.7 ms | 0.619 | 6 | 264 ms | 338 ms | 1.284 | 1.505 | 1.180 | 1.6 MB | 1.6 MB | 6d |
| bitcount | 974 ms ± 3.5 ms | 879 ms ± 5.0 ms | 0.900 | 6 | 312 ms | 367 ms | 1.175 | 1.461 | 1.019 | 1.6 MB | 1.6 MB | 79 |
| bitonic | 969 ms ± 17.9 ms | 605 ms ± 5.5 ms | 0.631 | 6 | 275 ms | 339 ms | 1.232 | 1.488 | 1.115 | 1.6 MB | 1.6 MB | 77 |
| bsort | 991 ms ± 9.4 ms | 294 ms ± 1.2 ms | 0.296 | 6 | 272 ms | 373 ms | 1.372 | 1.749 | 1.184 | 1.6 MB | 1.6 MB | 6c |
| cjpeg_transupp | 928 ms ± 1.9 ms | 567 ms ± 3.7 ms | 0.611 | 6 | 1.25 s | 1.89 s | 1.511 | 2.688 | 1.132 | 1.7 MB | 1.7 MB | 74 |
| cjpeg_wrbmp | 1.03 s ± 1.3 ms | 655 ms ± 5.8 ms | 0.636 | 6 | 352 ms | 416 ms | 1.184 | 1.911 | 0.898 | 1.6 MB | 1.6 MB | 71 |
| complex_updates | 881 ms ± 2.4 ms | 480 ms ± 2.9 ms | 0.545 | 6 | 296 ms | 418 ms | 1.415 | 1.908 | 1.208 | 1.6 MB | 1.6 MB | 87 |
| cosf | 923 ms ± 3.1 ms | 738 ms ± 2.6 ms | 0.799 | 6 | 300 ms | 374 ms | 1.248 | 1.495 | 1.128 | 1.6 MB | 1.6 MB | 65 |
| countnegative | 1.04 s ± 3.1 ms | 320 ms ± 2.4 ms | 0.307 | 6 | 264 ms | 420 ms | 1.591 | 1.664 | 1.560 | 1.5 MB | 1.6 MB | 8a |
| cubic | 900 ms ± 2.2 ms | 740 ms ± 514 µs | 0.822 | 6 | 425 ms | 537 ms | 1.262 | 1.768 | 1.010 | 1.6 MB | 1.6 MB | 6b |
| debie | 1.07 s ± 30.2 ms | 125 ms ± 822 µs | 0.118 | 6 | 13.57 s | 14.28 s | 1.053 | 2.480 | 0.922 | 3.6 MB | 2.9 MB | 76 |
| deg2rad | 849 ms ± 94 µs | 849 ms ± 112 µs | 1.000 | 6 | 243 ms | 289 ms | 1.189 | 1.316 | 1.134 | 1.5 MB | 1.6 MB | 85 |
| dijkstra | 1.06 s ± 1.8 ms | 760 ms ± 2.7 ms | 0.713 | 6 | 915 ms | 624 ms | 0.682 | 1.243 | 0.451 | 2.2 MB | 1.7 MB | 84 |
| fac | 1.07 s ± 21.5 ms | 1.03 s ± 4.3 ms | 0.966 | 6 | 248 ms | 291 ms | 1.173 | 1.334 | 1.106 | 1.5 MB | 1.6 MB | 8c |
| fft | 920 ms ± 9.3 ms | 484 ms ± 2.2 ms | 0.528 | 6 | 780 ms | 771 ms | 0.988 | 2.298 | 0.573 | 2.2 MB | 1.8 MB | 6c |
| filterbank | 799 ms ± 107 µs | 139 ms ± 837 µs | 0.174 | 6 | 368 ms | 671 ms | 1.822 | 1.944 | 1.742 | 1.6 MB | 1.6 MB | 78 |
| fir2dim | 977 ms ± 5.5 ms | 178 ms ± 1.6 ms | 0.181 | 6 | 298 ms | 456 ms | 1.530 | 2.044 | 1.293 | 1.6 MB | 1.6 MB | 7b |
| fmref | 1.00 s ± 9.2 ms | 741 ms ± 3.0 ms | 0.740 | 6 | 541 ms | 742 ms | 1.372 | 2.215 | 1.055 | 1.7 MB | 1.7 MB | 77 |
| g723_enc | 1.06 s ± 1.3 ms | 368 ms ± 7.8 ms | 0.349 | 6 | 422 ms | 652 ms | 1.545 | 2.199 | 1.176 | 1.6 MB | 1.6 MB | 6d |
| gsm_dec | 1.06 s ± 2.6 ms | 897 ms ± 2.8 ms | 0.844 | 6 | 902 ms | 1.26 s | 1.398 | 2.026 | 1.047 | 2.0 MB | 1.7 MB | 80 |
| gsm_enc | 1.03 s ± 10.4 ms | 484 ms ± 4.1 ms | 0.472 | 6 | 1.05 s | 1.66 s | 1.575 | 2.643 | 1.164 | 2.3 MB | 1.9 MB | 8f |
| h264_dec | 1.05 s ± 871 µs | 1.03 s ± 1.3 ms | 0.985 | 6 | 586 ms | 797 ms | 1.360 | 2.827 | 0.837 | 2.0 MB | 1.8 MB | 83 |
| huff_dec | 1.03 s ± 2.0 ms | 702 ms ± 8.3 ms | 0.684 | 6 | 364 ms | 487 ms | 1.339 | 1.557 | 1.227 | 1.6 MB | 1.6 MB | 91 |
| huff_enc | 949 ms ± 4.0 ms | 888 ms ± 19.0 ms | 0.945 | 6 | 404 ms | 478 ms | 1.184 | 1.570 | 1.014 | 1.6 MB | 1.6 MB | 81 |
| iir | 1.05 s ± 2.1 ms | 424 ms ± 12.4 ms | 0.396 | 6 | 266 ms | 391 ms | 1.470 | 2.020 | 1.210 | 1.6 MB | 1.6 MB | 6f |
| insertsort | 1.01 s ± 7.7 ms | 518 ms ± 2.2 ms | 0.515 | 6 | 269 ms | 366 ms | 1.362 | 1.739 | 1.190 | 1.6 MB | 1.6 MB | 69 |
| isqrt | 1.03 s ± 38.8 ms | 815 ms ± 1.9 ms | 0.807 | 6 | 249 ms | 301 ms | 1.206 | 1.381 | 1.131 | 1.5 MB | 1.6 MB | 79 |
| jfdctint | 981 ms ± 978 µs | 946 ms ± 15.5 ms | 0.958 | 6 | 326 ms | 534 ms | 1.638 | 2.758 | 1.121 | 1.6 MB | 1.6 MB | 7a |
| lift | 986 ms ± 2.1 ms | 279 ms ± 1.7 ms | 0.282 | 6 | 525 ms | 693 ms | 1.319 | 1.669 | 1.080 | 1.6 MB | 1.6 MB | 8e |
| lms | 933 ms ± 14.9 ms | 745 ms ± 14.7 ms | 0.801 | 6 | 315 ms | 518 ms | 1.643 | 2.408 | 1.297 | 1.6 MB | 1.6 MB | 86 |
| ludcmp | 917 ms ± 17.7 ms | 279 ms ± 2.4 ms | 0.307 | 6 | 318 ms | 440 ms | 1.384 | 2.028 | 1.089 | 1.6 MB | 1.6 MB | 71 |
| matrix1 | 1.05 s ± 2.3 ms | 528 ms ± 2.0 ms | 0.504 | 6 | 266 ms | 369 ms | 1.388 | 1.778 | 1.217 | 1.6 MB | 1.6 MB | 87 |
| md5 | 972 ms ± 16.6 ms | 766 ms ± 4.0 ms | 0.793 | 6 | 416 ms | 692 ms | 1.665 | 2.313 | 1.330 | 1.6 MB | 1.7 MB | 8a |
| minver | 998 ms ± 17.2 ms | 605 ms ± 4.2 ms | 0.612 | 6 | 336 ms | 541 ms | 1.612 | 2.391 | 1.239 | 1.6 MB | 1.6 MB | 62 |
| mpeg2 | 969 ms ± 1.6 ms | 925 ms ± 1.6 ms | 0.954 | 6 | 5.34 s | 2.79 s | 0.523 | 1.276 | 0.293 | 7.6 MB | 2.5 MB | 65 |
| ndes | 1.04 s ± 3.6 ms | 849 ms ± 1.7 ms | 0.814 | 6 | 431 ms | 596 ms | 1.383 | 2.183 | 0.962 | 1.6 MB | 1.7 MB | 6b |
| papabench/autopilot | 1.02 s ± 16.3 ms | 176 ms ± 2.2 ms | 0.174 | 6 | 5.15 s | 5.49 s | 1.066 | 2.541 | 0.827 | 2.2 MB | 1.7 MB | 74 |
| papabench/fly_by_wire | 833 ms ± 4.7 ms | 256 ms ± 1.4 ms | 0.307 | 6 | 2.18 s | 993 ms | 0.456 | 1.764 | 0.279 | 1.6 MB | 1.6 MB | 85 |
| petrinet | 990 ms ± 4.9 ms | 250 ms ± 1.6 ms | 0.252 | 6 | 307 ms | 415 ms | 1.353 | 1.884 | 1.109 | 1.5 MB | 1.6 MB | 15 |
| pm | 1.02 s ± 3.6 ms | 736 ms ± 3.3 ms | 0.719 | 6 | 786 ms | 1.03 s | 1.309 | 2.165 | 0.915 | 1.9 MB | 1.8 MB | 78 |
| powerwindow | 977 ms ± 2.7 ms | 787 ms ± 2.8 ms | 0.805 | 6 | 1.51 s | 1.15 s | 0.761 | 0.813 | 0.680 | 2.0 MB | 1.8 MB | 7b |
| prime | 980 ms ± 68.9 ms | 675 ms ± 27.1 ms | 0.683 | 6 | 247 ms | 301 ms | 1.215 | 1.400 | 1.135 | 1.5 MB | 1.6 MB | 16 |
| quicksort | 1.04 s ± 4.4 ms | 790 ms ± 187 µs | 0.765 | 6 | 1.11 s | 734 ms | 0.659 | 1.451 | 0.372 | 2.6 MB | 1.8 MB | 6d |
| rad2deg | 838 ms ± 91 µs | 817 ms ± 143 µs | 0.975 | 6 | 242 ms | 293 ms | 1.213 | 1.340 | 1.158 | 1.5 MB | 1.6 MB | 6c |
| recursion | 988 ms ± 11.8 ms | 840 ms ± 4.9 ms | 0.848 | 6 | 247 ms | 292 ms | 1.183 | 1.298 | 1.134 | 1.5 MB | 1.6 MB | 6f |
| rijndael_dec | 1.04 s ± 3.0 ms | 833 ms ± 2.7 ms | 0.802 | 6 | 2.26 s | 1.29 s | 0.570 | 1.539 | 0.268 | 3.9 MB | 2.0 MB | 71 |
| rijndael_enc | 1.06 s ± 2.5 ms | 912 ms ± 2.4 ms | 0.860 | 6 | 1.45 s | 1.11 s | 0.768 | 1.501 | 0.481 | 2.8 MB | 1.9 MB | 8c |
| rosace/thread1 | 624 ms ± 216 µs | 618 ms ± 99 µs | 0.990 | 6 | 284 ms | 364 ms | 1.281 | 1.608 | 1.127 | 1.5 MB | 1.6 MB | 69 |
| rosace/thread2 | 779 ms ± 3.2 ms | 573 ms ± 3.7 ms | 0.737 | 6 | 872 ms | 601 ms | 0.690 | 1.903 | 0.435 | 1.6 MB | 1.6 MB | 8e |
| sha | 871 ms ± 2.4 ms | 573 ms ± 16.7 ms | 0.651 | 6 | 1.31 s | 1.12 s | 0.856 | 1.674 | 0.513 | 2.8 MB | 1.9 MB | 91 |
| st | 905 ms ± 225 µs | 896 ms ± 86 µs | 0.990 | 6 | 287 ms | 366 ms | 1.276 | 1.668 | 1.102 | 1.5 MB | 1.6 MB | 86 |
| statemate | 1.12 s ± 4.0 ms | 935 ms ± 3.3 ms | 0.836 | 6 | 3.73 s | 2.46 s | 0.660 | 2.963 | 0.414 | 1.6 MB | 1.6 MB | 77 |

</details>

<details><summary>operf-micro (37 programs)</summary>

| program | run 1T main | run 1T int | × | runs | compile main | compile int | × | emit × | clang × | RSS main | RSS int | node |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| almabench | 1.10 s ± 1.4 ms | 771 ms ± 404 µs | 0.700 | 6 | 518 ms | 592 ms | 1.143 | 1.448 | 1.052 | 1.6 MB | 1.7 MB | 62 |
| bdd | 1.55 s ± 5.3 ms | 1.25 s ± 6.2 ms | 0.807 | 6 | 429 ms | 586 ms | 1.366 | 1.582 | 1.278 | 3.6 MB | 3.6 MB | 65 |
| bigarray_rev | 959 ms ± 3.9 ms | 354 ms ± 1.0 ms | 0.370 | 6 | 261 ms | 354 ms | 1.359 | 1.671 | 1.221 | 65.6 MB | 65.6 MB | 69 |
| boyer | 1.67 s ± 7.1 ms | 1.49 s ± 2.0 ms | 0.893 | 6 | 411 ms | 527 ms | 1.283 | 1.445 | 1.210 | 2.8 MB | 2.8 MB | 6b |
| fft | 1.08 s ± 3.7 ms | 1.07 s ± 964 µs | 0.990 | 6 | 312 ms | 443 ms | 1.420 | 1.970 | 1.179 | 17.6 MB | 17.6 MB | 6c |
| fibonnaci | 992 ms ± 12.4 ms | 960 ms ± 7.2 ms | 0.971 | 6 | 247 ms | 297 ms | 1.200 | 1.406 | 1.114 | 1.5 MB | 1.6 MB | 0f |
| hamming | 1.05 s ± 4.8 ms | 815 ms ± 10.4 ms | 0.773 | 6 | 360 ms | 457 ms | 1.268 | 1.989 | 0.999 | 2.6 MB | 2.7 MB | 6f |
| kahan_sum/array_fold | 1.17 s ± 216 µs | 1.16 s ± 219 µs | 0.987 | 6 | 259 ms | 334 ms | 1.287 | 1.607 | 1.146 | 5.6 MB | 5.7 MB | 71 |
| kahan_sum/baseline | 1.17 s ± 308 µs | 1.17 s ± 525 µs | 1.000 | 6 | 256 ms | 329 ms | 1.287 | 1.645 | 1.134 | 5.5 MB | 5.7 MB | 74 |
| kb | 1.80 s ± 4.3 ms | 1.54 s ± 2.8 ms | 0.856 | 6 | 575 ms | 687 ms | 1.195 | 1.654 | 1.056 | 1.6 MB | 1.8 MB | 76 |
| lens/lens | 977 ms ± 6.7 ms | 970 ms ± 5.3 ms | 0.992 | 6 | 285 ms | 357 ms | 1.251 | 1.390 | 1.193 | 1.5 MB | 1.6 MB | 77 |
| list/fold_left | 951 ms ± 11.5 ms | 936 ms ± 13.9 ms | 0.987 | 6 | 249 ms | 313 ms | 1.257 | 1.480 | 1.162 | 16.8 MB | 16.9 MB | 78 |
| list/fold_left_float | 971 ms ± 5.3 ms | 957 ms ± 1.8 ms | 0.985 | 6 | 251 ms | 311 ms | 1.238 | 1.474 | 1.140 | 16.8 MB | 16.9 MB | 79 |
| list/interval/direct | 1.22 s ± 21.4 ms | 535 ms ± 13.3 ms | 0.435 | 6 | 258 ms | 340 ms | 1.321 | 1.512 | 1.245 | 32.1 MB | 16.9 MB | 7a |
| list/interval/tail_rec | 1.03 s ± 20.0 ms | 431 ms ± 5.1 ms | 0.418 | 6 | 256 ms | 336 ms | 1.312 | 1.604 | 1.192 | 16.8 MB | 16.9 MB | 7b |
| list/map/direct | 1.30 s ± 21.7 ms | 608 ms ± 1.8 ms | 0.466 | 6 | 258 ms | 349 ms | 1.349 | 1.617 | 1.239 | 47.3 MB | 32.1 MB | 7d |
| list/map/tail_rec | 1.26 s ± 11.3 ms | 634 ms ± 8.4 ms | 0.502 | 6 | 259 ms | 344 ms | 1.328 | 1.622 | 1.204 | 32.1 MB | 32.1 MB | 80 |
| list/rev | 1.12 s ± 22.7 ms | 535 ms ± 6.8 ms | 0.478 | 6 | 256 ms | 338 ms | 1.322 | 1.615 | 1.200 | 32.1 MB | 32.1 MB | 81 |
| list/rev_map | 1.14 s ± 17.5 ms | 521 ms ± 8.0 ms | 0.456 | 6 | 258 ms | 339 ms | 1.316 | 1.607 | 1.194 | 32.1 MB | 32.1 MB | 83 |
| nucleic | 766 ms ± 4.3 ms | 337 ms ± 3.7 ms | 0.441 | 6 | 4.01 s | 1.41 s | 0.351 | 1.560 | 0.239 | 2.6 MB | 2.1 MB | 84 |
| nullable_array | 794 ms ± 4.7 ms | 274 ms ± 193 µs | 0.344 | 6 | 267 ms | 373 ms | 1.396 | 1.922 | 1.168 | 4.1 MB | 4.1 MB | 85 |
| nullable_array/walk/walk | 918 ms ± 26.3 ms | 870 ms ± 31.8 ms | 0.931 | 6 | 266 ms | 345 ms | 1.298 | 1.594 | 1.164 | 4.1 MB | 4.1 MB | 86 |
| nullable_array/walk/walk_k | 2.06 s ± 6.2 ms | 880 ms ± 15.9 ms | 0.426 | 6 | 274 ms | 351 ms | 1.281 | 1.656 | 1.115 | 5.6 MB | 4.1 MB | 87 |
| num_analysis/fft | 1.48 s ± 5.8 ms | 1.42 s ± 2.4 ms | 0.959 | 6 | 298 ms | 382 ms | 1.279 | 1.597 | 1.142 | 21.6 MB | 21.6 MB | 8a |
| num_analysis/k_means | 1.05 s ± 1.1 ms | 1.04 s ± 298 µs | 0.989 | 6 | 2.05 s | 2.28 s | 1.115 | 1.404 | 1.026 | 2.2 MB | 2.3 MB | 8c |
| num_analysis/levinson_durbin | 1.10 s ± 3.7 ms | 837 ms ± 637 µs | 0.764 | 6 | 6.95 s | 4.79 s | 0.689 | 1.789 | 0.566 | 2.9 MB | 2.9 MB | 8d |
| num_analysis/lu_decomposition | 1.02 s ± 3.5 ms | 943 ms ± 777 µs | 0.922 | 6 | 2.73 s | 2.80 s | 1.024 | 1.035 | 1.017 | 35.1 MB | 35.2 MB | 8e |
| num_analysis/naive_multilayer | 734 ms ± 4.2 ms | 647 ms ± 2.8 ms | 0.881 | 6 | 3.26 s | 3.37 s | 1.033 | 1.131 | 1.004 | 2.8 MB | 2.9 MB | 8f |
| num_analysis/rnd_access | 715 ms ± 541 µs | 661 ms ± 213 µs | 0.926 | 6 | 264 ms | 348 ms | 1.318 | 1.636 | 1.183 | 5.5 MB | 5.6 MB | 91 |
| num_analysis/simple_access | 1.02 s ± 3.2 ms | 684 ms ± 19.8 ms | 0.661 | 6 | 256 ms | 323 ms | 1.262 | 1.565 | 1.122 | 65.6 MB | 65.6 MB | 85 |
| sequence/flat_map_fold | 882 ms ± 2.8 ms | 880 ms ± 1.5 ms | 0.999 | 6 | 239 ms | 271 ms | 1.135 | 1.218 | 1.099 | 1.5 MB | 1.6 MB | 69 |
| sieve | 1.17 s ± 4.4 ms | 1.17 s ± 8.9 ms | 0.996 | 6 | 270 ms | 353 ms | 1.305 | 1.483 | 1.234 | 3.5 MB | 3.5 MB | 91 |
| vector_functor/vec2_record/direct | 1.04 s ± 191 µs | 1.04 s ± 508 µs | 1.000 | 6 | 240 ms | 275 ms | 1.142 | 1.124 | 1.150 | 1.5 MB | 1.5 MB | 7b |
| vector_functor/vec2_record/functor | 1.04 s ± 731 µs | 1.04 s ± 1.2 ms | 1.000 | 6 | 242 ms | 276 ms | 1.141 | 1.150 | 1.137 | 1.5 MB | 1.6 MB | 83 |
| vector_functor/vec2_tuple | 1.04 s ± 247 µs | 1.04 s ± 607 µs | 1.000 | 6 | 243 ms | 276 ms | 1.137 | 1.142 | 1.134 | 1.5 MB | 1.6 MB | 81 |
| vector_functor/vec3_record | 1.06 s ± 805 µs | 1.06 s ± 389 µs | 1.003 | 6 | 243 ms | 276 ms | 1.137 | 1.152 | 1.130 | 1.5 MB | 1.6 MB | 7a |
| vector_functor/vec3_tuple | 1.06 s ± 664 µs | 1.06 s ± 96 µs | 1.000 | 6 | 244 ms | 278 ms | 1.139 | 1.160 | 1.130 | 1.5 MB | 1.6 MB | 86 |

</details>

<details><summary>Perf gate</summary>

The builds and flags of `gates/perf.ts`. "compiler" is `bend main.bend -o main`, which for these programs also builds the Metal lane, so it is not the collection's emit + clang. Main's times fall in two groups here, 0.50 to 0.56 s and 0.59 to 0.68 s, so a single row of it says little.

| bench | compiler main | compiler int | × | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bfs | 501 ms ± 4.0 ms | 594 ms ± 5.1 ms | 1.188 | 3.48 s ± 3.0 ms | 3.44 s ± 3.7 ms | 0.988 | 488 ms ± 1.4 ms | 476 ms ± 1.4 ms | 0.974 | 922 ms ± 44.2 ms | 932 ms ± 7.7 ms | 0.995 |
| editdist | 635 ms ± 17.1 ms | 615 ms ± 1.9 ms | 0.975 | 2.38 s ± 4.7 ms | 1.88 s ± 1.6 ms | 0.789 | 436 ms ± 1.5 ms | 276 ms ± 1.1 ms | 0.633 | 498 ms ± 13.4 ms | 492 ms ± 10.4 ms | 0.992 |
| gameoflife | 522 ms ± 15.3 ms | 631 ms ± 12.9 ms | 1.202 | 7.21 s ± 44.2 ms | 5.32 s ± 17.9 ms | 0.738 | 1.16 s ± 3.3 ms | 896 ms ± 361 µs | 0.772 | 80.2 ms ± 3.5 ms | 78.0 ms ± 1.7 ms | 0.982 |
| hashmap | 508 ms ± 5.2 ms | 592 ms ± 5.0 ms | 1.167 | 2.18 s ± 7.1 ms | 963 ms ± 12.9 ms | 0.444 | 353 ms ± 759 µs | 164 ms ± 651 µs | 0.464 | 1.19 s ± 42.1 ms | 590 ms ± 13.4 ms | 0.491 |
| histogram | 593 ms ± 7.4 ms | 742 ms ± 6.3 ms | 1.250 | 1.49 s ± 5.9 ms | 1.13 s ± 1.6 ms | 0.758 | 317 ms ± 1.5 ms | 272 ms ± 2.7 ms | 0.862 | 1.36 s ± 1.7 ms | 1.32 s ± 3.6 ms | 0.969 |
| kmeans | 554 ms ± 5.2 ms | 678 ms ± 13.1 ms | 1.219 | 3.85 s ± 32.3 ms | 3.99 s ± 9.5 ms | 1.039 | 779 ms ± 2.7 ms | 788 ms ± 3.6 ms | 1.012 | 649 ms ± 7.7 ms | 654 ms ± 3.1 ms | 1.004 |
| lexer | 511 ms ± 5.5 ms | 630 ms ± 2.1 ms | 1.229 | 1.99 s ± 21.3 ms | 1.68 s ± 4.2 ms | 0.842 | 346 ms ± 3.2 ms | 297 ms ± 1.5 ms | 0.861 | 2.60 s ± 24.6 ms | 370 ms ± 5.9 ms | 0.143 |
| mandelbrot | 524 ms ± 4.8 ms | 650 ms ± 20.3 ms | 1.255 | 4.43 s ± 431 µs | 2.54 s ± 574 µs | 0.573 | 658 ms ± 1.6 ms | 381 ms ± 1.1 ms | 0.579 | 60.1 ms ± 2.4 ms | 54.4 ms ± 726 µs | 0.911 |
| merkle | 671 ms ± 6.4 ms | 671 ms ± 18.8 ms | 1.002 | 4.16 s ± 657 µs | 4.16 s ± 541 µs | 1.000 | 751 ms ± 1.5 ms | 747 ms ± 831 µs | 0.995 | 72.1 ms ± 3.0 ms | 71.7 ms ± 645 µs | 1.002 |
| nbody | 677 ms ± 5.8 ms | 657 ms ± 5.5 ms | 0.975 | 4.85 s ± 50.3 ms | 4.80 s ± 448 µs | 0.997 | 709 ms ± 1.9 ms | 704 ms ± 1.1 ms | 0.994 | 56.5 ms ± 1.8 ms | 56.1 ms ± 794 µs | 0.999 |
| queens | 626 ms ± 7.0 ms | 605 ms ± 8.5 ms | 0.964 | 5.03 s ± 38.3 ms | 3.68 s ± 3.8 ms | 0.731 | 784 ms ± 2.0 ms | 545 ms ± 1.3 ms | 0.695 | 2.53 s ± 34.7 ms | 1.81 s ± 31.6 ms | 0.717 |
| raytrace | 676 ms ± 11.8 ms | 654 ms ± 2.9 ms | 0.968 | 4.17 s ± 14.4 ms | 4.26 s ± 4.5 ms | 1.022 | 700 ms ± 1.5 ms | 709 ms ± 894 µs | 1.013 | 276 ms ± 7.2 ms | 282 ms ± 6.5 ms | 1.031 |
| symreg | 523 ms ± 8.3 ms | 615 ms ± 4.5 ms | 1.174 | 2.73 s ± 1.1 ms | 1.77 s ± 13.8 ms | 0.649 | 448 ms ± 1.1 ms | 293 ms ± 2.5 ms | 0.656 | 609 ms ± 19.9 ms | 550 ms ± 1.0 ms | 0.919 |
| terrain | 622 ms ± 6.9 ms | 668 ms ± 5.7 ms | 1.075 | 2.01 s ± 16.1 ms | 1.96 s ± 3.7 ms | 0.974 | 329 ms ± 958 µs | 320 ms ± 1.4 ms | 0.970 | 290 ms ± 36.2 ms | 316 ms ± 27.0 ms | 1.062 |
| tree-bitonic | 675 ms ± 13.8 ms | 582 ms ± 1.6 ms | 0.870 | 4.81 s ± 39.7 ms | 4.90 s ± 12.4 ms | 1.018 | 1.18 s ± 24.9 ms | 1.25 s ± 42.8 ms | 1.065 | 1.75 s ± 88.4 ms | 1.68 s ± 53.6 ms | 0.937 |
| tree-matmul | 558 ms ± 3.6 ms | 669 ms ± 3.8 ms | 1.202 | 1.96 s ± 12.3 ms | 1.41 s ± 5.7 ms | 0.717 | 411 ms ± 1.1 ms | 285 ms ± 904 µs | 0.693 | 895 ms ± 10.8 ms | 777 ms ± 16.6 ms | 0.870 |
| tree-radix | 526 ms ± 12.5 ms | 647 ms ± 5.0 ms | 1.237 | 3.56 s ± 5.8 ms | 3.35 s ± 11.1 ms | 0.942 | 638 ms ± 1.8 ms | 591 ms ± 910 µs | 0.927 | 1.13 s ± 3.4 ms | 937 ms ± 5.3 ms | 0.826 |
| geomean | | | 1.108 | | | 0.816 | | | 0.812 | | | 0.813 |

| bench | SEQ-CPU main | SEQ-CPU int | × | PAR-CPU main | PAR-CPU int | × | PAR-GPU main | PAR-GPU int | × | output (both) | nodes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| bfs | 1.6 MB | 1.6 MB | 1.010 | 2.3 MB | 2.6 MB | 1.128 | 15.0 MB | 15.2 MB | 1.011 | 651176970 | 03,1c,1d |
| editdist | 1.7 MB | 1.6 MB | 0.991 | 2.7 MB | 3.0 MB | 1.104 | 14.9 MB | 15.2 MB | 1.023 | 2229810577 | 1e,1f,21 |
| gameoflife | 1.7 MB | 1.7 MB | 1.000 | 2.2 MB | 2.6 MB | 1.139 | 14.9 MB | 14.9 MB | 1.000 | 2016151040 | 23,24,25 |
| hashmap | 2.0 MB | 1.9 MB | 0.945 | 8.7 MB | 7.0 MB | 0.804 | 14.8 MB | 15.0 MB | 1.009 | 1307803744 | 26,27,28 |
| histogram | 67.8 MB | 67.8 MB | 1.000 | 74.8 MB | 75.0 MB | 1.002 | 81.0 MB | 82.0 MB | 1.013 | 122845198 | 29,2a,2b |
| kmeans | 9.3 MB | 8.0 MB | 0.857 | 11.2 MB | 10.8 MB | 0.961 | 15.0 MB | 17.0 MB | 1.130 | 1616398086 | 2c,2d,2e |
| lexer | 1.6 MB | 1.6 MB | 1.010 | 2.6 MB | 2.9 MB | 1.127 | 14.9 MB | 15.3 MB | 1.026 | 2401049475 | 2f,30,31 |
| mandelbrot | 1.8 MB | 1.8 MB | 1.000 | 2.4 MB | 3.1 MB | 1.288 | 14.5 MB | 14.7 MB | 1.019 | 3101455856 | 92,93,94 |
| merkle | 130 MB | 130 MB | 1.000 | 130 MB | 131 MB | 1.004 | 14.5 MB | 14.6 MB | 1.010 | 3104235417 | 95,96,97 |
| nbody | 1.7 MB | 1.8 MB | 1.018 | 2.3 MB | 2.9 MB | 1.260 | 14.5 MB | 14.7 MB | 1.013 | 3516450380 | 98,99,9a |
| queens | 1.6 MB | 1.7 MB | 1.010 | 2.2 MB | 2.8 MB | 1.266 | 14.3 MB | 14.5 MB | 1.013 | 2063750025 | 9b,9d,9e |
| raytrace | 1.7 MB | 1.7 MB | 1.000 | 2.2 MB | 2.6 MB | 1.155 | 14.4 MB | 14.4 MB | 1.002 | 1924309504 | 9f,a0,a1 |
| symreg | 1.7 MB | 1.7 MB | 1.000 | 2.6 MB | 2.9 MB | 1.114 | 14.4 MB | 14.9 MB | 1.029 | 2383953211 | a2,a3,a4 |
| terrain | 1.7 MB | 1.7 MB | 0.991 | 3.0 MB | 3.2 MB | 1.085 | 15.0 MB | 15.2 MB | 1.020 | 2572468224 | a5,a6,05 |
| tree-bitonic | 132 MB | 132 MB | 1.000 | 142 MB | 142 MB | 0.996 | 14.5 MB | 14.9 MB | 1.031 | 3787129428 | a9,aa,ab |
| tree-matmul | 2.4 MB | 2.4 MB | 1.000 | 14.5 MB | 14.7 MB | 1.013 | 15.3 MB | 16.2 MB | 1.054 | 3797651056 | ac,ad,07 |
| tree-radix | 651 MB | 651 MB | 1.000 | 657 MB | 657 MB | 1.001 | 14.5 MB | 15.3 MB | 1.054 | 1998173798 | af,b0,b1 |
| geomean | | | 0.989 | | | 1.078 | | | 1.027 | | |

</details>

<details><summary>Checker benches</summary>

`bench/checker`, runs interleaved, on five machines each; × is the geometric mean over the machines.

| bench | main | int | × | runs, main / int | nodes |
|---|---:|---:|---:|---:|---|
| compute_1600 | 496 ms ± 5.5 ms | 418 ms ± 3.9 ms | 0.842 | 150 / 75 | 02, 07, 0d, 14, 19 |
| defs_12800 | 285 ms ± 4.3 ms | 289 ms ± 4.0 ms | 1.016 | 150 / 75 | 03, 09, 0e, 15, 1b |
| generics_3200 | 367 ms ± 2.8 ms | 368 ms ± 3.4 ms | 1.000 | 150 / 75 | 04, 0a, 0f, 16, 1c |
| proofs_3200 | 744 ms ± 24.9 ms | 761 ms ± 18.2 ms | 1.026 | 150 / 75 | 05, 0b, 12, 17, 1d |
| trees_400 | 596 ms ± 4.6 ms | 472 ms ± 6.2 ms | 0.793 | 150 / 75 | 06, 0c, 13, 18, 1e |
| geomean | | | 0.930 | | |

</details>

### Small String programs

<details><summary>The 24 of 196 that are slower than main by over 5%</summary>

A name says how the String is made, then what reads it. lit: a short literal; longlit: a 42 to 44 char literal; built: 2 to 4 chars built at run time; one: 0 or 1 char; uni: chars past ASCII; front: two chars put in front of a shared String; long: 42 to 44 chars built. "fresh" makes the String anew for each read; the others read a list of 1,000 Strings, many times. × is the ratio of the medians over 16 code positions, the geometric mean of the machines. longlit-has is not steady: main's own runs differ by up to 1.7.

| program | × main | by node | time on main |
|---|---:|---|---:|
| one-hash-fresh | 1.83 | 1.84, 1.87, 1.81, 1.82, 1.81, 1.82 | 26 ms |
| one-head-fresh | 1.81 | 1.77, 1.85 | 22 ms |
| one-lt-fresh | 1.79 | 1.76, 1.81 | 38 ms |
| front-lt-fresh | 1.68 | 1.67, 1.70, 1.70, 1.69, 1.68, 1.67 | 138 ms |
| one-skip-fresh | 1.58 | 1.58, 1.58 | 28 ms |
| uni-has | 1.49 | 1.48, 1.48, 1.47, 1.49, 1.52, 1.50 | 65 ms |
| front-has | 1.46 | 1.47, 1.45, 1.48, 1.46, 1.42, 1.45 | 97 ms |
| built-lt | 1.34 | 1.32, 1.29, 1.37, 1.36, 1.34, 1.34 | 44 ms |
| longlit-has | 1.33 | 1.05, 1.60, 1.58, 1.59, 1.08, 1.24 | 109 ms |
| front-lt | 1.20 | 1.18, 1.22 | 39 ms |
| built-has | 1.17 | 1.17, 1.18 | 80 ms |
| lit-lt | 1.13 | 1.12, 1.13 | 38 ms |
| built-skip | 1.12 | 1.10, 1.14 | 87 ms |
| one-pat-fresh | 1.11 | 1.10, 1.11 | 39 ms |
| longlit-lt | 1.09 | 1.09, 1.09 | 6 ms |
| longlit-get | 1.08 | 1.08, 1.08 | 50 ms |
| lit-empty | 1.08 | 1.08, 1.08 | 128 ms |
| longlit-empty | 1.08 | 1.08, 1.08 | 128 ms |
| front-empty | 1.07 | 1.07, 1.07 | 129 ms |
| lit-get | 1.07 | 1.07, 1.07 | 50 ms |
| uni-empty | 1.06 | 1.06, 1.06 | 131 ms |
| built-empty | 1.06 | 1.06, 1.06 | 131 ms |
| long-empty | 1.06 | 1.06, 1.06 | 131 ms |
| lit-skip | 1.05 | 1.05, 1.05 | 78 ms |

</details>

## Demos

[bend2-tar-demo](https://github.com/nicolas-abril/bend2-tar-demo) `d1fe1e3d` (with bend2-libs `c3edbabb`) and its latest version, `704f489a` (with `45d040b8`), on the Silesia corpus (12 files, 202 MB): both builds write the same archive, and extraction restores the corpus. [CardDemo](https://github.com/nicolas-abril/bend-migrations) (bend-migrations `427257ad`): the batch chain on its b40k and b250k datasets, every output file the same.

| demo | run time | peak memory | emit + clang | emit | clang | memory, emit | binary |
|---|---:|---:|---:|---:|---:|---:|---:|
| tar `d1fe1e3d`: create, list, extract at 1 and 10 threads | 0.67 | 1.02 | 1.16 | 2.29 | 1.03 | 1.17 | 1.24 |
| tar `704f489a`: create at 1 and 10 threads, list, extract | 0.35 | 1.01 | 1.16 | 2.23 | 1.02 | 1.14 | 1.25 |
| CardDemo chain, b40k / b250k | 0.72 / 0.71 | 1.00 | 1.24 | 3.45 | 0.85 | 2.31 | 0.88 |
| CardDemo's Bend steps alone, b40k / b250k | 0.51 / 0.50 | | | | | | |

<details><summary>All demo cells</summary>

Step times are medians of the chain's own log over 8 chains a side.

| demo | cell | main | int | × | runs/side | RSS main | RSS int | node |
|---|---|---:|---:|---:|---:|---:|---:|---|
| card | b250k | 10.78 s ± 302 ms | 7.65 s ± 120 ms | 0.713 | 6 | 2211 MB | 2211 MB | cluster-0f |
| card | b250k 1-posttran | 1.26 s | 710 ms | 0.562 | 8 | | | cluster-0f |
| card | b250k 2-intcalc | 155 ms | 110 ms | 0.708 | 8 | | | cluster-0f |
| card | b250k 5-creastmt | 3.31 s | 1.39 s | 0.421 | 8 | | | cluster-0f |
| card | b250k 6-tranrept | 1.12 s | 426 ms | 0.382 | 8 | | | cluster-0f |
| card | b250k posttran peak RSS | 2211 MB | 2211 MB | 1.000 | 1 | | | cluster-0f |
| card | b250k intcalc peak RSS | 516 MB | 516 MB | 1.000 | 1 | | | cluster-0f |
| card | b250k creastmt peak RSS | 1082 MB | 1082 MB | 1.000 | 1 | | | cluster-0f |
| card | b250k tranrept peak RSS | 1732 MB | 1732 MB | 1.000 | 1 | | | cluster-0f |
| card | b40k | 3.20 s ± 66.8 ms | 2.29 s ± 52.2 ms | 0.719 | 6 | 432 MB | 432 MB | cluster-12 |
| card | b40k 1-posttran | 220 ms | 121 ms | 0.548 | 8 | | | cluster-12 |
| card | b40k 2-intcalc | 67.0 ms | 48.1 ms | 0.718 | 8 | | | cluster-12 |
| card | b40k 5-creastmt | 1.13 s | 550 ms | 0.485 | 8 | | | cluster-12 |
| card | b40k 6-tranrept | 335 ms | 121 ms | 0.360 | 8 | | | cluster-12 |
| card | b40k posttran peak RSS | 231 MB | 231 MB | 1.000 | 1 | | | cluster-12 |
| card | b40k intcalc peak RSS | 157 MB | 157 MB | 1.000 | 1 | | | cluster-12 |
| card | b40k creastmt peak RSS | 314 MB | 314 MB | 1.000 | 1 | | | cluster-12 |
| card | b40k tranrept peak RSS | 432 MB | 432 MB | 1.000 | 1 | | | cluster-12 |
| card | emit | 481 ms ± 3.1 ms | 1.66 s ± 8.7 ms | 3.447 | 6 | 399 MB | 923 MB | cluster-14 |
| card | cc | 2.71 s ± 10.4 ms | 2.30 s ± 7.8 ms | 0.848 | 6 | 437 MB | 402 MB | cluster-14 |
| card | binary size | 645496 B | 570616 B | 0.884 | | | | |
| card | C size | 2348636 B | 2321946 B | 0.989 | | | | |
| tar | emit | 1.20 s ± 20.8 ms | 2.75 s ± 15.1 ms | 2.286 | 6 | 891 MB | 1044 MB | cluster-13 |
| tar | cc | 9.88 s ± 43.1 ms | 10.16 s ± 19.1 ms | 1.029 | 6 | 789 MB | 830 MB | cluster-13 |
| tar | binary size | 1517128 B | 1877656 B | 1.238 | | | | |
| tar | C size | 4458298 B | 4422022 B | 0.992 | | | | |
| tar | create1 | 3.32 s ± 19.1 ms | 2.30 s ± 6.3 ms | 0.690 | 6 | 8.6 MB | 8.9 MB | cluster-02 |
| tar | create10 | 710 ms ± 4.0 ms | 503 ms ± 1.8 ms | 0.709 | 6 | 59.8 MB | 60.4 MB | cluster-03 |
| tar | extract1 | 787 ms ± 5.1 ms | 522 ms ± 2.7 ms | 0.664 | 6 | 4.7 MB | 4.8 MB | cluster-07 |
| tar | extract10 | 783 ms ± 4.3 ms | 522 ms ± 2.9 ms | 0.664 | 6 | 4.7 MB | 4.8 MB | cluster-09 |
| tar | list1 | 772 ms ± 3.8 ms | 506 ms ± 2.3 ms | 0.655 | 6 | 4.6 MB | 4.6 MB | cluster-05 |
| tar | list10 | 773 ms ± 2.5 ms | 507 ms ± 2.9 ms | 0.656 | 6 | 4.6 MB | 4.6 MB | cluster-06 |
| tar `704f489a` | emit | 1.31 s ± 25.9 ms | 2.93 s ± 15.3 ms | 2.233 | 6 | 1005 MB | 1141 MB | cluster-0e |
| tar `704f489a` | cc | 9.97 s ± 29.2 ms | 10.20 s ± 31.1 ms | 1.022 | 6 | 805 MB | 868 MB | cluster-0e |
| tar `704f489a` | binary size | 1501208 B | 1877848 B | 1.251 | | | | |
| tar `704f489a` | C size | 4661173 B | 4599895 B | 0.987 | | | | |
| tar `704f489a` | create1 | 3.91 s ± 10.0 ms | 2.21 s ± 5.1 ms | 0.565 | 6 | 8.7 MB | 8.9 MB | cluster-0a |
| tar `704f489a` | create10 | 1.38 s ± 5.9 ms | 445 ms ± 1.4 ms | 0.324 | 6 | 59.9 MB | 60.3 MB | cluster-0b |
| tar `704f489a` | extract1 | 1.08 s ± 615 µs | 307 ms ± 1.9 ms | 0.286 | 6 | 4.7 MB | 4.8 MB | cluster-0d |
| tar `704f489a` | list1 | 1.06 s ± 227 µs | 293 ms ± 2.2 ms | 0.276 | 6 | 4.6 MB | 4.6 MB | cluster-0c |

</details>

## Method

- Machines: Mac minis (Apple M4, 4 performance and 6 efficiency cores, 16 GB), macOS 26.5.2, Apple clang 21.0.0, bun 1.3.14. 120 of them; one job at a time on each, and none was used with a load of 2.5 or more or another user's process over 60% of a CPU.
- Timing: [hyperfine](https://github.com/sharkdp/hyperfine) 1.20.0 with one warm-up run, in the order main, integration, integration, main. At least 6 runs a side, and at least 10 runs and 3 s for a cell under 0.3 s. Peak memory is the median of the runs' `ru_maxrss`. The 15 jobs with a cell whose σ passed 5% of its median (15% under 20 ms) ran a second time, and the second is the one kept.
- Placement: where code lands can move a time by several percent at the same instructions. So every program was also built at 16 code positions, 68 bytes apart, and the two builds run in turns; losses above are stated from this sweep.
- Commands: emit `bun bend2/main.ts P.bend -o x.c`; clang `cc -std=c11 -O3 -w x.c -lpthread -lm`; run `./x +RTS --threads 1 --gpu off` (`--threads 10` for the parallel ports), output checked against `expected.txt`. The demos are built as `bend x.bend -o x` builds them; tar runs with `BENDRTS="--threads 1|10"`, CardDemo with `bend/run-chain.sh` on one thread.
- Data and scripts, in [`bench/integration-data/`](bench/integration-data/): `data.json` (every timed run), `cells.json` (summaries, checks, machines), `sweeps.jsonl` (the sweeps, the small String programs, the checker benches, the GPU cells on more machines, emit and clang at four commits), `nodes.txt`, `drive.ts` and `nodejob.py` (the tables' jobs), `cl.ts`, `run.py`, `chk.py`, `gpu.py`, `emit.py`, `cct.py` and `compact.py` (the sweeps'), `shapes.py` (the small String programs), `analyze.py` and `make_doc.py` (this document, from `prose.md` and `changes.md`).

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
