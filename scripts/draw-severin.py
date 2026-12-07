"""Regenerate the original Severin pixel atlases with Pillow."""
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[1] / "public" / "severin"
out.mkdir(exist_ok=True)
ground = Image.new("RGBA", (384, 32))
palette = [("#252b37","#3a414c","#566172"),("#343946","#454b58","#626977"),
           ("#403a43","#544956","#695a61"),("#475354","#5b6b68","#778781"),
           ("#3a443e","#51594d","#777767"),("#635452","#796961","#a9947a")]
for i,(base,mid,light) in enumerate(palette):
    mask = Image.new("1",(64,32))
    ImageDraw.Draw(mask).polygon([(0,15),(31,0),(63,15),(32,31)],fill=1)
    tile = Image.new("RGBA",(64,32),base)
    ink = ImageDraw.Draw(tile)
    noise = Random(107+i)
    if i:
        ink.line([(0,15),(31,0),(63,15)],fill=mid)
        ink.line([(0,15),(32,31),(63,15)],fill="#292c36")
    if i in (2,4,5):
        for x in range(-48,65,16):
            ink.line((x,0,x+64,32),fill=mid)
    for _ in range(84):
        x,y=noise.randrange(64),noise.randrange(32)
        ink.line((x,y,x+noise.randrange(1,4),y),fill=noise.choice([mid,mid,light,base]))
    ground.paste(tile,(i*64,0),mask)
ground.save(out/"ground.png")

people = Image.new("RGBA",(512,384))
outfits = [("#ae7446","#e3aa65","#393346","#b3a68e"),("#6b3d59","#aa657e","#382b3d","#665567"),
           ("#396461","#8eb8a8","#28384a","#b8c5c6"),("#555477","#9196ab","#282735","#6e757d"),
           ("#624c39","#b68d5e","#443834","#646b5b"),("#3d5267","#80a6b0","#232835","#65798b"),
           ("#554748","#867979","#312d36","#a3a2a3"),("#5a413f","#b47762","#362a3b","#ae8780")]
