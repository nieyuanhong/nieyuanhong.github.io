+++
title = "Is SquashFS slower than DwarFS?"
description = "I timed two passes over the small files in the npm tarball. I’m glad I kept the first one."
topic = "File systems"
date = 2026-12-12
art = "disk-mountain"
volume = "FS-01"
+++

I had it in my head that SquashFS was slower than DwarFS.

I got that impression mostly from the [charts on the DwarFS project page](https://github.com/mhx/dwarfs#performance-comparison-overview). There’s a lot I like about SquashFS, though. It’s widely used, [Linux has a driver for it](https://docs.kernel.org/filesystems/squashfs.html), and you can even [append files to an existing image](https://manpages.debian.org/bookworm/squashfs-tools/mksquashfs.1.en.html) with `mksquashfs`.

How much slower would it be?

Take the Perl benchmark on that page. One test finds 1.9 million files. Another computes checksums for 1,139 of them. What I wanted to time was a little different: read a small file here, another one over there, and so on.

The [tarball for npm itself](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz) makes a handy test case. Version 11.21.3 has 1,944 regular files. Leave out the empty files and anything over 4 KiB and you’re left with 1,276.

I put all 1,944 files in both images. For the read test, the script shuffled the list of 1,276 paths and opened, read and closed each file in turn. Both readers ran over FUSE, so the SquashFS numbers here are for `squashfuse_ll`, not the Linux kernel driver.

Here’s the time for the first pass on a fresh mount, taking the median of seven runs.

| Reader | Time |
| --- | ---: |
| DwarFS | 270 ms |
| SquashFS | 447 ms |

Sure enough, SquashFS was slower. DwarFS took less time in all seven runs.

Now cap the DwarFS block cache at 2 MiB by adding one mount option: `cachesize=2m`.

| Reader | Time |
| --- | ---: |
| DwarFS | 1,269 ms |
| SquashFS | 447 ms |

Now SquashFS takes less time in all seven runs. Going by the medians, it reads 2.84 times as many files per second as DwarFS.

That’s the same 447 ms in both tables. I didn’t even have to rerun the SquashFS test.

Of course, I’d deliberately made life difficult for DwarFS. Its block cache has a [default budget of 512 MiB](https://github.com/mhx/dwarfs/blob/v0.15.10/tools/src/dwarfs_main.cpp#L1725-L1726). That’s a budget, not a measurement of memory use. The entire npm tarball unpacks to about 12 MiB. To find out what happens when the cache fills up, I could either get a lot more files or make the cache smaller. The latter didn’t even require rebuilding the image.

## What if I throw away the warm-up?

I left a column out of both tables.

When the script closes the last file, it goes straight back to the top of the list and reads every file again, in the same order, on the same mount. Each new round gets a new shuffle and a fresh mount for each configuration.

{{< passes >}}

On the second pass, DwarFS took 152 ms with the default cache and 150 ms with the 2 MiB cache. The gap shrank from almost a second to about two milliseconds.

I wouldn’t read much into those two milliseconds. Pick run 5 in the chart and the smaller cache was 96 ms slower. In run 3 it was 50 ms faster. It won four runs and lost three.

I wanted to know how much work was getting through to DwarFS the second time around.

For that I used two separate runs with verbose logging, outside the timing loop. Both used the same shuffled list and a 2 MiB cache. One stopped after a single pass. The other made two passes before unmounting. Here are the totals.

| Total | One pass | Two passes |
| --- | ---: | ---: |
| Client bytes | 1,776,780 | 3,553,560 |
| Block requests | 1,280 | 1,280 |
| Decoded bytes | 1,005,777,830 | 1,005,777,830 |

Twice as many bytes reached the client. The request count didn’t budge. The decompressor’s output was the same size, down to the byte.

One thing that’s easy to miss here is that Linux can cache both the image file and the files *inside* the image.

Before mounting, the script reads the compressed image from end to end. By the time the clock starts, the whole image may be in memory. DwarFS still has to decompress data to get at a file inside it. What `cachesize` controls is how much of that decompressed block data it can keep around.

Open the same file again and Linux may still have its pages. [DwarFS allows this by default](https://github.com/mhx/dwarfs/blob/v0.15.10/doc/dwarfs.md#options). The kernel can serve the read even if DwarFS has long since evicted the block. That fits the counters above.

Suppose I’m writing a tool that mounts an image, scans these files once and exits. That first pass is what the user waits for. If I discard it as a warm-up, I’m left timing something my tool never does.

As for the billion bytes in the last row, I [worked through the numbers separately]({{< relref "decompression" >}}).

## Reproducing the results

I used DwarFS 0.15.10 and `squashfuse_ll` 0.5.2 on Alpine 3.21.3 under WSL2. Both images used 1 MiB blocks and Zstd level 9 for file data. A single client read synchronously. The timer included checking the contents but excluded mounting. The script never runs npm.

Download the [scripts and raw data]({{< relref "/lab" >}}) and run `bench.py` for the timings. Filter `runs.csv` to `order=random` and readers `dw-1024`, `sq-1024` and `dw-1024-2m`. For each reader, take the median of `ms` separately for `first` and `repeat`. Run 1 in the chart is `round=0` in the CSV. The last table uses the two rows in `counters.csv` with 1,024 KiB blocks, a `2m` budget and shuffled paths.
