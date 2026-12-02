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

var reward_flags: Dictionary = {}
var layout: CryptLayout = null
var active_seed: int = 1
var entrance_position: Vector2 = Vector2.ZERO
var _exit_active: bool = false
var _exit_pos: Vector2 = Vector2.ZERO
var _interactables: Array[Dictionary] = []
var _loot_rng := RandomNumberGenerator.new()
var _room_enemies: Dictionary = {}
var _entry_gates: Dictionary = {}
var _room_shrouds: Dictionary = {}
var _highest_unlocked_path_index: int = 0
var _creature_spawn_count: int = 0


func build_from_seed(seed_value: int) -> bool:
	active_seed = seed_value
	layout = CryptLayout.generate(seed_value)
	if layout == null:
		return false

	_interactables.clear()
	_creature_spawn_count = 0
	_room_enemies.clear()
	_entry_gates.clear()
	_exit_active = false
	_highest_unlocked_path_index = 0

	var rng := RandomNumberGenerator.new()
	rng.seed = seed_value
	_loot_rng.seed = seed_value ^ 0x5F3759DF

	for room in layout.rooms:
		var center: Vector2 = Vector2(room.grid_pos.x * ROOM_SIZE.x, room.grid_pos.y * ROOM_SIZE.y)
		_build_room_geometry(room, center)
		_populate_room(room, center, rng)
	for path_index in range(1, layout.main_path.size()):
		_spawn_entry_gate(path_index)
	_advance_path_unlocks()

	entrance_position = Vector2(layout.rooms[0].grid_pos.x * ROOM_SIZE.x, layout.rooms[0].grid_pos.y * ROOM_SIZE.y)
	return true


func _ready() -> void:
	for enemies: Array in _room_enemies.values():
		for enemy: Node in enemies:
			enemy.set_physics_process(false)


func _process(_delta: float) -> void:
	var player: Node2D = get_tree().get_first_node_in_group(&"player") as Node2D
	if player == null:
		return
	var tile := Vector2i((player.global_position / ROOM_SIZE).round())
	if layout.occupied.has(tile):
		var audio: Node = get_node_or_null(^"/root/GameAudio")
		if audio != null:
			var boss_room: bool = layout.rooms[int(layout.occupied[tile])].type == CryptLayout.RoomType.BOSS
			audio.call("play_region", &"guardian" if boss_room and not _exit_active else &"crypt")
	var shroud: Polygon2D = _room_shrouds.get(tile)
	if shroud != null:
		_room_shrouds.erase(tile)
		shroud.queue_free()
		for enemy: Node in _room_enemies.get(layout.occupied[tile], []):
			enemy.set_physics_process(true)


func get_interaction_hint(player_position: Vector2) -> String:
	if _exit_active and player_position.distance_to(_exit_pos) <= 32.0:
		return "Voltar a Grünwald pelo selo azul"
	for item in _interactables:
		if not bool(item["used"]) and player_position.distance_to(item["pos"]) <= 30.0:
			return "Abrir baú" if item["kind"] == "chest" else "Usar braseiro"
	return ""


func _reward_claimed(key: String) -> bool:
	return bool(reward_flags.get("crypt_%d_%s" % [active_seed, key], false))


func _claim_reward(key: String) -> void:
	reward_flags["crypt_%d_%s" % [active_seed, key]] = true


func _unhandled_input(event: InputEvent) -> void:
	if not event.is_action_pressed("interact"):
		return
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if players.is_empty():
		return
	var player: Player = players[0] as Player
	if player == null or player.health.is_dead():
		return

	if _exit_active and player.global_position.distance_to(_exit_pos) <= 32.0:
		get_viewport().set_input_as_handled()
		exit_requested.emit()
		return

	for item in _interactables:
		if bool(item["used"]):
			continue
		var pos: Vector2 = item["pos"] as Vector2
		if player.global_position.distance_to(pos) <= 30.0:
			get_viewport().set_input_as_handled()
			if item["kind"] == "rest" and player.health.current_hp >= player.health.max_hp:
				message_requested.emit("BRASEIRO", "Sua vida já está cheia.")
				return
			item["used"] = true
			var kind: String = String(item["kind"])
			var visual: Sprite2D = item["visual"] as Sprite2D
			if kind == "chest":
				var audio: Node = get_node_or_null(^"/root/GameAudio")
				if audio != null:
					audio.call("effect", &"chest")
				var loot: ItemData = null
				if player.inventory != null:
					var chest_rng := RandomNumberGenerator.new()
					chest_rng.seed = active_seed ^ int(item["room_id"]) ^ 0x5F3759DF
					loot = player.inventory.roll_crypt_loot(chest_rng)
					if loot != null and not player.inventory.add_item(loot.id, 1):
						loot = null
				_claim_reward("chest_%d" % int(item["room_id"]))
				if visual != null:
					visual.self_modulate = Color(0.45, 0.4, 0.3, 1.0)
				message_requested.emit("BAÚ ANTIGO", "Você encontrou: %s (%s)." % [loot.display_name, _rarity_name(loot.rarity)] if loot != null else "O baú está vazio.")
			elif kind == "rest":
				var healed: int = player.health.heal(35)
				if visual != null:
					visual.self_modulate = Color(0.66, 0.51, 0.46, 0.8)
				message_requested.emit("BRASEIRO DE DESCANSO", "Você recuperou %d de vida." % healed)
			return
	return


