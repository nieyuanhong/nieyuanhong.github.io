+++
title = "Lab"
description = "Compare decompression and evictions across five recorded cache budgets."
+++

Read 1,276 small files from the npm distribution once, in a fixed shuffled order. The paths and the number of bytes returned stay the same. Only the decompressed block cache budget changes.

{{< cache >}}

Each button selects one recorded counter replay. The bar measures **decompressor output, not disk reads**. Try 12 MiB, then 512 MiB. Neither replay evicted a block. Both decoded the same number of bytes.

## Reproduce the experiment

{{< download >}}

The archive includes a README, three Python scripts and three raw CSV files. Use a non-root Linux account with access to FUSE. The README lists the tools, versions and commands to fetch the public corpus. The scripts never install npm or run its code.

1. Run `counters.py` for the figure above. Filter `counters.csv` for 1,024 KiB blocks, random order and a single pass.
2. Run `bench.py` for the first pass and immediate repeat. Take the median over seven rounds for each reader, order and pass.
3. Run `budget.py` to vary block size at a fixed 2 MiB cache budget. Keep this set of timings separate from step two.

Reference machine: Alpine 3.21.3 on WSL2, Core i7-1165G7, Python 3.12.16, DwarFS 0.15.10, squashfs-tools 4.6.1 and squashfuse_ll 0.5.2.

## Additional experiment scripts & Git repository

You can also browse or clone every standalone script and raw CSV directly from GitHub: [github.com/nieyuanhong/fs-lab](https://github.com/nieyuanhong/fs-lab).

{{< download "field-notes-scripts.zip" "Download standalone scripts for ZS-03 to SF-08" "ZIP 10 KiB" >}}

Includes standalone Python scripts for [Zstd block resumption (ZS-03)]({{< relref "posts/zstd-checkpoint" >}}), [Git untracked cache (GT-04)]({{< relref "posts/git-untracked-cache" >}}), [archive first-vs-last reads (AR-07)]({{< relref "posts/archive-random-access" >}}), [16 MiB small-file & NTFS MFT cliff measurements (SF-08)]({{< relref "posts/sixteen-megabytes" >}}), plus the 15-line C reproducer for [Windows LLP64 pointer truncation (WB-06)]({{< relref "posts/win-port-traps" >}}).
