"""Generate the editable Godot scene from the same placements as the title and map."""

from pathlib import Path

from PIL import Image

from grunwald_layout import DECOR, STRUCTURES, TARN_COLLISION, trees

SCENE = Path("scenes/levels/test_arena.tscn")
WORLD = Path("assets/vadronia/world")
HOUSES = {"forge", "farm", "inn", "guild", "cottage", "store"}


def write_scene():
    grove = list(trees())
    keys = ({"grunwald_ground"} | {key for _, key, *_ in STRUCTURES} |
            {key for _, key, *_ in grove} | {key for key, *_ in DECOR})
    parts = ['[gd_scene format=3 uid="uid://test_arena_scene"]']
    parts.append('[ext_resource type="Script" path="res://scenes/levels/lake_ripples.gd" id="lake_ripples"]')
    parts.append('[ext_resource type="Material" path="res://assets/vadronia/world/cutout.tres" id="cutout"]')
    for key in sorted(keys):
        parts.append(f'[ext_resource type="Texture2D" path="res://{WORLD.as_posix()}/{key}.png" id="{key}"]')
    resources = []
    nodes = ['[node name="TestArena" type="Node2D"]\ny_sort_enabled = true\ntexture_filter = 1',
             '[node name="Ground" type="Sprite2D" parent="."]\nz_index = -10\nscale = Vector2(2, 2)\ntexture = ExtResource("grunwald_ground")']
    rectangles = {}

    def vector(x, y):
        return f"Vector2({x}, {y})"

    def node(name, kind, parent=".", **properties):
        header = f'[node name="{name}" type="{kind}" parent="{parent}"]'
        nodes.append("\n".join([header] + [f"{key} = {value}" for key, value in properties.items()]))

    def body(name, x, y):
        node(name, "StaticBody2D", position=vector(x, y), collision_layer=9)

    def shape(parent, id_, x=0, y=0, name="CollisionShape2D"):
        node(name, "CollisionShape2D", parent, position=vector(x, y), shape=f'SubResource("{id_}")')

    def rectangle(parent, w, h, x=0, y=0, name="CollisionShape2D"):
        if (w, h) not in rectangles:
            id_ = f"rect_{w}_{h}"
            rectangles[w, h] = id_
            resources.append(f'[sub_resource type="RectangleShape2D" id="{id_}"]\nsize = {vector(w, h)}')
        shape(parent, rectangles[w, h], x, y, name)

    sizes = {}
    def sprite(name, parent, key, x, y, w):
        if key not in sizes:
            with Image.open(WORLD/f"{key}.png") as image:
                sizes[key] = image.size
        width, height = sizes[key]
        scale = w/width
        foot = 31 if key == "ruin" else 12 if key in HOUSES else 8
        height_scale = 18 / height if key == "fence" else scale
        rendering = {"z_index": -1} if key == "pier" else {}
        if key in ("oak","birch","pine","shrubs","ruin"):
            rendering["material"] = 'ExtResource("cutout")'
        node(name, "Sprite2D", parent, position=vector(x,y), scale=vector(scale,height_scale),
             texture=f'ExtResource("{key}")', offset=vector(0,round(foot/height_scale-height/2,3)), **rendering)

    for name,x,y,w,h in [("NorthWall",0,-360,1280,24),("SouthWall",0,360,1280,24),
                          ("WestWall",-640,0,24,720),("EastWall",640,0,24,720)]:
        body(name,x,y)
        rectangle(name,w,h)
    for name,key,x,y,w,footprint in STRUCTURES:
        body(name,x,y)
        if footprint:
            fw,fh=footprint
            rectangle(name,fw,fh,0,-fh//2+3)
        sprite("Art",name,key,0,0,w)
    rectangle("RuinedSanctuary",16,21,-20,-9,"WestPillar")
    rectangle("RuinedSanctuary",16,21,20,-9,"EastPillar")
    rectangle("RuinedSanctuary",23,25,-43,-12,"FallenWestWall")
    rectangle("RuinedSanctuary",23,23,43,-10,"FallenEastWall")
    rectangle("RuinedSanctuary",37,11,0,-27,"BackWall")

    body("Tarn",0,0)
    for i, section in enumerate(TARN_COLLISION, 1):
        water=", ".join(str(coord) for xy in section for coord in xy)
        resources.append(f'[sub_resource type="ConvexPolygonShape2D" id="tarn_{i}"]\npoints = PackedVector2Array({water})')
        shape("Tarn",f"tarn_{i}", name=f"Water{i}")
    node("LakeRipples","Node2D",z_index=-9,script='ExtResource("lake_ripples")')
    resources.append('[sub_resource type="CircleShape2D" id="trunk"]\nradius = 8.0')
    for name,key,x,y,w in grove:
        body(name,x,y)
        shape(name,"trunk")
        sprite("Art",name,key,0,0,w)
    for i,(key,x,y,w) in enumerate(DECOR,1):
        name=f"Decor_{key}_{i}"
        if key.startswith("fence") and x>=190 and y>=199:
            body(name,x,y)
            if key=="fence":
                rectangle(name,w-3,7,0,-3)
            else:
                rectangle(name,7,48,1,-16)
            sprite("Art",name,key,0,0,w)
        else:
            sprite(name,".",key,x,y,w)

    resources.extend(['[sub_resource type="Gradient" id="lamp_glow"]\ncolors = PackedColorArray(1, 0.88, 0.62, 1, 0, 0, 0, 0)',
                      '[sub_resource type="GradientTexture2D" id="lamp_texture"]\ngradient = SubResource("lamp_glow")\nwidth = 128\nheight = 128\nfill = 1\nfill_from = Vector2(0.5, 0.5)\nfill_to = Vector2(0.5, 0)'])
    for name,x,y in (("MarketLamp",126,36),("ForgeLamp",-128,26),("FarmLamp",280,183),("LandingLamp",-478,-82)):
        nodes.append(f'[node name="{name}" type="PointLight2D" parent="." groups=["night_light"]]\nposition = {vector(x,y)}\ntexture = SubResource("lamp_texture")\nenergy = 0.0\ntexture_scale = 1.25')
    node("PortalGlow","PointLight2D","RuinedSanctuary",position=vector(0,-45),
         texture='SubResource("lamp_texture")',color="Color(0.73, 0.51, 0.97, 1)",energy=0.55,texture_scale=0.74)
    SCENE.write_text("\n\n".join(["\n".join(parts[:1]), "\n".join(parts[1:]), *resources, *nodes])+"\n",encoding="utf-8")
