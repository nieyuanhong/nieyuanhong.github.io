# mount ~/world

在这个目录用 Hugo 启动中英双语站点，预览时包含未定稿文章：

```powershell
.\.local\hugo.exe server -D --bind 127.0.0.1 --port 13613
```

当前机器的 Hugo 0.172.2 放在 `.local/` 中。换机器时可用同版标准版 Hugo，直接执行 `hugo server -D`。访问 [中文首页](http://127.0.0.1:13613/zh/) 或 [英文首页](http://127.0.0.1:13613/en/)。

在首页点退盘键，再点桌上的软盘，看看窗外。点 CRT 或「打开终端」开始探索。手机上直接点「卸载电脑」，按下一条提示继续；想打字时再点输入框或画里的键盘。

试试点杯子、台灯、盆栽和书。终端顶部的「挂载表」能装回消失的物件，也能单独装卸文章盘。喜欢自己输入命令，可以从这几条开始：

```text
umount machine
lsof
pspsps
umount machine
umount studio
```

想从零开始，输入 `umount -a`，再试 `mount cat`。输入 `mount ~/world` 恢复整个世界；点右上角的 × 还原首页。Esc 优先收起打开的挂载表或鼠标面板，再按一次退出。鼠标可以翻面切换三种连接方式。详细玩法和下一阶段见[实施计划](docs/MOUNT_WORLD_PLAN.md)。

## 修改内容

- 在 `hugo.toml` 填写 `params.github`（不带 @），首页、关于页和页脚会使用同一账号。
- 在 `content/posts/` 中为每篇文章使用同名的 `.zh.md` 与 `.en.md` 文件。标题、摘要和栏目分别写在 `title`、`description` 和 `topic`；`art` 是 `static/art/` 下不带扩展名的方形软盘图文件名，例如 `disk-mountain`。中英文共用同一张盘贴和相同的 `volume`（唯一盘号，例如 `FS-01`），供首页单盘装卸使用。
- 两个版本都审核完成后再改 `draft` 和日期。文章相互引用时一并确认目标也参与构建。
- 《SquashFS 真的比 DwarFS 慢吗？》的图表从 `data/passes.json` 取值。对应复现包 `runs.csv` 中 `order=random` 的三组读取器，按 `round` 0–6 记录两遍的原始 `ms`。图中第 1 轮对应 CSV 第 0 轮。Hugo 分别取七轮中位数，所有条形共用 0–1,600 ms 标尺。
- 实验台的五个点来自复现包中的 `counters.csv`，筛选 `block_kib=1024`、`order=random`、`passes=1`。替换实验时一并更新 `data/cache.json`、数据包和两种语言的正文。

工作室的[日夜图层](artwork/studio.py)和[蜷睡猫](artwork/home_cat.py)由 Python + Pillow 绘制。修改相应脚本后运行它，更新 `static/art/` 中的 PNG；平时启动 Hugo 直接使用这些图片。

## 生成静态文件

有正式站点地址后，用该地址设置 `baseURL`，让 RSS 和语言链接指向正确的站点。使用全新的输出目录执行 `hugo build --destination <输出目录>`（不加 `-D`）。本地预览生成的 `public/` 包含草稿，不能直接用作发布内容。
