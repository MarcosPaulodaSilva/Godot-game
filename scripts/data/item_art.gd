class_name ItemArt
extends RefCounted

const INDEX: Script = preload("res://assets/vadronia/item_icon_index.gd")
const ICON_SIZE: int = 32
const COLUMNS: int = 8

static var _sheet: Texture2D
static var _icons: Dictionary = {}


static func icon(item: ItemData) -> Texture2D:
	if item == null:
		return null
	if _icons.has(item.id):
		return _icons[item.id]
	if _sheet == null:
		_sheet = load("res://assets/vadronia/items.png") as Texture2D
	var index: int = int(INDEX.SLOTS.get(item.id, INDEX.FALLBACK))
	var atlas := AtlasTexture.new()
	atlas.atlas = _sheet
	atlas.region = Rect2((index % COLUMNS) * ICON_SIZE, floori(float(index) / COLUMNS) * ICON_SIZE, ICON_SIZE, ICON_SIZE)
	atlas.filter_clip = true
	_icons[item.id] = atlas
	return atlas