func _build_room_geometry(room: CryptLayout.RoomNode, center: Vector2) -> void:
	var floor_poly := Polygon2D.new()
	var hw: float = ROOM_SIZE.x * 0.5
	var hh: float = ROOM_SIZE.y * 0.5
	floor_poly.z_index = -10
	floor_poly.texture = load("res://assets/vadronia/world/crypt_floor.png") as Texture2D
	floor_poly.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	floor_poly.color = Color.WHITE.lerp(_room_floor_color(room.type), 0.22)
	floor_poly.polygon = PackedVector2Array([
		Vector2(-hw, -hh), Vector2(hw, -hh), Vector2(hw, hh), Vector2(-hw, hh)
	])
	floor_poly.uv = PackedVector2Array([Vector2.ZERO, Vector2(110, 0), Vector2(110, 80), Vector2(0, 80)])
	floor_poly.position = center
	add_child(floor_poly)
	if room.type in [CryptLayout.RoomType.ENTRANCE, CryptLayout.RoomType.BOSS]:
		var sigil := Sprite2D.new()
		var art: String = "crypt_sigil" if room.type == CryptLayout.RoomType.BOSS else "crypt_seal"
		sigil.texture = load("res://assets/vadronia/world/%s.png" % art) as Texture2D
		sigil.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		sigil.scale = Vector2.ONE * 1.7
		sigil.position = center
		sigil.z_index = -9
		add_child(sigil)
	for dx in [-1.0, 1.0]:
		_room_prop("brazier", center + Vector2(dx * (hw - 21.0), -hh + 23.0), 26.0)

	if room.type != CryptLayout.RoomType.ENTRANCE:
		var shroud := Polygon2D.new()
		shroud.position = center
		shroud.z_index = 6
		shroud.color = Color("#111421")
		shroud.polygon = PackedVector2Array([
			Vector2(-hw + 8, -hh + 8), Vector2(hw - 8, -hh + 8),
			Vector2(hw - 8, hh - 8), Vector2(-hw + 8, hh - 8)
		])
		add_child(shroud)
		_room_shrouds[room.grid_pos] = shroud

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
		CryptLayout.RoomType.MINI_BOSS:
			return Color(0.31, 0.18, 0.17, 1.0)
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


func _rarity_name(rarity: ItemData.Rarity) -> String:
	return ["Comum", "Incomum", "Raro", "Épico", "Lendário"][clampi(rarity, 0, 4)]


func _spawn_entry_gate(path_index: int) -> void:
	var target: CryptLayout.RoomNode = layout.rooms[layout.main_path[path_index]]
	var previous: CryptLayout.RoomNode = layout.rooms[layout.main_path[path_index - 1]]
	var direction: Vector2i = previous.grid_pos - target.grid_pos
	var target_center := Vector2(target.grid_pos.x * ROOM_SIZE.x, target.grid_pos.y * ROOM_SIZE.y)
	var gate_position := target_center + Vector2(direction.x * ROOM_SIZE.x * 0.5, direction.y * ROOM_SIZE.y * 0.5)
	var gate_size := Vector2(DOOR_WIDTH, WALL_THICKNESS) if direction.y != 0 else Vector2(WALL_THICKNESS, DOOR_WIDTH)
	var gate := StaticBody2D.new()
	gate.position = gate_position
	gate.collision_layer = 9
	gate.collision_mask = 1
	var collision := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = gate_size
	collision.shape = shape
	gate.add_child(collision)
	var marker := Polygon2D.new()
	marker.color = Color(0.78, 0.35, 0.25, 1.0)
	marker.polygon = PackedVector2Array([Vector2(-gate_size.x * 0.5, -gate_size.y * 0.5), Vector2(gate_size.x * 0.5, -gate_size.y * 0.5), Vector2(gate_size.x * 0.5, gate_size.y * 0.5), Vector2(-gate_size.x * 0.5, gate_size.y * 0.5)])
	gate.add_child(marker)
	add_child(gate)
	_entry_gates[path_index] = gate


