extends Node

const SAVE_PATH: String = "user://grunwald-save-v1.json"
const SCHEMA_VERSION: int = 1

const TEST_SLOT: int = 0
const SLOT_LABELS: Array[String] = ["Laboratório", "Jornada de Marcos", "Jornada II", "Jornada III"]

var save_path: String = SAVE_PATH
var slot_directory: String = "user://"
var active_slot: int = 1
var pending_load: bool = false
var title_load_error: bool = false
var campaign_profile: String = "legacy"


func slot_label(slot: int) -> String:
	return SLOT_LABELS[slot] if slot >= 0 and slot < SLOT_LABELS.size() else ""


func slot_path(slot: int) -> String:
	match slot:
		0: return slot_directory.path_join("grunwald-dev-lab-v1.json")
		1: return slot_directory.path_join(SAVE_PATH.get_file())
		2, 3: return slot_directory.path_join("grunwald-save-slot-%d-v1.json" % slot)
	return ""


func select_slot(slot: int, should_load: bool) -> bool:
	var path: String = slot_path(slot)
	if path.is_empty():
		return false
	active_slot = slot
	save_path = path
	pending_load = should_load
	return true


func slot_summary(slot: int) -> String:
	var path: String = slot_path(slot)
	if path.is_empty() or not FileAccess.file_exists(path):
		return "Novo jogo"
	var data: Dictionary = _read_valid_save(path)
	if data.is_empty():
		return "Arquivo inválido"
	var world: Dictionary = data.get("world", {})
	var progression: Dictionary = data.get("progression", {})
	var level: int = maxi(1, int(progression.get("level", 1)))
	var region: String = "Cripta" if world.get("in_dungeon", false) else "Grünwald"
	return "Nível %d · %s" % [level, region]


func has_save(path: String = "") -> bool:
	return FileAccess.file_exists(path if not path.is_empty() else save_path)


func save_game(player: Player, konrad: KonradCompanion = null, path: String = "") -> bool:
	if player == null or player.health.is_dead():
		return false
	var destination: String = path if not path.is_empty() else save_path

	var clock: Node = get_node_or_null(^"/root/GameClock") if is_inside_tree() else null
	var current_hour: float = float(clock.get("current_hour")) if clock != null else 8.0
	var payload: Dictionary = {
		"schema_version": SCHEMA_VERSION,
		"hour": current_hour,
		"player": {
			"x": player.global_position.x,
			"y": player.global_position.y,
			"hp": player.health.current_hp,
			"stamina": player.stamina.current_stamina,
			"last_melee_weapon": String(player.last_melee_weapon_id),
			"last_bow": String(player.last_bow_id),
		},
	}

	var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
	if prog != null:
		payload["progression"] = prog.to_dict()

	var inv: InventoryComponent = player.get_node_or_null(^"InventoryComponent") as InventoryComponent
	if inv != null:
		payload["inventory"] = inv.to_dict()

	if konrad != null:
		payload["konrad"] = {
			"x": konrad.global_position.x,
			"y": konrad.global_position.y,
			"hp": konrad.health.current_hp,
		}

	var main_node: Node = get_tree().current_scene if is_inside_tree() else null
	if main_node != null and main_node.get("story_flags") is Dictionary:
		payload["story_flags"] = (main_node.get("story_flags") as Dictionary).duplicate()
	if main_node != null:
		payload["world"] = {
			"in_dungeon": bool(main_node.get("in_dungeon")),
			"capital_zone": String(main_node.get("capital_zone")) if main_node is MainWorld else "",
			"crypt_seed": int(main_node.get("crypt_seed")),
			"return_x": float(main_node.get("_overworld_return_pos").x) if main_node.get("_overworld_return_pos") is Vector2 else 260.0,
			"return_y": float(main_node.get("_overworld_return_pos").y) if main_node.get("_overworld_return_pos") is Vector2 else 0.0,
		}

	var json_text: String = JSON.stringify(payload, "\t")
	var tmp_path: String = destination + ".tmp"
	var file: FileAccess = FileAccess.open(tmp_path, FileAccess.WRITE)
	if file == null:
		return false
	var written: bool = file.store_string(json_text)
	file.flush()
	var write_error: Error = file.get_error()
	file.close()

	var abs_tmp: String = ProjectSettings.globalize_path(tmp_path)
	var abs_dst: String = ProjectSettings.globalize_path(destination)
	if not written or write_error != OK or DirAccess.rename_absolute(abs_tmp, abs_dst) != OK:
		DirAccess.remove_absolute(abs_tmp)
		return false
	return true


