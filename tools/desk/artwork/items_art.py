"""生成独立可自由摆放的桌面/窗台/木墙精灵图（日夜双版）及 manifest.json。
包含：
- 从 640x360 原画精准裁剪的核心物件（保证默认坐标与原图 100% 像素一致）：
  garden(盆栽), coffee(JAVA咖啡), shell(小贝壳), lamp(红宝石台灯), lamp-tipped(倒地台灯),
  library(精装书堆), floppybox(复古软盘收纳盒)
- 新增 7 件仓库精选小物（含 Nintendo Switch）：
  switch / switch-on (NS 掌机待机与开机), duck (小黄鸭), speaker (复古音箱),
  ferris (Rust 螃蟹), cactus (小仙人掌), soda (冰汽水), note (木墙便利贴)
- 同步产出纯窗梁垂藤+风铃层 decor-top.png / decor-top-night.png（不含软盘盒）。
"""
import json
from math import hypot
from pathlib import Path
from PIL import Image, ImageDraw, ImageColor

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / '.cache'
ITEMS_DIR = ART / 'items'


def c_of(night, day_hex, night_hex):
    return '#' + (night_hex if night else day_hex)


def glow_on(img, x, y, rx, ry, color, strength):
    mask = Image.new('L', (2 * rx + 1, 2 * ry + 1))
    mask.putdata([
        round(255 * strength * max(0.0, 1.0 - hypot((a - rx) / rx, (b - ry) / ry)) ** 1.6)
        for b in range(2 * ry + 1)
        for a in range(2 * rx + 1)
    ])
    light = Image.new('RGBA', mask.size, color)
    light.putalpha(mask)
    img.alpha_composite(light, (x - rx, y - ry))


def crop_from_scene(src_name, bbox, anchor_scene_xy):
    """从 640x360 整图裁剪出精确小精灵，并返回精灵相对锚点元数据。"""
    x0, y0, x1, y1 = bbox
    ax, ay = anchor_scene_xy
    for suf in ('', '-night'):
        im = Image.open(ART / f'{src_name}{suf}.png').convert('RGBA')
        cropped = im.crop((x0, y0, x1, y1))
        cropped.save(ITEMS_DIR / f'{src_name}{suf}.png', optimize=True)
    return {
        'w': x1 - x0,
        'h': y1 - y0,
        'anchorX': ax - x0,
        'anchorY': ay - y0,
        'defaultX': ax,
        'defaultY': ay,
    }


def split_decor():
    """把原 decor.png 拆成顶部窗梁挂件 decor-top.png（640x360）和独立软盘收纳盒 items/floppybox.png。"""
    # 软盘收纳盒精确区域：x=110..208, y=240..286；锚点落在盒底中心 (154, 282)
    bbox = (110, 240, 208, 286)
    ax, ay = 154, 282
    for suf in ('', '-night'):
        im = Image.open(ART / f'decor{suf}.png').convert('RGBA')
        # 1) 软盘盒小精灵
        im.crop(bbox).save(ITEMS_DIR / f'floppybox{suf}.png', optimize=True)
        # 2) 纯顶部窗梁垂藤与玻璃风铃（擦除下半部分）
        top_only = im.copy()
        p = ImageDraw.Draw(top_only)
        p.rectangle((0, 140, 640, 360), fill=(0, 0, 0, 0))
        top_only.save(ART / f'decor-top{suf}.png', optimize=True)
    return {
        'w': bbox[2] - bbox[0],
        'h': bbox[3] - bbox[1],
        'anchorX': ax - bbox[0],
        'anchorY': ay - bbox[1],
        'defaultX': ax,
        'defaultY': ay,
    }


