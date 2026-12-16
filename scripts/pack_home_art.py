"""将博客首页静态素材打包为无损 WebP 雪碧合图：
- static/art/world-atlas.webp & world-atlas-night.webp：12 层 800x232 首页横幅纵向拼合
- static/art/disks-atlas.webp：8 张 88x88 文章软盘盘贴横向拼合（704x88）
- static/art/home-cats.webp & home-cats-night.webp：首页橘猫（224x76）+ 空世界团猫（168x64）合并
- static/art/terminal.webp & tiles.webp：无损 WebP 转换
保留 static/art/disk.png (0.2 KiB) 供 favicon 使用。
"""
from pathlib import Path
from PIL import Image

ART = Path('D:/DevTools/Workspace/personal-site/static/art')

WORLD_LAYERS = [
    'landscape', 'lua', 'grid', 'studio', 'garden', 'lamp',
    'machine', 'cable', 'mouse', 'library', 'coffee', 'shell',
]
DISKS = [
    'disk-mountain', 'disk-cache', 'disk-zstd', 'disk-git',
    'disk-append', 'disk-bugs', 'disk-archive', 'disk-tiny',
]


def save_webp(img: Image.Image, path: Path) -> int:
    img.save(path, format='WEBP', lossless=True, quality=100, method=6)
    return path.stat().st_size


def main():
    # 1. 12 层 800x232 首页横幅合图（日/夜各 1 张）
    for suf in ('', '-night'):
        strip = Image.new('RGBA', (800, 232 * len(WORLD_LAYERS)), (0, 0, 0, 0))
        for idx, name in enumerate(WORLD_LAYERS):
            im = Image.open(ART / 'world' / f'{name}{suf}.png').convert('RGBA')
            strip.paste(im, (0, idx * 232))
        sz = save_webp(strip, ART / f'world-atlas{suf}.webp')
        print(f'world-atlas{suf}.webp: {strip.size}, {sz / 1024:.1f} KiB')

    # 2. 8 张 88x88 软盘盘贴合图（704x88）
    disks = Image.new('RGBA', (88 * len(DISKS), 88), (0, 0, 0, 0))
    for idx, name in enumerate(DISKS):
        im = Image.open(ART / f'{name}.png').convert('RGBA')
        disks.paste(im, (idx * 88, 0))
    sz = save_webp(disks, ART / 'disks-atlas.webp')
    print(f'disks-atlas.webp: {disks.size}, {sz / 1024:.1f} KiB')

    # 3. 首页橘猫 + 空世界团猫合图（224x142，pad=2）
    for is_night in (False, True):
        suf = '-night' if is_night else ''
        canvas = Image.new('RGBA', (224, 76 + 2 + 64), (0, 0, 0, 0))
        canvas.paste(Image.open(ART / f'cat{suf}.png').convert('RGBA'), (0, 0))
        canvas.paste(Image.open(ART / 'home-cat.png').convert('RGBA'), (0, 78))
        sz = save_webp(canvas, ART / f'home-cats{suf}.webp')
        print(f'home-cats{suf}.webp: {canvas.size}, {sz / 1024:.1f} KiB')

    # 4. terminal + tiles
    for name in ('terminal', 'tiles'):
        im = Image.open(ART / f'{name}.png')
        sz = save_webp(im, ART / f'{name}.webp')
        print(f'{name}.webp: {im.size}, {sz / 1024:.1f} KiB')


if __name__ == '__main__':
    main()
