class_name InventoryComponent
extends Node

signal inventory_changed
signal weapon_equipped(item: ItemData)

@export var catalog: Array[ItemData] = []
@export var starter_weapon_id: StringName = &"iron_sword"

var quantities: Dictionary = {}
var equipped_weapon_id: StringName = &""
var _catalog_by_id: Dictionary = {}


func _ready() -> void:
	_rebuild_catalog()
	for item in catalog:
		if item != null and not item.id.is_empty():
			add_item(item.id, 2 if item.category == ItemData.Category.CONSUMABLE else 1)
	if not starter_weapon_id.is_empty():
		equip_weapon(starter_weapon_id)


func _rebuild_catalog() -> void:
	_catalog_by_id.clear()
	for item in catalog:
		if item != null and not item.id.is_empty():
			_catalog_by_id[item.id] = item


func find_item(id: StringName) -> ItemData:
	if _catalog_by_id.is_empty() and not catalog.is_empty():
		_rebuild_catalog()
	return _catalog_by_id.get(id, null) as ItemData


func get_quantity(id: StringName) -> int:
	return maxi(0, int(quantities.get(id, 0)))


func add_item(id: StringName, amount: int = 1) -> bool:
	if amount <= 0:
		return false
	var item: ItemData = find_item(id)
	if item == null:
		return false
	var current: int = get_quantity(id)
	if item.unique_item:
		if current >= 1:
			return false
		quantities[id] = 1
	else:
		quantities[id] = current + amount
	inventory_changed.emit()
	return true


func remove_item(id: StringName, amount: int = 1) -> bool:
	if amount <= 0:
		return false
	var current: int = get_quantity(id)
	if current < amount:
		return false
	var next_qty: int = current - amount
	if next_qty <= 0:
		quantities.erase(id)
	else:
		quantities[id] = next_qty
	inventory_changed.emit()
	return true


func equip_weapon(id: StringName) -> bool:
	if get_quantity(id) <= 0:
		return false
	var item: ItemData = find_item(id)
	if item == null or item.category != ItemData.Category.WEAPON:
		return false
	equipped_weapon_id = id
	weapon_equipped.emit(item)
	inventory_changed.emit()
	return true


func get_equipped_weapon() -> ItemData:
	if equipped_weapon_id.is_empty():
		return null
	return find_item(equipped_weapon_id)


func use_consumable(id: StringName, health: HealthComponent) -> bool:
	if health == null or health.is_dead():
		return false
	var item: ItemData = find_item(id)
	if item == null or item.category != ItemData.Category.CONSUMABLE:
		return false
	if get_quantity(id) <= 0:
		return false
	if health.current_hp >= health.max_hp:
		return false
	if not remove_item(id, 1):
		return false
	health.heal(item.heal_amount)
	return true


func to_dict() -> Dictionary:
	var out_items: Dictionary = {}
	for k in quantities.keys():
		var qty: int = get_quantity(k as StringName)
		if qty > 0:
			out_items[String(k)] = qty
	return {
		"items": out_items,
		"equipped_weapon": String(equipped_weapon_id),
	}


func from_dict(data: Dictionary) -> void:
	quantities.clear()
	var raw_items: Variant = data.get("items", {})
	if raw_items is Dictionary:
		for k in (raw_items as Dictionary).keys():
			var item_id: StringName = StringName(String(k))
			var qty: int = int((raw_items as Dictionary)[k])
			if qty > 0 and find_item(item_id) != null:
				add_item(item_id, qty)
	var eq: StringName = StringName(String(data.get("equipped_weapon", "")))
	if not eq.is_empty() and get_quantity(eq) > 0:
		equip_weapon(eq)
	elif not starter_weapon_id.is_empty() and get_quantity(starter_weapon_id) > 0:
		equip_weapon(starter_weapon_id)
	inventory_changed.emit()
