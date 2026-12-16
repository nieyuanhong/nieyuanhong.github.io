# `tools/desk` — 像素书桌美术生成器与 Wallpaper Engine 打包工具

本目录存放互动像素书桌的 Python 像素画生成源码、无损 WebP 合图打包脚本与 Wallpaper Engine 清单（不进入 Hugo 线上发布产物）。

## 目录结构

- `artwork/wallpaper_art.py`：640×360 全部分层场景、21:9 延展翼、全幅退盘遮罩、B/C/D+C++ 贴纸三态、Ruby 台灯亮/暗/倒地态
- `artwork/cat_poses.py`：橘猫（PID 9）踩键盘、短爪蘸咖啡（3 帧）、拨鼠标、推台灯动作条带
- `artwork/items_art.py`：全部 27 个独立小物精灵与物品箱缩略图
- `base_sprites/`：5 张基础原始像素精灵（`cat.png`、`cat-night.png`、`home-cat.png`、`terminal.png`、`disk-mountain.png`）
- `build_all.py`：一键从零生成全部素材并打包为 15 个无损 WebP 合图 + `atlas.js`，直出 `static/desk/art/`
- `project.json` + `export_we.py`：一键导出纯离线 Wallpaper Engine HTML 壁纸包

## 使用方式

```bash
pip install pillow

# 修改像素画脚本后，一键全量重生成并更新 static/desk/art/
python tools/desk/build_all.py

# 导出独立的 Wallpaper Engine 壁纸包（默认输出到 tools/desk/dist-we/）
python tools/desk/export_we.py
```

前端交互代码（`index.html`、`style.css`、`wallpaper.js`）直接维护在 `static/desk/`。
