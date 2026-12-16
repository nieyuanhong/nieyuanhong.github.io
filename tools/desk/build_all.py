"""一键全量重建互动像素书桌的全部无损 WebP 雪碧合图并输出至 static/desk/art/：
1. 生成 640x360 分层场景、21:9 延展翼、全幅退盘遮罩、B/C/D+C++ 贴纸、Ruby 台灯三态（artwork/wallpaper_art.py）
2. 生成橘猫 PID 9 全部动作精灵条带（artwork/cat_poses.py）
3. 生成 27 个独立物件与物品箱缩略图（artwork/items_art.py）
4. 打包为 15 个无损 WebP 合图/条带 + art/atlas.js，直接写入仓库 static/desk/art/

中间 PNG 产物位于 tools/desk/.cache/（已在 .gitignore 中忽略，不污染 Git 仓库）。
用法：python tools/desk/build_all.py
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image

TOOLS_DIR = Path(__file__).resolve().parent
REPO_ROOT = TOOLS_DIR.parent.parent
CACHE_DIR = TOOLS_DIR / '.cache'
ITEMS_CACHE = CACHE_DIR / 'items'
SITE_ART = REPO_ROOT / 'static' / 'desk' / 'art'

SCENE_LAYERS = ['landscape', 'lua', 'grid', 'studio', 'machine', 'cable', 'mouse']
CAT_STRIPS = [
    ('cat',          2, True),
    ('cat-keyboard', 2, True),
    ('cat-coffee',   3, True),
    ('cat-mouse',    2, True),
    ('cat-lamp',     2, True),
    ('home-cat',     2, False),
]
EXTRA_SPRITES = [
    'ext-left', 'ext-left-night',
    'ext-left-grid', 'ext-left-grid-night',
    'ext-right', 'ext-right-night',
    'terminal', 'tiles-wp', 'disk-mountain',
]


def save_lossless_webp(img: Image.Image, path: Path) -> int:
    img.save(path, format='WEBP', lossless=True, quality=100, method=6)
    return path.stat().st_size


def pack_items_atlas(max_w: int = 512, pad: int = 2):
    day_files = sorted(p for p in ITEMS_CACHE.glob('*.png') if not p.stem.endswith('-night'))
    entries = [(p.stem, Image.open(p).convert('RGBA')) for p in day_files]
    entries.sort(key=lambda it: (-it[1].height, it[0]))

    x = y = row_h = 0
    layout = {}
    for name, im in entries:
        if x > 0 and x + im.width + pad > max_w:
            x = 0
            y += row_h + pad
            row_h = 0
        layout[name] = [x, y, im.width, im.height]
        x += im.width + pad
        row_h = max(row_h, im.height)

    total_h = y + row_h
    sizes = {}
    for suf in ('', '-night'):
        canvas = Image.new('RGBA', (max_w, total_h), (0, 0, 0, 0))
        for name, (cx, cy, _, _) in layout.items():
            im = Image.open(ITEMS_CACHE / f'{name}{suf}.png').convert('RGBA')
            canvas.paste(im, (cx, cy))
        out = SITE_ART / f'items-atlas{suf}.webp'
        sizes[out.name] = save_lossless_webp(canvas, out)

    atlas_meta = {'w': max_w, 'h': total_h, 'frames': layout}
    js_text = '// 自动生成的无损 WebP 物件雪碧图坐标表（兼容 file:// 离线加载）\nwindow.ITEMS_ATLAS = ' + json.dumps(atlas_meta, separators=(',', ':')) + ';\n'
    (SITE_ART / 'atlas.js').write_text(js_text, encoding='utf-8')
    return sizes, len(layout)


def pack_scene_atlas():
    sizes = {}
    for suf in ('', '-night'):
        strip = Image.new('RGBA', (640, 360 * len(SCENE_LAYERS)), (0, 0, 0, 0))
        for idx, name in enumerate(SCENE_LAYERS):
            im = Image.open(CACHE_DIR / f'{name}{suf}.png').convert('RGBA')
            strip.paste(im, (0, idx * 360))
        out = SITE_ART / f'scene-atlas{suf}.webp'
        sizes[out.name] = save_lossless_webp(strip, out)
    return sizes


def pack_cats_atlas(pad: int = 2):
    rows = []
    max_w = 0
    y = 0
    for name, frames, has_night in CAT_STRIPS:
        im = Image.open(CACHE_DIR / f'{name}.png').convert('RGBA')
        max_w = max(max_w, im.width)
        rows.append((name, frames, has_night, y, im.width, im.height))
        y += im.height + pad
    total_h = y - pad

    sizes = {}
    for is_night in (False, True):
        suf = '-night' if is_night else ''
        canvas = Image.new('RGBA', (max_w, total_h), (0, 0, 0, 0))
        for name, _, has_night, ry, _, _ in rows:
            src = CACHE_DIR / (f'{name}-night.png' if (is_night and has_night) else f'{name}.png')
            canvas.paste(Image.open(src).convert('RGBA'), (0, ry))
        out = SITE_ART / f'cats-atlas{suf}.webp'
        sizes[out.name] = save_lossless_webp(canvas, out)
    return sizes


def convert_extra_sprites():
    sizes = {}
    for name in EXTRA_SPRITES:
        im = Image.open(CACHE_DIR / f'{name}.png').convert('RGBA')
        out = SITE_ART / f'{name}.webp'
        sizes[out.name] = save_lossless_webp(im, out)
    return sizes


def main():
    py = sys.executable
    for script in ('wallpaper_art.py', 'cat_poses.py', 'items_art.py'):
        subprocess.run([py, str(TOOLS_DIR / 'artwork' / script)], check=True)

    SITE_ART.mkdir(parents=True, exist_ok=True)
    item_sizes, n_items = pack_items_atlas()
    scene_sizes = pack_scene_atlas()
    cat_sizes = pack_cats_atlas()
    extra_sizes = convert_extra_sprites()
    all_sizes = {**scene_sizes, **item_sizes, **cat_sizes, **extra_sizes}
    total = sum(all_sizes.values())
    print(f'Built {n_items} items + {len(SCENE_LAYERS)} scene layers + {len(CAT_STRIPS)} cat strips -> {len(all_sizes)} lossless WebPs ({total / 1024:.1f} KiB) into {SITE_ART}')


if __name__ == '__main__':
    main()