def make_switch(night, powered=False):
    """经典红蓝 Joy-Con Nintendo Switch（斜立桌面支架款，78x46）。"""
    w, h = 78, 46
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, 'a66847', '472839')
    jc_blue = c_of(night, '28a9e0', '2084b8')
    jc_blue_hi = c_of(night, '6fd3ff', '4cb2e8')
    jc_blue_dk = c_of(night, '1875a8', '155885')
    jc_red = c_of(night, 'f04f47', 'c93c3c')
    jc_red_hi = c_of(night, 'ff8a80', 'ed6b64')
    jc_red_dk = c_of(night, 'b83131', '8f242c')
    body = c_of(night, '333745', '1f2433')
    bezel = c_of(night, '1c202b', '131724')

    # 桌面阴影 + 背后小支架脚
    p.ellipse((6, 36, 72, 45), fill=shad)
    p.rectangle((31, 35, 47, 41), fill=ink)
    p.rectangle((33, 36, 45, 40), fill=body)

    # 机身整体外描边
    p.rounded_rectangle((4, 6, 74, 39), radius=8, fill=ink)
    # 左蓝 Joy-Con
    p.rounded_rectangle((6, 8, 21, 37), radius=6, fill=jc_blue)
    p.rectangle((16, 8, 20, 37), fill=jc_blue)
    p.rectangle((7, 9, 10, 34), fill=jc_blue_hi)
    p.rectangle((18, 9, 20, 36), fill=jc_blue_dk)
    # 左摇杆 + 方向四键
    p.ellipse((9, 13, 16, 20), fill=ink)
    p.ellipse((10, 14, 15, 19), fill='#4a5060')
    for dx, dy in ((12, 23), (12, 29), (9, 26), (15, 26)):
        p.rectangle((dx, dy, dx + 1, dy + 1), fill=ink)
    p.rectangle((15, 10, 17, 11), fill=ink)  # minus

    # 右红 Joy-Con
    p.rounded_rectangle((57, 8, 72, 37), radius=6, fill=jc_red)
    p.rectangle((58, 8, 62, 37), fill=jc_red)
    p.rectangle((58, 9, 60, 36), fill=jc_red_dk)
    p.rectangle((68, 9, 71, 34), fill=jc_red_hi)
    # 右 ABXY 四键 + 右摇杆
    for dx, dy in ((64, 13), (64, 19), (61, 16), (67, 16)):
        p.rectangle((dx, dy, dx + 1, dy + 1), fill=ink)
    p.ellipse((61, 24, 68, 31), fill=ink)
    p.ellipse((62, 25, 67, 30), fill='#4a5060')
    p.rectangle((60, 10, 62, 12), fill=ink)  # plus

    # 中间主机黑框与屏幕
    p.rectangle((20, 7, 58, 38), fill=ink)
    p.rectangle((21, 8, 57, 37), fill=bezel)
    if powered:
        # 开机状态：经典像素草原小游戏画面（蓝天+绿坡+小砖块+小红帽小人）
        p.rectangle((23, 10, 55, 35), fill='#4fa8e8')
        p.rectangle((23, 28, 55, 35), fill='#4ca64c')
        p.rectangle((23, 28, 55, 29), fill='#84d966')
        # 像素小白云与问号砖块
        p.rectangle((26, 13, 33, 15), fill='#ffffff')
        p.rectangle((45, 14, 51, 16), fill='#ffffff')
        p.rectangle((36, 18, 41, 22), fill='#f7b538')
        p.rectangle((38, 19, 39, 20), fill='#fff5cc')
        # 小像素角色跳跃
        p.rectangle((30, 23, 33, 27), fill='#e83b3b')
        p.rectangle((30, 22, 33, 23), fill='#ffca7a')
        p.rectangle((47, 25, 51, 27), fill='#2c8f4c')  # 小水管
        if night:
            glow_on(img, 39, 22, 28, 20, '#62c4ff', 0.24)
    else:
        # 待机黑屏 + 两道斜向玻璃高光
        p.rectangle((23, 10, 55, 35), fill='#17212e')
        p.polygon([(25, 11), (31, 11), (24, 21), (24, 16)], fill='#2a394c')
        p.polygon([(34, 11), (37, 11), (24, 28), (24, 25)], fill='#233142')
        # 左上极小绿色待机灯点
        p.rectangle((24, 33, 25, 34), fill='#68d6bc')
    return img


