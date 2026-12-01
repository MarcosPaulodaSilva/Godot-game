"""Original four-view sprites and matched hand anchors for Projeto R."""
from pathlib import Path

from PIL import Image, ImageDraw

BASE = Path("assets/vadronia")
INK = "#272736"
DARK = "#393441"
BOOT = "#654a48"
GOLD = "#f3c886"
SIZE = (24, 32)
FEET = (12, 29)
VIEWS = ("front", "right", "back", "left")
POSES = ("idle", "walk_a", "walk_b", "walk_c", "walk_d",
         "run_a", "run_b", "run_c", "run_d", "dash", "guard",
         "windup", "strike", "recover", "bow", "release", "hurt")

# Skin, hair, garment, highlight, hairstyle, clothing, profession prop.
CAST = {
    "player": ("#f9e2d9", "#503a36", "#416d81", "#a6c5b3", "swept", "tunic", "traveler"),
    "konrad": ("#f6ded7", "#4d3d38", "#526a78", "#dac48d", "helm", "plate", "guard"),
    "gerda": ("#f5e0d8", "#e1d5d0", "#708357", "#e9cf9c", "wrap", "dress", "shawl"),
    "elsbeth": ("#fce8df", "#594056", "#756086", "#eac5cb", "bun", "apron", "medic"),
    "eliza": ("#f8e3d9", "#f0ce85", "#637f5d", "#edc777", "straw", "apron", "farm"),
    "marta": ("#fbe5da", "#934f3e", "#4d8072", "#adce90", "ponytail", "coat", "herbs"),
    "brunna": ("#f7e1da", "#7a4350", "#864f5e", "#e4a767", "bob", "coat", "sash"),
    "bran": ("#f5ded3", "#61473c", "#4b6768", "#8db7a2", "hood", "tunic", "scout"),
    "lukas": ("#f8e1d5", "#815741", "#88634f", "#d2a170", "cap", "tunic", "porter"),
    "helga": ("#fbe6df", "#64434b", "#945c53", "#ead4a7", "knot", "dress", "inn"),
    "henning": ("#f5ded6", "#cbb49a", "#825249", "#ce9a71", "beard", "apron", "smith"),
    "otto": ("#f6e0d8", "#5c4147", "#705b83", "#d1a67b", "beret", "coat", "merchant"),
    "nicasia": ("#fdebe1", "#f2d896", "#5d648c", "#e8ca92", "braid", "coat", "sash"),
    "bandit": ("#f6ded5", "#503b3e", "#934f56", "#db9579", "scruff", "tunic", "raider"),
    "captain": ("#f5ded9", "#52384a", "#854851", "#e1a879", "crest", "plate", "guard"),
    "guardian": ("#9693a7", "#43415d", "#585079", "#bab0e8", "horns", "plate", "guard"),
    "shade": ("#696684", "#3b354f", "#514366", "#be9cd7", "hood", "dress", "spirit"),
}


def light(color, target, amount):
    start = bytes.fromhex(color[1:])
    end = bytes.fromhex(target[1:])
    return tuple(round(a + (b-a) * amount) for a,b in zip(start,end))


