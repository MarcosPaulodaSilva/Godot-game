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
@onready var elsbeth: VillagerNPC = $Entities/Elsbeth
@onready var bandit_east: BanditDummy = $Entities/BanditEast
@onready var bandit_nw: BanditDummy = $Entities/BanditNorthWest
@onready var hud: HUD = $HUD
@onready var day_night: DayNightVisuals = $DayNightVisuals

var _active_crypt: CryptDungeon = null
var _overworld_return_pos: Vector2 = Vector2(260, 0)
var _nearby_interaction: Node2D


func _ready() -> void:
	for npc in get_tree().get_nodes_in_group(&"npc"):
		if npc.has_signal(&"dialogue_requested"):
			npc.connect(&"dialogue_requested", _on_villager_dialogue)
	for bandit in [bandit_east, bandit_nw]:
		if bandit != null and bandit.health != null:
			bandit.health.died.connect(_on_bandit_defeated.bind(bandit))
	for node in get_tree().get_nodes_in_group(&"story_point"):
		if node is StoryPoint:
			var sp: StoryPoint = node as StoryPoint
			sp.triggered.connect(_on_story_point_triggered.bind(sp))


func _process(_delta: float) -> void:
	_nearby_interaction = null
	var prompt: String = ""
	if in_dungeon and _active_crypt != null:
		prompt = _active_crypt.get_interaction_hint(player.global_position)
	else:
		_update_nearby_interaction()
		if _nearby_interaction is VillagerNPC:
			prompt = "Falar com " + (_nearby_interaction as VillagerNPC).display_name
		elif _nearby_interaction is StoryPoint:
			prompt = (_nearby_interaction as StoryPoint).get_interaction_hint()
	hud.set_interaction_hint(prompt)


func _update_nearby_interaction() -> void:
	_nearby_interaction = null
	var closest: float = INF
	for group in [&"npc", &"story_point"]:
		for candidate in get_tree().get_nodes_in_group(group):
			var point: Node2D = candidate as Node2D
			if point == null or not point.is_visible_in_tree() or not bool(point.call("can_interact")):
				continue
			var distance: float = player.global_position.distance_to(point.global_position)
			if distance <= float(point.get("interact_radius")) and distance < closest:
				_nearby_interaction = point
				closest = distance


func _unhandled_input(event: InputEvent) -> void:
	if in_dungeon or not event.is_action_pressed("interact"):
		return
	_update_nearby_interaction()
	if _nearby_interaction != null:
		_nearby_interaction.call("interact")
		get_viewport().set_input_as_handled()


func _on_story_point_triggered(point_id: StringName, speaker: String, text: String, sp: StoryPoint) -> void:
	if point_id == &"merchant":
		var menu: Node = get_node_or_null(^"PauseMenu")
		if menu != null and menu.has_method("open_shop"):
			menu.call("open_shop")
		return
	if String(point_id).begins_with("herb_"):
		_collect_quest_herb(point_id, sp)
		return
	if sp.is_dungeon_entrance:
		if not in_dungeon:
			if _vozes_count() < 3:
				if hud != null:
					hud._on_dialogue_requested("MARCO PARTIDO", "A Guilda pediu que você confira os três relatos de Grünwald antes de descer.")
				return
			enter_crypt(crypt_seed)
		return

	story_flags[String(point_id)] = true
	if _vozes_count() == 3 and not bool(story_flags.get("road_quest_complete", false)):
		story_flags["road_quest_complete"] = true
		player.progression.gain_xp(35)
		player.apply_progression_stats()
		player.inventory.coins += 20
	if hud != null:
		var count: int = _vozes_count()
		var suffix: String = " (%d/3 relatos de Grünwald)" % count
		var finish: String = " A Guilda reconhece seu trabalho: +35 XP e 20 coroas." if bool(story_flags.get("road_quest_complete", false)) and count == 3 else ""
		hud._on_dialogue_requested(speaker, text + suffix + finish)