def make_duck(night):
    """经典程序员小黄鸭调试器（34x34）。"""
    w, h = 34, 34
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, 'a66847', '472839')
    y_main = c_of(night, 'ffd447', 'd9a938')
    y_hi = c_of(night, 'fff099', 'f5cf6e')
    y_dk = c_of(night, 'e09d24', 'ad7624')
    beak = c_of(night, 'f06429', 'cc4b28')

    p.ellipse((5, 26, 29, 33), fill=shad)
    # 身体与翘尾巴
    p.ellipse((5, 15, 27, 30), fill=ink)
    p.polygon([(23, 18), (30, 14), (28, 23)], fill=ink)
    p.ellipse((7, 17, 25, 28), fill=y_main)
    p.polygon([(23, 19), (28, 16), (26, 22)], fill=y_main)
    p.arc((9, 19, 23, 27), 10, 170, fill=y_dk, width=2)
    # 小翅膀
    p.ellipse((12, 19, 23, 26), fill=y_dk)
    p.ellipse((13, 19, 21, 24), fill=y_hi)
    # 圆头
    p.ellipse((6, 5, 21, 19), fill=ink)
    p.ellipse((8, 7, 19, 17), fill=y_main)
    p.ellipse((9, 8, 15, 12), fill=y_hi)
    # 扁扁橙色小鸭嘴（朝左）
    p.rounded_rectangle((2, 11, 9, 16), radius=2, fill=ink)
    p.rectangle((3, 12, 8, 14), fill=beak)
    # 豆豆眼 + 高光
    p.rectangle((10, 10, 12, 12), fill=ink)
    p.point((10, 10), fill='#ffffff')
    return img


def make_speaker(night):
    """复古胡桃木桌面像素小音箱（42x52，支持音频律动光环）。"""
    w, h = 42, 52
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, 'a66847', '472839')
    wood = c_of(night, '8c5038', '4a2c38')
    wood_hi = c_of(night, 'bd754a', '6e3d42')
    face = c_of(night, '3d333c', '211e2e')
    cone = c_of(night, '5b525c', '363245')
    rim = c_of(night, 'd9a86c', '9c734e')

    p.ellipse((3, 44, 39, 51), fill=shad)
    p.rounded_rectangle((5, 4, 37, 48), radius=4, fill=ink)
    p.rounded_rectangle((7, 6, 35, 46), radius=3, fill=wood)
    p.rectangle((7, 6, 35, 9), fill=wood_hi)
    p.rectangle((9, 9, 33, 44), fill=face)
    # 上高音喇叭
    p.ellipse((15, 11, 27, 23), fill=ink)
    p.ellipse((16, 12, 26, 22), fill=rim)
    p.ellipse((18, 14, 24, 20), fill=cone)
    p.ellipse((20, 16, 22, 18), fill='#e8d5b5')
    # 下低音大喇叭
    p.ellipse((11, 25, 31, 43), fill=ink)
    p.ellipse((12, 26, 30, 42), fill=rim)
    p.ellipse((14, 28, 28, 40), fill=cone)
    p.ellipse((18, 31, 24, 37), fill=ink)
    p.ellipse((19, 32, 22, 35), fill='#7e7885')
    # 右上极小暖绿电源灯
    p.rectangle((29, 11, 31, 13), fill='#93f3c4')
    if night:
        glow_on(img, 30, 12, 7, 7, '#68d6bc', 0.45)
    return img


def make_ferris(night):
    """Rust 萌系小螃蟹手办（38x30）。"""
    w, h = 38, 30
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, 'a66847', '472839')
    red = c_of(night, 'e85932', 'c4422f')
    hi = c_of(night, 'ff8c5a', 'e66b4c')
    dk = c_of(night, 'b03324', '872326')

    p.ellipse((5, 23, 33, 29), fill=shad)
    # 左右小脚
    for lx in (9, 13, 25, 29):
        p.line([(lx, 21), (lx + (-2 if lx < 19 else 2), 26)], fill=ink, width=3)
        p.line([(lx, 21), (lx + (-2 if lx < 19 else 2), 25)], fill=dk, width=1)
    # 高举的一对小钳子
    for cx, d in ((6, -1), (32, 1)):
        p.ellipse((cx - 4, 6, cx + 4, 15), fill=ink)
        p.ellipse((cx - 3, 7, cx + 3, 14), fill=red)
        p.rectangle((cx - 1, 6, cx + 1, 9), fill=(0, 0, 0, 0))
        p.line([(cx, 14), (cx - d * 4, 17)], fill=ink, width=3)
    # 锯齿小背壳
    p.ellipse((7, 10, 31, 25), fill=ink)
    for tx in (11, 16, 21, 26):
        p.polygon([(tx - 2, 12), (tx, 8), (tx + 2, 12)], fill=ink)
    p.ellipse((9, 12, 29, 23), fill=red)
    p.ellipse((11, 13, 24, 18), fill=hi)
    # 两只萌大眼与小笑嘴
    for ex in (14, 22):
        p.rectangle((ex, 15, ex + 2, 18), fill=ink)
        p.point((ex, 15), fill='#ffffff')
    p.line([(17, 20), (21, 20)], fill=ink, width=1)
    return img


