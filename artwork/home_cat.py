"""只剩 ~ 时，猫把尾巴绕在身前。第二帧是醒来时的样子。"""
from pathlib import Path
from PIL import Image, ImageDraw

def pose(awake):
    image = Image.new('RGBA', (84,64))
    pen = ImageDraw.Draw(image)
    ink, stripe = '#25192c', '#a13b2a'
    coat, orange, milk = '#ed7939', '#ffa74d', '#ffe3ac'
    def oval(bounds, color):
        pen.ellipse(bounds, color)
    def shape(points, color):
        pen.polygon(points, color)
    def stroke(points, color, width=1):
        pen.line(points, color, width)

    # 弯成半月的脊背
    oval((14,13,78,58), ink)
    oval((16,15,76,56), orange)
    oval((22,18,76,56), coat)
    oval((26,25,65,54), stripe)
    oval((25,30,58,53), milk)
    for x,y in ((39,16),(48,15),(57,17),(66,21)):
        shape([(x,y),(x+5,y+1),(x+3,y+9),(x+1,y+4)],stripe)
    # 耳朵
    shape([(9,36),(8,19),(12,19),(20,25),(31,24),(40,18),(42,20),(41,39)],ink)
    shape([(11,34),(10,21),(22,28),(32,26),(40,21),(39,37)],coat)
    shape([(12,30),(12,25),(18,30)],stripe)
    shape([(33,28),(39,24),(38,32)],stripe)
    oval((7,24,43,49),ink)
    oval((9,26,41,48),orange)
    oval((11,33,39,48),milk)
    for x in (19,24,29):
        stroke([(x,26),(x,32 if x==24 else 30)],stripe,2)
    for x in (13,29):
        if awake:
            oval((x,32,x+6,39),ink)
            pen.rectangle((x+1,33,x+3,35),milk)
        else:
            stroke([(x,36),(x+2,38),(x+5,38),(x+7,36)],ink,2)
        stroke([(x,40),(x+3,40)],'#fd8760')
    shape([(22,39),(27,39),(24,42)],stripe)
    stroke([(21,43),(23,43),(24,42),(25,43),(28,43)],ink)
    for x,d in ((9,-1),(41,1)):
        stroke([(x,38),(x+d*7,37)],ink)
        stroke([(x,41),(x+d*6,42)],ink)
    # 前爪和环抱的条纹尾巴
    for x in (10,25):
        oval((x,44,x+14,52),ink)
        oval((x+1,45,x+12,50),milk)
        stroke([(x+6,49),(x+6,50)],stripe)
    tail=[(73,36),(71,42),(67,47),(60,51),(52,53),(40,54),(26,54)]
    for color,w in ((ink,14),(stripe,11),(coat,8)):
        stroke(tail,color,w)
    for x in (37,47,56):
        stroke([(x-1,50),(x+1,55)],stripe,3)
    oval((16,48,34,60),ink)
    oval((18,49,34,59),milk)
    if awake:
        shape([(13,9),(13,5),(16,3),(20,6),(24,3),(27,5),(27,9),(20,15)],'#ff714b')
        stroke([(15,6),(17,6)],milk,2)
    return image

strip = Image.new('RGBA',(168,64))
strip.paste(pose(False),(0,0))
strip.paste(pose(True),(84,0))
strip.save(Path(__file__).resolve().parents[1]/'static/art/home-cat.png',optimize=True)
