class_name MainWorld
extends Node2D

@export var crypt_seed: int = 1047

var in_dungeon: bool = false
var story_flags: Dictionary = {}
var village_routes := VillageRoutes.new()
var capital_zone: StringName = &""
var district: CapitalDistrict
var chapter_two: MoriganChapter
var community := VillageCommunity.new()
var chronicle := TravelChronicle.new()
var restoring_community: bool = false
var wolves: Array[BanditDummy] = []
var atmosphere: Control
var reference_campaign := ReferenceCampaign.new()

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
var _village_refresh_timer: float = 0.0
var _tree_canopies: Array[Sprite2D] = []
var _quest_markers: Dictionary[Node2D, Label] = {}
const RECRUIT_REPUTATION: int = 3
const QUEST_MARKER_RANGE: float = 195.0
const CHAPTER: Script = preload("res://scripts/world/grunwald_chapter.gd")


func _ready() -> void:
	reference_campaign.world = self
	community.world = self
	chronicle.world = self
	var weather_layer := CanvasLayer.new()
	weather_layer.layer = 1
	add_child(weather_layer)
	atmosphere = preload("res://scripts/world/local_atmosphere.gd").new() as Control
	weather_layer.add_child(atmosphere)
	for i: int in 2:
		var wolf: BanditDummy = preload("res://scenes/enemies/bandit_dummy.tscn").instantiate() as BanditDummy
		wolf.set_script(preload("res://scenes/enemies/ruin_creature.gd"))
		wolf.set("kind", "wolf")
		wolf.name = "ForestWolf%d" % i
		wolf.position = Vector2(465, 62) if i == 0 else Vector2(587, -52)
		wolf.routes = village_routes
		wolf.leash_radius = 95
		wolf.detection_radius = 85
		entities.add_child(wolf)
		wolves.append(wolf)
		wolf.health.died.connect(func() -> void: story_flags["wolf_down_%d" % i] = true)
	chapter_two = MoriganChapter.new()
	chapter_two.world = self
	add_child(chapter_two)
	play_music(&"village")
	var saves: Node = get_node_or_null(^"/root/SaveManager")
	var fresh_reference: bool = saves != null and saves.get("campaign_profile") == "html0259" and not bool(saves.get("pending_load"))
	if fresh_reference: story_flags["html0259_mode"] = true
	if saves != null and bool(saves.get("pending_load")):
		_load_selected_journey.call_deferred()
	else:
		var clock: Node = get_node_or_null(^"/root/GameClock")
		if clock != null and not bool(clock.get("paused")):
			clock.call("set_hour", 8.0)
	for npc in get_tree().get_nodes_in_group(&"npc"):
		if npc is VillagerNPC:
			npc.routes = village_routes
			npc.dialogue_requested.connect(_on_villager_dialogue)
			npc.dialogue_requested.connect(_offer_community.bind(npc))
	for bandit in [bandit_east, bandit_nw]:
		if bandit != null and bandit.health != null:
			bandit.routes = village_routes
			bandit.health.died.connect(_on_bandit_defeated.bind(bandit))
	konrad.commands_requested.connect(_open_konrad_menu)
	var clock: Node = get_node_or_null(^"/root/GameClock")
	if clock != null:
		clock.connect("phase_changed", _on_village_phase)
	_sync_konrad()
	for node in get_tree().get_nodes_in_group(&"story_point"):
		if node is StoryPoint:
			var sp: StoryPoint = node as StoryPoint
			sp.triggered.connect(_on_story_point_triggered.bind(sp))
	for tree in test_arena.get_children():
		if String(tree.name).contains("Tree"):
			_tree_canopies.append(tree.get_node(^"Art") as Sprite2D)
	for name in [&"Elsbeth", &"Eliza", &"Henning", &"Gerda", &"KonradGuard", &"Brunna"]:
		_add_quest_marker(entities.get_node(NodePath(name)) as Node2D, -72.0)
	for name in [&"MuralAvisos", &"BancaPraca", &"PlacaGuilda", &"HarvestCrate", &"LandingRope", &"HerbNorth", &"HerbEast", &"HerbSouth", &"RoyalRoadPost", &"CryptEntrance", &"RoyalRoadTravel", &"VillageDelivery"]:
		_add_quest_marker(test_arena.get_node(NodePath(name)) as Node2D, -47.0)
	refresh_world_flags()
	if fresh_reference: reference_campaign.prepare(true)


