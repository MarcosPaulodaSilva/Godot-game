class_name ItemArt
extends RefCounted

static var _sheet: Texture2D
static var _icons: Dictionary = {}


static func icon(item: ItemData) -> Texture2D:
	if item == null:
		return null
	if _icons.has(item.id):
		return _icons[item.id]
	if _sheet == null:
		_sheet = load("res://assets/vadronia/items.png") as Texture2D
	var index: int = _atlas_index(item)
	var atlas := AtlasTexture.new()
	atlas.atlas = _sheet
	atlas.region = Rect2((index % 8) * 64, floori(index / 8.0) * 64, 64, 64)
	atlas.filter_clip = true
	_icons[item.id] = atlas
	return atlas


static func _atlas_index(item: ItemData) -> int:
	match item.category:
		ItemData.Category.WEAPON:
			match item.weapon_type:
				ItemData.WeaponType.BOW: return 40
				ItemData.WeaponType.DAGGER: return 41
				ItemData.WeaponType.GREATSWORD: return [1, 3, 5, 7][mini(item.rarity, 3)]
				_: return [0, 2, 4, 6, 7][item.rarity]
		ItemData.Category.ARMOR:
			var variant: int = mini(item.rarity, 3)
			match item.equip_slot:
				ItemData.EquipSlot.HEAD: return 8 + 6 * variant
				ItemData.EquipSlot.CHEST: return 9 + 6 * variant
				ItemData.EquipSlot.HANDS: return 10 + 6 * variant
				ItemData.EquipSlot.LEGS: return 11 + 6 * variant
				ItemData.EquipSlot.FEET: return 12 + 6 * variant
				ItemData.EquipSlot.NECKLACE: return [35, 36, 37, 38, 39][item.rarity]
				ItemData.EquipSlot.RING: return 32 + item.rarity % 3
		ItemData.Category.CONSUMABLE: return 42
	return 45 if item.id == &"guardian_fragment" else (43 if item.id == &"medicinal_leaf" else 44)
