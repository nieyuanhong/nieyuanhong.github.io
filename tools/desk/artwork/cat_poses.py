"""绘制活泼橘猫（PID 9）四套双帧像素动作精灵：趴键盘、蘸咖啡、玩鼠标、推台灯。
严格沿用 cat.png / cat-night.png 的日夜调色板与 2px 描边风格。
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / '.cache'


def palette(night):
    if night:
        return {
            'ink': '#11162d',
            'coat': '#bd512f',
            'orange': '#e47838',
            'stripe': '#863336',
            'milk': '#ffc984',
            'blush': '#f49361',
            'heart': '#f05c3e',
            'spark': '#fff4d4',
            'water': '#c88c52',
            'tongue': '#ff7f8f',
        }
    return {
        'ink': '#282337',
        'coat': '#e87533',
        'orange': '#ffa94d',
        'stripe': '#b0472c',
        'milk': '#ffe2a6',
        'blush': '#f49361',
        'heart': '#f05c3e',
        'spark': '#fff4d4',
        'water': '#9a5836',
        'tongue': '#ff7588',
    }


def draw_head(p, cx, cy, pal, expr='wide', look=0):
    """通用萌系圆脸橘猫头（宽约 34px，高约 24px），与原版 cat.png 保持同款画风。"""
    ink, coat, orange, stripe, milk, blush = (
        pal['ink'], pal['coat'], pal['orange'], pal['stripe'], pal['milk'], pal['blush']
    )
    # 左右尖耳
    p.polygon([
        (cx - 16, cy - 2), (cx - 17, cy - 17), (cx - 13, cy - 17), (cx - 6, cy - 11),
        (cx + 6, cy - 11), (cx + 13, cy - 17), (cx + 17, cy - 17), (cx + 16, cy - 2),
    ], fill=ink)
    p.polygon([(cx - 15, cy - 3), (cx - 15, cy - 15), (cx - 6, cy - 9)], fill=coat)
    p.polygon([(cx + 15, cy - 3), (cx + 15, cy - 15), (cx + 6, cy - 9)], fill=coat)
    p.polygon([(cx - 13, cy - 6), (cx - 13, cy - 12), (cx - 8, cy - 8)], fill=stripe)
    p.polygon([(cx + 13, cy - 6), (cx + 13, cy - 12), (cx + 8, cy - 8)], fill=stripe)

    # 圆脑袋与奶油嘴周
    p.ellipse((cx - 18, cy - 12, cx + 18, cy + 12), fill=ink)
    p.ellipse((cx - 16, cy - 10, cx + 16, cy + 10), fill=orange)
    p.ellipse((cx - 14, cy - 3, cx + 14, cy + 10), fill=milk)

    # 额头三条虎斑纹
    for dx, h in ((-5, 5), (0, 6), (5, 5)):
        p.line([(cx + dx, cy - 10), (cx + dx, cy - 10 + h)], fill=stripe, width=2)

    # 眼睛
    for ex in (cx - 8, cx + 8):
        if expr == 'happy':
            p.line([(ex - 3, cy + 1), (ex - 1, cy - 1), (ex + 1, cy - 1), (ex + 3, cy + 1)], fill=ink, width=2)
        elif expr == 'squint':
            p.line([(ex - 3, cy - 1), (ex + 3, cy + 1)], fill=ink, width=2)
            p.line([(ex - 3, cy + 2), (ex + 3, cy)], fill=ink, width=2)
        elif expr == 'innocent':
            p.ellipse((ex - 3, cy - 3, ex + 3, cy + 3), fill=ink)
            p.rectangle((ex - 2 + look, cy - 2, ex + look, cy), fill=pal['spark'])
            p.point((ex + 1, cy + 1), fill=milk)
        else:
            p.ellipse((ex - 3, cy - 3, ex + 3, cy + 4), fill=ink)
            p.rectangle((ex - 2 + look, cy - 2, ex + look, cy), fill=pal['spark'])
        # 腮红
        p.line([(ex - 2, cy + 5), (ex + 2, cy + 5)], fill=blush, width=1)

    # 小鼻子与 w 嘴 / 吐舌
    p.polygon([(cx - 2, cy + 3), (cx + 2, cy + 3), (cx, cy + 5)], fill=stripe)
    p.line([(cx - 3, cy + 6), (cx - 1, cy + 6), (cx, cy + 5), (cx + 1, cy + 6), (cx + 3, cy + 6)], fill=ink, width=1)
    if expr == 'blep':
        p.ellipse((cx - 2, cy + 6, cx + 2, cy + 10), fill=pal['tongue'])
        p.point((cx, cy + 8), fill=pal['spark'])

    # 左右胡须
    for side in (-1, 1):
        bx = cx + side * 16
        p.line([(bx, cy + 2), (bx + side * 6, cy + 1)], fill=ink, width=1)
        p.line([(bx, cy + 5), (bx + side * 5, cy + 6)], fill=ink, width=1)


def draw_limb(p, pts, col_out, col_in, w_out=10, w_in=6):
    """带圆角关节的粗像素四肢/尾巴，消除折线拐角小缺口。"""
    p.line(pts, fill=col_out, width=w_out)
    r_out = w_out // 2
    for x, y in pts:
        p.ellipse((x - r_out, y - r_out, x + r_out, y + r_out), fill=col_out)
    p.line(pts, fill=col_in, width=w_in)
    r_in = w_in // 2
    for x, y in pts:
        p.ellipse((x - r_in, y - r_in, x + r_in, y + r_in), fill=col_in)


def draw_paw(p, x, y, pal, r_x=7, r_y=4):
    p.ellipse((x - r_x, y - r_y, x + r_x, y + r_y), fill=pal['ink'])
    p.ellipse((x - r_x + 2, y - r_y + 1, x + r_x - 2, y + r_y - 1), fill=pal['milk'])
    p.line([(x - 1, y + 1), (x - 1, y + r_y - 1)], fill=pal['stripe'], width=1)
    p.line([(x + 2, y + 1), (x + 2, y + r_y - 1)], fill=pal['stripe'], width=1)


def pose_keyboard(frame, pal):
    """趴在机械键盘上踩键（112x76）。frame 0/1 左右爪交替按键盘 + 尾巴轻摆 + 冒出小按键火花。"""
    img = Image.new('RGBA', (112, 76))
    p = ImageDraw.Draw(img)
    ink, coat, orange, stripe, milk = pal['ink'], pal['coat'], pal['orange'], pal['stripe'], pal['milk']

    # 尾巴在右侧摇摆
    ty = 30 if frame == 0 else 40
    tail = [(84, 46), (95, 44), (103, ty + 6), (105, ty)]
    draw_limb(p, tail, ink, coat, 11, 7)
    for tx, sy_t in ((92, 43), (99, (44 + ty) // 2)):
        p.line([(tx, sy_t - 2), (tx + 2, sy_t + 3)], fill=stripe, width=2)
    p.ellipse((100, ty - 4, 109, ty + 4), fill=ink)
    p.ellipse((102, ty - 2, 107, ty + 2), fill=milk)

    # 胖乎乎趴平的身体（横压在键盘上）
    p.rounded_rectangle((28, 28, 90, 62), radius=15, fill=ink)
    p.rounded_rectangle((30, 30, 88, 60), radius=13, fill=coat)
    p.rounded_rectangle((32, 30, 84, 41), radius=9, fill=orange)
    p.ellipse((42, 47, 74, 59), fill=milk)
    for sx_t in (44, 54, 64, 74):
        p.polygon([(sx_t, 30), (sx_t + 6, 30), (sx_t + 3, 41)], fill=stripe)

    # 后腿微微露出
    p.ellipse((70, 52, 87, 63), fill=ink)
    p.ellipse((72, 54, 85, 61), fill=orange)

    # 猫头朝前微微低头看键盘
    draw_head(p, 29, 41, pal, expr='wide' if frame == 0 else 'happy', look=0 if frame == 0 else 1)

    # 左右白手套交替踩键！
    lp_y = 60 if frame == 0 else 55
    rp_y = 55 if frame == 0 else 60
    draw_paw(p, 19, lp_y, pal, 7, 4)
    draw_paw(p, 38, rp_y, pal, 7, 4)

    # 踩键冒出的小小绿色终端敲击火花
    sx_sp = 12 if frame == 0 else 44
    p.rectangle((sx_sp, 63, sx_sp + 2, 65), fill='#9dffc6')
    p.rectangle((sx_sp + 4, 65, sx_sp + 5, 67), fill='#68d6bc')
    p.line([(48, 18), (51, 14)], fill=pal['orange'], width=2)
    if frame == 1:
        p.line([(55, 19), (59, 16)], fill=pal['orange'], width=2)
    return img


def pose_coffee(frame, pal):
    """紧挨着 JAVA 咖啡杯左边（96x80，3 帧自然动作）：
    frame 0: 紧贴杯身微探头，短短胖胖的小猫爪自然搭进杯口液面（绝不拉长变橡胶手！）
    frame 1: 收回湿漉漉小爪到嘴边吐粉舌舔舔
    frame 2: 舔完满足眯眼端坐收尾（做一次即止，不再无限鬼畜循环）
    画布右侧杯口正中位于局部 (76, 46)。
    """
    img = Image.new('RGBA', (96, 80))
    p = ImageDraw.Draw(img)
    ink, coat, orange, stripe, milk = pal['ink'], pal['coat'], pal['orange'], pal['stripe'], pal['milk']

    # 左侧自然卷起的条纹尾巴
    ty = 34 if frame == 0 else (30 if frame == 1 else 36)
    tail = [(24, 58), (13, 52), (10, 42), (15, ty)]
    draw_limb(p, tail, ink, coat, 10, 6)
    for tx, sy_t in ((12, 48), (12, 39)):
        p.line([(tx - 2, sy_t), (tx + 3, sy_t + 1)], fill=stripe, width=2)
    p.ellipse((11, ty - 4, 20, ty + 4), fill=ink)
    p.ellipse((13, ty - 2, 18, ty + 2), fill=milk)

    # 紧挨着杯子坐好的圆滚滚身子
    p.ellipse((20, 32, 64, 72), fill=ink)
    p.ellipse((22, 34, 62, 70), fill=coat)
    p.ellipse((24, 34, 56, 48), fill=orange)
    p.ellipse((35, 46, 59, 69), fill=milk)
    for sx_t, sy_t in ((26, 42), (24, 51), (26, 59)):
        p.polygon([(sx_t, sy_t), (sx_t + 9, sy_t + 2), (sx_t + 2, sy_t + 6)], fill=stripe)

    draw_paw(p, 52, 69, pal, 6, 4)

    if frame == 0:
        # 微微向右探着圆脑袋好奇看杯口
        draw_head(p, 50, 31, pal, expr='wide', look=1)
        # 短胖自然的右前爪（只伸出短短 14px，轻轻搭过杯沿沾到液面！）
        arm = [(58, 43), (67, 40), (74, 46)]
        draw_limb(p, arm, ink, orange, 9, 5)
        draw_paw(p, 74, 47, pal, 5, 3)
        p.rectangle((68, 48, 82, 52), fill=(0, 0, 0, 0))
        # 杯口微弱水花与涟漪
        p.line([(69, 47), (80, 47)], fill=pal['spark'], width=1)
        p.rectangle((79, 40, 80, 42), fill=pal['water'])
        p.rectangle((82, 43, 83, 44), fill=pal['spark'])
    elif frame == 1:
        # 收回小爪吐粉舌开心舔舔
        draw_head(p, 47, 31, pal, expr='blep', look=1)
        arm = [(54, 46), (59, 42), (54, 39)]
        draw_limb(p, arm, ink, orange, 9, 5)
        draw_paw(p, 54, 39, pal, 5, 4)
        p.rectangle((58, 44, 59, 46), fill=pal['water'])
        p.line([(68, 20), (72, 18)], fill=pal['spark'], width=1)
        p.line([(70, 24), (74, 24)], fill=pal['spark'], width=1)
    else:
        # 帧 2：满足眯眼端坐收尾（乖乖收好双爪 + 头顶小爱心）
        draw_head(p, 46, 31, pal, expr='happy', look=0)
        draw_paw(p, 38, 69, pal, 6, 4)
        p.polygon([(42, 10), (42, 7), (44, 5), (47, 7), (50, 5), (52, 7), (52, 10), (47, 15)], fill=pal['heart'])
        p.point((44, 8), fill=pal['spark'])
    return img


def pose_mouse(frame, pal):
    """蹲在鼠标上方/旁，伸爪一下一下拨弄三模鼠标（100x84）。鼠标落在画布右下 (66, 68)。"""
    img = Image.new('RGBA', (100, 84))
    p = ImageDraw.Draw(img)
    ink, coat, orange, stripe, milk = pal['ink'], pal['coat'], pal['orange'], pal['stripe'], pal['milk']

    # 兴奋高翘微弯的尾巴
    tx = 16 if frame == 0 else 10
    tail = [(28, 46), (18, 36), (tx, 22), (tx + 6, 14)]
    draw_limb(p, tail, ink, coat, 11, 7)
    p.ellipse((tx + 2, 10, tx + 11, 18), fill=ink)
    p.ellipse((tx + 4, 12, tx + 9, 16), fill=milk)

    # 低伏蓄力小身子
    p.ellipse((18, 30, 68, 66), fill=ink)
    p.ellipse((20, 32, 66, 64), fill=coat)
    p.ellipse((24, 32, 62, 46), fill=orange)
    p.ellipse((34, 46, 58, 63), fill=milk)
    for sx_t in (28, 37, 46):
        p.polygon([(sx_t, 33), (sx_t + 5, 33), (sx_t + 2, 43)], fill=stripe)

    draw_paw(p, 38, 63, pal, 7, 4)
    draw_head(p, 50, 29, pal, expr='wide', look=1)

    if frame == 0:
        # 蓄力抬起小前爪准备拍鼠标
        arm = [(56, 46), (66, 48), (71, 53)]
        draw_limb(p, arm, ink, orange, 10, 6)
        draw_paw(p, 72, 54, pal, 6, 4)
    else:
        # 一爪向下拨中鼠标 + 可爱漫画动感线！
        arm = [(56, 48), (64, 58), (69, 66)]
        draw_limb(p, arm, ink, orange, 10, 6)
        draw_paw(p, 70, 67, pal, 6, 4)
        p.line([(79, 61), (84, 58)], fill=pal['spark'], width=2)
        p.line([(81, 67), (87, 67)], fill=pal['orange'], width=2)
        p.line([(79, 73), (84, 76)], fill=pal['spark'], width=2)
    return img


def pose_lamp(frame, pal):
    """站在红宝石台灯旁：frame 0 伸左爪坏笑推倒，frame 1 收爪端坐装无辜（96x84）。"""
    img = Image.new('RGBA', (96, 84))
    p = ImageDraw.Draw(img)
    ink, coat, orange, stripe, milk = pal['ink'], pal['coat'], pal['orange'], pal['stripe'], pal['milk']

    # 右侧卷尾
    tail = [(68, 62), (79, 57), (83, 46), (78, 37 if frame == 0 else 40)]
    draw_limb(p, tail, ink, coat, 10, 6)
    p.ellipse((74, (33 if frame == 0 else 36), 82, (41 if frame == 0 else 44)), fill=ink)
    p.ellipse((76, (35 if frame == 0 else 38), 80, (39 if frame == 0 else 42)), fill=milk)

    # 端坐圆身
    p.ellipse((32, 34, 74, 74), fill=ink)
    p.ellipse((34, 36, 72, 72), fill=coat)
    p.ellipse((38, 36, 70, 50), fill=orange)
    p.ellipse((38, 48, 60, 71), fill=milk)
    for sy_t in (44, 53, 62):
        p.polygon([(69, sy_t), (60, sy_t + 2), (67, sy_t + 6)], fill=stripe)

    draw_paw(p, 58, 72, pal, 6, 4)
    if frame == 0:
        draw_head(p, 48, 31, pal, expr='wide', look=-1)
        # 伸出犯罪小左爪往左一推！
        arm = [(40, 48), (24, 46), (14, 48)]
        draw_limb(p, arm, ink, orange, 10, 6)
        draw_paw(p, 13, 48, pal, 6, 4)
        # 推倒瞬间的动感线
        p.line([(4, 42), (8, 45)], fill=pal['spark'], width=2)
        p.line([(3, 50), (7, 50)], fill=pal['orange'], width=2)
        p.line([(4, 56), (8, 53)], fill=pal['spark'], width=2)
    else:
        draw_head(p, 49, 32, pal, expr='innocent', look=0)
        draw_paw(p, 42, 72, pal, 6, 4)
        # 头顶一个小问号/无辜小星光 ("不是我干的")
        p.line([(47, 10), (51, 10), (52, 12), (49, 15)], fill=pal['spark'], width=2)
        p.rectangle((48, 17, 50, 18), fill=pal['spark'])
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    specs = [
        ('cat-keyboard', 112, 76, 2, pose_keyboard),
        ('cat-coffee', 96, 80, 3, pose_coffee),
        ('cat-mouse', 100, 84, 2, pose_mouse),
        ('cat-lamp', 96, 84, 2, pose_lamp),
    ]
    for night in (False, True):
        pal = palette(night)
        suffix = '-night' if night else ''
        for name, fw, fh, nframes, fn in specs:
            strip = Image.new('RGBA', (fw * nframes, fh))
            for f in range(nframes):
                strip.paste(fn(f, pal), (fw * f, 0))
            strip.save(OUT / f'{name}{suffix}.png', optimize=True)
    print('Generated playful animated cat sprite pairs (day & night).')


if __name__ == '__main__':
    main()