func play_music(region: StringName) -> void:
	var audio: Node = get_node_or_null(^"/root/GameAudio")
	if audio != null:
		audio.call("play_region", region)


func _exit_tree() -> void:
	ItemArt.release_cached_icons()


func _load_selected_journey() -> void:
	var saves: Node = get_node(^"/root/SaveManager")
	saves.set("pending_load", false)
	if not bool(saves.call("load_game", player, konrad)):
		saves.set("title_load_error", true)
		get_tree().change_scene_to_file("res://scenes/ui/title_screen.tscn")


func _process(delta: float) -> void:
	_village_refresh_timer -= delta
	if _village_refresh_timer <= 0.0:
		_village_refresh_timer = 0.14
		_try_reset_camp()
		_update_quest_markers()
		if not in_dungeon and capital_zone.is_empty():
			_update_tree_canopies()
		chronicle.probe()
		if not in_dungeon and capital_zone.is_empty():
			community.recover_health(0.14)
		if district != null:
			district.show_objectives(capital_objectives(), player.global_position)
		_update_delivery()
	if player.health.is_dead():
		hud.set_interaction_hint("")
		return
	var prompt: String = ""
	_update_nearby_interaction()
	if _nearby_interaction is KonradCompanion:
		prompt = "Ajudar Konrad a se levantar" if konrad.companion_state == KonradCompanion.CompanionState.INCAPACITATED else "Falar com Konrad"
	elif _nearby_interaction is VillagerNPC:
		var npc: VillagerNPC = _nearby_interaction as VillagerNPC
		prompt = "Negociar com " + npc.display_name if npc.npc_id == &"otto" else "Falar com " + npc.display_name
		if not npc.profession.is_empty():
			prompt += " · " + npc.profession
	elif _nearby_interaction is StoryPoint:
		prompt = (_nearby_interaction as StoryPoint).get_interaction_hint()
	if in_dungeon and _active_crypt != null:
		var crypt_prompt: String = _active_crypt.get_interaction_hint(player.global_position)
		if not crypt_prompt.is_empty():
			prompt = crypt_prompt
	hud.set_interaction_hint(prompt)


func _update_nearby_interaction() -> void:
	_nearby_interaction = null
	var closest: float = INF
	var groups: Array[StringName] = [&"companion"]
	if not in_dungeon:
		groups.append(&"npc")
		groups.append(&"story_point")
	for group in groups:
		for candidate in get_tree().get_nodes_in_group(group):
			var point: Node2D = candidate as Node2D
			if point == null or not point.is_visible_in_tree() or not bool(point.call("can_interact")):
				continue
			var distance: float = player.global_position.distance_to(point.global_position)
			if distance <= float(point.get("interact_radius")) and distance < closest and not player.hitbox.wall_between(player.global_position, point.global_position):
				_nearby_interaction = point
				closest = distance


func _unhandled_input(event: InputEvent) -> void:
	if player.health.is_dead() or not event.is_action_pressed("interact"):
		return
	_update_nearby_interaction()
	if _nearby_interaction != null:
		_nearby_interaction.call("interact")
		get_viewport().set_input_as_handled()


func village_reputation() -> int:
	if reference_campaign.active(): return reference_campaign.reputation()
	var earned: int = 0
	for deed in ["road_quest_complete", "leaves_quest_complete", "ferro_quest_complete", "harvest_done", "camp_defended", "crypt_cleared", "landing_done"]:
		if bool(story_flags.get(deed, false)):
			earned += 1
	return earned


func set_konrad_recruited(recruited: bool) -> void:
	story_flags["konrad_recruited"] = recruited
	story_flags.erase("konrad_at_post")
	story_flags.erase("konrad_waiting")
	story_flags.erase("konrad_left_outside")
	if recruited:
		konrad.global_position = konrad_guard.global_position
	_sync_konrad()
	reference_campaign.queue_save()


func konrad_status() -> String:
	if not bool(story_flags.get("konrad_recruited", false)):
		return "na ronda"
	if bool(story_flags.get("konrad_at_post", false)):
		return "rondando a praça"
	if bool(story_flags.get("konrad_waiting", false)):
		return "esperando do lado de fora" if in_dungeon and bool(story_flags.get("konrad_left_outside", false)) else "esperando"
	return "acompanhando"


