class_name MainWorld
extends Node2D

@export var crypt_seed: int = 1047

var in_dungeon: bool = false
var story_flags: Dictionary = {}

@onready var test_arena: Node2D = $TestArena
@onready var entities: Node2D = $Entities
@onready var player: Player = $Entities/Player
@onready var konrad: KonradCompanion = $Entities/Konrad
@onready var gerda: VillagerNPC = $Entities/Gerda
@onready var bandit_east: BanditDummy = $Entities/BanditEast
@onready var bandit_nw: BanditDummy = $Entities/BanditNorthWest
@onready var hud: HUD = $HUD
@onready var day_night: DayNightVisuals = $DayNightVisuals

var _active_crypt: CryptDungeon = null
var _overworld_return_pos: Vector2 = Vector2(260, 0)


func _ready() -> void:
	for node in get_tree().get_nodes_in_group(&"story_point"):
		if node is StoryPoint:
			var sp: StoryPoint = node as StoryPoint
			sp.triggered.connect(_on_story_point_triggered.bind(sp))


func _on_story_point_triggered(point_id: StringName, speaker: String, text: String, sp: StoryPoint) -> void:
	if sp.is_dungeon_entrance:
		if not in_dungeon:
			enter_crypt(crypt_seed)
		return

	story_flags[String(point_id)] = true
	if hud != null:
		var count: int = _vozes_count()
		var suffix: String = " (%d/3 relatos de Grünwald)" % count
		hud._on_dialogue_requested(speaker, text + suffix)


func _vozes_count() -> int:
	var n: int = 0
	for k in ["vozes_mural", "vozes_banca", "vozes_guilda"]:
		if bool(story_flags.get(k, false)):
			n += 1
	return n


func enter_crypt(seed_value: int) -> bool:
	if in_dungeon:
		return false
	_overworld_return_pos = player.global_position
	_set_overworld_active(false)

	var crypt := CryptDungeon.new()
	if not crypt.build_from_seed(seed_value):
		crypt.free()
		_set_overworld_active(true)
		return false

	_active_crypt = crypt
	add_child(crypt)
	crypt.exit_requested.connect(exit_crypt)
	crypt.dungeon_cleared.connect(_on_crypt_cleared)
	crypt.message_requested.connect(_on_crypt_message)

	in_dungeon = true
	story_flags["crypt_entered"] = true
	if day_night != null:
		day_night.color = Color(0.55, 0.56, 0.68, 1.0)

	player.global_position = crypt.entrance_position
	player.velocity = Vector2.ZERO
	if konrad != null:
		konrad.global_position = crypt.entrance_position + Vector2(-24, 10)
		konrad.velocity = Vector2.ZERO

	if hud != null:
		hud._on_dialogue_requested("CRIPTA DO MARCO PARTIDO", "Você desceu à cripta (seed %d). Derrote o Guardião Sem Nome para abrir a saída." % seed_value)
	return true


func exit_crypt() -> void:
	if not in_dungeon:
		return
	for hz in get_tree().get_nodes_in_group(&"transient_hazard"):
		hz.queue_free()

	if _active_crypt != null:
		_active_crypt.queue_free()
		_active_crypt = null

	in_dungeon = false
	_set_overworld_active(true)
	player.global_position = _overworld_return_pos
	player.velocity = Vector2.ZERO
	if konrad != null:
		konrad.global_position = _overworld_return_pos + Vector2(-24, 8)
		konrad.velocity = Vector2.ZERO
	crypt_seed += 1


func _on_crypt_cleared(_seed_used: int) -> void:
	story_flags["crypt_cleared"] = true
	if not bool(story_flags.get("crypt_reward_claimed", false)):
		story_flags["crypt_reward_claimed"] = true
		if player.inventory != null:
			player.inventory.add_item(&"healing_tonic", 1)


func _on_crypt_message(speaker: String, text: String) -> void:
	if hud != null:
		hud._on_dialogue_requested(speaker, text)


func _set_overworld_active(active: bool) -> void:
	if test_arena != null:
		test_arena.visible = active
		_set_collisions_enabled(test_arena, active)
	for node in get_tree().get_nodes_in_group(&"story_point"):
		if node is StoryPoint:
			(node as StoryPoint).set_enabled(active)
	for ent in [gerda, bandit_east, bandit_nw]:
		if ent != null and is_instance_valid(ent):
			ent.visible = active
			ent.set_physics_process(active)
			var col: CollisionShape2D = ent.get_node_or_null(^"CollisionShape2D") as CollisionShape2D
			if col != null:
				col.set_deferred("disabled", not active)


func _set_collisions_enabled(root_node: Node, enabled: bool) -> void:
	for child in root_node.get_children():
		if child is CollisionShape2D:
			(child as CollisionShape2D).set_deferred("disabled", not enabled)
		_set_collisions_enabled(child, enabled)