def figure(key, view, pose="idle"):
    skin, hair, cloth, trim, style, garment, prop = CAST[key]
    im=Image.new("RGBA", SIZE)
    d=ImageDraw.Draw(im)
    profile=view in ("right","left")
    forward=view=="front"
    mirror=view=="left"
    lean = 0
    drop = 0
    stride = 0
    lift = 0
    if pose.startswith(("walk_", "run_")):
        contact=pose[-1] in "ac"
        lead=1 if pose[-1] in "ab" else -1
        stride=lead*((3 if pose.startswith("run_") else 2) if contact else 1)
        lift=0 if contact else lead
        lean=1 if pose.startswith("run_") else 0
        drop=1 if contact else 0
    if pose=="dash":
        lean,drop,stride=2,3,3
    if pose=="hurt":
        lean,drop=-1,2
    if pose in ("strike","release"):
        lean=1
    shadow_cloth=light(cloth,INK,0.45)
    light_cloth=light(cloth,"#f0debb",0.30)
    seam=light(cloth,trim,0.55)
    shade_skin=light(skin,"#bc99a0",0.40)
    lit_skin=light(skin,"#fff5ef",0.56)
    cheek=light(skin,"#dfacaf",0.29)
    lit_hair=light(hair,"#ede1c8",0.31)
    deep_hair=light(hair,INK,0.34)

    def xy(point):
        x,y=point
        return (23-x,y) if mirror else (x,y)

    def poly(points, fill):
        d.polygon([xy(point) for point in points], fill=fill)

    def line(points, fill, width=1):
        d.line([xy(point) for point in points], fill=fill,width=width)

    def dot(x,y,fill):
        d.point(xy((x,y)),fill=fill)

    def block(x,y,x1,y1,fill):
        poly([(x,y),(x1,y),(x1,y1),(x,y1)],fill)

    # A fixed foot anchor with distinct contact, recoil, and passing leg shapes.
    if profile:
        foot = [(10-stride, 29 - max(0,lift)*2), (12+stride, 29 - max(0,-lift)*2)]
    else:
        foot = [(9, 28 + max(0,stride)//2 - max(0,lift)*2),
                (14, 28 + max(0,-stride)//2 - max(0,-lift)*2)]
        if pose=="dash":
            foot=[(7,29),(16,27)]
    for i,(x,y) in enumerate(foot):
        hip= (10+i*2 if profile else 10+i*3)
        poly([(hip-2,21),(hip+2,21),(x+1,y-3),(x+2,y-1),(x+2,y),
              (x-2,y),(x-3,y-2),(x-1,y-4)],INK)
        line([(hip-1,23),(x-1,y-3)],shadow_cloth if i==0 else "#4b4351",2)
        line([(x-1,y-2),(x+1,y-1)],BOOT if i==0 else "#936d5d")
        dot(x+1,y-1,"#c39c7f" if i==1 else "#a3816e")

    if profile:
        cx=11+lean
        thigh=10
        shoulder_y=12+drop
        primary=(cx+2,20+drop) if view=="right" else (cx+3,20+drop)
        off=(cx+4,19+drop) if view=="right" else (cx+1,20+drop)
        if pose.startswith(("walk_", "run_")):
            primary=(cx-stride,19+drop)
            off=(cx+stride,19+drop)
        if pose=="windup":
            primary=(cx-5,14+drop)
        elif pose=="strike":
            primary=(cx+6,16+drop)
        elif pose=="recover":
            primary=(cx+4,23+drop)
        elif pose=="guard":
            off=(cx+5,16+drop)
        elif pose in ("bow","release"):
            off=(cx+6,14+drop)
            primary=(cx+(1 if pose=="bow" else 3),15+drop)
        elif pose=="dash":
            primary=(cx-4,19+drop)
            off=(cx+3,19+drop)
        left_shoulder=(cx+1,shoulder_y)
        right_shoulder=(cx-1,shoulder_y+1)
        # The apparent torso is only seven pixels deep in profile.
        tail = 2 if garment in ("coat","dress") else 0
        body=[(cx-3,shoulder_y-1),(cx+2,shoulder_y-1),(cx+3,shoulder_y+3),
              (cx+2,19+drop),(thigh+2,22+tail),(thigh-2,22+tail),
              (thigh-2,20),(cx-3,shoulder_y+3)]
    else:
        cx=11
        shoulder_y=12+drop
        # The anatomical left hand appears on the viewer's right from the front.
        handed=1 if forward else -1
        primary=(cx+6*handed,20+drop)
        off=(cx-5*handed,20+drop)
        if stride:
            primary=(cx+5*handed,20+drop-(stride//2))
            off=(cx-5*handed,20+drop+(stride//2))
        if pose=="windup":
            primary=(cx+7*handed,14+drop)
        elif pose=="strike":
            primary=(cx+2*handed,22 if forward else 14)
        elif pose=="recover":
            primary=(cx-2*handed,23)
        elif pose=="guard":
            off=(cx-3*handed,17+drop)
        elif pose in ("bow","release"):
            off=(cx-4*handed,16 if forward else 12)
            primary=(cx+3*handed,16 if forward else 13)
        elif pose=="dash":
            primary=(cx+4*handed,23)
            off=(cx-4*handed,21)
        left_shoulder=(cx+4*handed,shoulder_y)
        right_shoulder=(cx-4*handed,shoulder_y)
        hem=25 if garment in ("dress","coat") else 22
        skirt=7 if garment=="dress" else 5
        body=[(8,shoulder_y-1),(14,shoulder_y-1),(17,shoulder_y+3),
              (15,19+drop),(11+skirt,hem),(11-skirt,hem),(7,19+drop),(5,shoulder_y+3)]

    def sleeve(shoulder, grip, bright):
        x,y=grip
        elbow=((shoulder[0]+x)//2, (shoulder[1]+y)//2)
        line([shoulder,elbow,(x,y)],INK,4)
        line([shoulder,elbow,(x,y-1)],light_cloth if bright else shadow_cloth,2)
        dot(elbow[0],elbow[1],cloth)
        dot(x,y-2,seam)
        line([(x-1,y),(x,y)],skin)
        dot(x+1,y,shade_skin)
        dot(x,y-1,lit_skin)


    def back_gear():
        """Profession gear that reads from behind and in profile."""
        if prop=="scout":
            bx=(cx-2) if profile else 14
            ex=(cx-5) if profile else 9
            line([(bx,11+drop),(ex,19+drop)],INK,3)
            line([(bx,11+drop),(ex,19+drop)],BOOT,1)
            dot(bx,10+drop,trim); dot(bx+1,11+drop,light(trim,"#fff0d1",0.5))
        elif prop=="porter":
            x0=(cx-6) if profile else 7
            x1=(cx-2) if profile else 15
            block(x0,13+drop,x1,19+drop,INK)
            block(x0+1,14+drop,x1-1,18+drop,BOOT)
            line([(x0+1,14+drop),(x1-1,14+drop)],trim)
            dot(x0+1,17+drop,seam)

    if profile:
        back_gear()
        sleeve(left_shoulder if view=="right" else right_shoulder,
               primary if view=="right" else off,False)
    poly(body,INK)
    if profile:
        cut=24 if garment in ("dress","coat") else 21
        poly([(cx-2,shoulder_y),(cx+1,shoulder_y),(cx+2,shoulder_y+3),
              (cx+1,19+drop),(12,cut),(9,cut),(9,20),(cx-2,shoulder_y+3)],cloth)
        poly([(cx-2,shoulder_y+3),(cx-1,shoulder_y+3),
              (cx,17+drop),(11,cut),(9,cut),(9,20)],shadow_cloth)
        line([(cx+1,shoulder_y+1),(cx+2,shoulder_y+3),(cx+2,17+drop)],light_cloth)
        dot(cx+1,16+drop,seam)
        if garment in ("coat","dress"):
            line([(8,cut),(12,cut)],trim)
        if garment=="apron" and view in ("left","right"):
            line([(cx+2,17+drop),(cx+1,21),(13,22)],trim)
        if prop in ("traveler","raider","scout","sash","shawl"):
            line([(cx-3,13+drop),(cx+2,16+drop)],trim,1)
    else:
        hem=24 if garment in ("dress","coat") else 21
        width=5 if garment=="dress" else 4
        poly([(8,shoulder_y),(14,shoulder_y),(16,shoulder_y+3),(14,19+drop),
              (11+width,hem),(11-width,hem),(8,19+drop),(6,shoulder_y+3)],cloth)
        poly([(13,shoulder_y+1),(15,shoulder_y+2),(15,17+drop),
              (13,19+drop),(11+width,hem),(12,hem),(11,18+drop)],shadow_cloth)
        line([(7,shoulder_y+3),(9,13+drop),(12,14+drop)],light_cloth)
        line([(9,15+drop),(8,18+drop)],seam)
        if garment in ("dress","coat"):
            line([(11-width,hem),(10+width,hem)],trim)
        if forward:
            line([(8,19+drop),(14,19+drop)],BOOT)
            dot(11,19+drop,GOLD)
            if prop in ("shawl","medic","sash","traveler","guard","inn"):
                tick_y=shoulder_y+3
                line([(9,tick_y-1),(11,tick_y),(13,tick_y-1)],trim)
                dot(11,tick_y+1,shadow_cloth)
            if garment=="apron" or prop=="inn":
                poly([(10,15+drop),(12,15+drop),(13,21),(14,23),(8,23),(9,21)],trim)
                line([(10,17+drop),(10,22)],light(trim,"#fff0d1",0.54))
                line([(9,23),(13,23)],light(trim,INK,0.23))
            elif prop in ("traveler","guard","sash","raider"):
                line([(8,13+drop),(14,18+drop)],trim)
                dot(11,16+drop,light(trim,"#fff0d1",0.48))
                if prop=="sash":
                    dot(13,18+drop,GOLD)
            if prop=="shawl":
                line([(7,14+drop),(9,16+drop),(11,17+drop),(13,16+drop),(15,14+drop)],trim)
                dot(11,17+drop,GOLD)
        if view=="back" and prop in ("traveler","sash","merchant"):
            block(8,15+drop,13,19+drop,BOOT)
            line([(9,15+drop),(12,15+drop)],trim)
        if view=="back":
            back_gear()
    if garment=="plate":
        x=cx-2 if profile else 8
        line([(x,15+drop),(x+(4 if profile else 6),15+drop)],trim)
        line([(x,17+drop),(x+(3 if profile else 5),17+drop)],light_cloth)
    if profile:
        sleeve(right_shoulder if view=="right" else left_shoulder,
               off if view=="right" else primary,True)
    else:
        sleeve(left_shoulder,primary,True)
        sleeve(right_shoulder,off,False)

    if prop=="guard" and garment=="plate" and not profile:
        for sx in (5,16):
            block(sx,shoulder_y+1,sx+2,shoulder_y+2,INK)
            block(sx,shoulder_y+1,sx+1,shoulder_y+1,trim)

    # Hair, eyewear, headwear, and the face are drawn on top of clothing.
    dx=(cx-11) if profile else 0
    dy=drop
    def head(points, col):
        poly([(x+dx,y+dy) for x,y in points],col)
    def tick(points, col, width=1):
        line([(x+dx,y+dy) for x,y in points],col,width)
    def feature(x,y,col):
        dot(x+dx,y+dy,col)

    if style in ("braid","ponytail","bun","knot","bob","straw"):
        head([(6,5),(7,3),(11,2),(15,3),(16,6),(16,10),(14,13),
              (8,13),(6,11)],INK)
        if style in ("braid","ponytail","bun","knot","straw"):
            tail=5 if profile else (7 if view=="back" else 15)
            tip=15 if style in ("braid","ponytail","straw") else 10
            tick([(tail,6),(tail-1,9),(tail,tip)],INK,4)
            tick([(tail,6),(tail-1,10),(tail,tip-1)],lit_hair,2)
            feature(tail,tip-2,trim)
    if profile:
        nose = 17 if style in ("beard","beret","scruff") else 16
        head([(8,4),(10,2),(13,2),(15,4),(15,6),(nose,8),(15,9),
              (15,10),(13,12),(11,13),(9,12),(7,9),(7,6)],INK)
        head([(9,5),(12,4),(14,6),(14,7),(nose-1,8),(14,9),
              (14,10),(12,11),(10,11),(8,9),(8,7)],skin)
        tick([(10,11),(12,12),(14,10)],shade_skin)
        tick([(12,5),(13,6)],lit_skin)
        feature(13,7,DARK)
        feature(13,9,cheek)
        feature(nose-1,8,lit_skin)
        head([(8,4),(10,3),(13,3),(14,5),(13,6),(11,6),(10,8),(8,10),(7,7)],hair)
        tick([(9,4),(12,4),(13,5)],lit_hair)
        tick([(8,6),(8,8),(9,9)],deep_hair)
        feature(9,8,lit_skin)
        feature(13,7,DARK)
    else:
        head([(8,3),(14,3),(16,5),(16,9),(14,11),(12,13),(10,13),
              (8,12),(6,9),(6,6)],INK)
        head([(8,5),(14,5),(15,7),(15,9),(13,11),(11,12),(9,11),(7,8)],hair if view=="back" else skin)
        if forward:
            tick([(8,6),(13,6)],lit_skin)
            feature(9,8,DARK);feature(13,8,DARK)
            feature(10,8,lit_skin);feature(12,8,lit_skin)
            feature(8,9,cheek);feature(14,9,cheek)
            feature(11,9,lit_skin)
            tick([(10,11),(12,11)],shade_skin)
            if style in ("bob","braid","bun","ponytail","knot"):
                head([(7,6),(8,4),(10,3),(14,4),(15,7),(14,7),(12,5),(9,6),(7,8)],hair)
                tick([(8,5),(10,4),(12,4)],lit_hair)
            else:
                head([(7,6),(9,3),(14,4),(15,6),(12,5),(9,7),(7,7)],hair)
        else:
            tick([(8,5),(11,4),(13,5),(14,7)],lit_hair)
            tick([(8,7),(9,9),(12,10),(14,9)],deep_hair)
            feature(12,7,lit_hair)
    if style=="beard" or style=="scruff":
        if profile:
            head([(12,9),(14,9),(15,11),(12,14),(9,11)],hair)
            tick([(12,11),(14,11)],lit_hair)
        elif forward:
            head([(7,9),(10,10),(13,10),(15,9),(14,12),(11,14),(8,12)],hair)
            feature(11,12,lit_hair)
    if style in ("helm","crest","horns","hood"):
        head([(6,7),(8,3),(10,1),(13,1),(16,3),(17,7),(16,10),(7,10)],INK)
        head([(7,7),(9,3),(11,2),(14,3),(16,6),(15,9),(8,9)],cloth)
        tick([(8,6),(10,3),(13,3)],light_cloth)
        if view!="back":
            tick([(9,8),(15,8)],INK,2)
            feature(14 if profile else 12,8,trim)
        if style=="crest":
            head([(8,4),(11,1),(14,1),(18,3),(15,4)],trim)
        elif style=="horns":
            head([(7,5),(5,0),(10,2),(13,2),(18,0),(16,5)],trim)
            tick([(7,3),(10,4),(14,4),(16,3)],lit_hair)
    if style in ("wrap","straw","cap","beret"):
        if style=="straw":
            head([(4,7),(6,5),(8,4),(10,2),(13,2),(15,4),(17,5),(19,7),(15,8),(8,8)],INK)
            head([(6,7),(9,5),(10,3),(13,3),(15,5),(17,6),(16,7),(8,7)],trim)
            tick([(9,5),(14,5)],BOOT)
            tick([(10,3),(13,3)],lit_hair)
        elif style=="wrap":
            head([(6,7),(7,4),(10,2),(13,2),(16,4),(17,6),(15,7),(14,5),(9,5),(8,8)],shade_skin)
            head([(7,7),(8,4),(10,3),(13,3),(15,4),(16,6),(14,5),(9,5),(8,8)],trim)
            tick([(7,8),(8,11),(9,12)],trim,2)
            feature(8,12,GOLD)
        else:
            head([(6,6),(8,3),(13,2),(16,4),(17,6),(14,7),(8,7)],INK)
            head([(7,6),(9,4),(13,3),(15,4),(16,6),(9,6)],cloth if style=="beret" else BOOT)
            tick([(8,5),(11,4),(14,4)],seam if style=="beret" else "#bb8970")
            feature(14,6,trim)
    if style=="straw" and view!="back":
        tick([(8 if profile else 15,8),(8 if profile else 15,11),(7 if profile else 16,13)],hair,2)
        feature(8 if profile else 15,11,lit_hair)
    if style=="braid":
        if view=="back":
            tick([(12,7),(13,11),(12,14),(13,16)],INK,4)
            tick([(12,7),(13,11),(12,14),(13,16)],hair,2)
            feature(12,14,lit_hair)
        else:
            feature(15 if forward else 10,10,GOLD)
    if style=="knot":
        feature(9 if profile else 14,10,GOLD)
    if style=="swept":
        tick([(8,4),(10,3),(14,4)],lit_hair)

    if pose=="idle" and prop in ("smith","medic","herbs","farm","porter","inn","merchant"):
        x,y=primary
        if prop=="smith":
            line([(x,y-1),(x+1,y+5)],BOOT,2)
            line([(x-2,y-2),(x+2,y-2)],"#a49a91",2)
        elif prop=="medic":
            line([(x,y-3),(x,y)],"#dfc6d4",2)
            dot(x,y-3,GOLD)
        else:
            block(max(1,x-2),y,min(21,x+2),y+2,INK)
            line([(x-1,y),(x+1,y+1)],trim)
    return im, xy(primary), xy(off)


def _save(path, im):
    full=BASE/path
    full.parent.mkdir(parents=True,exist_ok=True)
    im.save(full,optimize=True)


def armory():
    for key,length,depth in (("dagger",8,2),("sword",14,2),("greatsword",19,3)):
        im=Image.new("RGBA",(28,13))
        d=ImageDraw.Draw(im)
        tip=6+length
        d.polygon([(6,6-depth),(tip-3,6-depth),(tip,6),(tip-3,6+depth),
                   (6,6+depth)],fill=INK)
        d.polygon([(7,5),(tip-3,7-depth),(tip-1,6),(tip-3,5+depth),(7,7)],fill="#9cc0c5")
        d.line([(7,5),(tip-3,7-depth),(tip-1,6)],fill="#f1edd7")
        d.line([(9,6),(tip-3,6)],fill="#66858e")
        d.line([(6,6),(2,6)],fill=INK,width=3)
        d.line([(2,6),(5,6)],fill="#9f7360")
        d.line([(6,2+max(0,2-depth)),(6,10-max(0,2-depth))],fill=INK,width=3)
        d.line([(6,3),(6,9)],fill=GOLD)
        _save(f"combat/{key}.png",im)
    im=Image.new("RGBA",(21,23))
    d=ImageDraw.Draw(im)
    d.line([(3,2),(9,4),(13,8),(14,11),(13,14),(9,18),(3,20)],fill=INK,width=3)
    d.line([(3,2),(9,4),(12,8),(13,11),(12,14),(9,18),(3,20)],fill="#bf9464",width=2)
    d.line([(3,2),(5,11),(3,20)],fill="#e9d5ac")
    d.line([(12,9),(12,13)],fill="#664451",width=2)
    _save("combat/bow.png",im)
    im=Image.new("RGBA",(15,19))
    d=ImageDraw.Draw(im)
    d.polygon([(2,3),(7,1),(12,3),(14,6),(12,13),(8,17),(6,17),(2,13),(0,6)],fill=INK)
    d.polygon([(2,6),(4,4),(7,2),(11,4),(13,6),(11,12),(7,16),(3,12)],fill="#b79569")
    d.polygon([(3,6),(7,4),(11,6),(10,11),(7,14),(4,11)],fill="#526e74")
    d.line([(4,7),(7,5),(11,6)],fill="#84a29e")
    d.rectangle((6,8,8,10),fill=GOLD)
    _save("combat/shield.png",im)
    im=Image.new("RGBA",(20,7))
    d=ImageDraw.Draw(im)
    d.line([(2,3),(17,3)],fill="#bf965f",width=2)
    d.polygon([(18,3),(13,0),(14,3),(13,6)],fill="#eee4c1")
    d.polygon([(7,3),(2,1),(3,3),(0,5)],fill="#afcdb7")
    _save("combat/arrow.png",im)


def write_cast():
    preview=Image.new("RGB",(307,((len(CAST)+1)//2)*37+13),"#242a34")
    guide=ImageDraw.Draw(preview)
    for i,key in enumerate(CAST):
        sheet=Image.new("RGBA",(96,32))
        column, row=i//9, i%9
        x=column*154
        y=row*37+12
        guide.text((x+5,y+9),key,fill="#e6c79d")
        for col,view in enumerate(VIEWS):
            frame,_,_=figure(key,view)
            sheet.alpha_composite(frame,(SIZE[0]*col,0))
            preview.paste(frame,(x+51+25*col,y),frame)
        _save(f"actors/{key}.png",sheet)
        portrait=Image.new("RGBA",(56,64))
        d=ImageDraw.Draw(portrait)
        d.rounded_rectangle((1,1,54,62),radius=7,fill="#292e37",outline="#977f68")
        d.rounded_rectangle((4,4,51,59),radius=5,fill="#38464b")
        d.line([(8,55),(47,55)],fill="#546262")
        frame,_,_=figure(key,"front")
        bust=frame.crop((4,0,20,19)).resize((48,57),Image.Resampling.NEAREST)
        portrait.alpha_composite(bust,(4,4))

        _save(f"portraits/{key}.png",portrait)

    player=Image.new("RGBA",(96,32*len(POSES)))
    grip_lines=[]
    for row,pose in enumerate(POSES):
        anchors=[]
        for i,view in enumerate(VIEWS):
            frame,left,right=figure("player",view,pose)
            player.alpha_composite(frame,(24*i,32*row))
            anchors.append((left,right))
        grips=", ".join(f"Vector4i({left[0]-12}, {left[1]-29}, {right[0]-12}, {right[1]-29})" for left,right in anchors)
        grip_lines.append(f"\t[{grips}], # {pose}")
    _save("actors/player_motion.png",player)
    data=BASE/"player_grips.gd"
    data.write_text("# Generated by tools/art/draw_cast.py. Left and right grips relative to the feet.\n"
                    "extends RefCounted\n\nconst POINTS: Array = [\n"+"\n".join(grip_lines)+"\n]\n",encoding="utf-8")
    armory()
    return preview.resize((preview.width*3,preview.height*3),Image.Resampling.NEAREST)