func choose_konrad_duty(duty: StringName) -> void:
	if not bool(story_flags.get("konrad_recruited", false)):
		return
	if duty == &"follow" and bool(story_flags.get("konrad_at_post", false)):
		konrad.global_position = konrad_guard.global_position
	story_flags["konrad_at_post"] = duty == &"post"
	story_flags["konrad_waiting"] = duty == &"wait"
	story_flags.erase("konrad_left_outside")
	_sync_konrad()
	reference_campaign.queue_save()


func _open_konrad_menu() -> void:
	hud.dismiss_dialogue()
	$PauseMenu.open_companion()


func _sync_konrad() -> void:
	var recruited: bool = bool(story_flags.get("konrad_recruited", false))
	var companion_out: bool = recruited and not bool(story_flags.get("konrad_at_post", false))
	var companion_here: bool = capital_zone.is_empty() and companion_out and not (in_dungeon and bool(story_flags.get("konrad_left_outside", false)))
	konrad.set_waiting(bool(story_flags.get("konrad_waiting", false)))
	konrad.visible = companion_here
	konrad.process_mode = Node.PROCESS_MODE_INHERIT if companion_here else Node.PROCESS_MODE_DISABLED
	var patrol_here: bool = not in_dungeon and capital_zone.is_empty() and not companion_out
	konrad_guard.process_mode = Node.PROCESS_MODE_INHERIT if patrol_here else Node.PROCESS_MODE_DISABLED
	konrad_guard.set_village_active(patrol_here)


func _on_story_point_triggered(point_id: StringName, speaker: String, text: String, sp: StoryPoint) -> void:
	if reference_campaign.active() and reference_campaign.story(point_id, speaker, text, sp): return
	if point_id in [&"royal_road_travel", &"grunwald_delivery", &"grunwald_capital_stall"]:
		chapter_two.interact(point_id, speaker, text)
		return
	if point_id == &"royal_road_post":
		if CHAPTER.stage(story_flags) == CHAPTER.Stage.INVITATION:
			story_flags["morigan_invitation_received"] = true
		if CHAPTER.stage(story_flags) == CHAPTER.Stage.COMPLETE:
			hud.dismiss_dialogue()
			$PauseMenu.open_latest_history()
		else:
			hud._on_dialogue_requested(speaker, text)
		return
	if point_id in [&"east_trail_sign", &"lake_sign"]:
		hud._on_dialogue_requested(speaker, text)
		return
	if point_id == &"landing_rope":
		if bool(story_flags.get("landing_started", false)):
			story_flags["landing_rope"] = true
			sp.set_enabled(false)
			hud._on_dialogue_requested("ANCORADOURO", "Você encontrou a corda. Leve-a de volta a Gerda, na praça.")
		else:
			hud._on_dialogue_requested("ANCORADOURO", "Uma corda foi deixada junto às tábuas molhadas. Pergunte a Gerda, na praça.")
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
	var first_completion: bool = _vozes_count() == 3 and not bool(story_flags.get("road_quest_complete", false))
	if first_completion:
		story_flags["road_quest_complete"] = true
		player.progression.gain_xp(35)
		player.apply_progression_stats()
		player.inventory.coins += 20
	if hud != null:
		var count: int = _vozes_count()
		var suffix: String = " (%d/3 relatos de Grünwald)" % count
		var finish: String = " A Guilda reconhece seu trabalho: +35 XP e 20 coroas." if first_completion else ""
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


func _offer_community(_speaker: String, _line: String, npc: VillagerNPC) -> void:
	if reference_campaign.active(): return
	if not capital_zone.is_empty() or not String(npc.npc_id) in ["gerda", "elsbeth", "henning", "eliza", "otto", "brunna", "konrad"]:
		return
	if String(npc.npc_id) == "konrad" and story_flags.get("konrad_recruited", false):
		return
	if String(npc.npc_id) == "otto":
		return
	hud.offer_community(String(npc.npc_id))


