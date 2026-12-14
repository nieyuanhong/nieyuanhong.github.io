+++
title = "The same 16 MiB: 5 ms as one file, 21 seconds as 32,768 files"
description = "I split the same 16 MiB into 1 to 32,768 files on Windows NTFS and Linux ext4, timing create, walk, read, delete and allocation. Along the way I hit an NTFS cliff that moves with your filename length."
topic = "File systems"
date = 2026-12-14T11:30:00+08:00
art = "disk-tiny"
volume = "SF-08"
+++

Everyone knows lots of small files are slow. I wanted to see the actual breakdown on one machine: take the exact same 16 MiB of bytes, split them into more and more files, and measure create, directory walk, read, delete and allocated disk space side by side.

I ran the same Python script twice on one Windows 10 laptop: once on local NTFS, and once on ext4 inside WSL2 Alpine. Total payload was always 16 MiB (16,777,216 bytes), split into 1, 16, 256, 4,096, 16,384 and 32,768 files, bucketed at most 256 files per subdirectory so a single giant directory wouldn’t dominate. Every row below is the median of three runs.

## Windows NTFS

| Layout | Create | `scandir+stat` | Read all | Delete | Alloc / file | Total alloc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 × 16 MiB | 5.3 ms | 0.1 ms | 6.2 ms | 1.7 ms | 16,777,216 B | 16.00 MiB |
| 16 × 1 MiB | 15.4 ms | 0.1 ms | 7.8 ms | 5.8 ms | 1,048,576 B | 16.00 MiB |
| 256 × 64 KiB | 147.9 ms | 0.5 ms | 28.7 ms | 71.5 ms | 65,536 B | 16.00 MiB |
| 4,096 × 4 KiB | 3,064.8 ms | 6.1 ms | 391.2 ms | 1,170.5 ms | 4,096 B | 16.00 MiB |
| 16,384 × 1 KiB | 10,746.6 ms | 25.7 ms | 1,491.9 ms | 6,120.5 ms | 4,096 B | 64.00 MiB |
| 32,768 × 512 B | 21,052.7 ms | 72.2 ms | 3,605.7 ms | 10,848.0 ms | 512 B | 16.00 MiB |

Same 16 MiB:

- Creating it went from **5.3 ms** to **21.1 seconds** (~4,000× slower);
- Deleting it went from **1.7 ms** to **10.8 seconds** (>6,300× slower);
- Reading it went from 6.2 ms to 3.6 seconds (~580× slower).

Also look at the last column: 16,384 × 1 KiB files allocated **64.00 MiB**, then doubling the file count to 32,768 × 512 B made the reported allocation **drop back to 16.00 MiB**. We’ll come back to that in a moment.

## Linux ext4 (WSL2, same machine)

Running the exact same script under `/tmp` in WSL2 Alpine:

| Layout | Create | `scandir+stat` | Read all | Delete | Alloc / file | Total alloc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 × 16 MiB | 3.6 ms | 0.0 ms | 3.3 ms | 0.7 ms | 16,777,216 B | 16.00 MiB |
| 16 × 1 MiB | 3.4 ms | 0.0 ms | 3.1 ms | 0.6 ms | 1,048,576 B | 16.00 MiB |
| 256 × 64 KiB | 10.3 ms | 0.5 ms | 11.1 ms | 2.7 ms | 65,536 B | 16.00 MiB |
| 4,096 × 4 KiB | 130.3 ms | 9.8 ms | 74.9 ms | 37.3 ms | 4,096 B | 16.00 MiB |
| 16,384 × 1 KiB | 574.7 ms | 61.6 ms | 304.7 ms | 156.6 ms | 4,096 B | 64.00 MiB |
| 32,768 × 512 B | 1,114.1 ms | 72.1 ms | 592.5 ms | 303.0 ms | 4,096 B | 128.00 MiB |

At 32,768 × 512 B, Linux created the tree **19× faster** (1.1 s vs. 21.1 s), deleted it **36× faster** (0.3 s vs. 10.8 s) and read it **6× faster**. The Windows run was on a normal desktop install with real-time protection and filter drivers active, so every open, write and delete paid that per-handle tax.

## Two surprises going the other way

Windows didn’t lose every column. Two results went against what I expected.

### 1. `scandir + stat` was faster on Windows

At 16,384 × 1 KiB, walking the tree and checking every file’s size took **25.7 ms** on Windows vs. **61.6 ms** on Linux—2.4× faster on Windows. Even at 32,768 files, Windows (72.2 ms) tied Linux (72.1 ms).

That comes down to what `os.scandir`’s `DirEntry.stat(follow_symlinks=False)` does under the hood. Windows’ `FindFirstFileExW` / `FindNextFileW` returns file sizes and timestamps as part of directory enumeration, so Python doesn’t need a second syscall per file. On Linux, `getdents64` returns only names, inode numbers and types, so `entry.stat()` still fires 16,384 `lstat` calls.

### 2. The NTFS resident-file cliff moves with your filename length

Look back at the allocation column for 512-byte files:

- On **ext4**, every 512-byte file still claimed a full 4 KiB block (`st_blocks * 512 = 4096`). The 16 MiB payload ballooned to **128.00 MiB** of data blocks (8× bloat, before counting inodes).
- On **NTFS**, 1 KiB files claimed 4 KiB clusters (64 MiB total), while 512-byte files reported an `AllocationSize` of just **512 B**—zero external clusters allocated.

That’s NTFS **resident `$DATA`**: every file already gets a 1,024-byte record in the Master File Table (MFT). When a file is small enough, NTFS tucks its contents straight into the leftover bytes of its MFT record instead of allocating a 4 KiB cluster.

It isn’t free storage—32,768 MFT records still consume 32 MiB inside `$MFT`, which `FILE_STANDARD_INFO.AllocationSize` doesn’t count per file.

What surprised me more is that **the cutoff isn’t a fixed size**. I wrote a small loop adding one byte at a time and watching `GetFileInformationByHandleEx` for the exact byte where `AllocationSize` jumps to 4,096, using four filenames of different lengths:

| Filename | Length | Last resident size | Jumps to 4,096 B at |
| --- | ---: | ---: | ---: |
| `a` | 1 | 744 B | 745 B |
| `a.bin` | 5 | 736 B | 737 B |
| `f00000.bin` | 10 | 728 B | 729 B |
| `a_much_longer_filename_for_testing_mft_space.bin` | 48 | 528 B | 529 B |

A longer filename steals space from the file’s own data inside that 1,024-byte MFT record. Going from a 1-character name to a 48-character name dropped the resident limit by **216 bytes** (NTFS stores `$FILE_NAME` in UTF-16). Add one more byte past the cutoff and the file gets evicted from the MFT into a full 4,096-byte cluster.

## Reproducing the results

The Windows numbers were recorded on a local Windows 10 NTFS volume (default desktop setup, real-time protection left on) using Python 3.14 and `ctypes` calling `GetFileInformationByHandleEx(FileStandardInfo)` for `AllocationSize`. The Linux numbers came from the same machine under WSL2 Alpine (`/tmp` on ext4), using `os.stat().st_blocks * 512`. Each configuration wrote 16,777,216 bytes across subdirectories of at most 256 files, verified the full readback byte count, and took the median of three create / walk / read / delete rounds.
