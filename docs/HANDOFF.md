# 交接文档 · `mount ~/world` 个人博客与互动像素书桌

> 最后更新：2026-12-16
> 线上地址：<https://nieyuanhong.github.io/> · 全屏书桌：<https://nieyuanhong.github.io/?desk=1> · 独立书桌页：<https://nieyuanhong.github.io/desk/>
> 仓库地址：<https://github.com/nieyuanhong/nieyuanhong.github.io>（分支 `main`，GitHub Actions 自动构建并部署到 GitHub Pages）

---

## 一、整体架构（已彻底统一为单一引擎）

博客首页横幅、全屏书桌（`?desk=1`）、独立书桌页（`/desk/`）以及 Wallpaper Engine HTML 壁纸，目前全部共用同一套前端引擎与同一套无损 WebP 雪碧合图：

```text
personal-site (Hugo + GitHub Pages)
├── layouts/_partials/world.html   # 首页横幅容器（嵌入单一 live /desk/ iframe + 左侧渐隐标题）
├── static/world.css               # 横幅样式、全屏展开态 (.is-full)、左侧面板打开态 (.banner-panel-open)
├── static/world.js                # 父子页 postMessage 桥接（横幅 <-> 全屏 0ms 切换、主题双向同步、滚至文章区）
├── static/art/                    # 仅保留 2 个文件（3.0 KiB）：disks-atlas.webp（8 张文章软盘）+ disk.png（favicon）
├── static/desk/                   # 统一互动像素书桌引擎（由外部壁纸源目录同步而来）
│   ├── index.html
│   ├── style.css
│   ├── wallpaper.js
│   └── art/                       # 15 个无损 WebP 合图/条带（77.2 KiB）+ atlas.js（0.8 KiB）
├── content/posts/                 # 8 篇中英双语硬核文件系统实证文章
└── docs/
    ├── MOUNT_WORLD_PLAN.md        # 早期分期设计方案
    ├── MOUNT_WORLD_REFERENCE.md   # 物件与命令速查
    └── HANDOFF.md                 # 本文档
```

> **重要提醒（新设备迁移必看）**：
> - `personal-site` 仓库已完整推送到 GitHub `origin/main`，新设备直接 `git clone` 即可继续维护网站、文章与 `static/desk/` 前端代码。
> - **像素画 Python 生成源码与 Wallpaper Engine 打包目录**（原旧设备上的兄弟目录 `mount-world-wallpaper/`，含 `project.json`、`artwork/wallpaper_art.py`、`artwork/cat_poses.py`、`artwork/items_art.py`、`scripts/build_atlas.py`、`scripts/sync_to_site.py`）目前是**纯本地目录，尚未关联 Git 远端**。如需在新设备重新绘制像素精灵或打包 Wallpaper Engine 创意工坊，请先将该目录拷贝或单独推送到仓库。

---

## 二、当前已实现的核心功能清单

### 1. 像素美术与性能优化
- **全站图片仅 17 个文件、合计 `80.3 KiB`**（相比早期 134 张 PNG `523.7 KiB` 压缩 **-84.7%**，且 100% 无损像素保真）：
  - `desk/art/scene-atlas*.webp`：7 层 640×360 固定场景纵向合图（日 `26.0 KiB` / 夜 `20.7 KiB`）
  - `desk/art/items-atlas*.webp`：全部 27 个物件与物品箱缩略图合图（日 `5.8 KiB` / 夜 `8.9 KiB`，打开物品箱 0 新增请求）
  - `desk/art/cats-atlas*.webp`：全部 6 套橘猫动作条带合图（日 `4.9 KiB` / 夜 `4.8 KiB`，切换猫动作 0 新增请求）
  - `art/disks-atlas.webp`：首页 8 张文章软盘横向合图（`2.8 KiB`）
- **多比例无缝适配**：16:9 完整核心画布、16:10 优先右对齐、21:9/32:9 带鱼屏左右像素无缝延展（含退盘后全幅蓝图网格 `ext-left-grid*.webp` + `tiles-wp.webp`）。

### 2. 统一交互规则（游玩模式 vs 整理模式 vs 终端）
- **游玩模式（单击永远是互动，绝不把东西点没）**：
  - **软驱退盘键**：物理弹出/插回山水软盘（从软驱口笔直弹出半截，卸载/挂载窗外山水背景）。
  - **Ruby 红宝石台灯**：倒着时扶正；立着时拉绳开关灯（切换暗红宝石关灯精灵 + 全屋暗房光影）。
  - **B / C / D 精装书堆 + 可撕 `C++` 贴纸彩蛋**：三本叠放（`B` → `C` → `D`），顶本大斜角贴着 `C++` 贴纸并露出 `D` 一角；点贴纸在「歪贴露 D → 撕掉飞出露原版 D → 强迫症贴正盖住 D」三态循环并轮换冷幽默吐槽；点书堆其余区域在首页滚到文章区、全屏打开手记卡片（文章均新标签页打开）。
  - **橘猫（PID 9）**：支持趴显示器、踩键盘敲乱码、短爪蘸咖啡（蘸 → 舔爪 → 满足眯眼单次收尾）、拨鼠标、3 拍喜剧打翻台灯；自主巡游随机，手动点击顺序轮换。
  - **多猫与小物**：物品箱内置 22 项，含 **`void*` 黑猫（PID 11）**、**三花团子（PID 10）**、Nintendo Switch（开/休眠）、小黄鸭、音频律动音箱、Rust 螃蟹、仙人掌、冰汽水、木墙便利贴、可动木墙挂钟/挂牌，以及窗顶横梁可拖挂件（绿萝垂藤、小白花藤、可摇曳玻璃风铃）。所有桌面物件均支持拖上窗台（`desk-or-sill`）。