def make_cactus(night):
    """小圆盆仙人掌（32x40，头顶小红花）。"""
    w, h = 32, 40
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, 'a66847', '472839')
    g_main = c_of(night, '4a8f54', '2c5e54')
    g_hi = c_of(night, '88c45e', '4f8c6a')
    g_dk = c_of(night, '295944', '1b3b42')
    pot = c_of(night, 'c96644', '8f4342')
    pot_hi = c_of(night, 'f09a64', 'bd6651')

    p.ellipse((5, 33, 27, 39), fill=shad)
    # 仙人掌主茎 + 左右小分叉
    p.rounded_rectangle((11, 7, 21, 27), radius=5, fill=ink)
    p.rounded_rectangle((5, 13, 12, 22), radius=3, fill=ink)
    p.rounded_rectangle((20, 15, 27, 23), radius=3, fill=ink)
    p.rounded_rectangle((13, 9, 19, 26), radius=3, fill=g_main)
    p.rectangle((14, 10, 15, 25), fill=g_hi)
    p.rectangle((18, 10, 19, 25), fill=g_dk)
    p.rounded_rectangle((7, 15, 12, 20), radius=2, fill=g_main)
    p.rounded_rectangle((20, 17, 25, 21), radius=2, fill=g_main)
    # 顶上迷你粉红小花
    p.rectangle((14, 4, 18, 8), fill=ink)
    p.rectangle((15, 5, 17, 7), fill='#ff6f8c')
    p.point((16, 6), fill='#fff0a8')
    # 陶土小盆
    p.polygon([(7, 24), (25, 24), (22, 36), (10, 36)], fill=ink)
    p.polygon([(9, 25), (23, 25), (21, 35), (11, 35)], fill=pot)
    p.polygon([(10, 26), (16, 26), (15, 35), (11, 35)], fill=pot_hi)
    p.rounded_rectangle((6, 22, 26, 27), radius=2, fill=ink)
    p.rectangle((8, 23, 24, 25), fill=pot_hi)
    return img


def make_soda(night):
    """清爽薄荷青冰汽水罐（24x34）。"""
    w, h = 24, 34
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, 'a66847', '472839')
    can = c_of(night, '3bb2a0', '287e7e')
    hi = c_of(night, '8ff0d8', '5ec4b8')
    dk = c_of(night, '217370', '184f59')
    silver = c_of(night, 'e2e8ed', 'a6b6c2')

    p.ellipse((3, 27, 21, 33), fill=shad)
    p.rounded_rectangle((5, 6, 19, 30), radius=3, fill=ink)
    p.rectangle((7, 9, 17, 28), fill=can)
    p.rectangle((8, 9, 10, 28), fill=hi)
    p.rectangle((15, 9, 17, 28), fill=dk)
    # 白色波浪腰带
    p.rectangle((7, 16, 17, 20), fill='#fff7e0')
    p.rectangle((9, 17, 15, 18), fill='#e85c4a')
    # 金属顶盖与小拉环
    p.ellipse((6, 5, 18, 10), fill=ink)
    p.ellipse((7, 6, 17, 9), fill=silver)
    p.rectangle((10, 4, 13, 6), fill=silver)
    return img


def make_note(night):
    """右侧木墙像素便利贴（44x44，贴纸胶带+淡淡字行）。"""
    w, h = 44, 44
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    shad = c_of(night, '57322d', '181426')
    paper = c_of(night, 'fff2b2', 'd9c48c')
    curl = c_of(night, 'e6cc7a', 'b39b66')
    tape = c_of(night, 'e06c53', 'b8524b')
    txt = c_of(night, '6b5642', '4d403c')

    p.rectangle((7, 10, 40, 42), fill=shad)
    p.rectangle((5, 8, 39, 40), fill=ink)
    p.rectangle((7, 10, 37, 38), fill=paper)
    # 右下微卷角
    p.polygon([(31, 38), (37, 38), (37, 32)], fill=curl)
    # 顶部胶带（正文留白，让用户自定义便签文字清晰呈现）
    p.rectangle((15, 4, 29, 11), fill=ink)
    p.rectangle((16, 5, 28, 10), fill=tape)
    return img


