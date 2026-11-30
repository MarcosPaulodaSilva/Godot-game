class_name CryptDungeon
extends Node2D

signal exit_requested
signal dungeon_cleared(seed_used: int)
signal message_requested(speaker: String, text: String)

const ROOM_SIZE: Vector2 = Vector2(220.0, 160.0)
const WALL_THICKNESS: float = 16.0
const DOOR_WIDTH: float = 54.0

@export var bandit_scene: PackedScene = preload("res://scenes/enemies/bandit_dummy.tscn")
@export var boss_scene: PackedScene = preload("res://scenes/enemies/unnamed_guardian.tscn")

var layout: CryptLayout = null
var active_seed: int = 1
var entrance_position: Vector2 = Vector2.ZERO
var _exit_active: bool = false
var _exit_pos: Vector2 = Vector2.ZERO
var _interactables: Array[Dictionary] = []


func build_from_seed(seed_value: int) -> bool:
	active_seed = seed_value
	layout = CryptLayout.generate(seed_value)
	if layout == null:
		return false

	_interactables.clear()
	_exit_active = false

	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value

	for room in layout.rooms:
		var center: Vector2 = Vector2(room.grid_pos.x * ROOM_SIZE.x, room.grid_pos.y * ROOM_SIZE.y)
		_build_room_geometry(room, center)
		_populate_room(room, center, rng)

	entrance_position = Vector2(layout.rooms[0].grid_pos.x * ROOM_SIZE.x, layout.rooms[0].grid_pos.y * ROOM_SIZE.y)
	return true


func _unhandled_input(event: InputEvent) -> void:
	if not event.is_action_pressed("interact"):
		return
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if players.is_empty():
		return
	var player: Player = players[0] as Player
	if player == null:
		return

	if _exit_active and player.global_position.distance_to(_exit_pos) <= 32.0:
		exit_requested.emit()
		return

	for item in _interactables:
		if bool(item["used"]):
			continue
		var pos: Vector2 = item["pos"] as Vector2
		if player.global_position.distance_to(pos) <= 30.0:
			item["used"] = true
			var kind: String = String(item["kind"])
			var visual: Polygon2D = item["visual"] as Polygon2D
			if kind == "chest":
				if player.inventory != null:
					player.inventory.add_item(&"healing_tonic", 1)
				if visual != null:
					visual.color = Color(0.45, 0.4, 0.3, 1.0)
				message_requested.emit("BAÚ ANTIGO", "Você encontrou +1 Tônico de Cura.")
			elif kind == "rest":
				player.health.heal(35)
				if visual != null:
					visual.color = Color(0.95, 0.6, 0.25, 0.7)
				message_requested.emit("BRASEIRO DE DESCANSO", "Você recupera forças (+35 HP) antes de seguir adiante.")
			return


func _build_room_geometry(room: CryptLayout.RoomNode, center: Vector2) -> void:
	var floor_poly := Polygon2D.new()
	var hw: float = ROOM_SIZE.x * 0.5
	var hh: float = ROOM_SIZE.y * 0.5
	floor_poly.z_index = -10
	floor_poly.color = _room_floor_color(room.type)
	floor_poly.polygon = PackedVector2Array([
		Vector2(-hw, -hh), Vector2(hw, -hh), Vector2(hw, hh), Vector2(-hw, hh)
	])
	floor_poly.position = center
	add_child(floor_poly)

	var open_dirs: Dictionary = {}
	for nb_id in room.neighbors:
		var delta: Vector2i = layout.rooms[nb_id].grid_pos - room.grid_pos
		open_dirs[delta] = true

	_add_wall_side(center, Vector2i.UP, open_dirs.has(Vector2i.UP))
	_add_wall_side(center, Vector2i.DOWN, open_dirs.has(Vector2i.DOWN))
	_add_wall_side(center, Vector2i.LEFT, open_dirs.has(Vector2i.LEFT))
	_add_wall_side(center, Vector2i.RIGHT, open_dirs.has(Vector2i.RIGHT))


func _room_floor_color(room_type: CryptLayout.RoomType) -> Color:
	match room_type:
		CryptLayout.RoomType.ENTRANCE:
			return Color(0.22, 0.23, 0.27, 1.0)
		CryptLayout.RoomType.REST:
			return Color(0.26, 0.25, 0.24, 1.0)
		CryptLayout.RoomType.TREASURE:
			return Color(0.25, 0.24, 0.20, 1.0)
		CryptLayout.RoomType.BOSS:
			return Color(0.24, 0.18, 0.26, 1.0)
	return Color(0.19, 0.20, 0.24, 1.0)


