+++
title = "一个 -uall 参数，怎么悄悄绕过了 Git 的 untrackedCache？"
description = "开了 core.untrackedCache，普通的 git status 只看 201 条路径。往命令后面加个 -uall，它又默默扫回了 20,202 条。"
topic = "Git"
date = 2026-12-13T18:00:00+08:00
art = "disk-git"
volume = "GT-04"
+++

在文件很多的仓库里，我一般会顺手把 `core.untrackedCache` 打开。

它的想法很简单：把每个目录上次扫描时有没有未跟踪文件记在 `.git/index` 里。下次跑 `git status`，只要目录的修改时间没变，Git 就不用重新 `opendir` 把里面的文件一个个列一遍。

前阵子我在查一次 `git status` 的追踪日志，顺手给命令加了个 `-uall`（不少编辑器插件、提示符脚本也爱带 `-uall` 或 `-u`，因为想看到未跟踪目录里的具体文件）。结果 `GIT_TRACE2_PERF` 里的路径访问数一下子涨回去了，像缓存根本没开一样。

没有任何警告，也没有报错。

## 看一眼 `GIT_TRACE2_PERF`

我新建了一个 20,000 个文件的测试仓库，平铺在 200 个子目录里（`src/pkg-000` 到 `pkg-199`，每目录 100 个文件）。在 Windows 10 上用 Git 2.54.0 打开 `core.fsmonitor=true` 和 `core.untrackedCache=true`，等目录时间戳落稳后，先跑两遍普通 `git status --porcelain` 把缓存建好，再挨个试不同的写法。

下面是 `GIT_TRACE2_PERF` 记下的目录扫描计数（这组测试里 `preload/sum_lstat` 都是 `0`，排除掉已跟踪文件的 `lstat` 干扰）：

| 命令 | `paths-visited` | `opendir` | `node-creation` | 发生了什么 |
| --- | ---: | ---: | ---: | --- |
| `git status --porcelain` | 201 | 0 | 0 | 命中缓存 |
| `git status --porcelain -unormal` | 201 | 0 | 0 | 命中缓存 |
| `git status --porcelain -uall`（第 1 遍） | 20,202 | — | — | 直接绕过 |
| `git status --porcelain -uall`（第 2 遍） | 20,202 | — | — | 依然绕过 |
| `git status --porcelain -u` | 20,202 | — | — | 依然绕过 |

跑两遍 `-uall`，第二遍还是 20,202。连 `opendir` 和 `node-creation` 这几个 untracked cache 专属计数都没出现——它压根没走缓存。

容易踩坑的是最后一个 `-u`。不带值的 `-u` 在 Git 里等价于 `-uall`，不是默认的 `normal`。

为了确认这不是 Windows 版 Git 的特有补丁，我又在 WSL2 的 Alpine Linux 上用原版 Git 2.47.3 试了一次（1,000 个文件，10 个子目录）：普通 `git status` 第二遍访问 13 条路径，加 `-uall` 两遍都回到 1,013 条。行为完全一样。

## 翻了一下 Git 源码

问题出在两个地方的配合上。