def make_vine_left(night):
    """可自由挂在窗顶横梁的绿萝藤簇 A（44x62，顶部锚点挂在横梁 y=10）。"""
    w, h = 44, 62
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    vd = c_of(night, '1d4b43', '172e3f')
    vm = c_of(night, '427d51', '275052')
    vl = c_of(night, '8cb952', '487b64')
    for pts in [[(12, 0), (11, 14), (15, 28), (12, 42), (16, 54)],
                [(30, 0), (33, 12), (30, 25), (34, 36)]]:
        p.line(pts, fill=vd, width=1)
    leaves = [
        (11, 10, -1), (15, 20, 1), (12, 32, -1), (14, 44, 1), (16, 54, -1),
        (32, 9, 1), (30, 20, -1), (33, 31, 1),
    ]
    for lx, ly, d in leaves:
        p.polygon([(lx, ly), (lx + 6 * d, ly - 2), (lx + 8 * d, ly + 1), (lx + 3 * d, ly + 4)], fill=vd)
        p.polygon([(lx + d, ly), (lx + 5 * d, ly - 1), (lx + 7 * d, ly + 1), (lx + 3 * d, ly + 3)], fill=vm)
        p.rectangle((min(lx + 3 * d, lx + 4 * d), ly - 1, max(lx + 3 * d, lx + 4 * d), ly), fill=vl)
    return img


def make_vine_flower(night):
    """带两朵小白花的错落吊兰垂藤 B（46x56，顶部锚点挂在窗顶横梁）。"""
    w, h = 46, 56
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    vd = c_of(night, '1d4b43', '172e3f')
    vm = c_of(night, '4a8f54', '2c5e54')
    vl = c_of(night, '96cc64', '58946e')
    petal = c_of(night, 'fff8e6', 'dce8f5')
    core = c_of(night, 'ffd25a', 'e6b55a')
    for pts in [[(14, 0), (12, 14), (16, 28), (13, 44)],
                [(31, 0), (34, 15), (30, 30), (33, 40)]]:
        p.line(pts, fill=vd, width=1)
    for lx, ly, d in [(12, 10, -1), (16, 21, 1), (13, 34, -1), (33, 12, 1), (30, 24, -1), (33, 35, 1)]:
        p.polygon([(lx, ly), (lx + 6 * d, ly - 2), (lx + 8 * d, ly + 1), (lx + 3 * d, ly + 4)], fill=vd)
        p.polygon([(lx + d, ly), (lx + 5 * d, ly - 1), (lx + 7 * d, ly + 1), (lx + 3 * d, ly + 3)], fill=vm)
        p.rectangle((min(lx + 3 * d, lx + 4 * d), ly - 1, max(lx + 3 * d, lx + 4 * d), ly), fill=vl)
    # 两朵迷你白色像素小花
    for fx, fy in ((14, 44), (32, 20)):
        p.rectangle((fx - 2, fy - 1, fx + 2, fy + 1), fill=petal)
        p.rectangle((fx - 1, fy - 2, fx + 1, fy + 2), fill=petal)
        p.point((fx, fy), fill=core)
    return img


def make_chime(night):
    """清透日式像素玻璃风铃（22x52，顶部锚点挂在窗顶横梁）。"""
    w, h = 22, 52
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    wx = 11
    p.line([(wx, 0), (wx, 10)], fill=c_of(night, '7e523a', '473446'), width=1)
    p.ellipse((wx - 7, 9, wx + 7, 22), fill=ink)
    p.ellipse((wx - 6, 10, wx + 6, 21), fill=c_of(night, 'bfe7ea', '698eb2'))
    p.ellipse((wx - 5, 11, wx + 3, 18), fill=c_of(night, 'e8fbff', '9bc4e6'))
    p.rectangle((wx - 4, 12, wx - 2, 13), fill='#ffffff')
    p.rectangle((wx - 6, 19, wx + 6, 21), fill=c_of(night, '7bb8c2', '486485'))
    p.line([(wx, 21), (wx, 31)], fill=c_of(night, 'c48a5b', '7a5958'), width=1)
    p.rectangle((wx - 1, 23, wx + 1, 25), fill=c_of(night, 'df5026', 'd9664c'))
    p.rectangle((wx - 2, 31, wx + 2, 47), fill=ink)
    p.rectangle((wx - 1, 32, wx + 1, 46), fill=c_of(night, 'fff4d6', 'e6cfb2'))
    p.rectangle((wx - 1, 32, wx + 1, 34), fill=c_of(night, 'df6a42', 'c95a4b'))
    p.rectangle((wx, 38, wx, 43), fill=c_of(night, '889da3', '6d7f91'))
    return img


