class_name MainWorld
extends Node2D

@export var crypt_seed: int = 1047

var in_dungeon: bool = false
var story_flags: Dictionary = {}

@onready var test_arena: Node2D = $TestArena
@onready var entities: Node2D = $Entities
@onready var player: Player = $Entities/Player
@onready var konrad: KonradCompanion = $Entities/Konrad
@onready var konrad_guard: VillagerNPC = $Entities/KonradGuard
@onready var gerda: VillagerNPC = $Entities/Gerda
@onready var elsbeth: VillagerNPC = $Entities/Elsbeth
@onready var bandit_east: BanditDummy = $Entities/BanditEast
@onready var bandit_nw: BanditDummy = $Entities/BanditNorthWest
@onready var hud: HUD = $HUD
@onready var day_night: DayNightVisuals = $DayNightVisuals

var _active_crypt: CryptDungeon = null
var _overworld_return_pos: Vector2 = Vector2(524, -211)
var _nearby_interaction: Node2D
const RECRUIT_REPUTATION: int = 3


func _ready() -> void:
	play_music(&"village")
	var saves: Node = get_node_or_null(^"/root/SaveManager")
	if saves != null and bool(saves.get("pending_load")):
		_load_selected_journey.call_deferred()
	else:
		var clock: Node = get_node_or_null(^"/root/GameClock")
		if clock != null and not bool(clock.get("paused")):
			clock.call("set_hour", 8.0)
	for npc in get_tree().get_nodes_in_group(&"npc"):
		if npc.has_signal(&"dialogue_requested"):
			npc.connect(&"dialogue_requested", _on_villager_dialogue)
	for bandit in [bandit_east, bandit_nw]:
		if bandit != null and bandit.health != null:
			bandit.health.died.connect(_on_bandit_defeated.bind(bandit))
	_sync_konrad()
	for node in get_tree().get_nodes_in_group(&"story_point"):
		if node is StoryPoint:
			var sp: StoryPoint = node as StoryPoint
			sp.triggered.connect(_on_story_point_triggered.bind(sp))


func play_music(region: StringName) -> void:
	var audio: Node = get_node_or_null(^"/root/GameAudio")
	if audio != null:
		audio.call("play_region", region)


func _load_selected_journey() -> void:
	var saves: Node = get_node(^"/root/SaveManager")
	saves.set("pending_load", false)
	if not bool(saves.call("load_game", player, konrad)):
		saves.set("title_load_error", true)
		get_tree().change_scene_to_file("res://scenes/ui/title_screen.tscn")


func _process(_delta: float) -> void:
	_nearby_interaction = null
	var prompt: String = ""
	if in_dungeon and _active_crypt != null:
		prompt = _active_crypt.get_interaction_hint(player.global_position)
	else:
		_update_nearby_interaction()
		if _nearby_interaction is VillagerNPC:
			var npc: VillagerNPC = _nearby_interaction as VillagerNPC
			prompt = "Falar com " + npc.display_name
			if not npc.profession.is_empty():
				prompt += " · " + npc.profession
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
			if distance <= float(point.get("interact_radius")) and distance < closest and not player.hitbox.wall_between(player.global_position, point.global_position):
				_nearby_interaction = point
				closest = distance


func _unhandled_input(event: InputEvent) -> void:
	if in_dungeon or not event.is_action_pressed("interact"):
		return
	_update_nearby_interaction()
	if _nearby_interaction != null:
		_nearby_interaction.call("interact")
		get_viewport().set_input_as_handled()


func village_reputation() -> int:
	var earned: int = 0
	for deed in ["road_quest_complete", "leaves_quest_complete", "ferro_quest_complete", "harvest_done", "camp_defended", "crypt_cleared"]:
		if bool(story_flags.get(deed, false)):
			earned += 1
	return earned


func set_konrad_recruited(recruited: bool) -> void:
	story_flags["konrad_recruited"] = recruited
	if recruited:
		konrad.global_position = konrad_guard.global_position
	_sync_konrad()


func _sync_konrad() -> void:
	var recruited: bool = bool(story_flags.get("konrad_recruited", false))
	konrad.visible = recruited
	konrad.process_mode = Node.PROCESS_MODE_INHERIT if recruited else Node.PROCESS_MODE_DISABLED
	konrad_guard.process_mode = Node.PROCESS_MODE_DISABLED if recruited or in_dungeon else Node.PROCESS_MODE_INHERIT
	konrad_guard.set_village_active(not in_dungeon and not recruited)