先看 [wt-status.c](https://github.com/git/git/blob/v2.47.3/wt-status.c#L787-L789)：

```c
if (s->show_untracked_files != SHOW_ALL_UNTRACKED_FILES)
    dir.flags |=
        DIR_SHOW_OTHER_DIRECTORIES | DIR_HIDE_EMPTY_DIRECTORIES;
```

普通模式（`normal`）和全展开模式（`all`）算出来的 `dir.flags` 不一样。前者带了两个折叠未跟踪目录的标志位，后者是 `0`。

再看 [dir.c](https://github.com/git/git/blob/v2.47.3/dir.c#L2986-L3022) 里的 `validate_untracked_cache()`。Git 在 `.git/index` 的缓存扩展里存了一份 `dir_flags`，它要求**本次扫描的 `dir->flags` 必须和缓存里存的 `dir_flags` 完全一致**。不一致时，它会做一次分流：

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

而 `new_untracked_cache_flags()` 只看仓库配置 `status.showUntrackedFiles`（[dir.c 第 2878 行](https://github.com/git/git/blob/v2.47.3/dir.c#L2878-L2887)），不看命令行参数。

所以当你没改过配置（默认 `normal`），却在命令行传 `-uall` 时：

1. 缓存里的 `dir_flags` 是 `normal`；
2. 仓库配置算出来的也是 `normal`，两者相等；
3. 本次命令的 `dir->flags` 是 `all`，和缓存不相等。

Git 认为“缓存本身和配置是对得上的，只是这次临时传了别的参数”，于是直接走进 `else` 分支 `return NULL`，当次跳过缓存，也不改写 `.git/index`。

## 如果用 `-c` 临时覆盖配置，会更糟

看到上面那段代码，我第一反应是：那我在脚本里加上 `-c status.showUntrackedFiles=all`，不就能让 `-uall` 用上缓存了吗？

试了一下，确实能用上——但顺手挖出了第二个坑。

我在刚才那个 20,000 文件的仓库里，把带 `-c` 的 `-uall` 和普通的 `git status` 交替着跑了一遍：

| 步骤 | 命令 | `paths-visited` | `node-creation` | `opendir` |
| --- | --- | ---: | ---: | ---: |
| 1 | `git status --porcelain`（热缓存） | 201 | 0 | 0 |
| 2 | `git -c status.showUntrackedFiles=all status --porcelain -uall`（第 1 遍） | 20,202 | 201 | 202 |
| 3 | 同上（第 2 遍） | 201 | 0 | 0 |
| 4 | `git status --porcelain` | 20,202 | 201 | 202 |

第 2 步因为临时把配置改成了 `all`，Git 发现“缓存里的 `normal` 和当前配置不一致”，就把整份缓存释放掉、按 `all` 重建并写回 `.git/index`（`node-creation = 201`）。第 3 步因此命中了。

可等到第 4 步，你在终端里敲了一句普通的 `git status`，没有带 `-c`，配置又变回 `normal`——Git 又把刚刚按 `all` 建好的缓存整份拆掉，按 `normal` 再建一遍。

如果编辑器后台定时跑 `-c status.showUntrackedFiles=all`，而你自己在终端里敲普通 `git status`，两边就会来回把对方的缓存掀翻重写。

真正的对齐方式是写进仓库配置：如果你的常用工具都带 `-uall`，直接设 `git config status.showUntrackedFiles all`。我在 Alpine 的 1,000 文件仓库里验证过，设完之后，普通 `git status`、`-u` 和 `-uall` 全部落在同一组标志位上，路径访问数都是 13，互不打架（反过来，此时显式传 `-unormal` 才会绕过）。

## 关于耗时，多说一句老实话

上面一直看的是 `paths-visited`，不是耗时。

在这台机器的本地 NVMe 上，20,000 个文件的仓库，开着 `core.fsmonitor=true` 跑七轮中位数，命中缓存的普通模式是 254.7 ms，绕过缓存的 `-uall` 是 277.3 ms，单轮波动本身就有上百毫秒。扫 200 个已经躺在系统缓存里的本地目录，在这台机器上并不是主要开销。

这个 100 倍的扫描差距，在文件数上十万、或者仓库放在网络盘和虚拟文件系统上时，才会明显变成等待时间。

还有一个顺带撞上的小细节：在 Linux 测试脚本里，我最初建完仓库立刻跑了两遍 `git status`，结果第二遍 `opendir` 还是 12。因为目录的修改时间和写入 `.git/index` 落在同一秒里，为了避开时间戳粒度带来的竞态，Git 不会信任同一秒内的目录缓存。加了一秒多等待后，第二遍才掉到 1。

## 复现

Windows 测试在 Windows 10 NTFS 上用 `git version 2.54.0.vfs.0.5` 运行，脚本生成 200 个子目录 × 100 个文件（共 20,000 个文件），提交后等待 1.2 秒，开启 `core.fsmonitor=true` 与 `core.untrackedCache=true`。Linux 对照在 WSL2 Alpine 上用原版 `git version 2.47.3` 运行，生成 10 个子目录 × 100 个文件（共 1,000 个文件），不启 `fsmonitor`。

要查看自己仓库里有没有踩到这个坑，最省事的办法就是临时打开 `GIT_TRACE2_PERF=1`，对比普通 `git status` 和你常用脚本/插件命令输出的 `paths-visited` 与 `opendir`。