def make_plaque_thumb(night):
    """木墙拟物小挂牌缩略图（48x34），供物品箱展示。"""
    w, h = 48, 34
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    wood = c_of(night, '9c5838', '4f2d38')
    hi = c_of(night, 'd68c54', '7a4444')
    face = c_of(night, '4a2c2c', '1f192e')
    pin = c_of(night, 'f0c97a', 'dba55c')
    p.rounded_rectangle((3, 5, 45, 31), radius=4, fill=ink)
    p.rounded_rectangle((5, 7, 43, 29), radius=3, fill=wood)
    p.rectangle((6, 8, 42, 10), fill=hi)
    p.rectangle((8, 11, 40, 26), fill=face)
    p.rectangle((22, 2, 26, 6), fill=ink)
    p.rectangle((23, 3, 25, 5), fill=pin)
    for y in (14, 19, 23):
        p.rectangle((12, y, 36, y + 1), fill='#93f3c4' if y == 14 else '#ffe6c4')
    return img


def make_clock_thumb(night):
    """木墙像素挂钟缩略图（48x32），供物品箱展示。"""
    w, h = 48, 32
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    frame = c_of(night, '7a4435', '3b2434')
    face = c_of(night, '2f1d24', '141428')
    p.rounded_rectangle((4, 5, 44, 27), radius=4, fill=ink)
    p.rounded_rectangle((6, 7, 42, 25), radius=3, fill=frame)
    p.rectangle((8, 9, 40, 23), fill=face)
    for x in (11, 16, 28, 33):
        p.rectangle((x, 12, x + 3, 20), fill='#ffe6c4')
    p.rectangle((23, 14, 24, 15), fill='#93f3c4')
    p.rectangle((23, 18, 24, 19), fill='#93f3c4')
    return img


def make_blackcat(night):
    """void* 黑猫（PID 11）：圆滚滚揣手黑煤球猫 + 亮金色大眼睛（40x34）。"""
    w, h = 40, 34
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '141422', '0b0d1a')
    fur = c_of(night, '252638', '1b1e30')
    fur_hi = c_of(night, '3d405c', '313754')
    ear_in = c_of(night, '6f4b5e', '513548')
    eye = c_of(night, 'ffd857', 'ffe775')
    eye_hi = '#fffbe0'
    shad = c_of(night, '9c6042', '3b2135')

    p.ellipse((5, 27, 35, 33), fill=shad)
    # 翘起的小卷尾巴
    p.line([(30, 26), (36, 22), (37, 15), (34, 12)], fill=ink, width=5)
    p.line([(30, 26), (35, 22), (36, 15), (34, 13)], fill=fur, width=3)
    p.point((35, 14), fill=fur_hi)
    # 圆润揣手身体
    p.rounded_rectangle((7, 14, 31, 30), radius=8, fill=ink)
    p.rounded_rectangle((9, 16, 29, 28), radius=6, fill=fur)
    p.arc((10, 16, 28, 26), start=200, end=330, fill=fur_hi, width=1)
    # 头部 + 尖耳
    p.polygon([(11, 13), (12, 5), (17, 10)], fill=ink)
    p.polygon([(27, 13), (26, 5), (21, 10)], fill=ink)
    p.polygon([(12, 12), (13, 7), (16, 10)], fill=ear_in)
    p.polygon([(26, 12), (25, 7), (22, 10)], fill=ear_in)
    p.rounded_rectangle((10, 9, 28, 22), radius=6, fill=ink)
    p.rounded_rectangle((11, 10, 27, 21), radius=5, fill=fur)
    p.rectangle((14, 10, 24, 11), fill=fur_hi)
    # 两只炯炯有神的亮金色圆大眼（宫崎骏黑猫神韵）+ 小高光
    for ex in (13, 22):
        p.rectangle((ex, 13, ex + 3, 16), fill=eye)
        p.rectangle((ex + 1, 14, ex + 2, 15), fill=ink)
        p.point((ex, 13), fill=eye_hi)
    # 小粉鼻与揣手前爪
    p.rectangle((18, 17, 19, 17), fill='#d97f8c')
    p.rounded_rectangle((13, 25, 18, 29), radius=2, fill=fur_hi)
    p.rounded_rectangle((20, 25, 25, 29), radius=2, fill=fur_hi)
    return img