- **整理模式（长按任意物件或屏幕 0.5 秒 / 点挂牌）**：
  - **事务化编辑**：进编辑先拍快照，支持顶栏 **`保存退出`**（木墙挂牌同步变绿）与 **`放弃修改`**（撤销本次全部拖拽与装卸）；`Esc` 放弃未保存改动并退出；点击空白处无改动时直接退出。
  - **图形化 `mount` / `umount`**：右上角 `×` 统一表示卸载回物品箱（复古电脑与橘猫 PID 9 均已接入，且保留“橘猫占显示器设备忙”彩蛋）。
  - **一键分享链接**：超短稀疏二进制 + Base64url 参数（`?desk=1&d=...`），查看朋友书桌时顶部弹轻量条，不覆盖访客自己的本地布局。
- **首页横幅特化（`?banner=1`）**：
  - 桌面端横幅内点击电脑屏幕 / 键盘 / 贝壳 / `>_ 试着拆掉房间` / 鼠标，直接在**横幅左侧就地展开紧凑面板**（临时淡出左侧简介，绝不擅自跳全屏）；点击书堆平滑滚到下方文章区；仅在点「全屏书桌」、长按进整理模式或窄屏手机时展开全屏。
  - 桌面端横幅内提示条（`.toast`）固定右上角暗木墙区域、悬停条（`.hint-pill`）固定右下角，完全避开左侧 `.hero-fade` 渐隐层。
- **MountOS 终端**：命令百无禁忌（`umount -a`、`mount ~/world`、`pspsps`、`stand lamp`、`cats`、`b`/`d`/`c++`/`peel`、`df -h`、`neofetch` 等）；卸载电脑后底部自动浮出 `>_ 打开贝壳终端 (Shell)` 兜底按钮，流程不会卡死。

---

## 三、新设备继续开发指南

### 1. 环境准备
- 安装 **Git**、**Hugo Extended**（当前构建使用 `v0.172.2`）与 **Node.js**（用于 `node --check` 语法校验）。
- 若需重画像素精灵或重新打包 WebP 雪碧合图，另需 **Python 3** + `Pillow`（`pip install pillow`）。

### 2. 常用命令
```bash
# 克隆仓库
git clone https://github.com/nieyuanhong/nieyuanhong.github.io.git personal-site
cd personal-site

# 本地热更新预览（默认 http://localhost:1313/）
hugo server -D

# 生产构建校验
hugo --cleanDestinationDir --gc --minify
node --check static/world.js
node --check static/desk/wallpaper.js

# 发布上线（推送 main 后 GitHub Actions 自动部署，约 25-35 秒）
git push origin main
```

### 3. 如已拷贝 `mount-world-wallpaper/` 源目录
1. 修改 `artwork/*.py` 或 `index.html` / `style.css` / `wallpaper.js`。
2. 调整 `scripts/sync_to_site.py` 中的 `SRC` / `DST` 为新设备路径后运行：
   ```bash
   python scripts/sync_to_site.py
   ```
   脚本会自动重新打包 `scene-atlas*.webp`、`items-atlas*.webp`、`cats-atlas*.webp`、`art/atlas.js` 并同步至 `personal-site/static/desk/`。

---

## 四、后续可继续推进的事项（按优先级）

1. **备份/仓库化 `mount-world-wallpaper/`**：给独立壁纸源目录建立独立 Git 仓库，方便后续迭代像素画与发布到 Steam Wallpaper Engine 创意工坊。
2. **回到硬核技术文章与社区推广**：
   - 现有 8 篇中英双语技术文章已全部上线，可结合交互书桌和实验台挑选代表作（如 `first-pass` / `decompression` / `zstd-checkpoint` / `git-untracked-cache`）发布至 HN / Reddit / V2EX / 掘金。
   - 可将文章配套复现脚本整理到独立公开脚本仓库或 Gist，方便读者一键拉取验证。
3. **书桌可选增强（按兴趣与反馈决定）**：
   - 季节 / 天气窗景 Overlay（下雨滴落窗玻璃、飘雪等）；
   - 更多趣味物件或与文章联动的彩蛋；
   - Wallpaper Engine 创意工坊正式打包上传（已在 `mount-world-wallpaper/project.json` 配好属性开关与音频响应）。

---

## 五、核心约定（切勿破坏）

- **公开站内容隔离**：本仓库为公开 GitHub Pages，任何文档、代码、注释与测试脚本中不得写入私有商业项目名称、本地绝对路径或敏感信息。
- **像素画压缩格式**：像素画统一使用**无损 WebP + 雪碧合图**（`lossless=True`），不要对像素画使用有损 Q=80 或转 SVG；照片/真实截图类图片再使用有损 WebP。
- **双语同步**：文章、书桌交互提示与终端文本保持中英文同步维护，并在发布前完成无报错构建检查。