func _on_villager_dialogue(speaker: String, line: String) -> void:
	if reference_campaign.active():
		reference_campaign.dialogue(speaker.to_lower(), line)
		return
	if hud == null:
		return
	match speaker:
		"Konrad":
			if bool(story_flags.get("konrad_recruited", false)):
				_open_konrad_menu()
				return
			var reputation: int = village_reputation()
			if reputation < RECRUIT_REPUTATION:
				hud._on_dialogue_requested(speaker, "Faço a ronda da praça. Ajude quem mora aqui e volte quando o pessoal souber que pode contar com você. Confiança %d/%d." % [reputation, RECRUIT_REPUTATION])
			else:
				set_konrad_recruited(true)
				hud._on_dialogue_requested(speaker, "Já ouvi o que fez pela vila. Posso confiar em você. Vou junto quando sair pela estrada.")
			return
		"Otto":
			$PauseMenu.open_shop()
			return
		"Gerda":
			if bool(story_flags.get("landing_done", false)):
				line = "A corda voltou para o ancoradouro. Se passar por lá de novo, aproveite o banco."
			elif bool(story_flags.get("landing_rope", false)):
				story_flags["landing_done"] = true
				player.inventory.coins += 12
				player.progression.gain_xp(20)
				line = "Era esta a corda. Posso abrir o ancoradouro para a vila outra vez. Você ganhou 12 coroas."
			else:
				story_flags["landing_started"] = true
				line = "Deixaram uma corda junto ao deque do lago. Siga a estrada oeste e vire na placa perto da estalagem. Traga a corda para mim na praça."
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
			story_flags["ferro_quest_started"] = true
			if player.inventory.get_quantity(&"recovered_iron") >= 2 and not bool(story_flags.get("ferro_quest_complete", false)):
				player.inventory.remove_item(&"recovered_iron", 2)
				story_flags["ferro_quest_complete"] = true
				player.inventory.coins += 35
				player.progression.gain_xp(30)
				line = "É o ferro de que eu precisava. Aqui vão 35 coroas. Vou contar a Konrad como me ajudou."
			else:
				line = "Traga duas peças de ferro recuperado dos bandidos ou da cripta. Preciso delas para a forja." if not bool(story_flags.get("ferro_quest_complete", false)) else "O ferro que trouxe já virou ferramentas para os moradores."
		"Brunna":
			if story_flags.get("morigan_cargo_dispatched", false) and not story_flags.get("morigan_order_delivered", false):
				story_flags["morigan_order_delivered"] = true
				_update_delivery()
				line = "Vou anotar no livro: " + MoriganChapter.policy(story_flags) + ". A primeira remessa acaba de chegar. Confira os caixotes junto à banca da praça."
				if story_flags.get("kian_bridge", false):
					line += " Guardei o desenho de Kian com o registro."
				hud._on_dialogue_requested(speaker, line)
				return
			var blade_awarded: bool = false
			if bool(story_flags.get("crypt_cleared", false)) and not bool(story_flags.get("marco_blade_claimed", false)):
				if player.inventory.add_item(&"marco_blade"):
					story_flags["marco_blade_claimed"] = true
					blade_awarded = true
			match CHAPTER.stage(story_flags):
				CHAPTER.Stage.HELP_VILLAGE:
					line = "A Guilda ouve primeiro quem mora aqui. Procure Gerda, Elsbeth, Henning ou Eliza. Três pedidos atendidos já me dão bons depoimentos para juntar aos relatos da estrada."
				CHAPTER.Stage.REPORTS, CHAPTER.Stage.CRYPT:
					line = "Os moradores já me contaram como você ajudou. Agora preciso de alguém que confira os relatos e veja de perto o que aconteceu no Marco Partido."
				CHAPTER.Stage.GUILD:
					story_flags["grunwald_report_endorsed"] = true
					line = "Seu relato confere com os depoimentos que já mandei à capital. Nicasia pediu para ouvir quem voltou da ruína. A regente deixou uma carta com o correio. Pode retirá-la no posto da Estrada Real, a leste da praça."
				CHAPTER.Stage.INVITATION:
					line = "A carta selada está no posto da Estrada Real, a leste da praça."
				CHAPTER.Stage.COMPLETE:
					line = "Quando for ao castelo, conte a eles o que viu e o que a vila precisa."
			if blade_awarded:
				line += "\nA Guilda também lhe entrega a Lâmina do Marco."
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


func _on_village_phase(phase: int) -> void:
	if phase == GameClock.Phase.DAWN and not restoring_community:
		community.new_day()
		reference_campaign.on_dawn()
		for i: int in wolves.size():
			story_flags.erase("wolf_down_%d" % i)
			wolves[i].restore_camp_state(false)
	if phase == GameClock.Phase.DAWN and (bandit_east.health.is_dead() or bandit_nw.health.is_dead()):
		story_flags["camp_reset_due"] = true