func _on_story_point_triggered(point_id: StringName, speaker: String, text: String, sp: StoryPoint) -> void:
	if point_id == &"east_trail_sign":
		hud._on_dialogue_requested(speaker, text)
		return
	if point_id == &"well":
		var amount: float = player.stamina.max_stamina - player.stamina.current_stamina
		player.stamina.restore(amount)
		hud._on_dialogue_requested("POÇO DA PRAÇA", "Água fresca. Seu fôlego foi recuperado." if amount > 0.5 else "A água está fresca. Seu fôlego já está cheio.")
		return
	if point_id == &"harvest_crate":
		if not bool(story_flags.get("harvest_started", false)):
			hud._on_dialogue_requested("CAIXA DA COLHEITA", "A caixa está pronta para entrega. Pergunte a Eliza sobre ela.")
		else:
			story_flags["harvest_crate"] = true
			sp.set_enabled(false)
			hud._on_dialogue_requested("COLHEITA", "Você recolheu a caixa. Leve a Eliza.")
		return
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
	match speaker:
		"Konrad":
			var reputation: int = village_reputation()
			if reputation < RECRUIT_REPUTATION:
				hud._on_dialogue_requested(speaker, "Faço a ronda da praça. Ajude quem mora aqui e volte quando o pessoal souber que pode contar com você. Confiança %d/%d." % [reputation, RECRUIT_REPUTATION])
			else:
				set_konrad_recruited(true)
				hud._on_dialogue_requested(speaker, "Já ouvi o que fez pela vila. Posso confiar em você. Vou junto quando sair pela estrada.")
			return
		"Eliza":
			if bool(story_flags.get("harvest_done", false)):
				line = "A feira já recebeu a colheita. Chegue cedo amanhã se quiser os pães mais frescos."
			elif bool(story_flags.get("harvest_crate", false)):
				story_flags["harvest_done"] = true
				player.inventory.coins += 15
				player.progression.gain_xp(25)
				line = "A caixa chegou inteira. Ganhe 15 coroas e minha recomendação com a ronda."
			else:
				story_flags["harvest_started"] = true
				line = "Pode trazer a caixa que deixei junto à horta? Fica ao sul da estrada, perto da cerca."
		"Henning":
			if player.inventory.get_quantity(&"recovered_iron") >= 2 and not bool(story_flags.get("ferro_quest_complete", false)):
				player.inventory.remove_item(&"recovered_iron", 2)
				story_flags["ferro_quest_complete"] = true
				player.inventory.coins += 35
				player.progression.gain_xp(30)
				line = "É o ferro de que eu precisava. Aqui vão 35 coroas. Vou contar a Konrad como me ajudou."
			else:
				line = "Traga duas peças de ferro recuperado dos bandidos ou da cripta. Preciso delas para a forja." if not bool(story_flags.get("ferro_quest_complete", false)) else "O ferro que trouxe já virou ferramentas para os moradores."
		"Brunna":
			if bool(story_flags.get("crypt_cleared", false)) and not bool(story_flags.get("marco_blade_claimed", false)):
				if player.inventory.add_item(&"marco_blade"):
					story_flags["marco_blade_claimed"] = true
					line = "A Guilda reservou a Lâmina do Marco para quem voltasse do Guardião. Agora é sua."
		"Helga":
			if player.health.current_hp < player.health.max_hp or player.stamina.current_stamina < player.stamina.max_stamina:
				player.health.heal(player.health.max_hp)
				player.stamina.restore(player.stamina.max_stamina)
				line = "Sente-se um instante. O descanso na estalagem recuperou sua vida e seu fôlego."
	if speaker != "Elsbeth":
		player.apply_progression_stats()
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
	if bandit_east.health.is_dead() and bandit_nw.health.is_dead():
		story_flags["camp_defended"] = true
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
		return "Objetivo: siga a trilha nordeste até o portal do Marco Partido."
	return "Objetivo: leia os três relatos espalhados por Grünwald (%d/3)." % _vozes_count()


