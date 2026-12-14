+++
title = "在 Windows 上写用户态文件系统，撞上的三个隐蔽坑"
description = "空 Flush 回调把 SQLite 文件长度清零、小写目录名被驱动改成全大写、以及 libfuse3 示例里一行把 64 位指针腰斩的强转。"
topic = "系统调试"
date = 2026-12-14T01:30:00+08:00
art = "disk-bugs"
volume = "WB-06"
+++

在 Windows 上给用户态文件系统跑回归，最省事的办法就是丢几个真实程序进去：跑一套 SQLite 事务、在一个子目录里 `git init` 再提交两次、再把现成的 Linux FUSE 示例拿来编一下。

很多靠单元测试永远抓不到的毛病，丢进这三个场景里，几秒钟就原形毕露。下面三个坑都是这么撞出来的，而且每个的根因都挺让人意外。

## 1. 不写 `Flush` 没事，写了个空 `Flush` 反而把 SQLite 弄坏了

同样一套读写后端，跑 SQLite 建表、插入、再做 `PRAGMA integrity_check`，挂在 Dokany 上稳稳通过，换到 WinFsp 上直接报错：

```text
DatabaseError: database disk image is malformed
```

一开始我以为是写入落盘顺序不对。查了一圈才发现，问题出在我的 `Flush` 回调上——因为底层写入本来就没有额外的用户态缓冲，我图省事，在 `Flush` 里直接写了一句 `return STATUS_SUCCESS;`。

翻了一下 WinFsp 的 [FspFileSystemOpFlushBuffers](https://github.com/winfsp/winfsp/blob/v2.0/src/dll/fsop.c#L1069-L1086)，代码长这样：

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

这几行非常讽刺：

- 如果你**干脆不实现 `Flush`**（把指针留成 `NULL`），WinFsp 会自动改调 `GetFileInfo`，帮你把文件元数据填好。
- 如果你顺手写了一个空 `Flush` 直接返回 `STATUS_SUCCESS`，WinFsp 会把第 1075 行 `memset` 成全零的 `FileInfo` 原样写回内核——于是 SQLite 刚一调用 `FlushFileBuffers`，内核里的 `FileSize` 就被刷成了 `0`。

同一次 SQLite 排查里还顺手抓到另一个小问题：`Read` 读到文件末尾时返回了 `STATUS_SUCCESS` 和 `0` 字节，而不是 WinFsp 期望的 `STATUS_END_OF_FILE`。两个问题一起修完，SQLite 的事务和完整性校验就全过了。两个改动是一起合进去的，我没有单独拆开测哪一个先触发了 malformed。

## 2. 在 `repo/` 里 `git status` 报错，改名 `REPO/` 就好了

第二个坑更魔幻。

在挂载盘里新建一个子目录 `repo/`，进去执行 `git init`、`git add`、`git commit`，最后敲 `git status`，Git 报错退出：

```text
fatal: unknown error occurred while reading the configuration files
```

奇怪的是，在挂载根目录跑 `git status` 正常；把目录名改成全大写 `REPO/`，在里面跑也正常；偏偏小写 `repo/` 里，`os.stat(".git")` 和 `cmd /c type .git\config` 都报找不到文件。

打了一行路径日志，瞬间破案：在 `repo/` 里打开 `.git/config`，传到用户态文件系统回调里的路径居然变成了：

```text
\REPO\.git\config
```

原因在 WinFsp 内核驱动的 [create.c](https://github.com/winfsp/winfsp/blob/v2.0/src/sys/create.c#L1021-L1029)：

```c
if (!FsvolDeviceExtension->VolumeParams.CaseSensitiveSearch)
{
    if (0 == Response->Rsp.Create.Opened.FileName.Size)
    {
        FspFileNameUpcase(&FileNode->FileName, &FileNode->FileName, 0);
    }
```

当卷声明为大小写不敏感（`CaseSensitiveSearch = 0`，Windows 常规默认），而用户态的 `Open`/`Create` 响应又没有主动回传规范化的文件名时，WinFsp 驱动会直接把打开的 `FileNode->FileName` 全部转成大写存起来。

之后进程把当前工作目录（CWD）设在 `repo/`，通过相对路径去打开 `.git\config` 时，内核就会拿这个已经被大写的目录句柄前缀拼出 `\REPO\.git\config` 传给用户态。

如果底层本身就是 NTFS 目录，NTFS 不区分大小写，这个坑一辈子都不会露面。一旦底层换成大小写敏感的存储——比如 ZIP、tar、ext4 或内存哈希表——查 `\REPO` 就会直接扑空，只读模式下甚至还会顺手把不存在的 `\REPO` 塞进负缓存。

## 3. Linux 示例代码里，一行把 64 位指针腰斩的强转

第三个坑来自拿上游 [libfuse 3.16.2 的示例 `passthrough_fh.c`](https://github.com/libfuse/libfuse/blob/fuse-3.16.2/example/passthrough_fh.c#L133-L140) 在 Windows x64 上编译。

它零改动就编译通过了。可一挂上盘、一列目录，进程直接崩。

翻开 `passthrough_fh.c` 第 133 到 140 行，很难不笑出来：

```c
    fi->fh = (unsigned long) d;
    return 0;
}

static inline struct xmp_dirp *get_dirp(struct fuse_file_info *fi)
{
    return (struct xmp_dirp *) (uintptr_t) fi->fh;
}
```

第 139 行作者明明记得写 `(uintptr_t)`，偏偏就在六行之前的第 133 行顺手写了 `(unsigned long)`。

在 64 位 Linux（LP64）上，`unsigned long` 和指针一样都是 8 字节，这行代码跑十几年都没事。到了 64 位 Windows（LLP64），`unsigned long` 只有 4 字节。

拿 MinGW `gcc 16.1.0` 写个十行小程序就能复现：

```c
void *d = malloc(64);
uint64_t fh = (unsigned long) d;
void *back = (void *) (uintptr_t) fh;
```

默认参数下 `gcc` 只给一条 `-Wpointer-to-int-cast` 警告，照样产出可执行文件。实际跑起来：

```text
sizeof(void*)=8 sizeof(unsigned long)=4 sizeof(uintptr_t)=8
orig=0000021be4bd8c10 fh=0x00000000e4bd8c10 back=00000000e4bd8c10 equal=0
```

堆指针的高 32 位 `0000021b` 被切得干干净净，再零扩展塞进 64 位的 `fi->fh` 里。只要进程堆地址落在 4 GiB 以上（现代 Windows 开 ASLR 几乎每次都在 4 GiB 以上），第一次 `readdir` 解引用就必崩。

把那一行 `(unsigned long)` 改成 `(uintptr_t)`，整个示例立刻正常了。

## 复现

前两个问题的行为都可以直接对照 [WinFsp v2.0](https://github.com/winfsp/winfsp/tree/v2.0) 的源码（`src/dll/fsop.c` 第 1069–1086 行、`src/sys/create.c` 第 1021–1029 行）。第三个指针截断示例在 Windows 10 x64 上用 MSYS2 MinGW64 `gcc 16.1.0` 编译运行，不依赖任何第三方库，十行 C 代码即可复现。
