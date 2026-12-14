+++
title = "Appending a second DwarFS image to the end of the first"
description = "Can you update a read-only DwarFS image without rewriting it? I concatenated a tiny patch image onto the tail, mounted both ranges, and measured what per-file appends cost."
topic = "File systems"
date = 2026-12-14T00:30:00+08:00
art = "disk-append"
volume = "DF-05"
+++

In [the first benchmark post]({{< relref "first-pass" >}}), one thing I liked about SquashFS was that `mksquashfs` can append new files to an existing image.

DwarFS doesn’t have an append mode. It’s a read-only archive format; normally, changing a couple of files means rebuilding the image.

While reading the [DwarFS mount options](https://github.com/mhx/dwarfs/blob/v0.15.10/doc/dwarfs.md#options), though, I noticed two flags meant for images embedded after a header:

- `-o offset=<bytes>`
- `-o imagesize=<bytes>`

If an unmodified `dwarfs` process can mount a slice of a file given a starting offset and byte length, what happens if I pack just the changed files into a second DwarFS image and concatenate it onto the end of the first one?

## Two images in one file

Using the same 1,944 regular files from the npm 11.21.3 distribution, I built a base image with 128 KiB blocks (`-S 17`) and Zstd level 9. It came out to 2,811,431 bytes.

Then I made three edits to the unpacked directory:

- Appended a comment line to `lib/cli.js`;
- Added a new file, `lib/new.js`;
- Deleted `bin/npm-cli.js`.

The two modified/added files totaled 437 bytes. I packed just those two paths with the same `mkdwarfs` flags—producing a 1,018-byte image—and appended those bytes to the end of the base file.

First check: the leading 2,811,431 bytes of the file hadn’t changed by a single bit.

Next, I pointed unmodified `dwarfs` 0.15.10 at both byte ranges of the same file:

```bash
dwarfs -o offset=0,imagesize=2811431 images mnt-base
dwarfs -o offset=2811431,imagesize=1018 images mnt-delta
```

Both mounted cleanly. Reading every file out of the first range matched the original 1,944 files byte for byte; the second range returned the exact updated contents of the two changed files.

That’s still a long way from an appendable filesystem. Unmodified `dwarfs` doesn’t merge the two layers, doesn’t know `bin/npm-cli.js` was deleted, and doesn’t index a chain of appended images—my script kept track of the offsets and modeled the merged file map and deletion in Python.

All this proves is narrower: **two unmodified readers can address separate images inside a single append-only file without touching the base bytes.**

## The hidden tax of tiny appends

There was already a hint of a problem in those first two numbers.

437 bytes of file data turned into a 1,018-byte DwarFS image. Every standalone image carries its own header, compressed metadata schema and section index. If you append a tiny image every time one small file changes, how fast does that overhead pile up?

I picked 32 small files (each ≤ 4 KiB, seed 3000) from the same npm tree. Together they weighed 42,931 bytes uncompressed. I packed them two ways:

| Layout | Total size | vs. raw bytes |
| --- | ---: | ---: |
| 32 raw files (uncompressed) | 42,931 B | 1.00× |
| 32 separate single-file images concatenated | 43,753 B | 1.02× |
| 1 batched image containing all 32 files | 15,797 B | 0.37× |

Appending one image per file ended up 822 bytes **larger than the uncompressed files**.

Batching the exact same 32 files into one image dropped the total to 15,797 bytes—nearly a third the size. You drop 31 copies of the per-image metadata overhead, and Zstd gets to compress similar small JS and JSON files together in the same block.

So tail-appending DwarFS images makes sense if you accumulate a batch of changes into a patch or snapshot layer, not if you append on every single-file save. For frequent small writes, you still want a normal staging layer first and batch compaction later.

## Reproducing the results

The test used the [npm 11.21.3 tarball](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz) on Alpine 3.21.3 under WSL2 with `mkdwarfs` and `dwarfs` 0.15.10. All images used `-S 17 -N 1 -C zstd:level=9 --metadata-compression zstd:level=9 --no-create-timestamp --no-history --order=path`. The 32-file sample shuffled all nonempty files ≤ 4 KiB with seed 3000 and took the first 32. The script verified that the base prefix remained unchanged after appending, that both mounted ranges matched their inputs byte for byte, and that overlaying the delta and removing the deleted path matched the modified tree.
