"""The capital's readable street plan, in world coordinates shared with its scene.

Central royal avenue, western food market, eastern workshops and loading yard.
Only the paving and planted beds are baked; actors and furniture keep Y sorting.
"""
import random
from PIL import Image, ImageDraw


def draw_ground():
    rng = random.Random(127)
    image = Image.new("RGB", (640, 360), "#466154")
    d = ImageDraw.Draw(image)
    xy = lambda x, y: (round(320+x/2), round(180+y/2))
    box = lambda r: (*xy(r[0], r[1]), *xy(r[2], r[3]))
    for _ in range(3800):
        d.point((rng.randrange(640), rng.randrange(360)), fill=rng.choice(("#4d6c59", "#56755d", "#3e5b51")))
    # A single paved settlement joins every doorstep. Quiet joints avoid a giant grid.
    bounds = box((-576,-278,576,312))
    d.rounded_rectangle(bounds, radius=10, fill="#74746b", outline="#b4aa91", width=2)
    mask = Image.new("L", image.size)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle(bounds, radius=10, fill=255)
    colors = ("#939386", "#99988a", "#a09c8c", "#939184", "#a49e8e")
    for row,y in enumerate(range(bounds[1]+2,bounds[3]-1,5)):
        x = bounds[0]-5 + (row%2)*4
        while x < bounds[2]-1:
            w = rng.choice((6,7,9))
            if x > bounds[0]+1 and x+w < bounds[2]-1 and mask.getpixel((x,y)):
                d.rounded_rectangle((x,y,x+w-1,y+3),radius=1,fill=rng.choice(colors))
                if rng.randrange(3)==0:
                    d.point((x+1,y),fill="#b4ac96")
            x += w+1
    # Continuous planted courts belong to houses. The lane between them stays open.
    gardens = [(-552,-189,-422,-150),(-351,-190,-269,-150),
               (270,-166,348,-130),(390,-179,462,-140),(493,-165,562,-134),
               (-276,-6,-148,35),(155,-23,280,27),
               (-557,153,-489,194),(493,144,557,177),
               (-130,253,-65,284),(66,253,133,284)]
    for rect in gardens:
        b=box(rect)
        d.rounded_rectangle(b,radius=4,fill="#66785b",outline="#c1b194",width=2)
        for _ in range(35):
            x,y=rng.randrange(b[0]+2,b[2]-1),rng.randrange(b[1]+2,b[3]-1)
            d.point((x,y),fill=rng.choice(("#7f956c","#a0a97b","#cfb795")))
    # The broad central avenue is framed by thin gutters, never across crossings.
    for x in (-45,45):
        for a,b in ((-140,-30),(55,225),(288,312)):
            d.line((*xy(x,a),*xy(x,b)),fill="#687572",width=2)
            d.line((*xy(x-2,a),*xy(x-2,b)),fill="#c0b69e")
    # Both markets have the same subtle border, leaving wide north/south aisles.
    for rect in [(-430,78,-112,237),(156,48,433,247)]:
        d.rounded_rectangle(box(rect),radius=5,outline="#bdb099",width=2)
    # The unloading yard has compacted gravel rather than disconnected soil blocks.
    yard=box((431,155,561,258))
    d.rounded_rectangle(yard,radius=5,fill="#a18f75",outline="#b8a58a")
    for _ in range(120):
        x,y=rng.randrange(yard[0]+2,yard[2]-1),rng.randrange(yard[1]+2,yard[3]-1)
        d.point((x,y),fill=rng.choice(("#b29f81","#94866e")))
    # Raised royal court, with a central flight of steps aligned to the actual gate.
    d.rectangle(box((-248,-151,248,-92)),fill="#747d7b",outline="#c0b8a5")
    for y in range(-149,-94,8):
        d.line((*xy(-245,y),*xy(245,y)),fill="#92988e")
    for x1,x2 in ((-248,-52),(52,248)):
        d.rectangle(box((x1,-102,x2,-87)),fill="#5c6769",outline="#999b92")
        for x in range(x1+3,x2,18):
            d.line((*xy(x,-100),*xy(x,-89)),fill="#747e7d")
    for y in range(-101,-63,6):
        d.rectangle(box((-51,y,51,y+4)),fill="#989d92")
        d.line((*xy(-51,y),*xy(51,y)),fill="#c1bca8")
    # Low perimeter masonry encloses the settlement and frames its southern gate.
    for x1,x2 in ((-575,-49),(49,575)):
        d.rectangle(box((x1,307,x2,320)),fill="#686c70",outline="#333c47")
        for x in range(x1+2,x2-5,13):
            d.rectangle(box((x,302,x+9,312)),fill="#92938a",outline="#484e55")
    for x in (-575,575):
        d.rectangle(box((x-6,-273,x+6,304)),fill="#666e70",outline="#394750")
        for y in range(-272,300,16):
            d.rectangle(box((x-6,y,x+5,y+10)),fill="#8d968d",outline="#475459")
    return image