func _try_reset_camp() -> void:
	reference_campaign.try_reset_extra()
	if in_dungeon or not bool(story_flags.get("camp_reset_due", false)):
		return
	for bandit: BanditDummy in [bandit_east, bandit_nw]:
		if player.global_position.distance_to(bandit.spawn_position()) < 168.0:
			return
	for bandit: BanditDummy in [bandit_east, bandit_nw]:
		bandit.restore_camp_state(false)
		story_flags.erase("camp_iron_" + String(bandit.name))
	story_flags.erase("camp_reset_due")


func _on_bandit_defeated(bandit: BanditDummy) -> void:
	if reference_campaign.active():
		story_flags["camp_iron_" + String(bandit.name)] = true
		return
	var flag: String = "camp_iron_" + String(bandit.name)
	if bool(story_flags.get(flag, false)):
		return
	story_flags[flag] = true
	var collected: bool = player.inventory.add_item(&"recovered_iron", 1)
	if bandit_east.health.is_dead() and bandit_nw.health.is_dead():
		story_flags["camp_defended"] = true
	if hud != null:
		hud._on_dialogue_requested("FERRO RECUPERADO", "Você recolheu uma peça útil do equipamento do bandido." if collected else "Seu inventário está cheio.")


func village_journal() -> Array[Dictionary]:
	if reference_campaign.active(): return reference_campaign.journal()
	var entries: Array[Dictionary] = []
	var reports: int = _vozes_count()
	var crypt_done: bool = bool(story_flags.get("crypt_cleared", false))
	var road_step: String = "Leia mural, banca e placa da Guilda na praça (%d/3)." % reports
	if reports == 3:
		road_step = "Siga a trilha a nordeste até a ruína e atravesse o portal."
	if in_dungeon:
		road_step = "Derrote o Guardião Sem Nome e retorne pelo selo azul."
	entries.append({"title": "Vozes da vila", "step": "Guardião derrotado." if crypt_done else road_step, "done": crypt_done})

	var leaves: int = player.inventory.get_quantity(&"medicinal_leaf")
	var iron: int = player.inventory.get_quantity(&"recovered_iron")
	entries.append(_journal_entry("Folhas para Elsbeth", "leaves_quest_complete", "leaves_quest_started",
		"Fale com Elsbeth na casa de telhado azul, a leste da praça.",
		"Volte a Elsbeth com as três folhas." if leaves >= 3 else "Colha junto à bifurcação e à estrada da fazenda (%d/3)." % leaves))
	entries.append(_journal_entry("Ferro para a forja", "ferro_quest_complete", "ferro_quest_started",
		"Fale com Henning na forja, a oeste da praça.",
		"Entregue duas peças a Henning." if iron >= 2 else "Recupere ferro dos bandidos ou na cripta (%d/2)." % iron))
	entries.append(_journal_entry("Caixa da colheita", "harvest_done", "harvest_started",
		"Fale com Eliza no portão da fazenda, ao sul da estrada leste.",
		"Volte a Eliza com a caixa." if story_flags.get("harvest_crate", false) else "Pegue a caixa junto à cerca da fazenda."))
	entries.append(_journal_entry("Corda do ancoradouro", "landing_done", "landing_started",
		"Fale com Gerda junto ao poço.",
		"Entregue a corda a Gerda." if story_flags.get("landing_rope", false) else "Siga a placa na saída oeste e procure perto do deque do lago."))
	return entries


func _journal_entry(title: String, finished: String, started: String, offer: String, step: String) -> Dictionary:
	var done: bool = bool(story_flags.get(finished, false))
	return {"title": title, "step": "Concluída" if done else (step if story_flags.get(started, false) else offer), "done": done}


func _update_tree_canopies() -> void:
	var upper_body: Vector2 = player.global_position + Vector2(0, -28)
	for art: Sprite2D in _tree_canopies:
		var in_front: bool = art.global_position.y > player.global_position.y
		var covers_player: bool = in_front and art.get_rect().has_point(art.to_local(upper_body))
		if covers_player == bool(art.get_meta(&"covers_player", false)):
			continue
		art.set_meta(&"covers_player", covers_player)
		var fade: Tween = art.create_tween()
		fade.tween_property(art, "modulate:a", 0.46 if covers_player else 1.0, 0.13)


