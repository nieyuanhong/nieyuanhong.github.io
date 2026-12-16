"""绘制 mount ~/world 16:9 (640x360) Wallpaper Engine 分层像素壁纸素材。"""
from math import hypot, sin
from pathlib import Path
from random import Random
import shutil
from PIL import Image, ImageDraw, ImageColor

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / '.cache'
BASE_SPRITES = ROOT / 'base_sprites'

W, H = 640, 360
OX, OY = -168, 88


def c(day, dusk):
    return '#' + (dusk if night else day)


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(
        round(i + (j - i) * t)
        for i, j in zip(ImageColor.getrgb(a), ImageColor.getrgb(b))
    )


def box(x, y, w, h, col):
    if min(w, h) > 0:
        pen.rectangle((x, y, x + w - 1, y + h - 1), fill=col)


def line(p, col, w=1):
    pen.line(p, fill=col, width=w)


def poly(p, col):
    pen.polygon(p, fill=col)


def oval(x, y, w, h, col):
    pen.ellipse((x, y, x + w - 1, y + h - 1), fill=col)


def roundbox(x, y, w, h, r, col):
    pen.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=r, fill=col)


def glow(x, y, rx, ry, color, strength):
    mask = Image.new('L', (2 * rx + 1, 2 * ry + 1))
    mask.putdata([
        round(255 * strength * max(0.0, 1.0 - hypot((a - rx) / rx, (b - ry) / ry)) ** 1.6)
        for b in range(2 * ry + 1)
        for a in range(2 * rx + 1)
    ])
    light = Image.new('RGBA', mask.size, color)
    light.putalpha(mask)
    canvas.alpha_composite(light, (x - rx, y - ry))


