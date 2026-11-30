extends Node

const SAVE_PATH: String = "user://grunwald-save-v1.json"
const SCHEMA_VERSION: int = 1


func save_game(player: Player, konrad: KonradCompanion = null, path: String = SAVE_PATH) -> bool:
	if player == null:
		return false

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

	var json_text: String = JSON.stringify(payload, "\t")
	var tmp_path: String = path + ".tmp"
	var file: FileAccess = FileAccess.open(tmp_path, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(json_text)
	file.flush()
	file.close()

	var abs_tmp: String = ProjectSettings.globalize_path(tmp_path)
	var abs_dst: String = ProjectSettings.globalize_path(path)
	var err: Error = DirAccess.rename_absolute(abs_tmp, abs_dst)
	return err == OK


func load_game(player: Player, konrad: KonradCompanion = null, path: String = SAVE_PATH) -> bool:
	if player == null or not FileAccess.file_exists(path):
		return false

	var file: FileAccess = FileAccess.open(path, FileAccess.READ)
	if file == null:
		return false
	var text: String = file.get_as_text()
	file.close()

	var parsed: Variant = JSON.parse_string(text)
	if not (parsed is Dictionary):
		return false
	var data: Dictionary = parsed as Dictionary
	if int(data.get("schema_version", 0)) != SCHEMA_VERSION:
		return false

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

	if data.get("player") is Dictionary:
		var p_data: Dictionary = data["player"] as Dictionary
		var px: float = float(p_data.get("x", player.global_position.x))
		var py: float = float(p_data.get("y", player.global_position.y))
		if is_finite(px) and is_finite(py):
			player.global_position = Vector2(px, py)
		var loaded_hp: int = clampi(int(p_data.get("hp", player.health.max_hp)), 1, player.health.max_hp)
		player.health.current_hp = loaded_hp
		player.health.health_changed.emit(loaded_hp, player.health.max_hp)
		var loaded_stam: float = clampf(float(p_data.get("stamina", player.stamina.max_stamina)), 0.0, player.stamina.max_stamina)
		if is_finite(loaded_stam):
			player.stamina.current_stamina = loaded_stam
			player.stamina.stamina_changed.emit(loaded_stam, player.stamina.max_stamina)

	if konrad != null and data.get("konrad") is Dictionary:
		var k_data: Dictionary = data["konrad"] as Dictionary
		var kx: float = float(k_data.get("x", konrad.global_position.x))
		var ky: float = float(k_data.get("y", konrad.global_position.y))
		if is_finite(kx) and is_finite(ky):
			konrad.global_position = Vector2(kx, ky)
		konrad.health.current_hp = clampi(int(k_data.get("hp", konrad.health.max_hp)), 1, konrad.health.max_hp)
		konrad.companion_state = KonradCompanion.CompanionState.FOLLOW
		konrad.hurtbox.invulnerable = false

	var main_node: Node = get_tree().current_scene if is_inside_tree() else null
	if main_node != null and data.get("story_flags") is Dictionary:
		main_node.set("story_flags", (data["story_flags"] as Dictionary).duplicate())

	return true
