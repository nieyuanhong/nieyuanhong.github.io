+++
title = "Why did 1.7 MiB of reads decompress 959 MiB?"
description = "I read each of 1,276 files exactly once. The DwarFS block cache recorded 968 evictions."
topic = "Compression"
date = 2026-12-12
art = "disk-cache"
volume = "IO-02"
+++

The files I wanted to read added up to 1,776,780 bytes. I’d given DwarFS a 2 MiB cache.

If I’d packed the files end to end, I’d have had 320,372 bytes to spare.

Yet in [the small-file test]({{< relref "first-pass" >}}), the block cache had to evict something 968 times in a single pass.

I’d overlooked something in that calculation. The decompressor can do a fair bit of work on files my program never opens.

## Four files, three blocks

I made a DwarFS image of all 1,944 regular files in the npm 11.21.3 distribution, using 1 MiB blocks. For the read test I picked the 1,276 nonempty files no larger than 4 KiB, shuffled the paths and read each file once.

A 1 KiB file might share a block with hundreds of other files. To get at my 1 KiB the decompressor may have to work through the data that precedes it. And the unit DwarFS caches is a block. At 1 MiB per block, my 2 MiB budget buys me two slots.

Say I open four different files. The first is in block A, the second in B, the third in C and the fourth back in A.

After the first two reads, A and B are in the cache. Something has to go to make room for C. If it’s A, the very next read needs A decompressed all over again.

I haven’t read a single file twice. I’ve already decompressed A twice.

Here’s what the [DwarFS block cache](https://github.com/mhx/dwarfs/blob/v0.15.10/src/reader/internal/block_cache.cpp) logged when I unmounted the test image.

| Counter | Total |
| --- | ---: |
| `blocks created` | 970 |
| `blocks evicted` | 968 |
| `total bytes decompressed` | 1,005,777,830 |

That last number works out to 959.2 MiB. For every byte delivered to the application, the decompressor produced 566 bytes on average. You can’t tell from this counter how many bytes came off the SSD.

It’s tempting to multiply 970 by 1 MiB. DwarFS can stop partway through a block, so I used the byte count from the log instead.

## How many different blocks?

From 970 creations alone I couldn’t tell whether the cache had seen 970 different blocks or the same few blocks over and over.

An easy way to find out was to give the cache enough room that it never had to evict anything. For each row I started with a fresh mount, read the same shuffled list once and unmounted the image to get the counters.

| Budget | Created | Evicted | Decoded |
| ---: | ---: | ---: | ---: |
| 2 MiB | 970 | 968 | 959.2 MiB |
| 4 MiB | 673 | 669 | 664.0 MiB |
| 8 MiB | 191 | 183 | 186.7 MiB |
| 12 MiB | 11 | 0 | 10.8 MiB |
| 512 MiB | 11 | 0 | 10.8 MiB |

With no evictions, the cache created just 11 blocks.

For this particular list of files, 12 MiB was enough. Giving the cache another 500 MiB didn’t save the decompressor a single byte of work.

## Sorting the filenames

I’d passed `--order=path` to `mkdwarfs` when building the image. What if I read the files in path order too?

I put the budget back at 2 MiB and kept the same image. The script already had a sorted list of paths. All I had to do was skip the shuffle.

Decompressor output fell from 959.2 MiB to 62.6 MiB. Evictions went from 968 to 61.

If I were writing a directory scanner and already had the whole list of files, I’d try sorting it first. That’s harder to do if you have to read one file to find out which one to open next, as a module loader often does.

I also tried keeping the shuffle and making the blocks smaller. These timings come from a separate set of seven runs with the cache fixed at 2 MiB.

| Block size | Image size | Median first pass |
| ---: | ---: | ---: |
| 1 MiB | 2.25 MiB | 1,118 ms |
| 128 KiB | 2.68 MiB | 396 ms |
| 32 KiB | 3.14 MiB | 293 ms |

The cache was still busy throwing things out with 32 KiB blocks. In a separate replay I counted 657 evictions, yet the decompressor produced just 22.5 MiB. That’s less than the 62.6 MiB I got with the sorted list and only 61 evictions.

Going by evictions alone, I’d have guessed the other way around. It’s a lot cheaper to decompress a 32 KiB block again than a 1 MiB one. The cache also holds 64 blocks now instead of two. I changed both things at once, so I don’t know how much time each saved.

## Reproducing the results

The [lab]({{< relref "/lab" >}}) has the scripts, raw data and a comparison of the five cache budgets. Run `counters.py` for the decompression figures. It shuffles the paths with seed 3000. All the counters here come from individual replays with `passes=1` in `counters.csv`.

The last table comes from `budget.csv`. The script that produced it, `budget.py`, builds its own images and times them separately. To compare block sizes, use the 1,118 ms in this table as the baseline, not the 1,269 ms from the previous post.
