@tool
extends Node2D

const ART: String = "res://assets/vadronia/world/"
var _terrain: Texture2D


func _ready() -> void:
	_terrain = load(ART + "grunwald_ground.webp") as Texture2D
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var arena: Node2D = get_parent() as Node2D
	var buildings: Dictionary = {
		"HousePlaceholder": "forge", "FarmhousePlaceholder": "farm",
		"WatchHousePlaceholder": "inn", "NorthHousePlaceholder": "guild"
	}
	var tree_index: int = 0
	for child in arena.get_children():
		var name_text: String = String(child.name)
		if buildings.has(name_text):
			_replace_visual(child as Node2D, buildings[name_text], 105.0, 22.0)
		elif name_text == "WellPlaceholder":
			_replace_visual(child as Node2D, "well", 43.0, 12.0)
		elif name_text.contains("Tree"):
			var variant: String = ["oak", "pine", "oak", "birch"][tree_index % 4]
			_replace_visual(child as Node2D, variant, 45.0 + float(tree_index % 3) * 7.0, 9.0)
			tree_index += 1
	for entry in [
		["barrels", Vector2(-232, -61), 28.0], ["bench", Vector2(-102, 20), 33.0],
		["cart", Vector2(-308, 102), 55.0], ["hay", Vector2(310, 232), 30.0],
		["fence", Vector2(332, 247), 68.0], ["flowers", Vector2(-228, 134), 24.0],
		["flowers", Vector2(-115, -117), 29.0], ["plants", Vector2(313, -164), 22.0],
		["rocks", Vector2(443, 103), 31.0], ["barrels", Vector2(579, 168), 25.0],
		["tent", Vector2(510, 190), 43.0], ["tent", Vector2(571, 139), 43.0],
		["lantern", Vector2(156, 27), 16.0], ["lantern", Vector2(-143, 28), 16.0],
		["produce", Vector2(266, 242), 27.0]
	]:
		var decoration: Sprite2D = _sprite(entry[0], entry[2], 2.0)
		decoration.position = entry[1]
		arena.add_child.call_deferred(decoration)


func _sprite(key: String, width: float, foot: float) -> Sprite2D:
	var art := Sprite2D.new()
	art.texture = load(ART + key + ".png") as Texture2D
	art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	if art.texture != null:
		var factor: float = width / art.texture.get_width()
		art.scale = Vector2.ONE * factor
		art.offset.y = foot / factor - art.texture.get_height() * 0.5
	return art


func _replace_visual(place: Node2D, key: String, width: float, foot: float) -> void:
	for layer in place.get_children():
		if layer is Polygon2D:
			layer.hide()
	place.add_child(_sprite(key, width, foot))


func _draw() -> void:
	if _terrain != null:
		draw_texture_rect(_terrain, Rect2(-640, -360, 1280, 720), false)
	for row in range(5):
		draw_rect(Rect2(254, 193 + row * 7, 55, 4), Color(0.29, 0.21, 0.14, 0.74))
		for col in range(6):
			draw_circle(Vector2(257 + col * 9, 193 + row * 7), 2.0, Color("#91ab56"))

	draw_circle(Vector2(529, 151), 14.0, Color(0.40, 0.18, 0.07, 0.36))
	for i in range(8):
		draw_circle(Vector2(529, 151) + Vector2.from_angle(TAU * i / 8.0) * 10.5, 2.4, Color("#a1917a"))
	draw_line(Vector2(523, 154), Vector2(535, 150), Color("#4e301f"), 3.0)
	draw_line(Vector2(524, 149), Vector2(534, 155), Color("#653522"), 2.0)
	draw_colored_polygon(PackedVector2Array([Vector2(525, 154), Vector2(524, 148), Vector2(529, 141), Vector2(530, 147), Vector2(534, 145), Vector2(533, 154)]), Color("#ff9238"))
	draw_circle(Vector2(529, 151), 2.4, Color("#f9d577"))
