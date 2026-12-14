+++
title = "Why reading just package.json means decompressing the whole archive"
description = "I packed the same 1,944 files into ZIP, 7z, tar.gz, tar.zst and tar.xz, then read only the first file and the last file to see how many bytes each reader touched."
topic = "Compression"
date = 2026-12-14T08:00:00+08:00
art = "disk-archive"
volume = "AR-07"
+++

In alphabetical order, the first file in the npm distribution is `LICENSE` (9,742 bytes). The very last file is `package.json` (6,597 bytes).

A 6.6 KiB manifest sitting at the far end of the archive.

I took the same 1,944 regular files from [npm 11.21.3](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz) (12,305,084 bytes uncompressed) and packed them in identical alphabetical order into six archives: ZIP, `tar.gz`, `tar.zst`, `tar.xz`, plus non-solid and solid `7z`.

Then I did two tiny tasks on each archive: open it, read only `LICENSE`, close it; open it again, read only `package.json`, close it.

## Bytes touched and time taken

For ZIP and the three `tar.*` archives, I ran in-process in Python with a thin wrapper around the file object to count every compressed byte read. For the two `7z` files I timed `7z e -so` (seven-run medians). Because `7z` pays Windows process startup on every call, compare first vs. last *within* `7z`, not directly against the in-process Python timings.

| Archive | Size | First (`LICENSE`) | Last (`package.json`) | Archive bytes read (first → last) |
| --- | ---: | ---: | ---: | ---: |
| `ZIP` (DEFLATE) | 4,138,280 B | 5.55 ms | 5.79 ms | 171,047 B → 169,508 B |
| `tar.gz` (gzip -6) | 3,097,914 B | 0.35 ms | 51.13 ms | 131,090 B → 3,097,914 B |
| `tar.zst` (zstd -3) | 2,536,413 B | 0.39 ms | 53.74 ms | 131,072 B → 2,536,413 B |
| `tar.xz` (LZMA) | 1,835,716 B | 1.61 ms | 138.92 ms | 131,072 B → 1,835,716 B |
| `7z` non-solid (`-ms=off`) | 3,724,575 B | 24.73 ms | 23.77 ms | 1,941 separate blocks |
| `7z` solid (`-ms=on`) | 1,837,560 B | 31.54 ms | 86.99 ms | 1 solid block |

Two things jumped out of that table.

First, **ZIP was actually slower than `tar.gz` and `tar.zst` when reading the first file** (5.55 ms vs. 0.35 ms and 0.39 ms).

ZIP stores its Central Directory at the end of the file. Before Python’s `ZipFile` can read `LICENSE`, it seeks to the tail, reads and parses all 1,944 directory entries (~167 KiB), and only then seeks back to byte 0 to inflate `LICENSE`. Meanwhile `tar.gz` and `tar.zst` start streaming at byte 0, hit `LICENSE` inside their first 128 KiB buffer, and stop.

Flip to `package.json` at the tail and the picture inverts:

- `ZIP` barely changes: 5.79 ms and 169,508 bytes read—just 4.1% of the 4.14 MB archive, and actually 1.5 KiB *less* than reading `LICENSE` because `package.json` is smaller.
- `tar.gz`, `tar.zst` and `tar.xz` all read **100% of the archive**, climbing to 51 ms, 54 ms and 139 ms. To return 6.6 KiB of JSON, they decompressed all 1,943 preceding files (13.8 MB of tar stream) and threw the bytes away.

## Why an index isn’t enough for `7z`

It’s easy to assume that having a central index guarantees fast random access. `7z` is a clean counterexample.

Both `.7z` files start with a 32-byte `SignatureHeader` whose `nextheaderofs` field points to the metadata header at the end of the file—relative to **byte 32**, not EOF. In the 1,837,560-byte solid archive, `nextheaderofs` is `1,837,490`, landing at byte `1,837,522`, where a 38-byte LZMA2-compressed `kEncodedHeader` (`0x17`) unpacks the full table of all 1,944 files.

So both `7z` archives know the exact layout of `package.json` up front. Why did solid `7z` still jump from 31.54 ms to 86.99 ms?

`7z l -slt` gives the answer in one line:

- Non-solid (`-ms=off`): `Blocks = 1941` (every nonempty file gets its own independent LZMA2 stream). Reading `LICENSE` took 24.73 ms; reading `package.json` took 23.77 ms.
- Solid (`-ms=on`, 7-Zip’s default): `Blocks = 1`. All 1,944 files live inside one continuous LZMA2 stream. Knowing `package.json`’s uncompressed offset doesn’t let LZMA2 jump into the middle of it, so 7-Zip still has to decode the other 1,943 files first.

## Two separate requirements

Random access inside a compressed archive needs two things, and missing either one breaks it:

1. **A way to locate an entry** (a central directory, or block headers you can seek past);
2. **An independent decompression unit** (per-file streams or bounded blocks).

The size column shows what that independence costs.

- **ZIP and non-solid `7z`** have both, and weigh 4.14 MB and 3.72 MB—more than **twice the size** of solid `7z` (1.84 MB) and `tar.xz` (1.84 MB). An npm tarball is full of repetitive small JS and JSON files; compressing each file in isolation throws away every cross-file match.
- **Non-solid RAR5** sits in an interesting middle spot: it has no central directory at EOF, just sequential block headers. Because each `FILE` header states its packed `data_size` and non-solid entries start with an empty dictionary, a reader can scan headers by seeking past compressed payloads and then jump straight to any file later. Turn solid mode on, and the shared dictionary breaks that shortcut too.
- **Single-stream `tar.*` and solid `7z`** maximize compression by treating everything as one stream. If you want both cross-file compression and random reads, you end up choosing a middle-sized independent block—the same trade-off behind [multi-frame Zstd]({{< relref "zstd-checkpoint" >}}) and the fixed-size blocks in [DwarFS and SquashFS]({{< relref "first-pass" >}}).

## Reproducing the results

The 1,944 regular files came from the public [npm 11.21.3 tarball](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz) and were repacked in alphabetical path order so every format placed `LICENSE` (9,742 B) first and `package.json` (6,597 B) last.

All archives were built single-threaded on Windows 10 using Python 3.14 (`zipfile`, `gzip`, `lzma`, `compression.zstd`), `zstd` 1.5.7 and 7-Zip 26.02. Each read was repeated seven times, reporting the median and checking every returned byte against the original file. Compressed bytes read for ZIP and `tar.*` were counted directly via a custom `io.RawIOBase` wrapper.
