+++
title = "Three subtle bugs from porting user-space filesystems to Windows"
description = "A no-op Flush callback that zeroed SQLite’s file size, lowercase directory names uppercased by the driver, and one cast in libfuse3 that chopped 64-bit pointers in half."
topic = "Systems"
date = 2026-12-14T01:30:00+08:00
art = "disk-bugs"
volume = "WB-06"
+++

The fastest way to break a user-space filesystem on Windows is to stop writing toy unit tests and throw three real programs at it: run a SQLite transaction, run `git init` and `git status` inside a subdirectory, and compile an upstream Linux FUSE example.

All three of the bugs below surfaced that way, and none of them looked like what I expected at first glance.

## 1. Leaving `Flush` unimplemented works; a no-op `Flush` breaks SQLite

Running a SQLite test (create table, insert rows, `PRAGMA integrity_check`) against the same read-write backend passed on Dokany and failed immediately on WinFsp:

```text
DatabaseError: database disk image is malformed
```

At first I assumed a write-ordering bug. It turned out to be my `Flush` callback. Because writes were already hitting storage with no extra user-space buffer, I had written a stub `Flush` that simply returned `STATUS_SUCCESS`.

Here is how WinFsp’s [FspFileSystemOpFlushBuffers](https://github.com/winfsp/winfsp/blob/v2.0/src/dll/fsop.c#L1069-L1086) actually invokes it:

```c
memset(&FileInfo, 0, sizeof FileInfo);
if (0 == FileSystem->Interface->Flush)
    Result = FileSystem->Interface->GetFileInfo(FileSystem,
        (PVOID)ValOfFileContext(Request->Req.FlushBuffers), &FileInfo);
else
    Result = FileSystem->Interface->Flush(FileSystem,
        (PVOID)ValOfFileContext(Request->Req.FlushBuffers), &FileInfo);
if (!NT_SUCCESS(Result))
    return Result;

memcpy(&Response->Rsp.FlushBuffers.FileInfo, &FileInfo, sizeof FileInfo);
```

There’s a neat trap in those ten lines:

- If you **don’t implement `Flush` at all** (`NULL`), WinFsp falls back to `GetFileInfo` and fills in `FileInfo` for you.
- If you implement a no-op `Flush` that returns `STATUS_SUCCESS` without touching `FileInfo`, WinFsp copies the zeroed `FileInfo` struct straight back to the kernel. As soon as SQLite calls `FlushFileBuffers`, the kernel’s cached `FileSize` drops to `0`.

During the same debugging pass I also noticed `Read` was returning `STATUS_SUCCESS` with 0 bytes at EOF instead of `STATUS_END_OF_FILE`. I fixed both together and SQLite’s integrity checks went green. Since both fixes landed in the same pass, I didn’t isolate which one triggered the error first.

## 2. `git status` fails inside `repo/`, works inside `REPO/`

The second bug looked even weirder.

Create a subdirectory `repo/` on the mounted drive, run `git init`, `git add` and `git commit`, then run `git status`. Git fails with:

```text
fatal: unknown error occurred while reading the configuration files
```

Yet running `git status` at the mount root worked. Renaming the directory to uppercase `REPO/` worked too. Inside lowercase `repo/`, even `os.stat(".git")` and `cmd /c type .git\config` claimed the file didn’t exist.

Logging the incoming paths showed what the user-mode filesystem was actually receiving for `.git/config`:

```text
\REPO\.git\config
```

The culprit is in WinFsp’s kernel driver, [src/sys/create.c](https://github.com/winfsp/winfsp/blob/v2.0/src/sys/create.c#L1021-L1029):

```c
if (!FsvolDeviceExtension->VolumeParams.CaseSensitiveSearch)
{
    if (0 == Response->Rsp.Create.Opened.FileName.Size)
    {
        FspFileNameUpcase(&FileNode->FileName, &FileNode->FileName, 0);
    }
```

On a standard Windows case-insensitive volume (`CaseSensitiveSearch == 0`), if your user-mode `Open`/`Create` callback doesn’t send back a normalized filename, WinFsp defaults to uppercasing `FileNode->FileName` in the kernel.

When a process sets its current working directory to `repo/` and opens a relative path like `.git\config`, the driver builds the full path from that uppercased directory node and hands `\REPO\.git\config` to user mode.

If your backing store is NTFS, you’ll never notice—NTFS ignores case too. Put a case-sensitive backend underneath (ZIP, tar, ext4, or an in-memory map) and `\REPO` misses `repo` every time. On a read-only mount, it can even poison a negative metadata cache with `\REPO`.

## 3. One cast in `libfuse3` that chops 64-bit pointers in half

The third bug showed up when compiling the upstream [libfuse 3.16.2 `passthrough_fh.c` example](https://github.com/libfuse/libfuse/blob/fuse-3.16.2/example/passthrough_fh.c#L133-L140) on 64-bit Windows.

It compiled with zero edits. As soon as I listed a directory on the mounted drive, it crashed.

Looking at lines 133–140 of `passthrough_fh.c` is hard not to laugh at:

```c
    fi->fh = (unsigned long) d;
    return 0;
}

static inline struct xmp_dirp *get_dirp(struct fuse_file_info *fi)
{
    return (struct xmp_dirp *) (uintptr_t) fi->fh;
}
```

Six lines down, on line 139, the author remembered `(uintptr_t)`. On line 133 they wrote `(unsigned long)`.

On 64-bit Linux (LP64), `unsigned long` is 8 bytes, so that cast is harmless. On 64-bit Windows (LLP64), `unsigned long` is 4 bytes.

A ten-line reproducer with MinGW `gcc 16.1.0` makes it obvious:

```c
void *d = malloc(64);
uint64_t fh = (unsigned long) d;
void *back = (void *) (uintptr_t) fh;
```

With default flags, `gcc` prints a `-Wpointer-to-int-cast` warning and still produces an executable. Running it prints:

```text
sizeof(void*)=8 sizeof(unsigned long)=4 sizeof(uintptr_t)=8
orig=0000021be4bd8c10 fh=0x00000000e4bd8c10 back=00000000e4bd8c10 equal=0
```

The upper 32 bits (`0000021b`) get sheared off before zero-extending into the 64-bit `fi->fh`. Because Windows with ASLR routinely hands out heap addresses above 4 GiB, the very first `readdir` dereference segfaults.

Changing that single `(unsigned long)` to `(uintptr_t)` fixed it completely.

## Reproducing the results

The first two behaviors come directly from [WinFsp v2.0](https://github.com/winfsp/winfsp/tree/v2.0) (`src/dll/fsop.c` lines 1069–1086 and `src/sys/create.c` lines 1021–1029). The pointer-truncation snippet was compiled and run on Windows 10 x64 using MSYS2 MinGW64 `gcc 16.1.0` with no external libraries.