func enter_crypt(seed_value: int) -> bool:
	if in_dungeon:
		return false
	_overworld_return_pos = player.global_position

	var crypt := CryptDungeon.new()
	crypt.name = "CryptDungeon"
	crypt.reward_flags = story_flags
	if not crypt.build_from_seed(seed_value):
		crypt.free()
		return false

	_active_crypt = crypt
	crypt_seed = seed_value
	add_child(crypt)
	crypt.exit_requested.connect(exit_crypt)
	crypt.dungeon_cleared.connect(_on_crypt_cleared)
	crypt.message_requested.connect(_on_crypt_message)

	in_dungeon = true
	_set_overworld_active(false)
	$NightWatch.clear_shades()
	play_music(&"crypt")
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
	play_music(&"village")
	_set_overworld_active(true)
	player.global_position = _overworld_return_pos
	player.reset_combat_state()
	($Camera2D as FollowCamera).frame_player(2.2)
	if konrad != null:
		konrad.global_position = _overworld_return_pos + Vector2(-24, 8)
		konrad.velocity = Vector2.ZERO
	check_loaded_overworld_position.call_deferred()
	if bool(story_flags.get("crypt_cleared_%d" % crypt_seed, false)):
		crypt_seed += 1


func restore_saved_location(saved_in_dungeon: bool, saved_seed: int, return_pos: Vector2) -> void:
	if saved_in_dungeon and return_pos.distance_to(Vector2(275, 0)) <= 38.0:
		return_pos = Vector2(524, -211)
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


func check_loaded_overworld_position() -> void:
	await get_tree().physics_frame
	if in_dungeon:
		return
	if _inside_changed_terrain(player):
		player.global_position = Vector2(0, 48)
		($Camera2D as FollowCamera).frame_player(2.2)
	if konrad.visible and _inside_changed_terrain(konrad):
		konrad.global_position = player.global_position + Vector2(-24, 8)


func _inside_changed_terrain(actor: CharacterBody2D) -> bool:
	if absf(actor.global_position.x) > 620.0 or absf(actor.global_position.y) > 340.0:
		return true
	var shape_node: CollisionShape2D = actor.get_node(^"CollisionShape2D") as CollisionShape2D
	var query := PhysicsShapeQueryParameters2D.new()
	query.shape = shape_node.shape
	query.transform = shape_node.global_transform
	query.collision_mask = 8
	return not get_world_2d().direct_space_state.intersect_shape(query, 1).is_empty()


func _on_crypt_cleared(_seed_used: int) -> void:
	story_flags["crypt_cleared"] = true
	story_flags["crypt_cleared_%d" % _seed_used] = true
	if not bool(story_flags.get("guardian_fragment_claimed", false)) and player.inventory.add_item(&"guardian_fragment"):
		story_flags["guardian_fragment_claimed"] = true
	if not bool(story_flags.get("crypt_reward_claimed", false)):
		story_flags["crypt_reward_claimed"] = true
		if player.inventory != null:
			player.inventory.add_item(&"healing_tonic", 1)
			player.inventory.coins += 60


func _on_crypt_message(speaker: String, text: String) -> void:
	if hud != null:
		hud._on_dialogue_requested(speaker, text)


func _set_overworld_active(active: bool) -> void:
	var dummy: Node = test_arena.get_node_or_null(^"TrainingDummy")
	if dummy != null:
		dummy.process_mode = Node.PROCESS_MODE_INHERIT if active else Node.PROCESS_MODE_DISABLED
		# Hurtbox monitoring is explicit because Areas do not follow CharacterBody movement.
		var target: Hurtbox = dummy.get_node(^"Hurtbox") as Hurtbox
		target.invulnerable = not active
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
	_sync_konrad()
	for bandit: BanditDummy in [bandit_east, bandit_nw]:
		bandit.restore_camp_state(bool(story_flags.get("camp_iron_" + String(bandit.name), false)))
	for node in get_tree().get_nodes_in_group(&"story_point"):
		var point: StoryPoint = node as StoryPoint
		var id: String = String(point.point_id)
		var used: bool = (id.begins_with("herb_") or id == "harvest_crate") and bool(story_flags.get(id, false))
		point.set_enabled(not in_dungeon and not used)


func _set_collisions_enabled(root_node: Node, enabled: bool) -> void:
	for child in root_node.get_children():
		if child is CollisionShape2D:
			(child as CollisionShape2D).set_deferred("disabled", not enabled)
		_set_collisions_enabled(child, enabled)
