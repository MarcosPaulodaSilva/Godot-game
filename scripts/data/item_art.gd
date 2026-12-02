class_name ItemArt
extends RefCounted

const INDEX: Script = preload("res://assets/vadronia/item_icon_index.gd")
const ICON_SIZE: int = 32
const COLUMNS: int = 8

static var _sheet: Texture2D
static var _icons: Dictionary = {}


static func release_cached_icons() -> void:
	_icons.clear()
	_sheet = null
const REFERENCE_ICONS: Dictionary = {
	&"html_rusty_sword": &"village_blade", &"html_iron_sword": &"iron_sword", &"html_leather_torso": &"padded_tunic", &"html_hunter_boots": &"leather_boots", &"html_old_amulet": &"crypt_amulet", &"html_red_tonic": &"healing_tonic", &"html_bandit_token": &"recovered_iron", &"html_silverleaf": &"medicinal_leaf", &"html_ancient_shard": &"guardian_fragment", &"html_rune_blade": &"marco_blade", &"html_crypt_coif": &"crypt_helm", &"html_grave_gloves": &"crypt_gauntlets", &"html_stone_leggings": &"crypt_greaves", &"html_guardian_clasp": &"crypt_amulet", &"html_warden_blade": &"marco_blade"
}


static func icon(item: ItemData) -> Texture2D:
	if item == null:
		return null
	if _icons.has(item.id):
		return _icons[item.id]
	if item.id in [&"html_round_shield", &"html_wolf_pelt", &"wolf_pelt"]:
		var shield: bool = item.id == &"html_round_shield"
		var svg: String = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" shape-rendering="crispEdges"><path d="M7 4H25V19L16 28L7 19Z" fill="#282c3b"/><path d="M9 6H23V18L16 25L9 18Z" fill="#91a3ae"/><path d="M11 8H21V17L16 22L11 17Z" fill="#3d6682"/><path d="M15 9H17V21H15ZM11 13H21V15H11Z" fill="#c5b582"/></svg>' if shield else '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" shape-rendering="crispEdges"><path d="M7 5L12 7L16 4L20 7L25 5L23 13L28 18L22 22L21 28L16 25L11 28L10 22L4 18L9 13Z" fill="#38303b"/><path d="M9 8L13 10L16 7L19 10L23 8L21 14L25 18L20 20L19 24L16 22L13 24L12 20L7 18L11 14Z" fill="#947355"/><path d="M13 12H19V19H13Z" fill="#baa17c"/></svg>'
		var canvas := Image.new()
		if canvas.load_svg_from_string(svg) == OK:
			_icons[item.id] = ImageTexture.create_from_image(canvas)
			return _icons[item.id]
	if _sheet == null:
		_sheet = load("res://assets/vadronia/items.png") as Texture2D
	var key: StringName = REFERENCE_ICONS.get(item.id, item.id)
	var index: int = int(INDEX.SLOTS.get(key, INDEX.FALLBACK))
	var atlas := AtlasTexture.new()
	atlas.atlas = _sheet
	atlas.region = Rect2((index % COLUMNS) * ICON_SIZE, floori(float(index) / COLUMNS) * ICON_SIZE, ICON_SIZE, ICON_SIZE)
	atlas.filter_clip = true
	_icons[item.id] = atlas
	return atlas