func _track_room_enemy(enemy: Node, room_id: int, reward_key: String) -> void:
	var enemies: Array = _room_enemies.get(room_id, [])
	enemies.append(enemy)
	_room_enemies[room_id] = enemies
	var health: HealthComponent = enemy.get_node_or_null(^"HealthComponent") as HealthComponent
	if health != null:
		health.died.connect(_on_room_enemy_died.bind(room_id, enemy, reward_key))


func _on_room_enemy_died(room_id: int, enemy: Node, reward_key: String) -> void:
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if not players.is_empty() and not _reward_claimed(reward_key):
		_claim_reward(reward_key)
		var player: Player = players[0] as Player
		if enemy.is_in_group(&"miniboss"):
			var captain_reward: ItemData = player.inventory.roll_crypt_loot(_loot_rng, true)
			if captain_reward != null:
				player.inventory.add_item(captain_reward.id)
			player.inventory.coins += 45
			message_requested.emit("CAPITÃO DERROTADO", "A guarda da cripta caiu. Recompensa: 45 coroas e %s." % (captain_reward.display_name if captain_reward != null else "nenhum equipamento disponível"))
		elif enemy is BanditDummy:
			var world: MainWorld = get_tree().current_scene as MainWorld
			var collected: bool = player.inventory.add_item(&"html_ancient_shard" if world != null and world.reference_campaign.active() else &"recovered_iron", 1)
			message_requested.emit("FERRO DA CRIPTA", "Você recolheu ferro do equipamento do bandido." if collected else "Você já carrega o máximo de ferro recuperado.")
	var enemies: Array = _room_enemies.get(room_id, [])
	enemies.erase(enemy)
	_room_enemies[room_id] = enemies
	if enemies.is_empty():
		_advance_path_unlocks()


func _advance_path_unlocks() -> void:
	while _highest_unlocked_path_index < layout.main_path.size():
		var current_room_id: int = layout.main_path[_highest_unlocked_path_index]
		var living: Array = _room_enemies.get(current_room_id, [])
		if not living.is_empty():
			return
		var next_index: int = _highest_unlocked_path_index + 1
		if next_index >= layout.main_path.size():
			return
		var gate: Node = _entry_gates.get(next_index)
		if gate != null and is_instance_valid(gate):
			gate.queue_free()
		_entry_gates.erase(next_index)
		_highest_unlocked_path_index = next_index
		var next_room: CryptLayout.RoomNode = layout.rooms[layout.main_path[next_index]]
		if next_room.type in [CryptLayout.RoomType.COMBAT, CryptLayout.RoomType.MINI_BOSS, CryptLayout.RoomType.BOSS]:
			if next_room.type == CryptLayout.RoomType.MINI_BOSS:
				message_requested.emit("GUARDIÃO DA CRIPTA", "Um capitão corrompido guarda a passagem. Derrote-o para avançar.")
			elif next_room.type == CryptLayout.RoomType.BOSS:
				message_requested.emit("CÂMARA FINAL", "A presença do Guardião Sem Nome desperta à frente.")
			else:
				message_requested.emit("PASSAGEM ABERTA", "Os inimigos caíram. A próxima sala da cripta está acessível.")
			return


func _spawn_wall_segment(pos: Vector2, size: Vector2) -> void:
	var body := StaticBody2D.new()
	body.collision_layer = 9
	body.position = pos
	var col := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = size
	col.shape = rect
	body.add_child(col)

	var vis := Polygon2D.new()
	vis.texture = load("res://assets/vadronia/world/crypt_wall.png") as Texture2D
	vis.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	vis.texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
	var hx: float = size.x * 0.5
	var hy: float = size.y * 0.5
	vis.polygon = PackedVector2Array([
		Vector2(-hx, -hy), Vector2(hx, -hy), Vector2(hx, hy), Vector2(-hx, hy)
	])
	var uv_extent := Vector2(size.x * 0.5, 16.0) if size.x > size.y else Vector2(size.y * 0.5, 16.0)
	var u: float = uv_extent.x
	vis.uv = PackedVector2Array([Vector2(0, 0), Vector2(u, 0), Vector2(u, 16), Vector2(0, 16)]) if size.x > size.y else PackedVector2Array([Vector2(0, 16), Vector2(0, 0), Vector2(u, 0), Vector2(u, 16)])
	body.add_child(vis)
	var seam := Line2D.new()
	seam.width = 1.5
	seam.default_color = Color("#5a515c")
	seam.points = PackedVector2Array([Vector2(-hx, -hy + 2), Vector2(hx, -hy + 2)]) if size.x > size.y else PackedVector2Array([Vector2(-hx + 2, -hy), Vector2(-hx + 2, hy)])
	body.add_child(seam)
	add_child(body)


