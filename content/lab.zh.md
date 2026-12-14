+++
title = "实验台"
description = "从五次独立重放中选择一个缓存预算，查看解压输出与缓存驱逐次数。"
+++

从 npm 发行包里取 1,276 个小文件，按照同一个打乱的顺序各读一遍。打开的文件、返回的字节都一样，只有解压块缓存的预算不同。

{{< cache >}}

每个按钮对应一次真实的计数器重放。条形长度表示解压器输出的字节量，**不是磁盘读取量**。选择 12 MiB，再切到 512 MiB：这次两者都没有驱逐缓存块，解压量也一样。

## 在自己的机器上试试

{{< download >}}

压缩包包含英文说明、三份 Python 脚本和三份原始 CSV。需要非 root 的 Linux 用户、可用的 FUSE、DwarFS 和 squashfs-tools 等工具。准备环境和下载公开样本的命令在 `README.md` 中。脚本只把 npm 发行包用作语料，不运行其中的代码。

1. 用 `counters.py` 复现上图。取 `counters.csv` 中块大小 1,024 KiB、乱序、只读一遍的五条记录。
2. 用 `bench.py` 比较新挂载首读和同一次挂载重读。按读取器、顺序和轮次类型分组，取七轮中位数。
3. 用 `budget.py` 把缓存预算固定在 2 MiB，只改块大小。它是单独一组计时，不和第二步混算。

记录环境：WSL2 上的 Alpine 3.21.3，Core i7-1165G7，Python 3.12.16，DwarFS 0.15.10，squashfs-tools 4.6.1，squashfuse_ll 0.5.2。

## 其他实验脚本与 Git 仓库

全部 8 篇文章的独立脚本和原始 CSV 也可以直接从 GitHub 克隆或在线查看源码：[github.com/nieyuanhong/fs-lab](https://github.com/nieyuanhong/fs-lab)。

{{< download "field-notes-scripts.zip" "下载其余四组实验脚本" "ZIP 10 KiB" >}}

包含 [Zstd 块恢复（ZS-03）]({{< relref "posts/zstd-checkpoint" >}})、[Git untrackedCache（GT-04）]({{< relref "posts/git-untracked-cache" >}})、[压缩包首尾随机读（AR-07）]({{< relref "posts/archive-random-access" >}})、[16 MiB 小文件与 NTFS MFT 悬崖（SF-08）]({{< relref "posts/sixteen-megabytes" >}}) 的独立 Python 脚本，以及 [Windows LLP64 指针截断（WB-06）]({{< relref "posts/win-port-traps" >}}) 的 15 行 C 复现代码。