func _vozes_count() -> int:
	var n: int = 0
	for k in ["vozes_mural", "vozes_banca", "vozes_guilda"]:
		if bool(story_flags.get(k, false)):
			n += 1
	return n


func _collect_quest_herb(point_id: StringName, sp: StoryPoint) -> void:
	var flag: String = String(point_id)
	if bool(story_flags.get(flag, false)):
		return
	if not bool(story_flags.get("leaves_quest_started", false)):
		if hud != null:
			hud._on_dialogue_requested("ERVA SILVESTRE", "Você ainda não sabe quem precisa destas folhas. Converse com Elsbeth na vila.")
		return
	if player.inventory.add_item(&"medicinal_leaf"):
		story_flags[flag] = true
		sp.set_enabled(false)
		if hud != null:
			hud._on_dialogue_requested("FOLHAS PARA ELSBETH", "Folha medicinal recolhida (%d/3)." % player.inventory.get_quantity(&"medicinal_leaf"))


func _on_villager_dialogue(speaker: String, line: String) -> void:
	if hud == null:
		return
	if speaker != "Elsbeth":
		hud._on_dialogue_requested(speaker, line)
		return
	if bool(story_flags.get("leaves_quest_complete", false)):
		hud._on_dialogue_requested(speaker, "As folhas ajudaram muito. Grünwald se lembra de quem aparece quando alguém precisa.")
	elif not bool(story_flags.get("leaves_quest_started", false)):
		story_flags["leaves_quest_started"] = true
		hud._on_dialogue_requested(speaker, "Preciso de três folhas medicinais que crescem perto da estrada a leste. Se encontrar, traga-as para mim.")
	elif player.inventory.get_quantity(&"medicinal_leaf") >= 3:
		player.inventory.remove_item(&"medicinal_leaf", 3)
		player.progression.gain_xp(45)
		player.apply_progression_stats()
		player.inventory.coins += 25
		story_flags["leaves_quest_complete"] = true
		story_flags["elsbeth_trust"] = int(story_flags.get("elsbeth_trust", 0)) + 2
		hud._on_dialogue_requested(speaker, "Estas folhas vão bastar. Obrigada por trazer as três. +45 XP e 25 coroas.")
	else:
		hud._on_dialogue_requested(speaker, line + " (" + str(player.inventory.get_quantity(&"medicinal_leaf")) + "/3 folhas)")


func _on_bandit_defeated(bandit: BanditDummy) -> void:
	var key: String = String(bandit.name)
	if bool(story_flags.get("camp_iron_" + key, false)):
		return
	story_flags["camp_iron_" + key] = true
	player.inventory.add_item(&"recovered_iron", 1)
	if hud != null:
		hud._on_dialogue_requested("FERRO RECUPERADO", "Você recolheu uma peça útil do equipamento do bandido.")


func get_quest_summary() -> String:
	if bool(story_flags.get("crypt_cleared", false)):
		return "Vozes da vila: concluída  ·  Cripta: concluída"
	if in_dungeon:
		return "Objetivo: derrote o Guardião Sem Nome e encontre o selo azul."
	if bool(story_flags.get("leaves_quest_started", false)) and not bool(story_flags.get("leaves_quest_complete", false)):
		return "Objetivo: folhas para Elsbeth (%d/3)." % player.inventory.get_quantity(&"medicinal_leaf")
	if _vozes_count() >= 3:
		return "Objetivo: investigue o Marco Partido a leste."
	return "Objetivo: leia os três relatos espalhados por Grünwald (%d/3)." % _vozes_count()