def make_calico(night):
    """打盹三花猫（PID 10）：暖白/橘/焦糖斑块团成一坨打呼噜（44x30）。"""
    w, h = 44, 30
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    cream = c_of(night, 'fff3dc', 'dbc5a3')
    cream_sh = c_of(night, 'e2c9a6', 'b59978')
    ginger = c_of(night, 'e6833c', 'bf6032')
    cocoa = c_of(night, '4a3136', '2e1e2b')
    pink = c_of(night, 'f09aa4', 'c47082')
    shad = c_of(night, '9c6042', '3b2135')

    p.ellipse((4, 23, 40, 29), fill=shad)
    # 团起来的圆身体
    p.rounded_rectangle((6, 11, 38, 26), radius=8, fill=ink)
    p.rounded_rectangle((8, 13, 36, 24), radius=6, fill=cream)
    p.rectangle((10, 21, 34, 24), fill=cream_sh)
    # 三花斑块（橘斑 + 焦糖深棕斑）
    p.rounded_rectangle((18, 13, 29, 20), radius=3, fill=ginger)
    p.rounded_rectangle((26, 15, 35, 23), radius=3, fill=cocoa)
    # 卷在身前的暖橘小尾巴
    p.rounded_rectangle((25, 22, 37, 26), radius=2, fill=ink)
    p.rounded_rectangle((26, 23, 35, 25), radius=1, fill=ginger)
    p.rectangle((33, 23, 35, 25), fill=cream)
    # 歪着睡的小脑袋 + 一橘一棕小耳朵
    p.polygon([(8, 13), (9, 6), (14, 10)], fill=ink)
    p.polygon([(21, 12), (21, 6), (16, 10)], fill=ink)
    p.polygon([(9, 12), (10, 8), (13, 10)], fill=ginger)
    p.polygon([(20, 11), (20, 8), (17, 10)], fill=cocoa)
    p.rounded_rectangle((7, 10, 23, 22), radius=5, fill=ink)
    p.rounded_rectangle((8, 11, 22, 21), radius=4, fill=cream)
    p.rectangle((8, 11, 13, 14), fill=ginger)
    p.rectangle((17, 11, 22, 14), fill=cocoa)
    # 满足眯眼 + 小粉鼻 + 腮红
    p.rectangle((10, 16, 13, 16), fill=ink)
    p.rectangle((17, 16, 20, 16), fill=ink)
    p.point((15, 17), fill=pink)
    p.point((9, 18), fill=pink)
    p.point((21, 18), fill=pink)
    return img


def make_machine_thumb(night):
    """物品箱用的复古 CRT 电脑微缩图标（46x34）。"""
    w, h = 46, 34
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    case1 = c_of(night, 'f5d49b', 'd99655')
    case2 = c_of(night, 'dba16e', '9f5e42')
    # 底座主机
    p.rounded_rectangle((3, 22, 43, 32), radius=2, fill=ink)
    p.rectangle((5, 24, 41, 30), fill=case1)
    p.rectangle((24, 26, 35, 28), fill=ink)
    p.rectangle((37, 25, 40, 29), fill='#df5026')
    # CRT 显示器
    p.rounded_rectangle((9, 2, 37, 22), radius=4, fill=ink)
    p.rounded_rectangle((11, 4, 35, 20), radius=3, fill=case1)
    p.rounded_rectangle((13, 6, 33, 17), radius=2, fill='#0f3d3c')
    p.rectangle((16, 9, 24, 10), fill='#93f3c4')
    p.rectangle((16, 12, 21, 13), fill='#93f3c4')
    p.rectangle((11, 18, 35, 20), fill=case2)
    return img


