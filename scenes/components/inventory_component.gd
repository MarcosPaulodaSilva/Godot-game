class_name InventoryComponent
extends Node

signal inventory_changed
signal weapon_equipped(item: ItemData)
signal armor_changed

@export var catalog: Array[ItemData] = []
@export var starter_weapon_id: StringName = &"iron_sword"
@export var starting_coins: int = 40
@export var starting_items: Dictionary = {"iron_sword": 1, "shortbow": 1, "healing_tonic": 2}

const STACK_LIMIT: int = 999
const SHOP_STOCK: Dictionary = {&"healing_tonic": 12, &"stamina_tonic": 10, &"village_blade": 65, &"ash_greatsword": 85, &"rusted_dual_blades": 75, &"shortbow": 40}

var quantities: Dictionary = {}
var equipped_weapon_id: StringName = &""
var equipped_items: Dictionary = {}
var coins: int = 0
var _catalog_by_id: Dictionary = {}


func _ready() -> void:
	_load_item_catalog()
	_rebuild_catalog()
	coins = maxi(0, starting_coins)
	for item_id in starting_items:
		add_item(StringName(item_id), int(starting_items[item_id]))
	if not starter_weapon_id.is_empty():
		equip_weapon(starter_weapon_id)


func _load_item_catalog() -> void:
	var dir := DirAccess.open("res://resources/items")
	if dir == null:
		return
	dir.list_dir_begin()
	var file_name := dir.get_next()
	while not file_name.is_empty():
		if not dir.current_is_dir() and file_name.ends_with(".tres"):
			var loaded := load("res://resources/items/" + file_name) as ItemData
			if loaded == null:
				file_name = dir.get_next()
				continue
			var already_exists := false
			for existing in catalog:
				if existing != null and existing.id == loaded.id:
					already_exists = true
					break
			if not already_exists:
				catalog.append(loaded)
		file_name = dir.get_next()
	dir.list_dir_end()
	catalog.sort_custom(func(a: ItemData, b: ItemData) -> bool: return String(a.id) < String(b.id))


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
		if current >= STACK_LIMIT:
			return false
		quantities[id] = current + mini(amount, STACK_LIMIT - current)
	inventory_changed.emit()
	return true


func remove_item(id: StringName, amount: int = 1) -> bool:
	if amount <= 0:
		return false
	var current: int = get_quantity(id)
	if current < amount:
		return false
	var next_qty: int = current - amount
	if next_qty == 0 and (equipped_weapon_id == id or equipped_items.values().has(id)):
		return false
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


func equip_item(id: StringName) -> bool:
	var item: ItemData = find_item(id)
	if item == null or get_quantity(id) <= 0:
		return false
	if item.category == ItemData.Category.WEAPON:
		return equip_weapon(id)
	if item.category != ItemData.Category.ARMOR or item.equip_slot == ItemData.EquipSlot.NONE:
		return false
	equipped_items[item.equip_slot] = id
	_inventory_equipment_changed()
	return true


func unequip_item(slot: ItemData.EquipSlot) -> bool:
	if not equipped_items.erase(slot):
		return false
	_inventory_equipment_changed()
	return true


func get_equipped_item(slot: ItemData.EquipSlot) -> ItemData:
	return find_item(StringName(equipped_items.get(slot, &"")))


func _inventory_equipment_changed() -> void:
	armor_changed.emit()
	inventory_changed.emit()


func get_equipment_totals() -> Dictionary:
	var totals := {"hp": 0, "stamina": 0.0, "damage": 0, "defense": 0, "crit": 0.0, "dodge_stamina": 0.0}
	totals.merge({"block": 0.0, "parry": 0.0, "stamina_regen": 0.0, "ward": 0.0})
	var wearing: Array = equipped_items.values()
	if not equipped_weapon_id.is_empty():
		wearing.append(equipped_weapon_id)
	for item_id in wearing:
		var item: ItemData = find_item(StringName(item_id))
		if item == null:
			continue
		totals.hp += item.bonus_hp
		totals.stamina += item.bonus_stamina
		totals.damage += item.bonus_damage
		totals.defense += item.bonus_defense
		totals.crit += item.bonus_crit_chance
		totals.dodge_stamina += item.bonus_dodge_stamina
		totals.block += item.bonus_block
		totals.parry += item.bonus_parry
		totals.stamina_regen += item.bonus_stamina_regen
		totals.ward += item.bonus_ward
	return totals


func is_crypt_loot_candidate(item: ItemData, elite: bool = false) -> bool:
	if item == null or item.category == ItemData.Category.QUEST:
		return false
	if item.id == &"marco_blade" or starting_items.has(String(item.id)) or SHOP_STOCK.has(item.id):
		return false
	return not elite or (item.rarity >= ItemData.Rarity.RARE and item.category != ItemData.Category.CONSUMABLE)