func _room_prop(key: String, points: Vector2, width: float) -> Sprite2D:
	var art := Sprite2D.new()
	art.texture = load("res://assets/vadronia/world/%s.png" % key) as Texture2D
	art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	art.scale = Vector2.ONE * width / art.texture.get_width()
	art.position = points
	art.offset.y = -art.texture.get_height() * 0.26
	add_child(art)
	return art


func _populate_room(room: CryptLayout.RoomNode, center: Vector2, rng: RandomNumberGenerator) -> void:
	match room.type:
		CryptLayout.RoomType.COMBAT:
			var count: int = rng.randi_range(1, 2)
			for i in range(count):
				if bandit_scene != null:
					var enemy: BanditDummy = bandit_scene.instantiate() as BanditDummy
					if enemy != null:
						enemy.set_script(preload("res://scenes/enemies/ruin_creature.gd"))
						enemy.set("kind", ["husk", "hound", "sentry"][_creature_spawn_count % 3])
						_creature_spawn_count += 1
						var offset := Vector2((-28.0 if i == 0 else 28.0), rng.randf_range(-20.0, 20.0))
						enemy.position = center + offset
						var reward_key: String = "bandit_%d_%d" % [room.id, i]
						if _reward_claimed(reward_key):
							enemy.xp_reward = 0
						add_child(enemy)
						_track_room_enemy(enemy, room.id, reward_key)
		CryptLayout.RoomType.MINI_BOSS:
			if bandit_scene != null:
				var captain: BanditDummy = bandit_scene.instantiate() as BanditDummy
				if captain != null:
					captain.name = "CryptCaptain"
					captain.position = center
					captain.scale = Vector2(1.45, 1.45)
					(captain.get_node(^"ActorArt") as ActorArt).sheet_key = &"captain"
					captain.add_to_group(&"miniboss")
					var captain_health: HealthComponent = captain.get_node(^"HealthComponent") as HealthComponent
					captain_health.max_hp = 190
					captain_health.current_hp = 190
					var captain_attack := captain.primary_attack.duplicate() as AttackData
					captain_attack.damage = 24
					captain_attack.startup_time = 0.53
					captain_attack.active_time = 0.16
					captain_attack.recovery_time = 0.58
					captain_attack.knockback = 240.0
					captain_attack.block_stamina_cost = 33.0
					captain_attack.attack_name = &"crypt_captain_slam"
					captain.primary_attack = captain_attack
					var captain_visual: Polygon2D = captain.get_node(^"BodyVisual") as Polygon2D
					captain_visual.color = Color(0.54, 0.18, 0.2, 1.0)
					if _reward_claimed("captain"):
						captain.xp_reward = 0
					add_child(captain)
					_track_room_enemy(captain, room.id, "captain")
		CryptLayout.RoomType.TREASURE:
			var chest_vis: Sprite2D = _room_prop("chest", center, 35.0)
			var claimed: bool = _reward_claimed("chest_%d" % room.id)
			if claimed:
				chest_vis.self_modulate = Color("#73664d")
			_interactables.append({"kind": "chest", "pos": center, "room_id": room.id, "used": claimed, "visual": chest_vis})
		CryptLayout.RoomType.REST:
			var brazier: Sprite2D = _room_prop("brazier", center, 32.0)
			_interactables.append({"kind": "rest", "pos": center, "used": false, "visual": brazier})
		CryptLayout.RoomType.BOSS:
			_exit_pos = center
			if boss_scene != null:
				var boss: UnnamedGuardian = boss_scene.instantiate() as UnnamedGuardian
				if boss != null:
					boss.position = center
					if reward_flags.get("html0259_mode", false):
						(boss.get_node(^"HealthComponent") as HealthComponent).max_hp = 380
						boss.primary_attack = boss.primary_attack.duplicate() as AttackData
						boss.primary_attack.damage = 22
						boss.primary_attack.startup_time = 1.0
						boss.primary_attack.recovery_time = 1.0
					boss.boss_defeated.connect(_on_boss_defeated)
					if _reward_claimed("guardian"):
						boss.xp_reward = 0
					add_child(boss)
					_track_room_enemy(boss, room.id, "guardian")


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
