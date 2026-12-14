+++
title = "Why gzip’s random-access trick silently corrupts Zstd"
description = "I tried resuming decompression at every block boundary in a .tar.zst file. Half the blocks errored out. Dozens more returned no error and turned a filename into twenty p’s."
topic = "Compression"
date = 2026-12-13T10:00:00+08:00
art = "disk-zstd"
volume = "ZS-03"
+++

There is a neat trick for random access inside an ordinary gzip file, best known from [`zran.c`](https://github.com/madler/zlib/blob/master/examples/zran.c) in zlib.

You don’t recompress anything. You scan the stream once, record the byte offset of a deflate block every few megabytes, and save the 32 KiB of uncompressed bytes right before it. Later, to read near that offset, you jump to the checkpoint, prime the sliding window with those 32 KiB, and let `inflate` continue from there.

I assumed Zstd would work the same way. Bigger window, sure—save a few megabytes of prior output instead of 32 KiB, start at a block boundary, and keep going.

When I actually tried it, half the blocks threw errors. Worse, dozens of blocks didn’t throw an error at all.

## Testing every block boundary

I took the same [npm 11.21.3 tarball](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz) from the previous two posts, gunzipped it to a 13,837,312-byte `.tar` file, and compressed it single-threaded with `zstd` 1.5.7 at levels `-1`, `-3`, `-9` and `-19`.

Then I parsed every block header per [RFC 8878](https://datatracker.ietf.org/doc/html/rfc8878), decoded the frame sequentially to record each block’s exact uncompressed slice, and tried a cold resume at every non-first block boundary.

For each block, I created a fresh `ZSTD_DCtx`, loaded the exact uncompressed sliding window preceding that block with `ZSTD_decompressBegin_usingDict`, fed a minimal valid frame header, and handed the block to `ZSTD_decompressContinue`. The decoder had the full sliding window, and nothing else from earlier blocks.

Here is what happened across all four levels.

| Level | Compressed size | Window | Non-first blocks | Returned error | No error, wrong bytes | Exact match |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `-1` | 3,042,383 B | 512 KiB | 133 | 10 | 35 | 88 |
| `-3` | 2,621,661 B | 2 MiB | 148 | 13 | 44 | 91 |
| `-9` | 2,258,242 B | 4 MiB | 200 | 107 | 20 | 73 |
| `-19` | 1,979,239 B | 8 MiB | 213 | 93 | 27 | 93 |

At the default `-3` level, 13 of 148 blocks returned an error. Another **44 returned no error**, produced the exact expected byte count, and still came out wrong.

At `-9`, over half the blocks failed outright.

## The loud failures: inherited entropy tables

In deflate, every compressed block header carries its own Huffman coding (either fixed or dynamic). Give the decoder the 32 KiB window and bit offset, and the block has everything else it needs.

Zstd lets a block reuse tables from the previous block to save bytes. In [RFC 8878 section 3.1.1.3](https://datatracker.ietf.org/doc/html/rfc8878#section-3.1.1.3), this happens in two places inside a compressed block:

- **Literals:** `Literals_Block_Type == 3` (`Treeless_Literals_Block`) skips the Huffman tree and reuses the previous block’s tree.
- **Sequences:** each of the three FSE tables (literal lengths, offsets, match lengths) can be set to `Repeat_Mode` (mode `3`), reusing the previous block’s FSE table.

Counting those header flags matches the `libzstd` error counts down to the block.

| Level | Non-first blocks | Treeless literals | Repeat FSE | Either inherited | `libzstd` errors |
| --- | ---: | ---: | ---: | ---: | ---: |
| `-1` | 133 | 10 | 0 | 10 | 10 |
| `-3` | 148 | 13 | 0 | 13 | 13 |
| `-9` | 200 | 10 | 104 | 107 | 107 |
| `-19` | 213 | 9 | 91 | 93 | 93 |

Levels `-1` and `-3` never used `Repeat_Mode` for FSE tables here; only the treeless literal blocks failed, all with `Dictionary is corrupted`. Starting at `-9`, the encoder reused FSE tables heavily, pushing failures to 107 (seven blocks inherited both).

At least those fail loudly. The decoder has no table, refuses to decode, and tells you so.

## The quiet failures: twenty p’s

The scarier column is the one next to it.

Take block 2 in the `-3` file. It starts at uncompressed offset 237,568 and decodes to 131,072 bytes. I checked its header: it carries its own Huffman tree and all three of its own FSE tables. Nothing is inherited in the header.

Yet here are the first 40 bytes of the real file next to the cold-resumed output:

```text
expected: package/node_modules/qrcode-terminal/LIC
resumed:  pppppppppppppppppppppqrcode-terminal/LIC
```

`ZSTD_decompressContinue` returned `131072`. No error. If I hadn’t compared every byte against the original tar—or if I’d assumed “no inherited tables in the header means a safe checkpoint”—those twenty `p`’s would have slipped right through.

The missing state is a third thing that doesn’t show up in block headers at all: **the three repeat-offset registers**.

Per [RFC 8878 section 3.1.1.5](https://datatracker.ietf.org/doc/html/rfc8878#section-3.1.1.5), a Zstd frame initializes three recent match offsets to `1`, `4` and `8` at the start of the frame and carries them across block boundaries. Because tar headers are 512-byte aligned, exactly 1,536 bytes (three tar blocks) before offset 237,568 sits the previous file’s path:

```text
package/node_modules/promzard/LICENSE
```

Block 2 starts by emitting one literal `'p'`, then copying 20 bytes from repeat offset #1. During sequential decoding, repeat offset #1 was carried over from block 1 and pointed 1,536 bytes back to `ackage/node_modules/`.

When I started a fresh frame header for the cold resume, `libzstd` reset repeat offset #1 to `1`. So it obediently stepped back one byte and repeated `'p'` twenty times. As soon as a later sequence used an explicit offset, the register got overwritten and `qrcode-terminal/LIC` came back into focus.

Nothing in that sequence is invalid or out of bounds, so `libzstd` has no reason to complain.

## Why seekable Zstd cuts frames instead

To build a reliable checkpoint inside a **single** Zstd frame, the sliding window isn’t enough. You would also need:

1. The prior uncompressed window (up to several megabytes);
2. The Huffman tree and three FSE tables left over from the previous block;
3. The three 4-byte repeat offsets.

`libzstd` has no public API to serialize and restore that internal entropy and repeat-offset state. You can reach into its internal structs and tie yourself to a specific library build, or you can stop fighting block boundaries and split the file into independent frames at compression time.

Each new frame resets the window, tables and repeat offsets, so any reader can jump straight to a frame offset using the standard API. That is what the [Zstd Seekable Format](https://github.com/facebook/zstd/blob/dev/contrib/seekable_format/zstd_seekable_compression_format.md) does: independent frames plus a skippable frame at the end holding the seek table, while remaining readable by plain `zstd -d`.

The trade-off is compression ratio. Splitting the same 13,837,312-byte `npm-11.21.3.tar` into fixed-size independent frames gives:

| Framing | `-3` size | vs. single frame | `-9` size | vs. single frame |
| --- | ---: | ---: | ---: | ---: |
| Single frame | 2,621,661 B | — | 2,258,242 B | — |
| 1,024 KiB frames (14) | 2,784,838 B | +6.2% | 2,501,731 B | +10.8% |
| 512 KiB frames (27) | 2,870,005 B | +9.5% | 2,604,389 B | +15.3% |
| 256 KiB frames (53) | 3,017,891 B | +15.1% | 2,726,425 B | +20.7% |
| 128 KiB frames (106) | 3,202,991 B | +22.2% | 2,928,472 B | +29.7% |

On a 13 MiB archive, small frames pay a noticeable penalty. At 256 KiB per frame and level `-3`, the output is 15.1% larger than a single Zstd frame—though at 3,017,891 bytes it still edges out the original gzipped `npm-11.21.3.tgz` (3,023,371 bytes).

If you’re stuck with an existing single-frame `.tar.zst` you can’t recompress, don’t treat a clean return from `ZSTD_decompressContinue` as proof that a block boundary is a safe checkpoint. Without the three repeat offsets, it may be quietly turning your paths into rows of `p`’s.

## Reproducing the results

The input is the public [npm 11.21.3 tarball](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz) (SHA-256 prefix `ee5fc68e`), gunzipped to 13,837,312 bytes.

The four single-frame files were built with `zstd` 1.5.7 using `zstd -<level> -T1 --no-check npm-11.21.3.tar`. Block headers were parsed per RFC 8878 to inspect the 3-byte block header, literals header and sequence compression modes. Cold-resume checks called `ZSTD_decompressBegin_usingDict` and `ZSTD_decompressContinue` in `libzstd` 1.5.7 via `ctypes`, passing the exact uncompressed sliding window before each non-first block and comparing the output byte for byte against the original tar. Multi-frame totals were measured with Python 3.14’s `compression.zstd` (backed by libzstd 1.5.7) and omit the seek-table skippable footer (8 bytes per frame, ~441 bytes for 53 frames).