func roll_crypt_loot(rng: RandomNumberGenerator, elite: bool = false) -> ItemData:
	var world: MainWorld = get_tree().current_scene as MainWorld if is_inside_tree() else null
	if world != null and world.reference_campaign.active(): return world.reference_campaign.loot(rng, elite)
	var candidates_by_rarity: Array[Array] = [[], [], [], [], []]
	for item in catalog:
		if not is_crypt_loot_candidate(item, elite):
			continue
		if get_quantity(item.id) >= (1 if item.unique_item else STACK_LIMIT):
			continue
		candidates_by_rarity[clampi(item.rarity, 0, 4)].append(item)
	var rarity_weights: Array[float] = [50.0, 28.0, 15.0, 6.0, 1.0]
	var total_weight: float = 0.0
	for rarity in range(candidates_by_rarity.size()):
		if not candidates_by_rarity[rarity].is_empty():
			total_weight += rarity_weights[rarity]
	if total_weight <= 0.0:
		return null
	var roll: float = rng.randf_range(0.0, total_weight)
	for rarity in range(candidates_by_rarity.size()):
		if candidates_by_rarity[rarity].is_empty():
			continue
		roll -= rarity_weights[rarity]
		if roll <= 0.0:
			return candidates_by_rarity[rarity][rng.randi_range(0, candidates_by_rarity[rarity].size() - 1)]
	return null


func get_equipped_weapon() -> ItemData:
	if equipped_weapon_id.is_empty():
		return null
	return find_item(equipped_weapon_id)


func use_consumable(id: StringName, health: HealthComponent, stamina: StaminaComponent = null) -> bool:
	if health == null or health.is_dead():
		return false
	var item: ItemData = find_item(id)
	if item == null or item.category != ItemData.Category.CONSUMABLE:
		return false
	if get_quantity(id) <= 0:
		return false
	var can_heal: bool = item.heal_amount > 0 and health.current_hp < health.max_hp
	var can_restore_stamina: bool = stamina != null and item.restore_stamina > 0.0 and stamina.current_stamina < stamina.max_stamina
	if not can_heal and not can_restore_stamina:
		return false
	if not remove_item(id, 1):
		return false
	if item.heal_amount > 0:
		var prog: ProgressionComponent = get_parent().get_node_or_null(^"ProgressionComponent") as ProgressionComponent
		health.heal(item.heal_amount + (prog.intelligence * 2 if prog != null else 0))
	if stamina != null and item.restore_stamina > 0.0:
		stamina.restore(item.restore_stamina)
	return true


func buy_item(id: StringName, price: int) -> bool:
	var item: ItemData = find_item(id)
	if item == null or price < 0 or coins < price:
		return false
	if item.unique_item and get_quantity(id) > 0:
		return false
	coins -= price
	if not add_item(id, 1):
		coins += price
		return false
	inventory_changed.emit()
	return true


func sell_item(id: StringName, price: int) -> bool:
	var item: ItemData = find_item(id)
	var world: MainWorld = get_tree().current_scene as MainWorld if is_inside_tree() else null
	var reference_material: bool = world != null and world.reference_campaign.active() and String(id).begins_with("html_")
	if item == null or item.unique_item or (item.category == ItemData.Category.QUEST and not reference_material) or price < 0:
		return false
	if item.category == ItemData.Category.WEAPON and id == equipped_weapon_id:
		return false
	if item.category == ItemData.Category.ARMOR and equipped_items.get(item.equip_slot, &"") == id:
		return false
	if not remove_item(id, 1):
		return false
	coins += price
	inventory_changed.emit()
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
		"coins": coins,
		"equipped_items": _equipment_to_dict(),
	}


func _equipment_to_dict() -> Dictionary:
	var out := {}
	for slot in equipped_items:
		out[str(int(slot))] = String(equipped_items[slot])
	return out


func from_dict(data: Dictionary) -> void:
	quantities.clear()
	equipped_items.clear()
	equipped_weapon_id = &""
	var raw_coins: Variant = data.get("coins", starting_coins)
	coins = int(clampf(float(raw_coins), 0.0, 2_000_000_000.0)) if (raw_coins is int or raw_coins is float) and is_finite(float(raw_coins)) else starting_coins
	var raw_items: Variant = data.get("items", {})
	if raw_items is Dictionary:
		for k in (raw_items as Dictionary).keys():
			var item_id: StringName = StringName(String(k))
			var raw_qty: Variant = raw_items[k]
			if not (raw_qty is int or raw_qty is float) or not is_finite(float(raw_qty)):
				continue
			var qty: int = int(clampf(float(raw_qty), 0.0, STACK_LIMIT))
			if qty > 0 and find_item(item_id) != null:
				add_item(item_id, qty)
	var eq: StringName = StringName(String(data.get("equipped_weapon", "")))
	if not equip_weapon(eq) and not equip_weapon(starter_weapon_id):
		for item in catalog:
			if item.category == ItemData.Category.WEAPON and equip_weapon(item.id):
				break
	var raw_equipment: Variant = data.get("equipped_items", {})
	if raw_equipment is Dictionary:
		for slot_key in raw_equipment:
			var item_id := StringName(String(raw_equipment[slot_key]))
			var item: ItemData = find_item(item_id)
			if item != null and item.category == ItemData.Category.ARMOR and int(item.equip_slot) == int(slot_key) and get_quantity(item_id) > 0:
				equipped_items[item.equip_slot] = item_id
	if equipped_weapon_id.is_empty():
		weapon_equipped.emit(null)
	_inventory_equipment_changed()
