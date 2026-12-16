"""一键导出纯离线 Wallpaper Engine HTML 壁纸包（默认输出到 tools/desk/dist-we/，已在 .gitignore 忽略）。
用法：python tools/desk/export_we.py [输出目录]
"""
import shutil
import sys
from pathlib import Path

TOOLS_DIR = Path(__file__).resolve().parent
REPO_ROOT = TOOLS_DIR.parent.parent
DESK_SRC = REPO_ROOT / 'static' / 'desk'


def main():
    out = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else (TOOLS_DIR / 'dist-we')
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(DESK_SRC, out)
    shutil.copy2(TOOLS_DIR / 'project.json', out / 'project.json')
    preview = TOOLS_DIR / '.cache' / 'preview.png'
    if preview.exists():
        shutil.copy2(preview, out / 'preview.png')
    total = sum(p.stat().st_size for p in out.rglob('*') if p.is_file())
    print(f'Exported Wallpaper Engine package ({total / 1024:.1f} KiB) -> {out}')


if __name__ == '__main__':
    main()