func _add_quest_marker(target: Node2D, vertical_offset: float) -> void:
	var marker := Label.new()
	marker.position = Vector2(-11, vertical_offset)
	marker.custom_minimum_size.x = 22.0
	marker.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	marker.add_theme_font_size_override("font_size", 17)
	marker.add_theme_constant_override("outline_size", 7)
	marker.add_theme_color_override("font_outline_color", Color("#232735"))
	marker.mouse_filter = Control.MOUSE_FILTER_IGNORE
	marker.z_index = 9
	marker.hide()
	target.add_child(marker)
	_quest_markers[target] = marker


func _update_quest_markers() -> void:
	for target: Node2D in _quest_markers:
		var marker: Label = _quest_markers[target]
		marker.hide()
		if in_dungeon or not target.is_visible_in_tree() or player.global_position.distance_squared_to(target.global_position) > QUEST_MARKER_RANGE * QUEST_MARKER_RANGE:
			continue
		var symbol: String = _quest_mark_for(target)
		if not symbol.is_empty():
			marker.text = symbol
			marker.add_theme_color_override("font_color", Color("#9ce5c5") if symbol == "✓" else Color("#ffe495"))
			marker.show()


func _quest_mark_for(target: Node2D) -> String:
	if reference_campaign.active(): return reference_campaign.marker(target)
	if target is StoryPoint:
		var key: String = String(target.point_id)
		if key == "royal_road_post":
			return "◆" if CHAPTER.stage(story_flags) == CHAPTER.Stage.INVITATION else ""
		if key == "royal_road_travel":
			return "◆" if story_flags.get("morigan_invitation_received", false) and not story_flags.get("morigan_order", false) else ""
		if key == "grunwald_delivery":
			return "◆" if story_flags.get("morigan_order_delivered", false) and not story_flags.get("chapter_two_complete", false) else ""
		if target.is_dungeon_entrance:
			return "◆" if CHAPTER.stage(story_flags) == CHAPTER.Stage.CRYPT else ""
		if key.begins_with("vozes_"):
			return "" if story_flags.get(key, false) else "!"
		if key.begins_with("herb_"):
			return "◆" if story_flags.get("leaves_quest_started", false) and not story_flags.get("leaves_quest_complete", false) else ""
		if key == "harvest_crate":
			return "◆" if story_flags.get("harvest_started", false) else ""
		return "◆" if story_flags.get("landing_started", false) else ""
	match String(target.name):
		"Brunna": return "✓" if CHAPTER.stage(story_flags) == CHAPTER.Stage.GUILD or (story_flags.get("morigan_cargo_dispatched", false) and not story_flags.get("morigan_order_delivered", false)) else ""
		"Elsbeth": return _job_mark("leaves_quest_complete", "leaves_quest_started", player.inventory.get_quantity(&"medicinal_leaf") >= 3)
		"Henning": return _job_mark("ferro_quest_complete", "ferro_quest_started", player.inventory.get_quantity(&"recovered_iron") >= 2)
		"Eliza": return _job_mark("harvest_done", "harvest_started", bool(story_flags.get("harvest_crate", false)))
		"Gerda": return _job_mark("landing_done", "landing_started", bool(story_flags.get("landing_rope", false)))
		"KonradGuard": return "✓" if village_reputation() >= RECRUIT_REPUTATION and not story_flags.get("konrad_recruited", false) else ""
	return ""


func map_objectives() -> Array[Vector2]:
	if reference_campaign.active(): return reference_campaign.objectives()
	if district != null:
		return capital_objectives()
	var positions: Array[Vector2] = []
	var seeking_favors: bool = CHAPTER.stage(story_flags) == CHAPTER.Stage.HELP_VILLAGE
	for target: Node2D in _quest_markers:
		if not target.is_visible_in_tree():
			continue
		var mark: String = _quest_mark_for(target)
		var favor_offer: bool = seeking_favors and target.name in [&"Elsbeth", &"Henning", &"Eliza", &"Gerda"]
		if mark == "◆" or mark == "✓" or (mark == "!" and (target is StoryPoint or favor_offer)):
			positions.append(target.global_position)
	return positions


func _job_mark(completed: String, started: String, ready: bool) -> String:
	if story_flags.get(completed, false):
		return ""
	if ready:
		return "✓"
	return "" if story_flags.get(started, false) else "!"