for row,(dark,coat,pants,cap) in enumerate(outfits):
    for direction in range(4):
        for frame,stride in enumerate((0,3,0,-3)):
            im=Image.new("RGBA",(32,48))
            d=ImageDraw.Draw(im)
            side=-1 if direction in (1,2) else 1
            bob=frame%2
            def poly(points, ink):
                d.polygon([(x,y+bob) for x,y in points],fill=ink)
            d.polygon([(6,43),(12,41),(23,41),(27,43),(22,46),(11,46)],fill="#161a27b0")
            for x,length in [(12,stride),(19,-stride)]:
                d.polygon([(x-2,28),(x+3,28),(x+3,36+length),(x+4,42+length),(x-4,42+length),(x-3,38+length)],fill=pants)
                d.line([(x-3,42+length),(x+4,42+length)],fill="#121620",width=2)
            poly([(10,13),(19,13),(24,17),(25,27),(22,29),(22,34),(9,34),(9,29),(6,28),(7,20)],"#202230")
            poly([(11,15),(20,14),(23,18),(22,30),(19,33),(10,32),(9,23)],coat)
            poly([(11,16),(15,19),(14,31),(10,31),(9,22)],dark)
            d.line([(18,17+bob),(19,31+bob)],fill=dark)
            poly([(8,20),(11,19),(11+side,28+stride//2),(9+side,31+stride//2),(6+side,28+stride//2)],dark)
            poly([(21,18),(24,20),(25,26-stride//2),(23,29-stride//2),(21,27-stride//2)],coat)
            poly([(11,7),(14,4),(20,4),(23,8),(22,13),(19,16),(13,15),(10,12)],"#46303a" if direction>1 else "#ba8b73")
            poly([(10,9),(10,6),(13,3),(20,3),(23,6),(23,9),(18,10),(13,10)],cap)
            if direction<2:
                d.point((18+side*2,11+bob),fill="#282332")
                d.line([(19,14+bob),(21,13+bob)],fill="#d8a687")
            if row==0:
                poly([(9,17),(10,16),(22,28),(21,30)],"#44414a")
                poly([(20,25),(27,23),(29,26),(28,33),(21,35),(19,32)],"#38313d")
                d.line([(21,28+bob),(27,26+bob)],fill="#b88459")
            if row==1 or (row==2 and frame==3):
                poly([(15,24),(24,21),(31,24),(30,31),(21,35),(15,32)],"#2e3141")
                poly([(16,25),(24,23),(29,25),(22,28)],"#bd9974")
                poly([(22,28),(29,25),(29,30),(22,33)],"#69646d")
                for x in range(23,29,2):
                    d.line([(x,28+bob),(x,31+bob)],fill="#252836")
                d.arc((20,20+bob,26,26+bob),180,360,fill="#ceaaa2")
            people.paste(im,((direction*4+frame)*32,row*48))
people.save(out/"people.png")

props=Image.new("RGBA",(256,48))
for j in range(4):
    tile=Image.new("RGBA",(64,48))
    d=ImageDraw.Draw(tile)
    if j==0:
        d.polygon([(6,33),(34,19),(57,29),(28,44)],fill="#312f3a")
        d.polygon([(9,24),(33,12),(55,23),(30,35)],fill="#8d665a")
        d.line([(9,24),(33,12),(55,23)],fill="#d4a47b",width=2)
        for x,y in ((11,26),(29,33),(52,24)):
            d.line((x,y,x,y+9),fill="#4b414d",width=3)
    elif j==1:
        d.polygon([(21,30),(37,24),(47,30),(30,38)],fill="#403849")
        d.line([(32,33),(32,12)],fill="#647c78",width=4)
        d.ellipse((25,3,39,19),fill="#274847",outline="#91c5a1",width=2)
        d.line([(31,6),(32,11),(28,10)],fill="#c9e6be")
    elif j==2:
        for i in range(5):
            d.line((15+i*7,33-i*2,14+i*7,22-i*2),fill="#415363",width=2)
        d.line((12,24,46,16),fill="#8c9da1",width=3)
    else:
        d.polygon([(18,31),(30,24),(44,30),(31,37)],fill="#775566")
        d.polygon([(18,27),(30,20),(44,26),(31,33)],fill="#a38076")
        d.line((30,24,35,26),fill="#d6b898",width=2)
    props.paste(tile,(j*64,0))
props.save(out/"props.png")

scenes=Image.new("RGB",(640,64))
tones=[("#3e5478","#293b55","#e8ba86"),("#687765","#354d48","#d4b377"),
       ("#577b8a","#344e63","#f0b588"),("#654f64","#473747","#dd976c"),
       ("#617284","#363f55","#e4bc83")]
for i,(sky,shadow,light) in enumerate(tones):
    im=Image.new("RGB",(128,64),sky)
    d=ImageDraw.Draw(im)
    d.rectangle((0,47,128,64),fill=shadow)
    if i==0:
        for x,y,w in [(0,28,21),(18,15,20),(35,25,12),(69,10,19),(90,20,13),(105,30,23)]:
            d.rectangle((x,y,x+w,47),fill=shadow)
            for u in range(x+3,x+w-2,5):
                for v in range(y+4,42,5): d.point((u,v),fill=light)
        d.line((0,45,128,36),fill="#8d8ba1",width=4)
        d.rectangle((40,32,63,38),fill="#b1bbc6")
    elif i==1:
        for x in range(0,128,11):
            y=25+(17*x)%16
            d.polygon((x-8,47,x,y,x+8,47),fill=shadow)
        d.rectangle((74,34,91,57),fill="#8c7c72")
        d.ellipse((70,23,95,36),fill=light)
        d.line((101,35,103,63),fill="#839489",width=2)
    elif i==2:
        for y in range(47,64,3): d.line((0,y,128,y),fill="#678393")
        d.polygon((10,48,54,48,49,56,17,56),fill="#b58a78")
        d.rectangle((28,38,43,47),fill="#bdc3b4")
        d.polygon((73,49,79,16,85,16,92,49),fill="#d7ccbd")
        d.rectangle((77,12,87,19),fill=light)
        d.polygon((94,15,124,9,124,21),fill="#dcae8488")
    elif i==3:
        for x,y in [(13,28),(55,18),(93,23)]:
            d.rectangle((x-11,y+10,x+27,52),fill=shadow)
            d.polygon((x-11,y+10,x+5,y,x+27,y+10),fill="#8f6e70")
            d.rectangle((x+1,y+17,x+11,y+24),fill=light)
            d.rectangle((x+18,y-5,x+22,y+10),fill=shadow)
    else:
        d.rectangle((6,34,119,51),fill=shadow)
        d.line((0,58,128,51),fill=light,width=2)
        d.polygon((42,33,66,21,89,33),fill="#998897")
        d.rectangle((59,32,75,47),fill=light)
        for x in [9,104]:
            d.line((x,19,x,48),fill="#2c344b",width=3)
            d.rectangle((x-2,22,x+2,29),fill="#8eaa95")
    scenes.paste(im,(i*128,0))
scenes.save(out/"origins.png")

# A small in-world snapshot taken at the green station clock.
photo = Image.new("RGB", (192,112), "#313649")
d = ImageDraw.Draw(photo)
d.polygon([(0,71),(135,40),(192,62),(192,112),(0,112)],fill="#494951")
for x in range(-65,211,28):
    d.line([(x,112),(x+111,54)],fill="#5d5c6a")
for x in range(10,187,19):
    h = 16+(x*19)%28
    d.rectangle((x,38-h,x+14,38),fill="#404a65")
    for j in range(38-h+4,32,8):
        d.point((x+4,j),fill="#c9aa87")
d.line((109,71,109,32),fill="#6b8f82",width=4)
d.ellipse((91,13,127,49),fill="#344c42",outline="#8ec9a6",width=3)
for p in [(109,17),(123,31),(109,44),(95,31)]:
    d.point(p, fill="#d2e8b3")
d.line([(109,31),(96,28)],fill="#d2e8b3",width=2)
d.line([(109,31),(106,24)],fill="#d2e8b3",width=2)
d.rectangle((6,6,185,105),outline="#636475")
photo.save(out/"clock-photo.png")
