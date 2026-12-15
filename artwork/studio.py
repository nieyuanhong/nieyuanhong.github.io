"""绘制个人站首页。尺寸与 site.css 的工作台、光标坐标相匹配。"""
from pathlib import Path
from math import sin, hypot
from random import Random
from PIL import Image, ImageDraw, ImageColor, ImageChops

out = Path(__file__).resolve().parent.parent / 'static' / 'art' / 'world'
W, H = 800, 232

def c(day, dusk):
    return '#' + (dusk if night else day)

def mix(a, b, t):
    return tuple(round(i + (j - i) * t) for i, j in zip(ImageColor.getrgb(a),ImageColor.getrgb(b)))

def box(x,y,w,h,col):
    if min(w,h)>0:
        pen.rectangle((x,y,x+w-1,y+h-1),fill=col)

def line(p,col,w=1):
    pen.line(p,fill=col,width=w)

def poly(p,col):
    pen.polygon(p,fill=col)

def oval(x,y,w,h,col):
    pen.ellipse((x,y,x+w-1,y+h-1),fill=col)

def roundbox(x,y,w,h,r,col):
    pen.rounded_rectangle((x,y,x+w-1,y+h-1),radius=r,fill=col)

def glow(x,y,rx,ry,color,strength):
    # 光晕必须作为半透明颜色合成，而非将颜色粘贴到透明画布上。
    mask=Image.new("L",(2*rx+1,2*ry+1))
    mask.putdata([round(255*strength*max(0,1-hypot((a-rx)/rx,(b-ry)/ry))**1.6)
                  for b in range(2*ry+1) for a in range(2*rx+1)])
    light=Image.new("RGBA",mask.size,color)
    light.putalpha(mask)
    canvas.alpha_composite(light,(x-rx,y-ry))