func enter_crypt(seed_value: int, restoring: bool = false) -> bool:
	if in_dungeon or not capital_zone.is_empty():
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

	if not restoring and konrad.waiting:
		story_flags["konrad_left_outside"] = true
	player.clear_in_flight_attacks()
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
	if konrad.visible:
		konrad.global_position = crypt.entrance_position + Vector2(-24, 10)
		konrad.velocity = Vector2.ZERO

	if hud != null:
		hud.feedback_label.text = ""
		hud._on_dialogue_requested("CRIPTA DO MARCO PARTIDO", "Limpe os encontros para abrir as passagens. Derrote o Guardião para retornar.")
	return true


func exit_crypt(restoring: bool = false) -> void:
	if not in_dungeon:
		return
	for hz in get_tree().get_nodes_in_group(&"transient_hazard"):
		hz.queue_free()

	if _active_crypt != null:
		remove_child(_active_crypt)
		_active_crypt.queue_free()
		_active_crypt = null

	var konrad_stayed_outside: bool = bool(story_flags.get("konrad_left_outside", false))
	if not restoring:
		if konrad.waiting and not konrad_stayed_outside:
			choose_konrad_duty(&"post")
		story_flags.erase("konrad_left_outside")
	in_dungeon = false
	play_music(&"village")
	hud.dismiss_dialogue()
	_set_overworld_active(true)
	player.global_position = _overworld_return_pos
	player.reset_combat_state()
	($Camera2D as FollowCamera).frame_player(2.2)
	if konrad.visible and not konrad_stayed_outside:
		konrad.global_position = _overworld_return_pos + Vector2(-24, 8)
		konrad.velocity = Vector2.ZERO
	check_loaded_overworld_position.call_deferred()
	if not restoring and bool(story_flags.get("crypt_cleared_%d" % crypt_seed, false)):
		crypt_seed += 1
	if not restoring: reference_campaign.queue_save()


func restore_saved_location(saved_in_dungeon: bool, saved_seed: int, return_pos: Vector2, saved_zone: StringName = &"") -> void:
	if saved_in_dungeon and return_pos.distance_to(Vector2(275, 0)) <= 38.0:
		return_pos = Vector2(524, -211)
	if in_dungeon:
		exit_crypt(true)
	if not capital_zone.is_empty() or not saved_zone.is_empty():
		set_capital_zone(saved_zone, _capital_spawn(saved_zone), true)
	if saved_in_dungeon:
		enter_crypt(saved_seed, true)
	else:
		story_flags.erase("konrad_left_outside")
		crypt_seed = maxi(1, saved_seed)
	_overworld_return_pos = return_pos

func check_loaded_overworld_position() -> void:
	await get_tree().physics_frame
	if in_dungeon:
		return
	if _inside_changed_terrain(player):
		player.global_position = _capital_spawn(capital_zone)
		($Camera2D as FollowCamera).frame_player(_location_zoom())
	if konrad.visible and _inside_changed_terrain(konrad):
		konrad.global_position = player.global_position + Vector2(-24, 8)


func _inside_changed_terrain(actor: CharacterBody2D) -> bool:
	var bounds: Rect2 = Rect2(-620,-340,1240,680)
	if capital_zone == &"city":
		bounds = Rect2(-588,-290,1176,609)
	elif not capital_zone.is_empty():
		bounds = Rect2(-306,-175,612,327)
	if not bounds.has_point(actor.global_position):
		return true
	var shape_node: CollisionShape2D = actor.get_node(^"CollisionShape2D") as CollisionShape2D
	var query := PhysicsShapeQueryParameters2D.new()
	query.shape = shape_node.shape
	query.transform = shape_node.global_transform
	query.collision_mask = 8
	return not get_world_2d().direct_space_state.intersect_shape(query, 1).is_empty()


func _on_crypt_cleared(_seed_used: int) -> void:
	chronicle.record_kill("guardian")
	if reference_campaign.active():
		reference_campaign.clear_crypt()
		return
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
	if not active: clear_projectiles()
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


func clear_projectiles() -> void:
	for projectile: Node in get_tree().get_nodes_in_group(&"enemy_projectile"):
		if not projectile.is_queued_for_deletion(): projectile.queue_free()


