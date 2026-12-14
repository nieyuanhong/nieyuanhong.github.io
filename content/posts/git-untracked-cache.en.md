+++
title = "How -uall quietly bypasses Git’s untracked cache"
description = "With core.untrackedCache on, plain git status visited 201 paths. Adding -uall sent it straight back to 20,202, with no warning."
topic = "Git"
date = 2026-12-13T18:00:00+08:00
art = "disk-git"
volume = "GT-04"
+++

In any large repository, one of the first things I turn on is `core.untrackedCache`.

The idea is straightforward: Git records directory modification times and untracked-file summaries inside `.git/index`. On the next `git status`, if a directory’s mtime hasn’t changed, Git doesn’t have to call `opendir` and walk every entry inside it again.

While reading a `git status` trace recently, I passed `-uall` on the command line—the same flag plenty of editor integrations and shell prompts pass because they want individual files inside untracked directories. In the `GIT_TRACE2_PERF` output, the visited path count jumped right back up, as if the cache wasn’t there at all.

No warning, no error, nothing.

## What `GIT_TRACE2_PERF` shows

I built a clean 20,000-file repo spread across 200 subdirectories (`src/pkg-000` through `pkg-199`, 100 files each). On Windows 10 with Git 2.54.0, I enabled both `core.fsmonitor=true` and `core.untrackedCache=true`, waited past the second boundary, ran plain `git status --porcelain` twice to warm the cache, and then tried a few flag combinations.

In all of these runs, `preload/sum_lstat` was `0` thanks to FSMonitor, leaving only the untracked directory walk:

| Command | `paths-visited` | `opendir` | `node-creation` | Result |
| --- | ---: | ---: | ---: | --- |
| `git status --porcelain` | 201 | 0 | 0 | Cache hit |
| `git status --porcelain -unormal` | 201 | 0 | 0 | Cache hit |
| `git status --porcelain -uall` (1st run) | 20,202 | — | — | Bypassed |
| `git status --porcelain -uall` (2nd run) | 20,202 | — | — | Still bypassed |
| `git status --porcelain -u` | 20,202 | — | — | Still bypassed |

Running `-uall` a second time didn’t populate anything—it still visited 20,202 paths. The untracked-cache counters (`opendir`, `node-creation`) didn’t even show up in the trace because the cache wasn’t consulted.

Notice the last row too: bare `-u` with no argument means `-uall` in Git, not `normal`.

To make sure this wasn’t a quirk of Git for Windows, I ran a smaller version (1,000 files in 10 directories) on stock Git 2.47.3 in Alpine Linux under WSL2. Plain `git status` dropped from 1,013 paths visited to 13 on the second run; `-uall` visited 1,013 paths on both runs. Same behavior.

## Why Git does this

It comes down to two pieces of code.

First, in [wt-status.c](https://github.com/git/git/blob/v2.47.3/wt-status.c#L787-L789):

```c
if (s->show_untracked_files != SHOW_ALL_UNTRACKED_FILES)
    dir.flags |=
        DIR_SHOW_OTHER_DIRECTORIES | DIR_HIDE_EMPTY_DIRECTORIES;
```

Normal mode sets those two directory-collapsing flags; `all` mode leaves `dir.flags` at `0`.

Second, `validate_untracked_cache()` in [dir.c](https://github.com/git/git/blob/v2.47.3/dir.c#L2986-L3022) stores `dir_flags` inside the index’s untracked-cache extension and requires the current run’s `dir->flags` to match it exactly. When they don’t match, it chooses between rebuilding the cache and skipping it:

```c
if (dir->flags != dir->untracked->dir_flags) {
    if (dir->untracked->dir_flags != new_untracked_cache_flags(istate)) {
        free_untracked_cache(istate->untracked);
        new_untracked_cache(istate, dir->flags);
        dir->untracked = istate->untracked;
    }
    else {
        return NULL;
    }
}
```

And `new_untracked_cache_flags()` checks only the config setting `status.showUntrackedFiles` ([dir.c line 2878](https://github.com/git/git/blob/v2.47.3/dir.c#L2878-L2887)), never command-line flags.

So if your repo keeps the default config (`normal`) and a tool invokes `git status -uall`:

1. The cached `dir_flags` is `normal`.
2. The configured flags are also `normal`—so the inner `if` is false.
3. The current command’s `dir->flags` is `all`—so it doesn’t match the cache.

Git decides the cache is still valid for your config and simply takes the `else` branch: `return NULL`. It bypasses the cache for that invocation and leaves `.git/index` untouched.

## Passing `-c` per command makes it worse

After reading that check, my first thought was to pass `-c status.showUntrackedFiles=all` alongside `-uall` in my script so it would use the cache.

That works—right up until you run a normal `git status` in the same repo.

Here is what happened on the 20,000-file repo when I alternated the two:

| Step | Command | `paths-visited` | `node-creation` | `opendir` |
| --- | --- | ---: | ---: | ---: |
| 1 | `git status --porcelain` (warm) | 201 | 0 | 0 |
| 2 | `git -c status.showUntrackedFiles=all status --porcelain -uall` (1st) | 20,202 | 201 | 202 |
| 3 | Same command (2nd) | 201 | 0 | 0 |
| 4 | `git status --porcelain` | 20,202 | 201 | 202 |

In step 2, the temporary `-c` override makes the existing `normal` cache disagree with config, so Git frees the whole cache, rebuilds it for `all` (`node-creation = 201`), and writes it back to `.git/index`. Step 3 hits.

Then step 4 runs plain `git status` without `-c`. Config is back to `normal`, which now disagrees with the `all` cache on disk—so Git tears it down and rebuilds all 201 nodes again.

If a background editor plugin runs `-c status.showUntrackedFiles=all` while you run plain `git status` in a terminal, the two will keep trashing each other’s cache on every turn.

To avoid that, align the repo config itself. If your tools rely on `-uall`, set `git config status.showUntrackedFiles all`. I checked this on the 1,000-file Alpine repo: once that’s set in config, plain `git status`, `-u` and `-uall` all share the same flags and visit 13 paths each (and now explicit `-unormal` is the one that bypasses the cache).

## A note on wall-clock time

Everything above counted `paths-visited`, not milliseconds.

On this machine’s local NVMe with `core.fsmonitor=true` and 20,000 files, the seven-run median was 254.7 ms with the cache hit and 277.3 ms when `-uall` bypassed it, with single-run jitter larger than the gap. Walking 200 warm directories on a fast local SSD wasn’t the bottleneck here.

That 100× jump in visited paths starts hurting once you’re looking at hundreds of thousands of files, a network share, or a virtual/FUSE filesystem where directory enumeration isn’t nearly free.

One side note I ran into while writing the Linux test script: when I ran `git status` twice immediately after committing, the second run still called `opendir` 12 times. Because the directory mtimes landed in the same second as the index write, Git wouldn’t trust them yet. Sleeping 1.2 seconds before the first status call dropped the second run’s `opendir` count to 1.

## Reproducing the results

The Windows numbers came from `git version 2.54.0.vfs.0.5` on Windows 10 NTFS with 200 subdirectories × 100 files (20,000 files total), sleeping 1.2 seconds after the initial commit, with `core.fsmonitor=true` and `core.untrackedCache=true`. The Linux check used stock `git version 2.47.3` on Alpine under WSL2 with 10 subdirectories × 100 files (1,000 files) and no FSMonitor.

To check whether your own editor or prompt is bypassing the cache, run your usual `git status` command with `GIT_TRACE2_PERF=1` and compare `paths-visited` and `opendir` against plain `git status`.