func _read_valid_save(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if not parsed is Dictionary:
		return {}
	var data: Dictionary = parsed
	if data.get("schema_version") != SCHEMA_VERSION or not data.get("player") is Dictionary:
		return {}
	for section: String in ["player", "konrad", "world", "progression", "inventory", "story_flags"]:
		if data.has(section) and not data[section] is Dictionary:
			return {}
	if not _is_finite_number(data.get("hour", 8.0)):
		return {}

	var player_data: Dictionary = data["player"]
	for key: String in ["last_melee_weapon", "last_bow"]:
		if player_data.has(key) and not player_data[key] is String:
			return {}
	var world: Dictionary = data.get("world", {})
	if not world.get("in_dungeon", false) is bool:
		return {}
	if not world.get("capital_zone", "") is String or world.get("capital_zone", "") not in ["", "city", "hall", "archives"]:
		return {}
	if world.get("in_dungeon", false) == true and not String(world.get("capital_zone", "")).is_empty():
		return {}
	var inventory: Dictionary = data.get("inventory", {})
	if not inventory.get("equipped_weapon", "") is String or not inventory.get("items", {}) is Dictionary or not inventory.get("equipped_items", {}) is Dictionary:
		return {}
	for item_id: Variant in (inventory.get("equipped_items", {}) as Dictionary).values():
		if not item_id is String:
			return {}

	for section: String in ["player", "konrad", "world", "progression"]:
		var values: Dictionary = data.get(section, {})
		for key: String in values:
			if key in ["last_melee_weapon", "last_bow", "in_dungeon", "capital_zone"]:
				continue
			if not _is_finite_number(values[key]):
				return {}
	return data


func _is_finite_number(value: Variant) -> bool:
	return (value is int or value is float) and is_finite(float(value))


func load_game(player: Player, konrad: KonradCompanion = null, path: String = "") -> bool:
	if player == null:
		return false
	var data: Dictionary = _read_valid_save(path if not path.is_empty() else save_path)
	if data.is_empty():
		return false
	player.clear_in_flight_attacks()

	var main_node: Node = get_tree().current_scene if is_inside_tree() else null
	if main_node != null and data.get("story_flags") is Dictionary:
		main_node.set("story_flags", (data["story_flags"] as Dictionary).duplicate())
	if main_node is MainWorld:
		main_node.restoring_community = true
		main_node.clear_projectiles()
		main_node.community.validate()
		main_node.chronicle.validate()
		main_node.reference_campaign.prepare(false)
	var restart_crypt: bool = false
	if main_node != null and data.get("world") is Dictionary:
		var world: Dictionary = data["world"] as Dictionary
		var saved_in_dungeon: bool = bool(world.get("in_dungeon", false))
		restart_crypt = saved_in_dungeon
		var saved_seed: int = int(world.get("crypt_seed", 1047))
		if main_node.has_method("restore_saved_location"):
			main_node.call("restore_saved_location", saved_in_dungeon, saved_seed,
				Vector2(float(world.get("return_x", 260.0)), float(world.get("return_y", 0.0))), StringName(world.get("capital_zone", "")))

	var hour_val: float = float(data.get("hour", 8.0))
	var clock: Node = get_node_or_null(^"/root/GameClock") if is_inside_tree() else null
	if clock != null and not is_nan(hour_val) and is_finite(hour_val):
		clock.call("set_hour", hour_val)

	var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
	if prog != null and data.get("progression") is Dictionary:
		prog.from_dict(data["progression"] as Dictionary)
		player.apply_progression_stats()

	var inv: InventoryComponent = player.get_node_or_null(^"InventoryComponent") as InventoryComponent
	if inv != null and data.get("inventory") is Dictionary:
		inv.from_dict(data["inventory"] as Dictionary)
		player.apply_progression_stats()

	if data.get("player") is Dictionary:
		var p_data: Dictionary = data["player"] as Dictionary
		var px: float = float(p_data.get("x", player.global_position.x))
		var py: float = float(p_data.get("y", player.global_position.y))
		if not restart_crypt and is_finite(px) and is_finite(py):
			player.global_position = Vector2(px, py)
		player.last_melee_weapon_id = StringName(String(p_data.get("last_melee_weapon", player.last_melee_weapon_id)))
		player.last_bow_id = StringName(String(p_data.get("last_bow", player.last_bow_id)))
		player.reset_combat_state()
		var loaded_hp: int = clampi(int(p_data.get("hp", player.health.max_hp)), 1, player.health.max_hp)
		player.health.current_hp = loaded_hp
		player.health.health_changed.emit(loaded_hp, player.health.max_hp)
		var loaded_stam: float = clampf(float(p_data.get("stamina", player.stamina.max_stamina)), 0.0, player.stamina.max_stamina)
		if is_finite(loaded_stam):
			player.stamina.current_stamina = loaded_stam
			player.stamina.stamina_changed.emit(loaded_stam, player.stamina.max_stamina)

	if konrad != null and data.get("konrad") is Dictionary:
		var stationary: bool = (data.get("story_flags", {}) as Dictionary).get("konrad_waiting", false) == true
		var k_data: Dictionary = data["konrad"] as Dictionary
		var kx: float = float(k_data.get("x", konrad.global_position.x))
		var ky: float = float(k_data.get("y", konrad.global_position.y))
		if (not restart_crypt or stationary) and is_finite(kx) and is_finite(ky):
			konrad.global_position = Vector2(kx, ky)
		konrad.health.current_hp = clampi(int(k_data.get("hp", konrad.health.max_hp)), 1, konrad.health.max_hp)
		konrad.companion_state = KonradCompanion.CompanionState.FOLLOW
		konrad.hurtbox.invulnerable = false
		konrad.hitbox.set_active(false)
		konrad.slash_visual.hide()
		konrad.status_label.text = ""

	if main_node is MainWorld:
		main_node.restoring_community = false
		(main_node as MainWorld).refresh_world_flags()
		(main_node as MainWorld).check_loaded_overworld_position.call_deferred()

	return true