def pine(x, y, h, col, glint):
    box(x, y - h, 1, h, col)
    if h < 8:
        box(x - 1, y - h // 2, 3, h // 2, col)
        return
    for k in range(4):
        level = y - h + round(h * (0.32 + 0.19 * k))
        half = max(1, round(h * (0.07 + 0.03 * k)))
        tip = level - round(h * 0.28)
        poly([(x, tip), (x + half, level), (x, level - 1), (x - half, level)], col)
        line([(x - 1, tip + 3), (x - half, level)], glint)
        box(x - half + 1, level, half, 2, col)


# 局部坐标辅助：把原 studio.py 的对象坐标映射到 640x360
def sx(x):
    return x + OX


def sy(y):
    return y + OY


def project(x, y, back=0, up=0):
    vx, vy = sx(585), sy(72)
    scale = 400 / (400 + back)
    return (round(vx + (x - vx) * scale), round(vy + (y - vy - up) * scale))


def top(left, right, y, near, far, height, color):
    poly([
        project(left, y, near, height),
        project(right, y, near, height),
        project(right, y, far, height),
        project(left, y, far, height),
    ], color)


def side(x, y, near, far, low, high, color):
    poly([
        project(x, y, near, low),
        project(x, y, far, low),
        project(x, y, far, high),
        project(x, y, near, high),
    ], color)


def view():
    horizon = sy(118)  # 206
    water_end = sy(150)  # 238
    # 1. 开阔晴空 / 星空渐变（比原横幅多出顶部 88px 天空，给左侧图标留足呼吸空间）
    for y in range(horizon):
        t = (y / horizon) ** 1.15
        top_c = c('5daed0', '0c1830')
        mid_c = c('8ad0e0', '22365c')
        bot_c = c('ffedb0', 'b57586')
        col = mix(top_c, mid_c, t / 0.55) if t < 0.55 else mix(mid_c, bot_c, (t - 0.55) / 0.45)
        box(0, y, W, 1, col)

    if night:
        for _ in range(240):
            x, y = rand(4, W - 5), rand(6, 152)
            box(x, y, 1, 1, choose(['#c1e5ff', '#9293c3', '#8695b2', '#e7ecff']))
        stars = [
            (64, 34), (118, 62), (168, 28), (220, 48), (242, 92),
            (309, 44), (324, 96), (385, 58), (432, 34), (479, 86), (542, 42),
        ]
        for x, y in stars:
            box(x - 2, y, 5, 1, '#8da4d5')
            box(x, y - 2, 1, 5, '#8da4d5')
            box(x, y, 1, 1, '#ffefc6')

    sun_x, sun_y = sx(449), 92  # x=281, y=92 (中左窗正中偏上)
    if not night:
        glow(sun_x, sun_y, 95, 88, '#fff6c8', 0.68)

    # 2. 像素云层（横跨全屏，左侧疏朗、右侧与山峰呼应）
    clouds = [
        (36, 54, 74, 11), (138, 86, 86, 10), (154, 40, 72, 11),
        (296, 116, 93, 10), (318, 72, 79, 12), (402, 98, 67, 11),
        (456, 62, 74, 13), (214, 122, 38, 5), (540, 88, 66, 11),
    ]
    for x, y, w, h in clouds:
        cloud = c('fff8e4', '5d5685')
        for i in range(2, w - 4, 4):
            r = round(h * (sin(3.14 * i / w) + 0.08) * rand(5, 10) / 10)
            oval(x + i - r, y - r * 2, r * 2 + 3, r * 2, cloud)
        box(x - 3, y - 4, w + 7, 4, cloud)
        box(x + 8, y, w - 10, 2, c('ffe5cc', '756188'))
        for _ in range(5):
            box(x + rand(-10, w), y + rand(1, 7), rand(5, 19), 1, cloud)

    if not night:
        oval(sun_x - 18, sun_y - 18, 36, 36, '#fffbd4')
        for x, y, w in [(sun_x - 43, sun_y + 7, 39), (sun_x - 30, sun_y + 10, 13), (sun_x + 9, sun_y + 1, 24), (sun_x + 7, sun_y + 4, 37)]:
            box(x, y, w, 1, '#fff6d0')

    # 3. 全宽雪山山脊（从 x=0 连续到 x=640）
    def ridge(pts, shade, snow=False):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for x in range(x0, x1):
                y = round(y0 + (y1 - y0) * (x - x0) / (x1 - x0) + sin(x * 0.42) * 1.5 + sin(x * 0.82) * 0.66 + rand(-1, 1))
                box(x, y, 1, sy(131) - y, shade)
                if snow:
                    lit = (y1 > y0) == (x < sun_x)
                    q = round((sy(96) - y) * 0.44 + 3 * sin(x * 0.28) + rand(-2, 2))
                    if q > 0:
                        box(x, y, 1, q, c('fff6e0', 'cfb6d8') if lit else c('b4d8df', '7c80ac'))
                    if q > 3:
                        line((x, y + q, x + (4 if lit else -4), y + q + 6), c('afd0d0', '73759a') if lit else shade)

    far_pts = [
        (0, 152), (38, 136), (62, 148), (94, 126), (132, 160), (168, 142),
        (192, 150), (207, 163), (233, 136), (266, 169), (277, 159), (294, 167),
        (326, 131), (339, 142), (351, 130), (385, 175), (429, 145), (489, 169),
        (516, 138), (536, 150), (556, 136), (575, 156), (593, 146), (612, 160), (640, 150),
    ]
    mid_pts = [
        (0, 168), (44, 156), (86, 174), (128, 150), (176, 172), (212, 152),
        (259, 179), (277, 170), (289, 180), (327, 159), (346, 169), (388, 141),
        (424, 186), (496, 159), (517, 171), (542, 167), (571, 183), (599, 161), (640, 175),
    ]
    near_pts = [
        (0, 182), (56, 174), (112, 188), (164, 178), (211, 174), (264, 189),
        (293, 196), (312, 189), (357, 175), (370, 178), (422, 160), (459, 161),
        (512, 186), (541, 177), (577, 187), (604, 178), (640, 187),
    ]
    ridge(far_pts, c('75aabb', '536294'), True)
    ridge(mid_pts, c('5296a0', '394876'))
    ridge(near_pts, c('397d88', '2d3c64'))

    # 4. 远岸松林带（全宽）
    for x in range(0, W):
        v = int(sy(115) - abs(sun_x - x) * 0.08 + sin(x * 0.11) * 2)
        v = min(sy(116), max(sy(84), v))
        box(x, v, 1, sy(128) - v, c('285f6b', '1a2d52'))
        if rand(1, 3) == 1:
            pine(x, v + 1, rand(2, 7), c('285f6b', '1a2d52'), c('3f8384', '2c3f61'))

    # 5. 湖面（一直延伸到全屏底部，拆掉房间后露出完整雪山湖泊）
    for y in range(horizon, H):
        if y < water_end:
            col = mix(c('f9df99', 'a984a0'), c('57a7a2', '394976'), (y - horizon) / (water_end - horizon))
        else:
            col = mix(c('57a7a2', '394976'), c('336f79', '213054'), (y - water_end) / (H - water_end))
        box(0, y, W, 1, col)

    water = Random(929)
    for _ in range(1300):
        x = water.randint(0, W - 1)
        y = water.randint(horizon, H - 1)
        if abs(x - sun_x) < water.randint(6, 26) and y < water_end + 36:
            col = c('fff7bc', 'ffe3ad')
        else:
            col = water.choice([c('4b979e', '47537c'), c('ffedbd', 'a787a4'), c('add1b7', '616a93')])
        box(x, y, water.randint(2, 16), 1, col)

    # 6. 近岸林地与前景松树（避开正中湖面光路）
    for x in range(0, W):
        if not (sun_x - 36 < x < sun_x + 36):
            dist = abs(x - sun_x)
            h = min(22, max(1, round((dist - 28) * 0.18)))
            box(x, sy(128) - h, 1, h + 3, c('275c61', '192c49'))
            if x % 5 == 0:
                pine(x, sy(130) - h, rand(5, 13), c('25535b', '172944'), c('3e7471', '223857'))

    for x, h in [
        (16, 62), (38, 46), (176, 56), (196, 48), (214, 34),
        (330, 38), (344, 52), (356, 33), (492, 60), (508, 72), (548, 40), (598, 48),
    ]:
        pine(x, sy(144), h, c('1a454b', '132138'), c('2f6660', '273752'))

    if not night:
        for x, y, r in [(sun_x + 22, sun_y - 12, 4), (sun_x + 36, sun_y - 18, 3), (sun_x + 27, sun_y - 21, 2)]:
            line([x - r, y - 1, x - 1, y, x, y + 2, x + 1, y, x + r, y - 1], '#416174')


def assembling():
    # 少量浮空像素方块停在山脚，和底板网格对齐
    for x, y, s in [
        (sx(484), sy(90), 12), (sx(472), sy(102), 12), (sx(492), sy(102), 4), (sx(472), sy(90), 5),
        (sx(460), sy(114), 6), (sx(496), sy(78), 6), (sx(457), sy(97), 3), (sx(476), sy(117), 3),
    ]:
        box(x, y, s, s, c('bde3d9', '2e586b'))
        box(x, y + s - 1, s, 1, c('639d9c', '509598'))
        box(x + s - 1, y, 1, s, c('639d9c', '509598'))
    for x, y, n in [(sx(462), sy(100), 5), (sx(480), sy(108), 6), (sx(489), sy(79), 4)]:
        box(x, y, n, n, c('ffcc71', 'ffb456'))


def landscape():
    view()
    assembling()


def lua_moon():
    if not night:
        return
    mx, my = sx(449), 92  # x=281, y=92
    glow(mx, my, 86, 82, '#fbdfe1', 0.30)
    moon = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    mp = ImageDraw.Draw(moon)
    mp.ellipse((mx - 18, my - 18, mx + 18, my + 18), fill='#ffefcb')
    mp.ellipse((mx - 9, my - 22, mx + 22, my + 9), fill=(0, 0, 0, 0))
    canvas.alpha_composite(moon)
    for x, y, w in [(mx - 8, sy(123), 12), (mx - 4, sy(127), 9), (mx - 11, sy(132), 14), (mx - 5, sy(137), 8), (mx - 2, sy(143), 6)]:
        box(x, y, w, 1, '#ffe9b8')


def grid_background():
    base = c('badbd6', '19354b')
    edge = c('8cbfbe', '25516a')
    dot = c('609c9f', '41829a')
    box(0, 0, W, H, base)
    for x in range(16, W, 12):
        box(x, 0, 1, H, edge)
        for y in range(10, H, 48):
            if x % 48 == 16:
                box(x - 2, y, 5, 1, dot)
                box(x, y - 2, 1, 5, dot)
    for y in range(10, H, 12):
        box(0, y, W, 1, edge)


def window():
    # 顶部暖木横梁 + 左侧细框 + 中左/中右窗棂 + 右侧深木板墙
    wall_x = sx(685)  # 517
    sill_y = sy(139)  # 227
    # 顶梁
    box(0, 0, wall_x + 4, 11, wood0)
    box(0, 0, wall_x + 2, 8, wood1)
    box(0, 8, wall_x + 2, 1, wood2)
    # 窗柱（左边缘细框 + 左侧分格 + 原两根主窗柱）
    for x, w in [(0, 8), (176, 7), (sx(507), 8), (sx(669), 15)]:
        box(x - 2, 0, w + 4, sill_y + 13, wood0)
        box(x, 0, w, sill_y + 11, wood1)
        box(x, 0, 2, sill_y + 10, wood3)
        box(x + w - 2, 0, 1, sill_y + 10, wood2)
    # 右侧木板墙
    box(wall_x, 0, W - wall_x, sill_y + 13, c('815043', '30243a'))
    for x in (wall_x, wall_x + 38, wall_x + 76, wall_x + 114):
        box(x, 0, 2, sill_y + 12, c('643b36', '221f35'))
        box(x + 2, 0, 2, sill_y + 12, c('945e47', '3e293d'))
    for x, y, h in [
        (wall_x + 6, 36, 48), (wall_x + 8, 92, 22), (wall_x + 29, 130, 62),
        (wall_x + 48, 168, 34), (wall_x + 51, 66, 28), (wall_x + 82, 24, 52),
        (wall_x + 101, 138, 42), (wall_x + 98, 175, 16),
    ]:
        box(x, y, 1, h, c('734339', '2a2236'))
    # 全宽窗台
    for dy, h, col in [(0, 2, wood0), (2, 4, wood4), (6, 4, wood2), (10, 5, wood0)]:
        box(0, sill_y + dy, wall_x + 4, h, col)
    box(wall_x + 3, sill_y + 3, W - wall_x - 3, 12, wood0)
    box(wall_x + 3, sill_y + 4, W - wall_x - 3, 2, wood2)


def desk():
    # 实木书桌 + 阳光斜影 + 桌沿 + 桌下暗部（把书桌和道具完整抬离底部任务栏区）
    dy = sy(154)  # 242
    desk_h = 72   # y = 242..313
    box(0, dy, W, desk_h, c('d59962', '774044'))
    box(0, dy, W, 4, c('ab6945', '542f3a'))
    if not night:
        # 三扇窗玻璃开口严格对齐窗柱 [0..10], [174..185], [337..349], [499..518]，保证所有阴影严格平行等宽
        for a, b in [(10, 174), (185, 337), (349, 499)]:
            poly([(a, dy), (b, dy), (b - 104, dy + desk_h), (a - 104, dy + desk_h)], '#f6cb85')
    for y in (dy + 17, dy + 41, dy + 70):
        box(0, y, W, 1, c('b97951', '582f3d'))
        box(0, y + 1, W, 1, c('edb779', '954b43'))
    grains = [
        (46, 252, 34), (92, 268, 28), (144, 294, 40), (190, 258, 26),
        (sx(403), sy(163), 42), (sx(457), sy(163), 16), (sx(386), sy(167), 27), (sx(426), sy(179), 12),
        (sx(365), sy(182), 43), (sx(491), sy(185), 16), (sx(653), sy(167), 20), (sx(674), sy(163), 20),
        (sx(395), sy(203), 21), (sx(419), sy(203), 7), (sx(368), sy(216), 19), (sx(389), sy(218), 28),
        (sx(478), sy(221), 43), (sx(640), sy(222), 40), (sx(704), sy(220), 17), (sx(774), sy(175), 18),
    ]
    for x, y, w in grains:
        box(x, y, w, 1, c('c78954', '67343d'))
        box(x - 2, y + 1, int(w * 0.55), 1, c('ecb67a', '8d5044'))
    # 厚实前桌沿
    edge_y = dy + desk_h  # 314
    box(0, edge_y, W, 2, wood4)
    box(0, edge_y + 2, W, 5, wood1)
    box(0, edge_y + 7, W, 2, wood0)
    # 桌下暗影与室内木板阴影区（y = 323..359）
    under_y = edge_y + 9  # 323
    box(0, under_y, W, H - under_y, c('352028', '141122'))
    box(0, under_y, W, 5, c('261720', '0e0c1a'))
    # 桌下微弱光感与两侧木桌腿轮廓，让 16:9 下沿沉稳不单调
    for lx in (34, 594):
        box(lx, under_y, 14, H - under_y, c('4e2d31', '1f182d'))
        box(lx + 1, under_y, 2, H - under_y, c('6b3c37', '2d2038'))
        box(lx + 12, under_y, 2, H - under_y, c('271720', '0e0c1a'))


def computer():
    shadow = c('a26145', '47293a')
    roundbox(sx(502), sy(174), 161, 10, 5, shadow)
    for x in (517, 640):
        box(sx(x), sy(177), 13, 5, ink)
        box(sx(x) + 1, sy(179), 10, 2, case4)
    top(sx(509), sx(661), sy(179), 0, 100, 24, ink)
    top(sx(511), sx(659), sy(179), 0, 92, 23, case2)
    top(sx(513), sx(657), sy(179), 0, 67, 23, case1)
    roundbox(sx(509), sy(153), 153, 27, 4, ink)
    roundbox(sx(511), sy(155), 149, 23, 2, case2)
    box(sx(512), sy(155), 147, 20, case1)
    box(sx(513), sy(155), 145, 2, case0)
    box(sx(518), sy(160), 25, 12, case2)
    box(sx(520), sy(162), 9, 8, case4)
    box(sx(521), sy(162), 7, 6, case0)
    box(sx(522), sy(164), 6, 4, case1)
    box(sx(533), sy(164), 7, 4, case4)
    box(sx(534), sy(165), 4, 2, '#a8f983')
    for x in range(549, 573, 4):
        box(sx(x), sy(160), 2, 11, case4)
        box(sx(x) + 2, sy(161), 1, 11, case0)
    # 软驱与橙红退盘键
    roundbox(sx(581), sy(157), 74, 17, 2, case3)
    box(sx(582), sy(158), 72, 14, case2)
    box(sx(583), sy(158), 70, 2, case0)
    box(sx(585), sy(161), 53, 6, case4)
    box(sx(586), sy(162), 51, 4, ink)
    box(sx(586), sy(167), 51, 1, case0)
    box(sx(586), sy(169), 5, 2, case4)
    roundbox(sx(640), sy(160), 13, 12, 2, ink)
    box(sx(641), sy(161), 11, 9, c('df5026', 'd24729'))
    box(sx(641), sy(161), 11, 1, c('ff9458', 'ffa046'))
    poly([(sx(643), sy(166)), (sx(646), sy(163)), (sx(649), sy(166))], '#fff3c5')
    box(sx(643), sy(168), 7, 1, '#fff3c5')
    # 显示器
    roundbox(sx(539), sy(146), 92, 8, 3, case3)
    roundbox(sx(545), sy(142), 81, 11, 3, ink)
    box(sx(547), sy(147), 77, 4, case3)
    box(sx(550), sy(149), 71, 2, case2)
    roundbox(sx(531), sy(57), 108, 92, 8, ink)
    roundbox(sx(533), sy(59), 104, 88, 7, case1)
    roundbox(sx(534), sy(60), 101, 84, 6, case0)
    roundbox(sx(535), sy(62), 99, 82, 6, case1)
    box(sx(635), sy(65), 2, 76, case2)
    box(sx(538), sy(145), 94, 2, case3)

    roundbox(sx(539), sy(65), 92, 68, 6, case0)
    roundbox(sx(539), sy(65), 92, 67, 6, case3)
    roundbox(sx(541), sy(67), 88, 63, 6, case4)
    roundbox(sx(543), sy(69), 84, 60, 6, ink)
    roundbox(sx(545), sy(70), 80, 57, 6, '#0c2930')
    roundbox(sx(546), sy(72), 78, 54, 5, '#103d3d')
    glow(sx(583), sy(98), 53, 36, '#067969', 0.52 if night else 0.38)
    for y in range(77, 124, 3):
        box(sx(547), sy(y), 76, 1, '#164843')
    poly([sx(548), sy(76), sx(554), sy(72), sx(574), sy(72), sx(550), sy(96), sx(548), sy(94)], c('305656', '214d4b'))
    poly([sx(552), sy(98), sx(576), sy(74), sx(582), sy(74), sx(553), sy(103)], c('2a524f', '1c4745'))
    for i, col in enumerate(['#33867a', '#f3ad51', '#dc623e']):
        box(sx(541 + 3 * i), sy(137), 3, 5, col)
    for x in range(558, 578, 3):
        box(sx(x), sy(139), 1, 4, case3)
    box(sx(604), sy(136), 12, 6, case3)
    box(sx(605), sy(137), 9, 4, case4)
    box(sx(608), sy(137), 3, 4, case2)
    box(sx(620), sy(136), 9, 6, case4)
    box(sx(622), sy(138), 5, 2, '#a6fb8c')
    if night:
        glow(sx(581), sy(100), 89, 70, '#2fc3a7', 0.16)
        glow(sx(626), sy(139), 8, 7, '#a5ff97', 0.42)


def keyboard():
    y = sy(215)
    roundbox(sx(500), sy(210), 166, 8, 3, c('975841', '452637'))
    line([(sx(581), sy(198)), (sx(581), sy(187)), (sx(576), sy(184)), (sx(573), sy(181)), (sx(573), sy(179))], ink, 2)
    top(sx(505), sx(665), y, 0, 78, 5, ink)
    top(sx(508), sx(662), y, 0, 73, 4, case1)
    box(sx(505), sy(210), 161, 6, ink)
    box(sx(507), sy(210), 157, 4, case3)
    box(sx(508), sy(210), 155, 2, case2)
    for row in range(5):
        depth = 4 + 13 * row
        widths = [
            [12, 11, 11, 58, 11, 11, 11, 10, 11],
            [19] + [9] * 12 + [19],
            [15] + [9] * 12 + [23],
            [13] + [9] * 13 + [16],
            [10] + [9] * 13 + [19],
        ][row]
        x = sx(512)
        for k, width in enumerate(widths):
            key = case1
            if k == 0 or k == len(widths) - 1 or (row == 0 and k != 3):
                key = case2
            if (row == 4 and k == 0) or (row == 2 and k == len(widths) - 1):
                key = c('df6a42', 'cf5b3d')
            top(x, x + width, y, depth, depth + 13, 5, case4)
            top(x + 1, x + width - 1, y, depth + 3, depth + 12, 5, key)
            a, b = project(x + 1, y, depth + 11, 5), project(x + width - 1, y, depth + 11, 5)
            line([a, b], case0)
            x += width


def mouse_cable():
    pts = [(sx(661), sy(174)), (sx(672), sy(174)), (sx(684), sy(173)), (sx(692), sy(176)), (sx(696), sy(181)), (sx(693), sy(186)), (sx(685), sy(190))]
    line(pts, ink, 5)
    py_blue = c('3776ab', '4a8fc8')
    py_yellow = c('f4c542', 'ffcf4d')
    for i in range(len(pts) - 1):
        line([pts[i], pts[i + 1]], py_blue if i % 2 == 0 else py_yellow, 3)
    box(sx(667), sy(173), 3, 1, '#7bb6e6')
    box(sx(682), sy(172), 3, 1, '#fff0a8')
    oval(sx(691), sy(178), 7, 6, ink)
    oval(sx(692), sy(179), 5, 4, py_blue)
    box(sx(694), sy(179), 1, 1, '#fff7d6')
    box(sx(696), sy(181), 2, 1, c('e44b3c', 'ff6654'))
    box(sx(698), sy(180), 1, 1, c('e44b3c', 'ff6654'))
    box(sx(698), sy(182), 1, 1, c('e44b3c', 'ff6654'))


def mouse():
    oval(sx(671), sy(197), 31, 12, c('975841', '452637'))
    oval(sx(672), sy(187), 26, 21, ink)
    oval(sx(674), sy(188), 22, 17, case3)
    oval(sx(674), sy(188), 20, 15, case1)
    oval(sx(675), sy(189), 17, 11, case0)
    line([(sx(682), sy(188)), (sx(684), sy(195))], case4)
    line([(sx(674), sy(196)), (sx(694), sy(196))], case4)


def lamp(lit=True):
    cx = sx(746)  # 578
    brass_dark = c('5b4534', '3a2a2f')
    brass_mid = c('a97d49', '7e593e')
    brass_lit = c('f0c97a', 'dba55c')
    if lit:
        ruby_deep = c('7e110b', '5a0c14')
        ruby_dark = c('a81b18', '8a141b')
        ruby_mid = c('cf251f', 'd92323')
        ruby_bright = c('e62923', 'f23d38')
        ruby_lit = c('f67568', 'ff7a6b')
        ruby_glint = c('fcb19d', 'ffd0c2')
    else:
        # 关灯态：深石榴红暗面（保留晶体棱面但熄灭内发光与亮星）
        ruby_deep = c('38101b', '1a0c1c')
        ruby_dark = c('541724', '2a1225')
        ruby_mid = c('6e1e2b', '3b182c')
        ruby_bright = c('872936', '4a1f36')
        ruby_lit = c('9f3d49', '5d2a42')
        ruby_glint = c('bc626a', '784258')

    oval(cx - 24, sy(167), 48, 9, c('995846', '47293a'))
    roundbox(cx - 20, sy(161), 40, 11, 4, ink)
    roundbox(cx - 18, sy(162), 36, 8, 3, brass_dark)
    box(cx - 16, sy(162), 32, 4, brass_mid)
    box(cx - 14, sy(162), 18, 2, brass_lit)
    roundbox(cx - 11, sy(156), 22, 8, 3, ink)
    roundbox(cx - 9, sy(157), 18, 6, 2, brass_mid)
    box(cx - 7, sy(157), 10, 2, brass_lit)

    box(cx - 4, sy(115), 8, 43, ink)
    box(cx - 2, sy(116), 4, 41, brass_mid)
    box(cx - 2, sy(116), 1, 41, brass_lit)
    box(cx + 1, sy(116), 1, 41, brass_dark)
    for ry in (125, 149):
        box(cx - 5, sy(ry), 10, 4, ink)
        box(cx - 4, sy(ry) + 1, 8, 2, brass_mid)
        box(cx - 3, sy(ry) + 1, 4, 1, brass_lit)

    for py in range(119, 134, 2):
        box(cx + 9, sy(py), 1, 1, ink)
        box(cx + 9, sy(py) + 1, 1, 1, brass_lit)
    box(cx + 7, sy(133), 5, 6, ink)
    box(cx + 8, sy(134), 3, 4, brass_mid)
    box(cx + 8, sy(134), 1, 2, brass_lit)

    y_top, y_mid, y_tip = sy(65), sy(80), sy(116)
    poly([
        (cx - 17, y_top - 2), (cx + 17, y_top - 2),
        (cx + 30, y_mid), (cx + 2, y_tip + 2),
        (cx - 2, y_tip + 2), (cx - 30, y_mid),
    ], ink)
    poly([
        (cx - 16, y_top), (cx + 16, y_top),
        (cx + 28, y_mid), (cx, y_tip),
        (cx - 28, y_mid),
    ], ruby_mid)

    poly([(cx - 16, y_top), (cx - 8, y_top), (cx - 13, y_mid), (cx - 28, y_mid)], ruby_glint)
    poly([(cx - 8, y_top), (cx + 8, y_top), (cx + 12, y_mid), (cx - 13, y_mid)], ruby_lit)
    poly([(cx - 8, y_top), (cx + 8, y_top), (cx, y_mid)], ruby_bright)
    poly([(cx + 8, y_top), (cx + 16, y_top), (cx + 28, y_mid), (cx + 12, y_mid)], ruby_dark)

    poly([(cx - 28, y_mid), (cx - 13, y_mid), (cx, y_tip)], ruby_bright)
    poly([(cx - 13, y_mid), (cx + 12, y_mid), (cx, y_tip)], (ruby_lit if (night and lit) else ruby_mid))
    if night and lit:
        poly([(cx - 8, y_mid + 2), (cx + 8, y_mid + 2), (cx, y_tip - 5)], '#ffbb94')
        poly([(cx - 4, y_mid + 4), (cx + 4, y_mid + 4), (cx, y_tip - 12)], '#ffebd2')
    poly([(cx + 12, y_mid), (cx + 28, y_mid), (cx, y_tip)], ruby_deep)
    poly([(cx + 12, y_mid), (cx + 20, y_mid), (cx, y_tip)], ruby_dark)

    line([(cx - 28, y_mid), (cx + 28, y_mid)], ruby_glint, 1)
    line([(cx - 15, y_top), (cx + 15, y_top)], '#ffe4dc' if lit else ruby_glint, 1)
    line([(cx - 8, y_top), (cx - 13, y_mid), (cx, y_tip)], ruby_glint, 1)
    line([(cx + 8, y_top), (cx + 12, y_mid), (cx, y_tip)], ruby_deep, 1)
    line([(cx - 8, y_top), (cx, y_mid), (cx + 8, y_top)], '#ffd8ce' if lit else ruby_lit, 1)
    if lit:
        box(cx - 17, y_top + 6, 2, 2, '#fff8f6')
        box(cx - 16, y_top + 3, 1, 8, '#fff8f6')
        box(cx - 20, y_top + 7, 8, 1, '#fff8f6')

    poly([(cx - 10, sy(111)), (cx + 10, sy(111)), (cx + 6, sy(119)), (cx - 6, sy(119))], ink)
    poly([(cx - 8, sy(112)), (cx + 8, sy(112)), (cx + 5, sy(118)), (cx - 5, sy(118))], brass_mid)
    box(cx - 7, sy(112), 7, 2, brass_lit)
    line([(cx - 10, sy(111)), (cx - 12, sy(106))], ink, 3)
    line([(cx - 10, sy(111)), (cx - 11, sy(107))], brass_lit, 1)
    line([(cx + 10, sy(111)), (cx + 12, sy(106))], ink, 3)
    line([(cx + 10, sy(111)), (cx + 11, sy(107))], brass_mid, 1)

    # 夜间外晕交给非阻塞 CSS .lamp-ambient 渲染，避免精灵裁剪出现矩形光边
    if night and lit:
        glow(cx, sy(88), 24, 20, '#ffd4b8', 0.42)


def manuals(sticker='crooked'):
    y = sy(214)
    top(sx(717), sx(790), y + 2, -5, 46, 0, c('945543', '49283a'))

    def volume(left, width, depth, bottom, thick, cloth, light, dark):
        left = sx(left)
        right = left + width
        high = bottom + thick
        side(left, y, 0, depth, bottom, high, ink)
        side(left, y, 1, depth - 2, bottom + 1, high - 1, cloth)
        side(left, y, 7, depth - 4, bottom + 2, high - 2, case2)
        side(left, y, 7, depth - 4, bottom + 3, high - 3, case0)
        side(left, y, 7, depth - 4, bottom + 4, high - 4, case1)
        top(left, right, y, 0, depth, high, ink)
        top(left + 2, right - 1, y, 1, depth - 3, high, light)
        top(left + 2, right - 1, y, 6, 10, high, cloth)
        box(left, y - high, width + 1, thick + 1, ink)
        box(left + 1, y - high + 1, width - 1, thick - 1, cloth)
        box(left + 2, y - high + 1, width - 3, 1, light)
        box(left + 1, y - bottom - 2, width - 1, 2, dark)
        for x in [left + 6, right - 7]:
            box(x, y - high + 1, 2, thick - 2, case2)

    # 三本精装叠放：底层深蓝灰 (B) -> 中层青绿 (C) -> 顶层砖红 (本来印着 D，斜贴一张可撕/可贴正的 C++ 贴纸!)
    volume(720, 69, 55, 0,  9, c('36506e', '25344f'), c('587a9c', '3c5174'), c('23354b', '172136'))
    volume(717, 67, 52, 9,  9, c('286263', '204154'), c('4f9281', '386061'), c('21464c', '1f283f'))
    volume(714, 65, 49, 18, 9, c('904137', '753446'), c('c56040', 'bb5441'), c('642f33', '43223b'))

    lbl_bg = c('fff1c5', 'e0c292')
    def draw_glyphs(gx, gy, text, col, step_y=0):
        glyphs = {
            'B': (0b1110, 0b1001, 0b1110, 0b1001, 0b1110),
            'C': (0b0111, 0b1000, 0b1000, 0b1000, 0b0111),
            'D': (0b1110, 0b1001, 0b1001, 0b1001, 0b1110),
            '+': (0b0000, 0b0100, 0b1110, 0b0100, 0b0000),
        }
        cx, cy = gx, gy
        for ch in text:
            for ry, bits in enumerate(glyphs[ch]):
                for rx in range(4):
                    if bits & (8 >> rx):
                        box(cx + rx, cy + ry, 1, 1, col)
            cx += 5
            cy += step_y

    # 底层 (B) 书脊铭牌
    y_b = y - 9
    box(sx(738), y_b + 1, 16, 7, lbl_bg)
    draw_glyphs(sx(744), y_b + 2, 'B', c('1f324a', '142038'))

    # 中层 (C) 书脊铭牌
    y_c = y - 18
    box(sx(735), y_c + 1, 16, 7, lbl_bg)
    draw_glyphs(sx(741), y_c + 2, 'C', c('1a4f54', '14303e'))

    # 顶层原始铭牌 (D)
    y_d = y - 27
    box(sx(730), y_d + 1, 16, 7, lbl_bg)
    draw_glyphs(sx(734), y_d + 2, 'D', c('6b1f1a', '471522'))

    # 顶层 C++ 贴纸三态：peeled (纯 D) / crooked (明显大斜角翘边贴纸，一眼手痒想撕/贴正!) / straight (强迫症贴正盖住 D)
    stk_bg = c('fff7df', 'ead0a4')
    stk_hi = c('ffffff', 'f7e5c2')
    stk_sh = c('c8a97e', '8d6f56')
    stk_ink = c('b8261e', '7d1a26')
    if sticker == 'straight':
        box(sx(726), y_d, 26, 9, ink)
        box(sx(727), y_d + 1, 24, 7, stk_bg)
        box(sx(727), y_d + 1, 24, 1, stk_hi)
        draw_glyphs(sx(732), y_d + 2, 'C++', stk_ink)
    elif sticker == 'crooked':
        # 5 段大倾角阶梯贴纸（总爬升 6px，左下压到 C 书脊边、右上翘到书封面，清晰透出左上方 D 的一角！）
        segs = [
            (sx(738), y_d + 4, 6, 7),
            (sx(743), y_d + 3, 6, 7),
            (sx(748), y_d + 1, 6, 7),
            (sx(753), y_d + 0, 6, 7),
            (sx(758), y_d - 2, 6, 7),
        ]
        # 下方投影 + 清晰像素描边
        for rx, ry, rw, rh in segs:
            box(rx, ry + rh + 1, rw, 1, c('3b1822', '1e0e1c'))
            box(rx - 1, ry - 1, rw + 2, rh + 2, ink)
        for rx, ry, rw, rh in segs:
            box(rx, ry, rw, rh, stk_bg)
            box(rx, ry, rw, 1, stk_hi)
        # 左下与右上小折角阴影，凸显“随时能撕下来”的翘边立体感
        box(sx(738), y_d + 9, 3, 2, stk_sh)
        box(sx(738), y_d + 10, 2, 1, c('286263', '204154'))
        box(sx(761), y_d - 2, 3, 2, stk_hi)
        # 随大斜角逐级爬升的红字 "C++"
        draw_glyphs(sx(741), y_d + 4, 'C', stk_ink)
        draw_glyphs(sx(748), y_d + 2, '+', stk_ink)
        draw_glyphs(sx(755), y_d + 0, '+', stk_ink)

    # 顶面装饰小贴条
    for x in (735, 743, 751):
        top(sx(x), sx(x + 6), y, 19, 29, 27, case1)


def fern():
    oval(sx(383), sy(141), 49, 4, wood2)
    dark = c('1d4b43', '172e3f')
    leaf = c('427d51', '275052')
    lit = c('8cb952', '487b64')
    for branch in [
        [(sx(404), sy(125)), (sx(402), sy(106)), (sx(409), sy(96))],
        [(sx(406), sy(124)), (sx(416), sy(106)), (sx(426), sy(100))],
        [(sx(404), sy(123)), (sx(394), sy(111)), (sx(384), sy(108))],
        [(sx(408), sy(125)), (sx(422), sy(116)), (sx(433), sy(116))],
    ]:
        line(branch, dark, 3)
    for shape in [
        [(sx(402), sy(108)), (sx(397), sy(103)), (sx(397), sy(96)), (sx(401), sy(88)), (sx(409), sy(85)), (sx(411), sy(96)), (sx(407), sy(104))],
        [(sx(413), sy(110)), (sx(413), sy(101)), (sx(418), sy(95)), (sx(432), sy(93)), (sx(428), sy(103)), (sx(422), sy(108))],
        [(sx(399), sy(116)), (sx(389), sy(115)), (sx(383), sy(112)), (sx(377), sy(101)), (sx(388), sy(101)), (sx(397), sy(107))],
        [(sx(414), sy(121)), (sx(418), sy(114)), (sx(426), sy(111)), (sx(436), sy(111)), (sx(441), sy(117)), (sx(430), sy(121))],
        [(sx(407), sy(123)), (sx(401), sy(116)), (sx(402), sy(109)), (sx(408), sy(102)), (sx(412), sy(108)), (sx(412), sy(115))],
    ]:
        poly(shape, dark)
        a, b, d, e = shape[:4]
        poly([a, b, d, e], leaf)
        line([b, d, e], lit, 2)
        line([a, e], leaf)
    poly([(sx(388), sy(124)), (sx(423), sy(124)), (sx(419), sy(144)), (sx(393), sy(144))], ink)
    poly([(sx(390), sy(125)), (sx(421), sy(125)), (sx(417), sy(142)), (sx(395), sy(142))], c('ad5138', '743243'))
    poly([(sx(392), sy(128)), (sx(410), sy(128)), (sx(409), sy(142)), (sx(395), sy(142))], c('e58448', 'aa503f'))
    roundbox(sx(386), sy(121), 39, 8, 2, ink)
    box(sx(388), sy(122), 35, 5, c('ca623c', '96443f'))
    box(sx(388), sy(122), 24, 4, c('ffa961', 'd97a4e'))
    poly([(sx(405), sy(131)), (sx(409), sy(133)), (sx(409), sy(137)), (sx(405), sy(139)), (sx(401), sy(137)), (sx(401), sy(133))], ink)
    poly([(sx(405), sy(132)), (sx(408), sy(134)), (sx(408), sy(136)), (sx(405), sy(138)), (sx(402), sy(136)), (sx(402), sy(134))], c('68a84d', '56944b'))


def coffee():
    x = sx(459)
    oval(x - 23, sy(184), 48, 10, c('a06145', '552d3b'))
    roundbox(x - 31, sy(161), 20, 22, 7, ink)
    roundbox(x - 29, sy(163), 16, 18, 6, case1)
    roundbox(x - 26, sy(166), 10, 12, 4, ink)
    roundbox(x - 25, sy(167), 9, 10, 3, c('e4a965', '774044'))
    roundbox(x - 18, sy(156), 37, 36, 7, ink)
    roundbox(x - 16, sy(157), 33, 33, 6, case2)
    roundbox(x - 16, sy(159), 27, 30, 5, case0)
    box(x - 15, sy(166), 31, 2, c('337376', '2e434f'))
    box(x - 14, sy(184), 29, 2, c('337376', '2e434f'))
    oval(x - 19, sy(151), 39, 13, ink)
    oval(x - 17, sy(152), 35, 10, c('397776', '305460'))
    oval(x - 15, sy(153), 31, 8, case1)
    oval(x - 13, sy(156), 27, 5, wood0)
    box(x + 3, sy(157), 6, 1, wood2)
    jcol = c('b63d2a', 'd8563c')
    glyphs = {'J': (1, 1, 1, 5, 2), 'A': (2, 5, 7, 5, 5), 'V': (5, 5, 5, 5, 2)}
    gx = x - 11
    for ch in 'JAVA':
        for ry, bits in enumerate(glyphs[ch]):
            for rx in range(3):
                if bits & (4 >> rx):
                    box(gx + rx, sy(173) + ry, 1, 1, jcol)
        gx += 5


def shell_prop():
    x, y = sx(475), sy(202)
    oval(x - 3, y + 11, 24, 6, c('a06145', '4b2839'))
    poly([(x + 1, y + 13), (x + 2, y + 6), (x + 6, y + 2), (x + 12, y + 1), (x + 18, y + 4),
          (x + 20, y + 9), (x + 18, y + 14), (x + 8, y + 15)], ink)
    poly([(x + 2, y + 12), (x + 3, y + 7), (x + 7, y + 3), (x + 12, y + 2), (x + 17, y + 5),
          (x + 18, y + 9), (x + 16, y + 13), (x + 8, y + 14)], c('f9e6c4', 'd9b391'))
    poly([(x + 5, y + 4), (x + 12, y + 2), (x + 16, y + 5), (x + 11, y + 7)], c('fff8e6', 'f3d2ae'))
    line([(x + 8, y + 13), (x + 11, y + 8), (x + 15, y + 7), (x + 16, y + 10), (x + 12, y + 11)], c('c7684b', '9c4c47'), 1)
    poly([(x + 3, y + 12), (x + 6, y + 9), (x + 9, y + 13)], c('de7a59', 'a8534a'))
    box(x + 6, y + 5, 2, 1, c('3f8c89', '4c9995'))
    box(x + 10, y + 4, 2, 1, c('3f8c89', '4c9995'))


def decor():
    # 左桌偏中左安全区（避开最左桌面图标区和 16:10 裁剪边缘）：复古软盘收纳盒 + 左上轻垂藤叶与小风铃
    # 1) 窗梁垂下的轻盈绿植藤叶（与窗台 node_modules 盆栽同色系，柔和呼应）
    vine_dark = c('1d4b43', '172e3f')
    vine_mid = c('427d51', '275052')
    vine_lit = c('8cb952', '487b64')
    # 两条轻垂藤蔓（落在窗顶梁下 y=10..68，不占桌面图标区）
    stems = [
        [(36, 10), (35, 22), (38, 35), (36, 48), (39, 58)],
        [(54, 10), (57, 20), (55, 31), (59, 41)],
        [(136, 10), (134, 21), (137, 33), (134, 44)],
    ]
    for pts in stems:
        line(pts, vine_dark, 1)
    leaves = [
        (35, 19, -1), (38, 28, 1), (36, 39, -1), (38, 50, 1), (39, 59, -1),
        (56, 18, 1), (55, 27, -1), (58, 37, 1),
        (134, 18, -1), (137, 27, 1), (134, 38, -1),
    ]
    for lx, ly, d in leaves:
        poly([(lx, ly), (lx + 5 * d, ly - 2), (lx + 7 * d, ly + 1), (lx + 3 * d, ly + 3)], vine_dark)
        poly([(lx + d, ly), (lx + 5 * d, ly - 1), (lx + 6 * d, ly + 1), (lx + 3 * d, ly + 2)], vine_mid)
        box(lx + 3 * d, ly - 1, 2, 1, vine_lit)

    # 2) 窗梁旁挂一枚极小的像素玻璃风铃（x=98, y=10..56）
    wx = 98
    line([(wx, 10), (wx, 20)], c('7e523a', '473446'), 1)
    # 玻璃钟罩（半透明冰蓝/月白）
    oval(wx - 7, 19, 15, 13, ink)
    oval(wx - 6, 20, 13, 11, c('bfe7ea', '698eb2'))
    oval(wx - 5, 21, 9, 7, c('e8fbff', '9bc4e6'))
    box(wx - 4, 22, 3, 2, '#ffffff')
    box(wx - 6, 29, 13, 2, c('7bb8c2', '486485'))
    # 铃舌与细长纸签
    line([(wx, 31), (wx, 40)], c('c48a5b', '7a5958'), 1)
    box(wx - 1, 33, 3, 2, c('df5026', 'd9664c'))
    box(wx - 2, 40, 5, 16, ink)
    box(wx - 1, 41, 3, 14, c('fff4d6', 'e6cfb2'))
    box(wx - 1, 41, 3, 3, c('df6a42', 'c95a4b'))
    box(wx, 47, 1, 5, c('889da3', '6d7f91'))

    # 3) 左桌偏中左安全区：矮小复古 3.5" 软盘收纳盒（x=114..186, y=246..282）
    bx, by = 116, 256
    # 桌面投影
    roundbox(bx - 4, by + 18, 68, 9, 4, c('b3764b', '4e2a3b'))
    # 盒背深色槽内壁
    roundbox(bx + 4, by - 9, 54, 17, 2, ink)
    box(bx + 6, by - 7, 50, 13, c('4e3a3e', '251d32'))
    # 盒内竖插的 5 张彩色软盘上沿（暖橙、青绿、鹅黄、天蓝、朱红）
    disks_col = [
        (c('d96b43', 'b8543e'), c('ffe8c2', 'd8b58a')),
        (c('2e7d74', '265d63'), c('e8f7e6', 'b8d9c8')),
        (c('d9a93f', 'b68635'), c('fff6d4', 'dfc896')),
        (c('467fa8', '3a608a'), c('e5f3ff', 'b2cae0')),
        (c('b8433b', '8f333a'), c('ffe3d6', 'd4aa9c')),
    ]
    for i, (body_c, lbl_c) in enumerate(disks_col):
        dx = bx + 9 + i * 9
        dy_off = -11 + (i % 2)
        box(dx, by + dy_off, 8, 16, ink)
        box(dx + 1, by + dy_off + 1, 6, 14, body_c)
        box(dx + 2, by + dy_off + 2, 4, 5, lbl_c)
        box(dx + 2, by + dy_off + 1, 4, 1, c('d8d4c8', '8f8c96'))
    # 软盘盒前侧外壳（米白偏暖，与 CRT 机壳同材质系）
    roundbox(bx, by + 2, 62, 22, 3, ink)
    roundbox(bx + 2, by + 4, 58, 18, 2, case2)
    box(bx + 3, by + 4, 56, 15, case1)
    box(bx + 3, by + 4, 56, 2, case0)
    # 前面板凹槽与复古标签贴
    box(bx + 18, by + 9, 26, 8, case3)
    box(bx + 19, by + 10, 24, 6, c('fff7df', 'd8c3a5'))
    box(bx + 21, by + 12, 16, 1, c('59404a', '473445'))
    box(bx + 21, by + 14, 11, 1, c('886d64', '69525c'))
    # 盒边平放一张斜放小软盘，增强生活气息（x=180..202, y=268..282）
    fx, fy = 183, 272
    poly([(fx - 2, fy + 8), (fx + 16, fy + 10), (fx + 22, fy + 2), (fx + 4, fy)], c('a96d48', '4b2839'))
    poly([(fx, fy + 6), (fx + 16, fy + 8), (fx + 21, fy), (fx + 5, fy - 2)], ink)
    poly([(fx + 1, fy + 5), (fx + 15, fy + 7), (fx + 19, fy + 1), (fx + 6, fy - 1)], c('2e7d74', '265d63'))
    poly([(fx + 5, fy + 4), (fx + 13, fy + 5), (fx + 15, fy + 2), (fx + 7, fy + 1)], c('fff1c5', 'd4bc94'))


def studio():
    window()
    desk()


def lamp_tipped():
    """被打翻横躺在桌上的红宝石水晶台灯（保留完整钻石切面、底座与夜间斜照暖光）。"""
    global canvas, pen
    # 先在临时画布画出不带桌面光晕的直立台灯本体
    saved_canvas, saved_pen = canvas, pen
    tmp = Image.new('RGBA', (W, H))
    canvas, pen = tmp, ImageDraw.Draw(tmp)
    # 借用 lamp() 的主体（临时关闭 night 光晕避免旋转裁切，旋转后再在落地新坐标补真实光晕）
    cx = sx(746)  # 578
    brass_dark = c('5b4534', '3a2a2f')
    brass_mid = c('a97d49', '7e593e')
    brass_lit = c('f0c97a', 'dba55c')
    ruby_deep = c('7e110b', '5a0c14')
    ruby_dark = c('a81b18', '8a141b')
    ruby_mid = c('cf251f', 'd92323')
    ruby_bright = c('e62923', 'f23d38')
    ruby_lit = c('f67568', 'ff7a6b')
    ruby_glint = c('fcb19d', 'ffd0c2')

    roundbox(cx - 20, sy(161), 40, 11, 4, ink)
    roundbox(cx - 18, sy(162), 36, 8, 3, brass_dark)
    box(cx - 16, sy(162), 32, 4, brass_mid)
    box(cx - 14, sy(162), 18, 2, brass_lit)
    roundbox(cx - 11, sy(156), 22, 8, 3, ink)
    roundbox(cx - 9, sy(157), 18, 6, 2, brass_mid)
    box(cx - 7, sy(157), 10, 2, brass_lit)
    box(cx - 4, sy(115), 8, 43, ink)
    box(cx - 2, sy(116), 4, 41, brass_mid)
    box(cx - 2, sy(116), 1, 41, brass_lit)
    box(cx + 1, sy(116), 1, 41, brass_dark)
    for ry in (125, 149):
        box(cx - 5, sy(ry), 10, 4, ink)
        box(cx - 4, sy(ry) + 1, 8, 2, brass_mid)
    y_top, y_mid, y_tip = sy(65), sy(80), sy(116)
    poly([(cx - 17, y_top - 2), (cx + 17, y_top - 2), (cx + 30, y_mid), (cx + 2, y_tip + 2), (cx - 2, y_tip + 2), (cx - 30, y_mid)], ink)
    poly([(cx - 16, y_top), (cx + 16, y_top), (cx + 28, y_mid), (cx, y_tip), (cx - 28, y_mid)], ruby_mid)
    poly([(cx - 16, y_top), (cx - 8, y_top), (cx - 13, y_mid), (cx - 28, y_mid)], ruby_glint)
    poly([(cx - 8, y_top), (cx + 8, y_top), (cx + 12, y_mid), (cx - 13, y_mid)], ruby_lit)
    poly([(cx - 8, y_top), (cx + 8, y_top), (cx, y_mid)], ruby_bright)
    poly([(cx + 8, y_top), (cx + 16, y_top), (cx + 28, y_mid), (cx + 12, y_mid)], ruby_dark)
    poly([(cx - 28, y_mid), (cx - 13, y_mid), (cx, y_tip)], ruby_bright)
    poly([(cx - 13, y_mid), (cx + 12, y_mid), (cx, y_tip)], ruby_lit if night else ruby_mid)
    if night:
        poly([(cx - 8, y_mid + 2), (cx + 8, y_mid + 2), (cx, y_tip - 5)], '#ffbb94')
        poly([(cx - 4, y_mid + 4), (cx + 4, y_mid + 4), (cx, y_tip - 12)], '#ffebd2')
    poly([(cx + 12, y_mid), (cx + 28, y_mid), (cx, y_tip)], ruby_deep)
    line([(cx - 28, y_mid), (cx + 28, y_mid)], ruby_glint, 1)
    line([(cx - 8, y_top), (cx - 13, y_mid), (cx, y_tip)], ruby_glint, 1)
    line([(cx + 8, y_top), (cx + 12, y_mid), (cx, y_tip)], ruby_deep, 1)
    poly([(cx - 10, sy(111)), (cx + 10, sy(111)), (cx + 6, sy(119)), (cx - 6, sy(119))], ink)
    poly([(cx - 8, sy(112)), (cx + 8, sy(112)), (cx + 5, sy(118)), (cx - 5, sy(118))], brass_mid)

    # 切出灯体，向左倒下 78°（逆时针旋转 78°），稳稳横卧在右桌上
    crop = tmp.crop((cx - 34, sy(60), cx + 34, sy(176)))
    tilted = crop.rotate(78, resample=Image.Resampling.NEAREST, expand=True)

    canvas, pen = saved_canvas, saved_pen
    # 落地投影（夜间红宝石外晕交由 CSS .lamp-ambient 渲染，无矩形裁剪边）
    oval(476, 263, 108, 12, c('995846', '47293a'))
    canvas.alpha_composite(tilted, (478, 210))


def light():
    lamp()


def machine():
    computer()
    keyboard()


def setup(is_night):
    global night, ink, wood0, wood1, wood2, wood3, wood4, case0, case1, case2, case3, case4, rand, choose
    night = is_night
    rng = Random(613)
    rand, choose = rng.randint, rng.choice
    ink = c('282337', '11162d')
    wood0 = c('482c30', '211a30')
    wood1 = c('82402f', '3e2233')
    wood2 = c('ae5f36', '713235')
    wood3 = c('e09248', 'b65c37')
    wood4 = c('ffca71', 'ee9441')
    case0 = c('fff1c5', 'f5c27a')
    case1 = c('f5d49b', 'e09753')
    case2 = c('dba16e', 'a46042')
    case3 = c('a0674f', '694044')
    case4 = c('59404a', '37243a')


def blank():
    global canvas, pen
    canvas = Image.new('RGBA', (W, H))
    pen = ImageDraw.Draw(canvas)


def make_ext_left():
    """绘制 160x360 的宽屏左侧窗景延展图（无缝衔接 x=0，无云朵断片/无重复桌腿/无栅栏松树）。"""
    ew = 160
    img = Image.new('RGBA', (ew, H))
    p = ImageDraw.Draw(img)
    horizon = sy(118)
    water_end = sy(150)
    rng_l = Random(719)

    def lbox(x, y, w, h, col):
        if min(w, h) > 0:
            p.rectangle((x, y, x + w - 1, y + h - 1), fill=col)

    def loval(x, y, w, h, col):
        p.ellipse((x, y, x + w - 1, y + h - 1), fill=col)

    def lpoly(pts, col):
        p.polygon(pts, fill=col)

    # 1. 天空渐变（与主图完全一致）
    for y in range(horizon):
        t = (y / horizon) ** 1.15
        top_c = c('5daed0', '0c1830')
        mid_c = c('8ad0e0', '22365c')
        bot_c = c('ffedb0', 'b57586')
        col = mix(top_c, mid_c, t / 0.55) if t < 0.55 else mix(mid_c, bot_c, (t - 0.55) / 0.45)
        lbox(0, y, ew, 1, col)

    if night:
        for _ in range(55):
            lbox(rng_l.randint(2, ew - 3), rng_l.randint(12, 148), 1, 1, rng_l.choice(['#c1e5ff', '#9293c3', '#8695b2']))
        for x, y in [(42, 46), (112, 34), (138, 74)]:
            lbox(x - 2, y, 5, 1, '#8da4d5')
            lbox(x, y - 2, 1, 5, '#8da4d5')
            lbox(x, y, 1, 1, '#ffefc6')

    # 两朵完整宽屏小云（远离左右边界，不会截断）
    for cx, cy, cw, ch in [(28, 74, 58, 9), (96, 44, 46, 8)]:
        cloud = c('fff8e4', '5d5685')
        for i in range(2, cw - 4, 4):
            r = round(ch * (sin(3.14 * i / cw) + 0.08) * rng_l.randint(5, 10) / 10)
            loval(cx + i - r, cy - r * 2, r * 2 + 3, r * 2, cloud)
        lbox(cx - 2, cy - 4, cw + 5, 4, cloud)
        lbox(cx + 6, cy, cw - 8, 2, c('ffe5cc', '756188'))

    # 2. 自然延展山脊（右端 y 值严格对接主图 x=0 处的 (152, 168, 182)）
    def lridge(pts, shade, snow=False):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for x in range(x0, x1):
                y = round(y0 + (y1 - y0) * (x - x0) / (x1 - x0) + sin(x * 0.42) * 1.4 + rng_l.randint(-1, 1))
                lbox(x, y, 1, sy(131) - y, shade)
                if snow:
                    lit = y1 > y0
                    q = round((sy(96) - y) * 0.42 + 2.5 * sin(x * 0.28) + rng_l.randint(-1, 1))
                    if q > 0:
                        lbox(x, y, 1, q, c('fff6e0', 'cfb6d8') if lit else c('b4d8df', '7c80ac'))

    lridge([(0, 152), (34, 140), (74, 158), (118, 134), (160, 152)], c('75aabb', '536294'), True)
    lridge([(0, 168), (48, 156), (96, 174), (134, 160), (160, 168)], c('5296a0', '394876'))
    lridge([(0, 182), (56, 175), (110, 188), (160, 182)], c('397d88', '2d3c64'))

    # 3. 远岸松林与平静湖面
    for x in range(ew):
        v = int(sy(108) + sin(x * 0.11) * 2)
        lbox(x, v, 1, sy(128) - v, c('285f6b', '1a2d52'))
    for y in range(horizon, sy(150)):
        col = mix(c('f9df99', 'a984a0'), c('57a7a2', '394976'), (y - horizon) / (water_end - horizon))
        lbox(0, y, ew, 1, col)
    for _ in range(120):
        lbox(rng_l.randint(0, ew - 1), rng_l.randint(horizon, sy(148)), rng_l.randint(3, 14), 1,
             rng_l.choice([c('4b979e', '47537c'), c('ffedbd', 'a787a4'), c('add1b7', '616a93')]))
    # 远处自然点缀 2 棵高低不同的近岸松树（不重复、不成栅栏）
    for px, ph in [(44, 50), (126, 38)]:
        lbox(px, sy(144) - ph, 1, ph, c('1a454b', '132138'))
        for k in range(4):
            level = sy(144) - ph + round(ph * (0.32 + 0.19 * k))
            half = max(1, round(ph * (0.07 + 0.03 * k)))
            tip = level - round(ph * 0.28)
            lpoly([(px, tip), (px + half, level), (px, level - 1), (px - half, level)], c('1a454b', '132138'))

    # 4. 严格对接的顶梁、窗台、干净实木桌面与桌下暗部（无重复桌腿）
    sill_y = sy(139)
    lbox(0, 0, ew, 11, wood0)
    lbox(0, 0, ew, 8, wood1)
    lbox(0, 8, ew, 1, wood2)
    for dy, h, col in [(0, 2, wood0), (2, 4, wood4), (6, 4, wood2), (10, 5, wood0)]:
        lbox(0, sill_y + dy, ew, h, col)
    dy = sy(154)
    desk_h = 72
    lbox(0, dy, ew, desk_h, c('d59962', '774044'))
    lbox(0, dy, ew, 4, c('ab6945', '542f3a'))
    if not night:
        # 与主图左窗柱 [0..10] 的阳光斜边 (-104, +72) 像素级无缝对接，跨边界严格平行
        lpoly([(0, dy), (ew, dy), (ew - 104, dy + desk_h), (0, dy + desk_h)], '#f6cb85')
        lpoly([(ew + 10, dy), (ew + 174, dy), (ew + 174 - 104, dy + desk_h), (ew + 10 - 104, dy + desk_h)], '#f6cb85')
    for y in (dy + 17, dy + 41, dy + 70):
        lbox(0, y, ew, 1, c('b97951', '582f3d'))
        lbox(0, y + 1, ew, 1, c('edb779', '954b43'))
    edge_y = dy + desk_h
    lbox(0, edge_y, ew, 2, wood4)
    lbox(0, edge_y + 2, ew, 5, wood1)
    lbox(0, edge_y + 7, ew, 2, wood0)
    under_y = edge_y + 9
    lbox(0, under_y, ew, H - under_y, c('352028', '141122'))
    lbox(0, under_y, ew, 5, c('261720', '0e0c1a'))
    return img


def make_ext_left_grid():
    """21:9 带鱼屏退盘（umount landscape）时的左侧网格延展图（160x360）。"""
    ew = 160
    img = Image.new('RGBA', (ew, H))
    p = ImageDraw.Draw(img)
    base = c('badbd6', '19354b')
    edge = c('8cbfbe', '25516a')
    dot = c('609c9f', '41829a')
    sill_y = sy(139)

    def lbox(x, y, w, h, col):
        if min(w, h) > 0:
            p.rectangle((x, y, x + w - 1, y + h - 1), fill=col)

    lbox(0, 0, ew, sill_y, base)
    for x in range(16, ew, 12):
        lbox(x, 0, 1, sill_y, edge)
        for y in range(10, sill_y, 48):
            if x % 48 == 16:
                lbox(x - 2, y, 5, 1, dot)
                lbox(x, y - 2, 1, 5, dot)
    for y in range(10, sill_y, 12):
        lbox(0, y, ew, 1, edge)

    # 严格对接的顶梁、窗台、实木桌面（与主图退盘后一致）
    lbox(0, 0, ew, 11, wood0)
    lbox(0, 0, ew, 8, wood1)
    lbox(0, 8, ew, 1, wood2)
    for dy, h, col in [(0, 2, wood0), (2, 4, wood4), (6, 4, wood2), (10, 5, wood0)]:
        lbox(0, sill_y + dy, ew, h, col)
    dy = sy(154)
    desk_h = 72
    lbox(0, dy, ew, desk_h, c('d59962', '774044'))
    lbox(0, dy, ew, 4, c('ab6945', '542f3a'))
    for y in (dy + 17, dy + 41, dy + 70):
        lbox(0, y, ew, 1, c('b97951', '582f3d'))
        lbox(0, y + 1, ew, 1, c('edb779', '954b43'))
    edge_y = dy + desk_h
    lbox(0, edge_y, ew, 2, wood4)
    lbox(0, edge_y + 2, ew, 5, wood1)
    lbox(0, edge_y + 7, ew, 2, wood0)
    under_y = edge_y + 9
    lbox(0, under_y, ew, H - under_y, c('352028', '141122'))
    lbox(0, under_y, ew, 5, c('261720', '0e0c1a'))
    return img


def make_tiles_mask():
    """生成 13 帧全宽 16:9 瓦片解体遮罩（160x90/帧，第 0 帧全透，第 12 帧 100% 全宽实心覆盖，彻底根治左半边不消失）。"""
    fw, fh = 160, 90
    cell = 6
    cols = (fw + cell - 1) // cell
    rows = (fh + cell - 1) // cell
    rng_t = Random(2026)
    cells = []
    for r in range(rows):
        for col in range(cols):
            # 从画面中右向全屏扩散的像素解体次序
            cx, cy = col * cell, r * cell
            dist = hypot((cx - 90) / 110.0, (cy - 34) / 65.0)
            score = dist + rng_t.uniform(0, 0.55)
            cells.append((score, col, r))
    cells.sort()
    strip = Image.new('RGBA', (fw * 13, fh), (0, 0, 0, 0))
    draw = ImageDraw.Draw(strip)
    total = len(cells)
    for fi in range(1, 13):
        ox = fi * fw
        if fi == 12:
            draw.rectangle((ox, 0, ox + fw - 1, fh - 1), fill=(255, 255, 255, 255))
        else:
            take = round(total * (fi / 12.0))
            for _, col, r in cells[:take]:
                x0 = ox + col * cell
                y0 = r * cell
                draw.rectangle((x0, y0, min(ox + fw - 1, x0 + cell - 1), min(fh - 1, y0 + cell - 1)), fill=(255, 255, 255, 255))
    strip.save(OUT / 'tiles-wp.png', optimize=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    # 拷贝精灵图（猫、终端、瓦片遮罩、软盘）到壁纸本地目录，保证完全离线自包含
    for sprite in ['cat.png', 'cat-night.png', 'home-cat.png', 'terminal.png', 'disk-mountain.png']:
        shutil.copy2(BASE_SPRITES / sprite, OUT / sprite)
    make_tiles_mask()

    layers_spec = [
        ('landscape', landscape),
        ('lua', lua_moon),
        ('grid', grid_background),
        ('studio', studio),
        ('decor', decor),
        ('garden', fern),
        ('lamp', light),
        ('lamp-off', lambda: lamp(False)),
        ('lamp-tipped', lamp_tipped),
        ('machine', machine),
        ('cable', mouse_cable),
        ('mouse', mouse),
        ('library', lambda: manuals('crooked')),
        ('library-peeled', lambda: manuals('peeled')),
        ('library-straight', lambda: manuals('straight')),
        ('coffee', coffee),
        ('shell', shell_prop),
    ]

    for is_night in (False, True):
        setup(is_night)
        suffix = '-night' if is_night else ''
        comp = Image.new('RGBA', (W, H))
        saved_layers = {}
        for name, draw in layers_spec:
            blank()
            draw()
            canvas.save(OUT / f'{name}{suffix}.png', optimize=True)
            saved_layers[name] = canvas.copy()
            if name not in ('grid', 'lamp-off', 'lamp-tipped', 'library-peeled', 'library-straight'):
                comp.alpha_composite(canvas)

        # 生成 21:9/32:9 带鱼屏无缝延展条带（含退盘后网格延展）
        make_ext_left().save(OUT / f'ext-left{suffix}.png', optimize=True)
        make_ext_left_grid().save(OUT / f'ext-left-grid{suffix}.png', optimize=True)

        # 右侧延展：取 38px 完整木板周期（x=602..640，studio 层纯净木墙+桌板+桌沿，与画内木板间距 1:1 等距）
        ext_right = Image.new('RGBA', (38, H))
        ext_right.alpha_composite(saved_layers['studio'].crop((602, 0, 640, H)))
        ext_right.save(OUT / f'ext-right{suffix}.png', optimize=True)

        # 叠加趴在显示器上的橘猫合成检查图 + 创意工坊预览图
        cat_img = Image.open(OUT / ('cat-night.png' if is_night else 'cat.png')).convert('RGBA')
        cat_frame = cat_img.crop((0, 0, cat_img.width // 2, cat_img.height))
        cat_resized = cat_frame.resize((112, 76), Image.Resampling.NEAREST)
        comp.alpha_composite(cat_resized, (sx(539), sy(10)))
        term_img = Image.open(OUT / 'terminal.png').convert('RGBA')
        term_frame = term_img.crop((0, 0, term_img.width // 3, term_img.height))
        term_resized = term_frame.resize((78, 54), Image.Resampling.NEAREST)
        comp.alpha_composite(term_resized, (sx(546), sy(72)))

        comp.resize((W * 2, H * 2), Image.Resampling.NEAREST).save(
            OUT / f'preview{"-night" if is_night else "-day"}.png',
            optimize=True,
        )
        if is_night:
            comp.resize((1280, 720), Image.Resampling.NEAREST).save(OUT / 'preview.png', optimize=True)

    print(f'Generated 640x360 wallpaper layers into {OUT}')


if __name__ == '__main__':
    main()