def make_cat_thumb(night):
    """物品箱用的主橘猫（PID 9）微缩图标（40x32）。"""
    w, h = 40, 32
    img = Image.new('RGBA', (w, h))
    p = ImageDraw.Draw(img)
    ink = c_of(night, '282337', '11162d')
    org = c_of(night, 'e88238', 'c96632')
    org_dk = c_of(night, 'b34d25', '8e3a24')
    cream = c_of(night, 'ffe4b5', 'e0b88a')
    p.polygon([(10, 12), (11, 4), (16, 9)], fill=ink)
    p.polygon([(30, 12), (29, 4), (24, 9)], fill=ink)
    p.polygon([(11, 11), (12, 6), (15, 9)], fill=org)
    p.polygon([(29, 11), (28, 6), (25, 9)], fill=org)
    p.rounded_rectangle((8, 9, 32, 26), radius=7, fill=ink)
    p.rounded_rectangle((10, 11, 30, 24), radius=5, fill=org)
    p.rectangle((18, 11, 22, 14), fill=org_dk)
    p.rounded_rectangle((14, 18, 26, 24), radius=3, fill=cream)
    p.rectangle((14, 16, 16, 17), fill=ink)
    p.rectangle((24, 16, 26, 17), fill=ink)
    p.point((20, 19), fill='#e57f84')
    return img


def main():
    ITEMS_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}

    # 1. 从 640x360 精准裁剪的核心物件（默认位置与原图完全重合）
    manifest['garden'] = crop_from_scene('garden', (206, 170, 276, 236), (239, 232))
    manifest['coffee'] = crop_from_scene('coffee', (258, 236, 318, 286), (291, 280))
    manifest['shell'] = crop_from_scene('shell', (302, 288, 332, 310), (316, 306))
    manifest['library'] = crop_from_scene('library', (530, 260, 628, 310), (584, 304))
    manifest['library-peeled'] = crop_from_scene('library-peeled', (530, 260, 628, 310), (584, 304))
    manifest['library-straight'] = crop_from_scene('library-straight', (530, 260, 628, 310), (584, 304))
    # 裁紧台灯精灵框（68x124），彻底避免巨大透明光晕框挡住木墙便签与周围物件点击！
    manifest['lamp'] = crop_from_scene('lamp', (544, 146, 612, 270), (578, 262))
    manifest['lamp-off'] = crop_from_scene('lamp-off', (544, 146, 612, 270), (578, 262))
    manifest['lamp-tipped'] = crop_from_scene('lamp-tipped', (470, 206, 602, 282), (578, 262))
    manifest['floppybox'] = split_decor()

    # 2. 新增 7 件仓库精选小物（含 Nintendo Switch 待机/开机两态）
    extras = [
        ('switch', lambda n: make_switch(n, False), 39, 41, 210, 292),
        ('switch-on', lambda n: make_switch(n, True), 39, 41, 210, 292),
        ('duck', make_duck, 17, 30, 82, 286),
        ('speaker', make_speaker, 21, 48, 56, 274),
        ('ferris', make_ferris, 19, 27, 132, 232),
        ('cactus', make_cactus, 16, 36, 86, 232),
        ('soda', make_soda, 12, 30, 108, 298),
        ('note', make_note, 22, 40, 538, 148),
        ('vine-l', make_vine_left, 22, 0, 46, 10),
        ('vine-r', make_vine_flower, 23, 0, 140, 10),
        ('chime', make_chime, 11, 0, 98, 10),
        ('plaque-icon', make_plaque_thumb, 24, 17, 578, 106),
        ('clock-icon', make_clock_thumb, 24, 16, 578, 56),
        ('blackcat', make_blackcat, 20, 30, 176, 232),
        ('calico', make_calico, 22, 26, 250, 294),
        ('machine-icon', make_machine_thumb, 23, 30, 400, 260),
        ('cat-icon', make_cat_thumb, 20, 28, 400, 140),
    ]
    for name, fn, ax, ay, dx, dy in extras:
        for night in (False, True):
            suf = '-night' if night else ''
            im = fn(night)
            im.save(ITEMS_DIR / f'{name}{suf}.png', optimize=True)
        manifest[name] = {
            'w': im.width, 'h': im.height,
            'anchorX': ax, 'anchorY': ay,
            'defaultX': dx, 'defaultY': dy,
        }

    (ITEMS_DIR / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    print(f'Generated {len(manifest)} item sprite pairs + decor-top into {ITEMS_DIR}')


if __name__ == '__main__':
    main()