def pine(x,y,h,col,glint):
    box(x,y-h,1,h,col)
    if h < 8:
        box(x-1,y-h//2,3,h//2,col)
        return
    for k in range(4):
        level=y-h+round(h*(.32+.19*k))
        half=max(1,round(h*(.07+.03*k)))
        tip=level-round(h*.28)
        poly([(x,tip),(x+half,level),(x,level-1),(x-half,level)],col)
        line([(x-1,tip+3),(x-half,level)],glint)
        box(x-half+1,level,half,2,col)


def view():
    # 天空、远处的雪峰和湖面
    for y in range(150):
        box(0,y,W,1,mix(c('78c5df','132442'),c('ffedb0','b97888'),min(y/97,1)))
    if night:
        for _ in range(140):
            x,y=rand(250,680),rand(1,80)
            box(x,y,1,1,choose(['#c1e5ff','#9293c3','#8695b2']))
        for x,y in [(388,18),(477,38),(492,18),(398,52),(553,27),(647,15),(596,23)]:
            box(x-2,y,5,1,'#8da4d5')
            box(x,y-2,1,5,'#8da4d5')
            box(x,y,1,1,'#ffefc6')
    if not night:
        glow(449,49,80,78,'#fff6c8',.72)
    for x,y,w,h in [(322,30,72,11),(464,62,93,10),(486,21,79,12),(570,39,67,11),(621,19,68,14),(381,46,34,4)]:
        cloud=c('fff8e4','605887')
        for i in range(2,w-4,4):
            r=round(h*(sin(3.14*i/w)+.08)*rand(5,10)/10)
            oval(x+i-r,y-r*2,r*2+3,r*2,cloud)
        box(x-3,y-4,w+7,4,cloud)
        box(x+8,y,w-10,2,c('ffe5cc','776288'))
        for i in range(5):box(x+rand(-10,w),y+rand(1,7),rand(5,19),1,cloud)
    if not night:
        oval(432,30,36,36,'#fffbd4')
    for x,y,w in [(406,55,39),(419,58,13),(458,49,24),(456,52,37)]:
        box(x,y,w,1,c('fff6d0','9480a4'))
    def ridge(pts,shade,snow=False):
        saved=None
        for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
            if x0>=680 and saved is None:
                saved=rand.__self__.getstate()
            for x in range(x0,x1):
                y=round(y0+(y1-y0)*(x-x0)/(x1-x0)+sin(x*.42)*1.5+sin(x*.82)*.66+rand(-1,1))
                box(x,y,1,131-y,shade)
                if snow:
                    lit=(y1>y0)==(x<450)
                    q=round((96-y)*.44 + 3*sin(x*.28)+rand(-2,2))
                    box(x,y,1,q,c('fff6e0','cfb6d8') if lit else c('b4d8df','7c80ac'))
                    if q>3:
                        line((x,y+q,x+(4 if lit else -4),y+q+6),c('afd0d0','73759a') if lit else shade)
        if saved is not None:
            rand.__self__.setstate(saved)
    ridge([(270,77),(360,62),(375,75),(401,48),(434,81),(445,71),(462,79),(494,43),(507,54),(519,42),(553,87),(597,57),(657,81),(684,50),(704,62),(724,48),(743,68),(761,58),(780,72),(800,65)],c('75aabb','536294'),True)
    ridge([(270,80),(380,64),(427,91),(445,82),(457,92),(495,71),(514,81),(556,53),(592,98),(664,71),(685,83),(710,79),(739,95),(767,73),(800,87)],c('5296a0','394876'))
    ridge([(270,92),(379,86),(432,101),(461,108),(480,101),(525,87),(538,90),(590,72),(627,73),(680,98),(709,89),(745,99),(772,90),(800,99)],c('397d88','2d3c64'))
    for x in range(300,690):
        v=int(117-abs(454-x)*.15+sin(x*.13))
        box(x,v,1,128-v,c('285f6b','1a2d52'))
        if rand(1,3)==1:
            pine(x,v+1,rand(2,7),c('285f6b','1a2d52'),c('3f8384','2c3f61'))
    saved=rand.__self__.getstate()
    for x in range(690,800):
        v=round(82+(x-690)*.08+sin(x*.13))
        box(x,v,1,128-v,c('285f6b','1a2d52'))
        if rand(1,3)==1:
            pine(x,v+1,rand(2,7),c('285f6b','1a2d52'),c('3f8384','2c3f61'))
    rand.__self__.setstate(saved)
    for y in range(118,151):
        box(300,y,500,1,mix(c('f9df99','a984a0'),c('57a7a2','394976'),(y-118)/33))
    for i in range(200):
        x,y=rand(336,680),rand(118,149)
        if abs(x-448)<rand(5,24): col=c('fff7bc','ffe3ad')
        else: col=choose([c('4b979e','47537c'),c('ffedbd','a787a4'),c('add1b7','616a93')])
        box(x,y,rand(2,14),1,col)
    for x in range(345,680):
        if not 423<x<487:
            h=max(1,round((abs(x-453)-25)*.29))
            box(x,128-h,1,h+2,c('275c61','192c49'))
            if x%4==0:
                pine(x,130-h,rand(5,13),c('25535b','172944'),c('3e7471','223857'))
    for x,h in [(351,65),(374,58),(385,41),(395,25),(498,37),(506,51),(516,34),(661,61),(676,74)]:
        pine(x,144,h,c('1a454b','132138'),c('2f6660','273752'))
    if not night:
        for x,y,r in [(471,34,4),(485,28,3),(476,25,2)]:
            line([x-r,y-1,x-1,y,x,y+2,x+1,y,x+r,y-1],'#416174')


def window():
    # 窗框与背光的木墙。台灯之后的墙面只保留大块明暗。
    for x, w in [(507,8),(669,15)]:
        box(x-2,0,w+4,152,wood0)
        box(x,0,w,150,wood1)
        box(x,0,2,149,wood3)
        box(x+w-2,0,1,149,wood2)
    box(685,0,115,152,c('815043','30243a'))
    for x in (685,723,761,799):
        box(x,0,2,151,c('643b36','221f35'))
        box(x+2,0,2,151,c('945e47','3e293d'))
    for x,y,h in [(691,18,32),(693,15,12),(714,85,45),(733,102,25),
                  (736,129,11),(767,0,29),(786,62,33),(783,87,11)]:
        box(x,y,1,h,c('734339','2a2236'))
    # 窗台和桌子是两个分开的平面。
    for y,h,col in [(139,2,wood0),(141,4,wood4),(145,4,wood2),(149,5,wood0)]:
        box(280,y,408,h,col)
    box(688,142,112,12,wood0)
    box(688,143,112,2,wood2)


# 正对显示器。x、y 是物体近边落在桌上的像素坐标；以该处的像素
# 为单位向远处或向上量。所有纵深边都指向同一消失点。
def project(x, y, back=0, up=0):
    scale = 400 / (400 + back)
    return (round(585 + (x - 585)*scale), round(72 + (y - 72 - up)*scale))


def top(left, right, y, near, far, height, color):
    poly([project(left,y,near,height),project(right,y,near,height),
          project(right,y,far,height),project(left,y,far,height)],color)


def side(x, y, near, far, low, high, color):
    poly([project(x,y,near,low),project(x,y,far,low),
          project(x,y,far,high),project(x,y,near,high)],color)


def desk():
    # 桌板、窗棂的投影和少量木纹。避免纹理吞掉物件的轮廓。
    box(0,154,W,72,c('d59962','774044'))
    box(0,154,W,4,c('ab6945','542f3a'))
    if not night:
        for a,b in [(266,498),(517,662)]:
            poly([(a,154),(b,154),(b-104,226),(a-104,226)],'#f6cb85')
    for y in (171,195,224):
        box(0,y,W,1,c('b97951','582f3d'))
        box(0,y+1,W,1,c('edb779','954b43'))
    for x,y,w in [(403,163,42),(457,163,16),(386,167,27),(426,179,12),
                  (365,182,43),(491,185,16),(653,167,20),(674,163,20),
                  (395,203,21),(419,203,7),(368,216,19),(389,218,28),
                  (478,221,43),(640,222,40),(704,220,17),(774,175,18)]:
        box(x,y,w,1,c('c78954','67343d'))
        box(x-2,y+1,int(w*.55),1,c('ecb67a','8d5044'))
    box(0,226,W,2,wood4)
    box(0,228,W,4,wood1)
    box(0,231,W,1,wood0)


def computer():
    # 主机、支座和显示器正对观察者，两侧不能再画出一整块侧板。
    shadow=c('a26145','47293a')
    roundbox(502,174,161,10,5,shadow)
    for x in (517,640):
        box(x,177,13,5,ink)
        box(x+1,179,10,2,case4)
    top(509,661,179,0,100,24,ink)
    top(511,659,179,0,92,23,case2)
    top(513,657,179,0,67,23,case1)
    roundbox(509,153,153,27,4,ink)
    roundbox(511,155,149,23,2,case2)
    box(512,155,147,20,case1)
    box(513,155,145,2,case0)
    box(518,160,25,12,case2)
    box(520,162,9,8,case4)
    box(521,162,7,6,case0)
    box(522,164,6,4,case1)
    box(533,164,7,4,case4)
    box(534,165,4,2,'#a8f983')
    for x in range(549,573,4):
        box(x,160,2,11,case4)
        box(x+2,161,1,11,case0)
    # 软驱、拨片和独立的橙红色退盘键
    roundbox(581,157,74,17,2,case3)
    box(582,158,72,14,case2)
    box(583,158,70,2,case0)
    box(585,161,53,6,case4)
    box(586,162,51,4,ink)
    box(586,167,51,1,case0)
    box(586,169,5,2,case4)
    roundbox(640,160,13,12,2,ink)
    box(641,161,11,9,c('df5026','d24729'))
    box(641,161,11,1,c('ff9458','ffa046'))
    poly([(643,166),(646,163),(649,166)],'#fff3c5')
    box(643,168,7,1,'#fff3c5')
    # 玻璃显像管和机壳
    roundbox(539,146,92,8,3,case3)
    roundbox(545,142,81,11,3,ink)
    box(547,147,77,4,case3)
    box(550,149,71,2,case2)
    roundbox(531,57,108,92,8,ink)
    roundbox(533,59,104,88,7,case1)
    roundbox(534,60,101,84,6,case0)
    roundbox(535,62,99,82,6,case1)
    box(635,65,2,76,case2)
    box(538,145,94,2,case3)

    roundbox(539,65,92,68,6,case0)
    roundbox(539,65,92,67,6,case3)
    roundbox(541,67,88,63,6,case4)
    roundbox(543,69,84,60,6,ink)
    roundbox(545,70,80,57,6,'#0c2930')
    roundbox(546,72,78,54,5,'#103d3d')
    glow(583,98,53,36,'#067969',.52 if night else .38)
    for y in range(77,124,3):
        box(547,y,76,1,'#164843')
    poly([548,76,554,72,574,72,550,96,548,94],c('305656','214d4b'))
    poly([552,98,576,74,582,74,553,103],c('2a524f','1c4745'))
    # 命令、光标和灯号由页面按挂载状态叠加。
    # 小徽标、旋钮、状态灯
    for i,col in enumerate(['#33867a','#f3ad51','#dc623e']):
        box(541+3*i,137,3,5,col)
    for x in range(558,578,3):box(x,139,1,4,case3)
    box(604,136,12,6,case3)
    box(605,137,9,4,case4)
    box(608,137,3,4,case2)
    box(620,136,9,6,case4)
    box(622,138,5,2,'#a6fb8c')
    if night:
        glow(581,100,89,70,'#2fc3a7',.16)
        glow(626,139,8,7,'#a5ff97',.42)


def keyboard():
    # 键盘下沿和空格键与主机平行，各排键帽依次缩短。
    y=215
    roundbox(500,210,166,8,3,c('975841','452637'))
    line([(581,198),(581,187),(576,184),(573,181),(573,179)],ink,2)
    top(505,665,y,0,78,5,ink)
    top(508,662,y,0,73,4,case1)
    box(505,210,161,6,ink)
    box(507,210,157,4,case3)
    box(508,210,155,2,case2)
    for row in range(5):
        depth = 4 + 13*row
        # 左右修饰键和空格键的宽度按键位分配。
        widths = [[12,11,11,58,11,11,11,10,11],
                  [19]+[9]*12+[19],
                  [15]+[9]*12+[23],
                  [13]+[9]*13+[16],
                  [10]+[9]*13+[19]][row]
        x = 512
        for k,width in enumerate(widths):
            key = case1
            if k == 0 or k == len(widths)-1 or (row==0 and k!=3):
                key=case2
            if (row==4 and k==0) or (row==2 and k==len(widths)-1):
                key=c('df6a42','cf5b3d')
            top(x,x+width,y,depth,depth+13,5,case4)
            top(x+1,x+width-1,y,depth+3,depth+12,5,key)
            a,b=project(x+1,y,depth+11,5),project(x+width-1,y,depth+11,5)
            line([a,b],case0)
            x+=width

def mouse_cable():
    # Python 蓝黄双色缠绕小蛇鼠标线：从主机后方绕到鼠标，近看能见到蛇眼与小舌头。
    pts=[(661,174),(672,174),(684,173),(692,176),(696,181),(693,186),(685,190)]
    line(pts,ink,5)
    py_blue=c('3776ab','4a8fc8')
    py_yellow=c('f4c542','ffcf4d')
    for i in range(len(pts)-1):
        col=py_blue if i%2==0 else py_yellow
        line([pts[i],pts[i+1]],col,3)
    # 细微蛇纹高光与鼠标端小蛇头（像素眼 + 红信子）
    box(667,173,3,1,'#7bb6e6')
    box(682,172,3,1,'#fff0a8')
    oval(691,178,7,6,ink)
    oval(692,179,5,4,py_blue)
    box(694,179,1,1,'#fff7d6')
    box(696,181,2,1,c('e44b3c','ff6654'))
    box(698,180,1,1,c('e44b3c','ff6654'))
    box(698,182,1,1,c('e44b3c','ff6654'))

def mouse():
    oval(671,197,31,12,c('975841','452637'))
    oval(672,187,26,21,ink)
    oval(674,188,22,17,case3)
    oval(674,188,20,15,case1)
    oval(675,189,17,11,case0)
    line([(682,188),(684,195)],case4)
    line([(674,196),(694,196)],case4)


def lamp():
    # 直立柱黄铜台灯 + 钻石切割红宝石水晶灯体（Ruby 经典宝石切面）
    cx = 746
    brass_dark = c('5b4534', '3a2a2f')
    brass_mid = c('a97d49', '7e593e')
    brass_lit = c('f0c97a', 'dba55c')
    # 沿用 Ruby 官方红宝石色阶：深酒红 → 经典猩红 → 亮宝石红 → 粉珊瑚高光
    ruby_deep = c('7e110b', '5a0c14')
    ruby_dark = c('a81b18', '8a141b')
    ruby_mid = c('cf251f', 'd92323')
    ruby_bright = c('e62923', 'f23d38')
    ruby_lit = c('f67568', 'ff7a6b')
    ruby_glint = c('fcb19d', 'ffd0c2')

    # 桌面阴影与阶梯式复古黄铜底座
    oval(cx - 24, 167, 48, 9, c('995846', '47293a'))
    roundbox(cx - 20, 161, 40, 11, 4, ink)
    roundbox(cx - 18, 162, 36, 8, 3, brass_dark)
    box(cx - 16, 162, 32, 4, brass_mid)
    box(cx - 14, 162, 18, 2, brass_lit)
    roundbox(cx - 11, 156, 22, 8, 3, ink)
    roundbox(cx - 9, 157, 18, 6, 2, brass_mid)
    box(cx - 7, 157, 10, 2, brass_lit)

    # 细直立黄铜灯柱 + 装饰环 + 复古拉绳小开关
    box(cx - 4, 115, 8, 43, ink)
    box(cx - 2, 116, 4, 41, brass_mid)
    box(cx - 2, 116, 1, 41, brass_lit)
    box(cx + 1, 116, 1, 41, brass_dark)
    for ry in (125, 149):
        box(cx - 5, ry, 10, 4, ink)
        box(cx - 4, ry + 1, 8, 2, brass_mid)
        box(cx - 3, ry + 1, 4, 1, brass_lit)

    # 拉绳小开关（从宝石托座右侧垂下）
    for py in range(119, 134, 2):
        box(cx + 9, py, 1, 1, ink)
        box(cx + 9, py + 1, 1, 1, brass_lit)
    box(cx + 7, 133, 5, 6, ink)
    box(cx + 8, 134, 3, 4, brass_mid)
    box(cx + 8, 134, 1, 2, brass_lit)

    # 经典钻石切割红宝石（宽冠腰 y=80 + 平顶台面 y=65 + 向下收尖亭部 y=116）
    y_top, y_mid, y_tip = 65, 80, 116
    # 2px 外描边轮廓
    poly([
        (cx - 17, y_top - 2), (cx + 17, y_top - 2),
        (cx + 30, y_mid), (cx + 2, y_tip + 2),
        (cx - 2, y_tip + 2), (cx - 30, y_mid),
    ], ink)
    # 宝石内部底色
    poly([
        (cx - 16, y_top), (cx + 16, y_top),
        (cx + 28, y_mid), (cx, y_tip),
        (cx - 28, y_mid),
    ], ruby_mid)

    # 1) 上半部冠面（四个斜切梯形/三角形切面）
    # 左肩亮粉珊瑚切面
    poly([(cx - 16, y_top), (cx - 8, y_top), (cx - 13, y_mid), (cx - 28, y_mid)], ruby_glint)
    # 中央偏左亮冠面（平顶台面主反光）
    poly([(cx - 8, y_top), (cx + 8, y_top), (cx + 12, y_mid), (cx - 13, y_mid)], ruby_lit)
    # 冠面中央三角形折光（经典钻石 W 形棱线）
    poly([(cx - 8, y_top), (cx + 8, y_top), (cx, y_mid)], ruby_bright)
    # 右肩深红切面
    poly([(cx + 8, y_top), (cx + 16, y_top), (cx + 28, y_mid), (cx + 12, y_mid)], ruby_dark)

    # 2) 下半部亭部（宽腰向下收尖，典型三/五瓣钻石切面）
    # 左侧亭面（亮红）
    poly([(cx - 28, y_mid), (cx - 13, y_mid), (cx, y_tip)], ruby_bright)
    # 中央大三角亭面（最通透的核心切面；夜间透出暖金红光芯）
    poly([(cx - 13, y_mid), (cx + 12, y_mid), (cx, y_tip)], ruby_lit if night else ruby_mid)
    if night:
        poly([(cx - 8, y_mid + 2), (cx + 8, y_mid + 2), (cx, y_tip - 5)], '#ffbb94')
        poly([(cx - 4, y_mid + 4), (cx + 4, y_mid + 4), (cx, y_tip - 12)], '#ffebd2')
    # 右侧亭面（深酒红暗面，拉出立体宝石折光）
    poly([(cx + 12, y_mid), (cx + 28, y_mid), (cx, y_tip)], ruby_deep)
    # 右下细分折光小三角
    poly([(cx + 12, y_mid), (cx + 20, y_mid), (cx, y_tip)], ruby_dark)

    # 3) 锐利的钻石棱线与星芒反光
    line([(cx - 28, y_mid), (cx + 28, y_mid)], ruby_glint, 1)
    line([(cx - 15, y_top), (cx + 15, y_top)], '#ffe4dc', 1)
    line([(cx - 8, y_top), (cx - 13, y_mid), (cx, y_tip)], ruby_glint, 1)
    line([(cx + 8, y_top), (cx + 12, y_mid), (cx, y_tip)], ruby_deep, 1)
    line([(cx - 8, y_top), (cx, y_mid), (cx + 8, y_top)], '#ffd8ce', 1)
    # 左上冠面十字星芒闪光
    box(cx - 17, y_top + 6, 2, 2, '#fff8f6')
    box(cx - 16, y_top + 3, 1, 8, '#fff8f6')
    box(cx - 20, y_top + 7, 8, 1, '#fff8f6')

    # 4) 承托宝石尖端的黄铜三爪灯托（把钻石稳稳接在直立灯柱上）
    poly([(cx - 10, 111), (cx + 10, 111), (cx + 6, 119), (cx - 6, 119)], ink)
    poly([(cx - 8, 112), (cx + 8, 112), (cx + 5, 118), (cx - 5, 118)], brass_mid)
    box(cx - 7, 112, 7, 2, brass_lit)
    # 左右小金属卡爪抱住宝石底侧
    line([(cx - 10, 111), (cx - 12, 106)], ink, 3)
    line([(cx - 10, 111), (cx - 11, 107)], brass_lit, 1)
    line([(cx + 10, 111), (cx + 12, 106)], ink, 3)
    line([(cx + 10, 111), (cx + 11, 107)], brass_mid, 1)

    if night:
        glow(cx, 88, 76, 68, '#ff454a', .40)
        glow(cx - 6, 148, 104, 68, '#f8882c', .42)
        glow(cx, 88, 28, 24, '#ffd4b8', .66)

def manuals():
    # 精装手册，书脊朝外。封面、书页与封底采用同一投影，
    # 上册直接落在下册的封面，左侧露出切口。
    y=214
    top(717,790,y+2,-5,46,0,c('945543','49283a'))
    def volume(left, width, depth, bottom, thick, cloth, light, dark):
        right=left+width
        high=bottom+thick
        side(left,y,0,depth,bottom,high,ink)
        side(left,y,1,depth-2,bottom+1,high-1,cloth)
        side(left,y,7,depth-4,bottom+2,high-2,case2)
        side(left,y,7,depth-4,bottom+3,high-3,case0)
        side(left,y,7,depth-4,bottom+4,high-4,case1)
        top(left,right,y,0,depth,high,ink)
        top(left+2,right-1,y,1,depth-3,high,light)
        top(left+2,right-1,y,6,10,high,cloth)
        # 圆书脊、压线与短书标
        box(left,y-high,width+1,thick+1,ink)
        box(left+1,y-high+1,width-1,thick-1,cloth)
        box(left+2,y-high+1,width-3,1,light)
        box(left+1,y-bottom-2,width-1,2,dark)
        for x in [left+6,right-7]:
            box(x,y-high+1,2,thick-2,case2)
        box(left+13,y-high+3,16,thick-6,case1)
        box(left+15,y-high+4,11,1,dark)
    volume(719,69,55,0,11,c('904137','753446'),c('c56040','bb5441'),c('642f33','43223b'))
    volume(715,65,49,11,10,c('286263','204154'),c('4f9281','386061'),c('21464c','1f283f'))
    for x in (736,744,752):
        top(x,x+6,y,19,29,21,case1)


def fern():
    # 窗台上只放一盆阔叶植物。
    oval(383,141,49,4,wood2)
    dark=c('1d4b43','172e3f')
    leaf=c('427d51','275052')
    lit=c('8cb952','487b64')
    # 左右枝叶成簇，留出叶脉与窗外的负形。
    for branch in [[(404,125),(402,106),(409,96)],[(406,124),(416,106),(426,100)],
                   [(404,123),(394,111),(384,108)],[(408,125),(422,116),(433,116)]]:
        line(branch,dark,3)
    for shape in [
        [(402,108),(397,103),(397,96),(401,88),(409,85),(411,96),(407,104)],
        [(413,110),(413,101),(418,95),(432,93),(428,103),(422,108)],
        [(399,116),(389,115),(383,112),(377,101),(388,101),(397,107)],
        [(414,121),(418,114),(426,111),(436,111),(441,117),(430,121)],
        [(407,123),(401,116),(402,109),(408,102),(412,108),(412,115)]]:
        poly(shape,dark)
        a,b,d,e=shape[:4]
        poly([a,b,d,e],leaf)
        line([b,d,e],lit,2)
        line([a,e],leaf)
    poly([(388,124),(423,124),(419,144),(393,144)],ink)
    poly([(390,125),(421,125),(417,142),(395,142)],c('ad5138','743243'))
    poly([(392,128),(410,128),(409,142),(395,142)],c('e58448','aa503f'))
    roundbox(386,121,39,8,2,ink)
    box(388,122,35,5,c('ca623c','96443f'))
    box(388,122,24,4,c('ffa961','d97a4e'))
    # 花盆上极小的 node_modules 绿色六边形小标
    poly([(405,131),(409,133),(409,137),(405,139),(401,137),(401,133)],ink)
    poly([(405,132),(408,134),(408,136),(405,138),(402,136),(402,134)],c('68a84d','56944b'))


def coffee():
    # 搪瓷杯。杯柄内透出桌面，杯口弧度与俯视角相应。
    x=459
    oval(x-23,184,48,10,c('a06145','552d3b'))
    roundbox(x-31,161,20,22,7,ink)
    roundbox(x-29,163,16,18,6,case1)
    roundbox(x-26,166,10,12,4,ink)
    roundbox(x-25,167,9,10,3,c('e4a965','774044'))
    roundbox(x-18,156,37,36,7,ink)
    roundbox(x-16,157,33,33,6,case2)
    roundbox(x-16,159,27,30,5,case0)
    box(x-15,166,31,2,c('337376','2e434f'))
    box(x-14,184,29,2,c('337376','2e434f'))
    oval(x-19,151,39,13,ink)
    oval(x-17,152,35,10,c('397776','305460'))
    oval(x-15,153,31,8,case1)
    oval(x-13,156,27,5,wood0)
    box(x+3,157,6,1,wood2)
    # 杯身印上清晰的像素字 JAVA（3x5 像素字体）。
    jcol=c('b63d2a','d8563c')
    glyphs={
        'J':(1,1,1,5,2),
        'A':(2,5,7,5,5),
        'V':(5,5,5,5,2),
    }
    gx=x-11
    for ch in 'JAVA':
        for ry,bits in enumerate(glyphs[ch]):
            for rx in range(3):
                if bits & (4>>rx):
                    box(gx+rx,173+ry,1,1,jcol)
        gx+=5


def shell_prop():
    # 桌前的小像素海螺/贝壳（Shell = 命令行壳层，电脑卸掉后仍可点击打开终端）。
    sx,sy=475,202
    oval(sx-3,sy+11,24,6,c('a06145','4b2839'))
    # 螺旋贝壳外轮廓与暖奶白/珊瑚条纹
    poly([(sx+1,sy+13),(sx+2,sy+6),(sx+6,sy+2),(sx+12,sy+1),(sx+18,sy+4),
          (sx+20,sy+9),(sx+18,sy+14),(sx+8,sy+15)],ink)
    poly([(sx+2,sy+12),(sx+3,sy+7),(sx+7,sy+3),(sx+12,sy+2),(sx+17,sy+5),
          (sx+18,sy+9),(sx+16,sy+13),(sx+8,sy+14)],c('f9e6c4','d9b391'))
    poly([(sx+5,sy+4),(sx+12,sy+2),(sx+16,sy+5),(sx+11,sy+7)],c('fff8e6','f3d2ae'))
    # 螺旋纹与开口内侧珊瑚色
    line([(sx+8,sy+13),(sx+11,sy+8),(sx+15,sy+7),(sx+16,sy+10),(sx+12,sy+11)],c('c7684b','9c4c47'),1)
    poly([(sx+3,sy+12),(sx+6,sy+9),(sx+9,sy+13)],c('de7a59','a8534a'))
    box(sx+6,sy+5,2,1,c('3f8c89','4c9995'))
    box(sx+10,sy+4,2,1,c('3f8c89','4c9995'))


def lua_moon():
    # 夜间窗外的弯月（Lua），单独成层以便独立卸载。白天为空透明层。
    if not night:
        return
    glow(449,49,80,78,'#fbdfe1',.28)
    # 画出弯月并扣除右上角圆形，保留干净透明通道。
    moon=Image.new('RGBA',(W,H),(0,0,0,0))
    mp=ImageDraw.Draw(moon)
    mp.ellipse((432,30,468,66),fill='#ffefcb')
    mp.ellipse((441,26,472,57),fill=(0,0,0,0))
    canvas.alpha_composite(moon)
    # 湖面上的淡淡月影
    for x,y,w in [(441,123,12),(445,127,9),(438,132,14),(444,137,8),(447,143,6)]:
        box(x,y,w,1,'#ffe9b8')


def sky_grid():
    base=c('badbd6','19354b')
    edge=c('8cbfbe','25516a')
    dot=c('609c9f','41829a')
    box(0,0,684,150,base)
    for x in range(304,685,12):
        box(x,0,1,150,edge)
        for y in range(6,150,12):
            if x%48==16 and y%48==6:
                box(x-2,y,5,1,dot)
                box(x,y-2,1,5,dot)
    for y in range(6,150,12):
        box(0,y,685,1,edge)


def assembling():
    # 少量像素停留在山脚；与卸载时露出的底板网格对齐。
    for x,y,s in [(484,90,12),(472,102,12),(492,102,4),(472,90,5),
                  (460,114,6),(496,78,6),(457,97,3),(476,117,3)]:
        box(x,y,s,s,c('bde3d9','2e586b'))
        box(x,y+s-1,s,1,c('639d9c','509598'))
        box(x+s-1,y,1,s,c('639d9c','509598'))
    for x,y,n in [(462,100,5),(480,108,6),(489,79,4)]:
        box(x,y,n,n,c('ffcc71','ffb456'))








def setup(is_night):
    global night, ink, wood0, wood1, wood2, wood3, wood4, case0, case1, case2, case3, case4, rand, choose
    night=is_night
    rng=Random(613)
    rand,choose=rng.randint,rng.choice
    ink=c('282337','11162d')
    wood0=c('482c30','211a30'); wood1=c('82402f','3e2233')
    wood2=c('ae5f36','713235'); wood3=c('e09248','b65c37'); wood4=c('ffca71','ee9441')
    case0=c('fff1c5','f5c27a'); case1=c('f5d49b','e09753')
    case2=c('dba16e','a46042'); case3=c('a0674f','694044'); case4=c('59404a','37243a')

def blank():
    global canvas, pen
    canvas=Image.new('RGBA',(W,H))
    pen=ImageDraw.Draw(canvas)

def landscape():
    # 原画右边被墙遮住、下边被桌子遮住；延续山脊和湖面。
    for y in range(H):
        color=mix(c('78c5df','132442'),c('ffedb0','b97888'),min(y/97,1)) if y<118 else mix(c('f9df99','a984a0'),c('57a7a2','394976'),min((y-118)/33,1))
        box(0,y,W,1,color)
    view()
    # 用独立随机序列画水纹，避免矩形纹理平铺的周期性。
    water=Random(929)
    for y in range(150,H):
        box(300,y,500,1,mix(c('57a7a2','394976'),c('448e94','303f69'),(y-150)/180))
    for _ in range(850):
        x,y=water.randint(300,799),water.randint(118,231)
        if y<150 and x<690:
            continue
        color=water.choice([c('4b979e','47537c'),c('ffedbd','a787a4'),c('add1b7','616a93')])
        box(x,y,water.randint(2,14),1,color)
    # 湖岸从原有林地接出，树根落在岸上。
    poly([(632,140),(650,138),(670,137),(685,135),(700,132),(719,136),
          (741,138),(761,136),(782,137),(799,140),(799,146),(780,144),
          (758,145),(738,144),(718,146),(699,144),(680,146),(660,144),
          (640,146),(632,144)],c('275c61','192c49'))
    for x,h in [(704,38),(735,28),(777,43)]:
        pine(x,144,h,c('1a454b','132138'),c('2f6660','273752'))
    assembling()

def grid_background():
    sky_grid()
    base=c('badbd6','19354b'); edge=c('8cbfbe','25516a'); dot=c('609c9f','41829a')
    box(684,0,116,150,base)
    box(0,150,800,82,base)
    for x in range(688,800,12):
        box(x,0,1,232,edge)
        for y in range(6,232,48):
            if x%48==16:
                box(x-2,y,5,1,dot); box(x,y-2,1,5,dot)
    for x in range(304,688,12):
        box(x,150,1,82,edge)
    for y in range(6,232,12):
        if y>=150: box(0,y,800,1,edge)
        else: box(685,y,115,1,edge)

def veil_mask():
    mask=Image.new('L',(W,H))
    def amount(x,y):
        f=min(1,max(0,(x-305+max(0,y-95)*.29)/118))
        return round(255*f*f*(3-2*f))
    mask.putdata([amount(x,y) for y in range(H) for x in range(W)])
    return mask

def save_layer(name, draw, background=False):
    blank()
    draw()
    mask=veil_mask()
    if background:
        matte=Image.new('RGBA',(W,H),c('f8f5e9','14253b'))
        matte.paste(canvas,(0,0),mask)
        matte.save(out / (name+suffix+'.png'),optimize=True)
    else:
        canvas.putalpha(ImageChops.multiply(canvas.getchannel('A'),mask))
        canvas.save(out / (name+suffix+'.png'),optimize=True)

def studio():
    window(); desk()

def light():
    if night: glow(738,148,150,120,'#ec681c',.38)
    lamp()

def machine():
    computer(); keyboard()

out.mkdir(parents=True,exist_ok=True)
for is_night in (False,True):
    setup(is_night)
    suffix='-night' if night else ''
    for name,draw,bg in [('landscape',landscape,True),('lua',lua_moon,False),('grid',grid_background,True),
                         ('studio',studio,False),('garden',fern,False),('lamp',light,False),
                         ('machine',machine,False),('cable',mouse_cable,False),('mouse',mouse,False),
                         ('library',manuals,False),('coffee',coffee,False),('shell',shell_prop,False)]:
        save_layer(name,draw,bg)