func refresh_world_flags() -> void:
	_sync_konrad()
	reference_campaign.sync()
	community.restore_residents()
	for i: int in wolves.size():
		wolves[i].restore_camp_state(bool(story_flags.get("wolf_down_%d" % i, false)))
	for bandit: BanditDummy in [bandit_east, bandit_nw]:
		bandit.restore_camp_state(bool(story_flags.get("camp_iron_" + String(bandit.name), false)))
	for node in test_arena.get_children():
		var point: StoryPoint = node as StoryPoint
		if point == null:
			continue
		var id: String = String(point.point_id)
		var used: bool = (id.begins_with("herb_") or id in ["harvest_crate", "landing_rope"]) and bool(story_flags.get(id, false))
		point.set_enabled(not in_dungeon and capital_zone.is_empty() and not used)
	_update_delivery()


func _update_delivery() -> void:
	var crate: StoryPoint = test_arena.get_node(^"VillageDelivery") as StoryPoint
	var stall: StoryPoint = test_arena.get_node(^"VillageCapitalStall") as StoryPoint
	var in_village: bool = capital_zone.is_empty() and not in_dungeon
	crate.set_enabled(in_village and bool(story_flags.get("morigan_order_delivered", false)))
	stall.set_enabled(in_village and bool(story_flags.get("chapter_two_complete", false)))


func location_name() -> String:
	match capital_zone:
		&"city": return "Vadronia"
		&"hall": return "Salão dos Morigan"
		&"archives": return "Sala dos Relatórios"
		_: return "Grünwald"


func capital_objectives() -> Array[Vector2]:
	var markers: Array[Vector2] = []
	var ids: Array[StringName] = []
	if story_flags.get("morigan_order", false):
		if capital_zone != &"city":
			ids.append(&"palace_exit")
		else:
			ids.append(&"city_exit" if story_flags.get("morigan_cargo_dispatched", false) else &"rikard")
	elif capital_zone == &"archives":
		ids.append(&"nicasia")
	elif capital_zone == &"hall":
		ids.append(&"archives_door" if story_flags.get("morigan_audience", false) else &"beatrice")
	elif not story_flags.get("capital_registered", false):
		ids.append(&"signe")
	else:
		if not story_flags.get("capital_flour", false):
			ids.append(&"mathilde")
		if not story_flags.get("capital_caravan", false):
			ids.append(&"rikard")
		if ids.is_empty():
			ids.append(&"castle_gate")
	for id: StringName in ids:
		var target: Node2D = district.stops.get(id)
		if target != null and target.is_visible_in_tree():
			markers.append(target.global_position)
	return markers


func _capital_spawn(zone: StringName) -> Vector2:
	match zone:
		&"city": return CapitalDistrict.GATE
		&"hall": return CapitalDistrict.HALL_ENTRY
		&"archives": return CapitalDistrict.ARCHIVE_ENTRY
		_: return Vector2(0,48)


func _location_zoom() -> float:
	match capital_zone:
		&"city": return 2.0
		&"hall", &"archives": return 2.55
		_: return 2.2


func set_capital_zone(zone: StringName, arrival: Vector2, restoring: bool = false) -> void:
	var returning_to_village: bool = not capital_zone.is_empty() and zone.is_empty()
	if district != null:
		remove_child(district)
		district.queue_free()
		district = null
	capital_zone = zone
	_set_overworld_active(zone.is_empty())
	if not zone.is_empty():
		$NightWatch.clear_shades()
		district = CapitalDistrict.new()
		district.name = "CapitalDistrict"
		district.build(zone)
		district.interacted.connect(chapter_two.interact)
		add_child(district)
	player.clear_in_flight_attacks()
	player.reset_combat_state()
	player.combat_permitted = zone.is_empty()
	player.rescue_position = Vector2(-20,40) if zone.is_empty() else _capital_spawn(zone)
	player.global_position = arrival
	if returning_to_village and not restoring and konrad.visible and not konrad.waiting:
		konrad.global_position = arrival + Vector2(-25,9)
	hud.dismiss_dialogue()
	hud.set_interaction_hint("")
	($Camera2D as FollowCamera).frame_player(_location_zoom())
	var theme: StringName = &"village"
	if zone == &"city":
		theme = &"city"
	elif zone in [&"hall", &"archives"]:
		theme = &"castle"
	play_music(theme)


func _set_collisions_enabled(root_node: Node, enabled: bool) -> void:
	for child in root_node.get_children():
		if child is CollisionShape2D:
			(child as CollisionShape2D).set_deferred("disabled", not enabled)
		_set_collisions_enabled(child, enabled)