func enter_crypt(seed_value: int) -> bool:
	if in_dungeon:
		return false
	_overworld_return_pos = player.global_position
	_set_overworld_active(false)

	var crypt := CryptDungeon.new()
	crypt.name = "CryptDungeon"
	crypt.reward_flags = story_flags
	if not crypt.build_from_seed(seed_value):
		crypt.free()
		_set_overworld_active(true)
		return false

	_active_crypt = crypt
	crypt_seed = seed_value
	add_child(crypt)
	crypt.exit_requested.connect(exit_crypt)
	crypt.dungeon_cleared.connect(_on_crypt_cleared)
	crypt.message_requested.connect(_on_crypt_message)

	in_dungeon = true
	story_flags["crypt_entered"] = true
	if day_night != null:
		day_night.color = Color(0.70, 0.72, 0.84, 1.0)

	player.global_position = crypt.entrance_position
	player.reset_combat_state()
	($Camera2D as FollowCamera).frame_player(3.0)
	if konrad != null:
		konrad.global_position = crypt.entrance_position + Vector2(-24, 10)
		konrad.velocity = Vector2.ZERO

	if hud != null:
		hud.feedback_label.text = ""
		hud._on_dialogue_requested("CRIPTA DO MARCO PARTIDO", "Limpe os encontros para abrir as passagens. Derrote o Guardião para retornar.")
	return true


func exit_crypt() -> void:
	if not in_dungeon:
		return
	for hz in get_tree().get_nodes_in_group(&"transient_hazard"):
		hz.queue_free()

	if _active_crypt != null:
		remove_child(_active_crypt)
		_active_crypt.queue_free()
		_active_crypt = null

	in_dungeon = false
	_set_overworld_active(true)
	player.global_position = _overworld_return_pos
	player.reset_combat_state()
	($Camera2D as FollowCamera).frame_player(2.2)
	if konrad != null:
		konrad.global_position = _overworld_return_pos + Vector2(-24, 8)
		konrad.velocity = Vector2.ZERO
	if bool(story_flags.get("crypt_cleared_%d" % crypt_seed, false)):
		crypt_seed += 1


func restore_saved_location(saved_in_dungeon: bool, saved_seed: int, return_pos: Vector2) -> void:
	_overworld_return_pos = return_pos
	if saved_in_dungeon:
		if in_dungeon:
			exit_crypt()
			crypt_seed = saved_seed
		enter_crypt(saved_seed)
		_overworld_return_pos = return_pos
	else:
		if in_dungeon:
			exit_crypt()
		crypt_seed = maxi(1, saved_seed)


func _on_crypt_cleared(_seed_used: int) -> void:
	story_flags["crypt_cleared"] = true
	story_flags["crypt_cleared_%d" % _seed_used] = true
	if not bool(story_flags.get("crypt_reward_claimed", false)):
		story_flags["crypt_reward_claimed"] = true
		if player.inventory != null:
			player.inventory.add_item(&"healing_tonic", 1)
			player.inventory.coins += 60


func _on_crypt_message(speaker: String, text: String) -> void:
	if hud != null:
		hud._on_dialogue_requested(speaker, text)


func _set_overworld_active(active: bool) -> void:
	if test_arena != null:
		test_arena.visible = active
		_set_collisions_enabled(test_arena, active)
	for ent in entities.get_children():
		if ent is VillagerNPC or ent is BanditDummy:
			ent.process_mode = Node.PROCESS_MODE_INHERIT if active else Node.PROCESS_MODE_DISABLED
			if ent is VillagerNPC:
				ent.set_village_active(active)
			else:
				(ent as BanditDummy).visible = active
	refresh_world_flags()


func refresh_world_flags() -> void:
	for bandit: BanditDummy in [bandit_east, bandit_nw]:
		bandit.restore_camp_state(bool(story_flags.get("camp_iron_" + String(bandit.name), false)))
	for node in get_tree().get_nodes_in_group(&"story_point"):
		var point: StoryPoint = node as StoryPoint
		var id: String = String(point.point_id)
		point.set_enabled(not in_dungeon and not (id.begins_with("herb_") and bool(story_flags.get(id, false))))


func _set_collisions_enabled(root_node: Node, enabled: bool) -> void:
	for child in root_node.get_children():
		if child is CollisionShape2D:
			(child as CollisionShape2D).set_deferred("disabled", not enabled)
		_set_collisions_enabled(child, enabled)
