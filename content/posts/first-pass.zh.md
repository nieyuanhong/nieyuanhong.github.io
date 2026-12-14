+++
title = "SquashFS 真的比 DwarFS 慢吗？"
description = "用 npm 包里的一千多个小文件试了一下。原本只想知道慢多少，结果还得看读的是第几遍。"
topic = "文件系统"
date = 2026-12-12
art = "disk-mountain"
volume = "FS-01"
+++

我一直觉得 SquashFS 比 DwarFS 慢。

这个印象主要来自 [DwarFS 项目首页的几张对比图](https://github.com/mhx/dwarfs#performance-comparison-overview)。不过我还挺想用 SquashFS 的。[Linux 内核就支持它](https://docs.kernel.org/filesystems/squashfs.html)，用的人也多，甚至还能用 `mksquashfs` [往已有的镜像里追加文件](https://manpages.debian.org/bookworm/squashfs-tools/mksquashfs.1.en.html)。

所以我想知道，它到底慢多少？

首页那组 Perl 测试里，有一项是找出 190 万个文件，另一项是给其中 1,139 个文件算校验和。我关心的是散落在各个目录里的小文件，东读一个，西读一个。

我用了 [npm 自己的发行包](https://registry.npmjs.org/npm/-/npm-11.21.3.tgz)。11.21.3 版里有 1,944 个普通文件。去掉空文件和大于 4 KiB 的文件，还剩 1,276 个。

打包时我保留了全部文件。读的时候，只把这 1,276 个小文件的路径打乱，挨个打开、读完、关掉。两边都走 FUSE，SquashFS 用的是 `squashfuse_ll`，没测内核驱动。

这是新挂载后读第一遍的耗时，取七轮中位数：

| 读取器 | 耗时 |
| --- | ---: |
| DwarFS | 270 ms |
| SquashFS | 447 ms |

嗯，确实慢一些。七轮都是。

现在给 DwarFS 加一个挂载参数 `cachesize=2m`，把块缓存限制在 2 MiB。

| 读取器 | 耗时 |
| --- | ---: |
| DwarFS | 1,269 ms |
| SquashFS | 447 ms |

这回 SquashFS 七轮都赢了。按中位数算，读取速度是 DwarFS 的 2.84 倍。

两张表里的 447 ms 来自同一组数据。我连 SquashFS 都不用重测。

当然，我是故意给 DwarFS 出了个难题。整个 npm 发行包解开也才十来 MiB，DwarFS 的块缓存预算[默认是 512 MiB](https://github.com/mhx/dwarfs/blob/v0.15.10/tools/src/dwarfs_main.cpp#L1725-L1726)。要看缓存装不下时会发生什么，可以再找一大堆文件，也可以把缓存调小。我选了后者，连镜像都不用重做。

## 如果把第一遍当成预热

上面两张表都少了一列。

脚本读完最后一个文件，并不马上卸载。它回到清单开头，按原来的顺序再读一遍。下一轮才重新打乱清单，每个配置重新挂载一次。

{{< passes >}}

只看第二遍，DwarFS 默认配置用了 152 ms，限制到 2 MiB 后用了 150 ms。刚才差了将近一秒，现在只差两毫秒。

这两毫秒我不太敢当真。把图切到第 5 轮，小缓存慢了 96 ms；第 3 轮又快了 50 ms。七轮算下来，四次快，三次慢。

我想知道的是，第二遍还有多少活儿落到了 DwarFS 头上。

计时之外，脚本打开 DwarFS 的详细日志，用同一份乱序清单、同样的 2 MiB 缓存，单独跑了两次。一次只读一遍就卸载，另一次连读两遍再卸载。下面是卸载时的累计值。

| 累计值 | 读一遍 | 连读两遍 |
| --- | ---: | ---: |
| 应用读到的字节数 | 1,776,780 | 3,553,560 |
| 块请求次数 | 1,280 | 1,280 |
| 解压输出字节数 | 1,005,777,830 | 1,005,777,830 |

应用多读了整整一遍，块请求总数却停在了 1,280。连解压出来的字节数都完全一样。

这里容易混淆的是，Linux 可以同时缓存镜像文件的内容和镜像里那些小文件的内容。

挂载前，脚本就把压缩镜像从头读了一遍。所以这里的“首读”是挂载后第一次读里面的文件。开始计时时，镜像本身可能已经全在内存里了。可要读出里面的一个小文件，DwarFS 还得解压。`cachesize` 管的是 DwarFS 能留下多少解压过的块。默认的 512 MiB 是给它的预算，跟进程实际占了多少内存是两回事。

等到第二次打开这个小文件，Linux 可能还留着它的文件页。[DwarFS 默认允许内核这么做](https://github.com/mhx/dwarfs/blob/v0.15.10/doc/dwarfs.md#options)。哪怕 DwarFS 早把对应的块扔掉了，内核也可能直接把内容交给应用。这和日志里的数字对得上。

假如我写个工具，挂上镜像，把这些文件扫一遍就退出，那第一遍就是用户要等的那一遍。把它当成预热扔掉，剩下的恰好是这个工具永远不会做的事。

至于表里那十亿多个字节，我[另外算了一遍]({{< relref "decompression" >}})。

## 复现

测试在 WSL2 的 Alpine 3.21.3 上跑，读取器是 DwarFS 0.15.10 和 `squashfuse_ll` 0.5.2。两个镜像都用 1 MiB 块，文件数据用 Zstd 9。单个客户端同步读取，计时包含内容校验，不含挂载。脚本不运行 npm。

从[实验台]({{< relref "/lab" >}})下载脚本和原始数据。计时用 `bench.py`。在 `runs.csv` 里选 `order=random`，取 `dw-1024`、`sq-1024`、`dw-1024-2m` 三组，按 `first` 和 `repeat` 分别对 `ms` 取中位数。图里第 1 轮是 CSV 的 `round=0`。最后那张表来自 `counters.csv` 中块大小为 1,024 KiB、缓存为 `2m` 的两条乱序记录。