func _add_wall_side(center: Vector2, dir: Vector2i, has_door: bool) -> void:
	var hw: float = ROOM_SIZE.x * 0.5
	var hh: float = ROOM_SIZE.y * 0.5
	var is_horiz: bool = dir.y != 0

	if not has_door:
		var size := Vector2(ROOM_SIZE.x, WALL_THICKNESS) if is_horiz else Vector2(WALL_THICKNESS, ROOM_SIZE.y)
		var pos := center + Vector2(0.0, dir.y * hh) if is_horiz else center + Vector2(dir.x * hw, 0.0)
		_spawn_wall_segment(pos, size)
		return

	if is_horiz:
		var seg_w: float = (ROOM_SIZE.x - DOOR_WIDTH) * 0.5
		var y_pos: float = center.y + dir.y * hh
		_spawn_wall_segment(Vector2(center.x - hw + seg_w * 0.5, y_pos), Vector2(seg_w, WALL_THICKNESS))
		_spawn_wall_segment(Vector2(center.x + hw - seg_w * 0.5, y_pos), Vector2(seg_w, WALL_THICKNESS))
	else:
		var seg_h: float = (ROOM_SIZE.y - DOOR_WIDTH) * 0.5
		var x_pos: float = center.x + dir.x * hw
		_spawn_wall_segment(Vector2(x_pos, center.y - hh + seg_h * 0.5), Vector2(WALL_THICKNESS, seg_h))
		_spawn_wall_segment(Vector2(x_pos, center.y + hh - seg_h * 0.5), Vector2(WALL_THICKNESS, seg_h))


func _spawn_wall_segment(pos: Vector2, size: Vector2) -> void:
	var body := StaticBody2D.new()
	body.position = pos
	var col := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = size
	col.shape = rect
	body.add_child(col)

	var vis := Polygon2D.new()
	vis.color = Color(0.11, 0.11, 0.14, 1.0)
	var hx: float = size.x * 0.5
	var hy: float = size.y * 0.5
	vis.polygon = PackedVector2Array([
		Vector2(-hx, -hy), Vector2(hx, -hy), Vector2(hx, hy), Vector2(-hx, hy)
	])
	body.add_child(vis)
	add_child(body)


func _populate_room(room: CryptLayout.RoomNode, center: Vector2, rng: RandomNumberGenerator) -> void:
	match room.type:
		CryptLayout.RoomType.COMBAT:
			var count: int = rng.randi_range(1, 2)
			for i in range(count):
				if bandit_scene != null:
					var enemy: Node2D = bandit_scene.instantiate() as Node2D
					if enemy != null:
						var offset := Vector2((-28.0 if i == 0 else 28.0), rng.randf_range(-20.0, 20.0))
						enemy.position = center + offset
						add_child(enemy)
		CryptLayout.RoomType.TREASURE:
			var chest_vis := Polygon2D.new()
			chest_vis.position = center
			chest_vis.color = Color(0.88, 0.72, 0.24, 1.0)
			chest_vis.polygon = PackedVector2Array([Vector2(-10, -7), Vector2(10, -7), Vector2(10, 7), Vector2(-10, 7)])
			add_child(chest_vis)
			_interactables.append({"kind": "chest", "pos": center, "used": false, "visual": chest_vis})
		CryptLayout.RoomType.REST:
			var brazier := Polygon2D.new()
			brazier.position = center
			brazier.color = Color(0.95, 0.45, 0.18, 1.0)
			brazier.polygon = PackedVector2Array([Vector2(-9, 0), Vector2(0, -9), Vector2(9, 0), Vector2(0, 9)])
			add_child(brazier)
			_interactables.append({"kind": "rest", "pos": center, "used": false, "visual": brazier})
		CryptLayout.RoomType.BOSS:
			_exit_pos = center + Vector2(0.0, -45.0)
			if boss_scene != null:
				var boss: UnnamedGuardian = boss_scene.instantiate() as UnnamedGuardian
				if boss != null:
					boss.position = center
					boss.boss_defeated.connect(_on_boss_defeated)
					add_child(boss)


func _on_boss_defeated() -> void:
	_exit_active = true
	var portal := Polygon2D.new()
	portal.position = _exit_pos
	portal.color = Color(0.45, 0.85, 1.0, 0.9)
	portal.polygon = PackedVector2Array([
		Vector2(-14, 0), Vector2(-10, -10), Vector2(0, -14), Vector2(10, -10),
		Vector2(14, 0), Vector2(10, 10), Vector2(0, 14), Vector2(-10, 10)
	])
	add_child(portal)
	dungeon_cleared.emit(active_seed)
	message_requested.emit("CRIPTA DO MARCO PARTIDO", "O Guardião Sem Nome caiu! Aproxime-se do selo azul e pressione E para retornar a Grünwald.")
