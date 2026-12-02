class_name ReferenceCampaign
extends RefCounted

const CONTENT_PATH: String = "res://resources/reference/content.json"
const IDS: Dictionary = {"konrad": "road", "elsbeth": "herbs", "brunna": "forge", "gerda": "oldstone", "otto": "voices"}
const ROLES: Dictionary = {"konrad": "Guarda de Falkenberg", "elsbeth": "Curandeira", "brunna": "Ferreira", "gerda": "Camponesa", "otto": "Estalajadeiro"}
const FLAGS: Dictionary = {"road": "road_quest_complete", "herbs": "leaves_quest_complete", "forge": "ferro_quest_complete", "oldstone": "landing_done", "voices": "known_village"}
var world: MainWorld
var content: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(CONTENT_PATH))
var _prepared: bool = false
var _save_requested: bool = false


func active() -> bool:
	return world.story_flags.get("html0259_mode", false) == true


func state() -> Dictionary:
	if not world.story_flags.get("html0259") is Dictionary:
		world.story_flags["html0259"] = {"quests": {}, "talked": {}, "kills": {"bandit": 0, "wolf": 0}, "tracked": "", "old_stone": false}
	return world.story_flags["html0259"]


func prepare(fresh: bool = false) -> void:
	if not active(): return
	validate()
	if _prepared: return
	_prepared = true
	var inv: InventoryComponent = world.player.inventory
	for id: String in content.items:
		var item: ItemData = load("res://resources/reference/items/html_%s.tres" % id) as ItemData
		if inv.find_item(item.id) == null: inv.catalog.append(item)
	inv._rebuild_catalog()
	for npc: Node in world.get_tree().get_nodes_in_group(&"npc"):
		if npc is VillagerNPC and ROLES.has(String(npc.npc_id)): npc.profession = ROLES[String(npc.npc_id)]
	for role: Array in [["Brunna", "Henning", Vector2(-42, 18)], ["Gerda", "Eliza", Vector2(-38, -2)], ["Otto", "Helga", Vector2(38, 18)]]:
		var resident: VillagerNPC = world.entities.get_node(NodePath(role[0])) as VillagerNPC
		var workplace: VillagerNPC = world.entities.get_node(NodePath(role[1])) as VillagerNPC
		resident.work_position = workplace.work_position + role[2]
		resident.work_stop = resident.work_position + Vector2(10, 10)
		resident.afternoon_position = Vector2.ZERO
		resident._uses_afternoon_post = false
		resident._apply_phase(int(world.get_node(^"/root/GameClock").get("current_phase")))
	var chatter := preload("res://scripts/world/village_chatter.gd").new()
	chatter.world = world
	world.add_child(chatter)
	var progression: ProgressionComponent = world.player.progression
	progression.base_hp = 110
	progression.base_stamina = 100
	progression.hp_per_vit = 2
	progression.hp_per_level = 6
	progression.stamina_per_vig = 2.0
	progression.stamina_per_level = 0.0
	progression.damage_per_str = 0.55
	progression.base_damage_bonus = 3
	progression.damage_per_level = 0
	world.player.parry_window = 0.17
	world.player.dodge_stamina_cost = 22.0
	world.player.base_stamina_regen = 30.0
	# HTML actors collide with the environment, not with other actors.
	world.player.collision_mask = VillageRoutes.WALLS
	for wolf: BanditDummy in world.wolves:
		wolf.health.max_hp = 26
		wolf.health.current_hp = mini(wolf.health.current_hp, 26)
		wolf.xp_reward = 10
	for bandit: BanditDummy in [world.bandit_east, world.bandit_nw]:
		bandit.health.max_hp = 42
		bandit.health.current_hp = mini(bandit.health.current_hp, 42)
		bandit.xp_reward = 14
	var extra: BanditDummy = preload("res://scenes/enemies/bandit_dummy.tscn").instantiate() as BanditDummy
	extra.set_script(preload("res://scenes/enemies/ruin_creature.gd"))
	extra.set("kind", "veteran")
	extra.name = "ReferenceBandit"
	extra.position = Vector2(568, 96)
	extra.routes = world.village_routes
	extra.detection_radius = 112
	extra.leash_radius = 95
	extra.xp_reward = 14
	world.entities.add_child(extra)
	extra.health.died.connect(func() -> void: world.story_flags["html_extra_bandit_down"] = true)
	extra.restore_camp_state(world.story_flags.get("html_extra_bandit_down", false))
	var archer: BanditDummy = preload("res://scenes/enemies/bandit_dummy.tscn").instantiate() as BanditDummy
	archer.set_script(preload("res://scenes/enemies/ruin_creature.gd"))
	archer.set("kind", "archer")
	archer.name = "ReferenceArcher"
	archer.position = Vector2(575, 225)
	archer.routes = world.village_routes
	archer.leash_radius = 115
	archer.detection_radius = 155
	world.entities.add_child(archer)
	archer.health.died.connect(func() -> void: world.story_flags["html_archer_down"] = true)
	archer.restore_camp_state(world.story_flags.get("html_archer_down", false))
	var stone: StoryPoint = preload("res://scenes/world/story_point.tscn").instantiate() as StoryPoint
	stone.name = "ReferenceOldStone"
	stone.point_id = &"html_old_stone"
	stone.speaker = "Pedra que Não Tem Nome"
	stone.position = (world.test_arena.get_node(^"Decor_milestone_3") as Node2D).position
	world.test_arena.add_child(stone)
	stone.get_node(^"Visual").hide()
	stone.get_node(^"SignAccent").hide()
	stone.triggered.connect(world._on_story_point_triggered.bind(stone))
	world._add_quest_marker(stone, -42)
	if fresh:
		inv.quantities.clear()
		inv.equipped_items.clear()
		inv.coins = 32
		inv.add_item(&"html_rusty_sword")
		inv.add_item(&"html_round_shield")
		inv.add_item(&"html_red_tonic", 2)
		inv.starter_weapon_id = &"html_rusty_sword"
		inv.equip_item(&"html_rusty_sword")
		inv.equip_item(&"html_round_shield")
		world.player.apply_progression_stats()
		world.player.health.current_hp = world.player.health.max_hp
		world.player.health.health_changed.emit(world.player.health.current_hp, world.player.health.max_hp)
	world.refresh_world_flags()


func quest(id: String) -> String:
	return String((state().quests as Dictionary).get(id, "available"))


func readiness(id: String) -> bool:
	var inv: InventoryComponent = world.player.inventory
	match id:
		"road": return int(state().kills.bandit) >= 3 and int(state().kills.wolf) >= 2
		"herbs": return inv.get_quantity(&"html_silverleaf") >= 3
		"forge": return inv.get_quantity(&"html_bandit_token") >= 2
		"oldstone": return state().old_stone == true
		"voices": return state().talked.get("brunna", false) and state().talked.get("elsbeth", false) and state().talked.get("gerda", false)
	return false


func accept(id: String) -> bool:
	if quest(id) != "available": return false
	state().quests[id] = "active"
	if state().tracked == "": state().tracked = id
	queue_save()
	return true


func complete(id: String) -> bool:
	if quest(id) != "active" or not readiness(id): return false
	var definition: Dictionary = content.quests[id]
	var inv: InventoryComponent = world.player.inventory
	if id == "herbs" and not inv.remove_item(&"html_silverleaf", 3): return false
	if id == "forge" and not inv.remove_item(&"html_bandit_token", 2): return false
	state().quests[id] = "done"
	world.story_flags[FLAGS[id]] = true
	world.player.progression.gain_xp(int(definition.rewards.get("xp", 0)))
	inv.coins += int(definition.rewards.get("gold", 0))
	if definition.rewards.has("item"): inv.add_item(StringName("html_" + definition.rewards.item))
	world.player.apply_progression_stats()
	queue_save()
	return true


func kill(kind: String) -> void:
	if world.in_dungeon or kind not in ["bandit", "wolf"]: return
	if kind == "bandit": world.player.inventory.add_item(&"html_bandit_token")
	world.player.inventory.coins += randi_range(3, 7) if kind == "bandit" else randi_range(1, 3)
	if randf() < 0.12: world.player.inventory.add_item(&"html_red_tonic")
	if quest("road") == "active": state().kills[kind] = int(state().kills[kind]) + 1
	queue_save()


func reputation() -> int:
	var value: int = int(state().get("extra_reputation", 0))
	for id: String in content.quests:
		if quest(id) == "done": value += 1
	return value


func add_reputation(amount: int) -> void:
	if active(): state()["extra_reputation"] = maxi(0, int(state().get("extra_reputation", 0)) + amount)


func progress(id: String) -> String:
	match id:
		"road": return "Derrotar bandidos %d/3 · Afastar lobos %d/2" % [mini(3, int(state().kills.bandit)), mini(2, int(state().kills.wolf))]
		"herbs": return "Coletar Folha-prata %d/3" % mini(3, world.player.inventory.get_quantity(&"html_silverleaf"))
		"forge": return "Entregar insígnias de bandido %d/2" % mini(2, world.player.inventory.get_quantity(&"html_bandit_token"))
		"oldstone": return "Examinar a pedra antiga · " + ("feito" if state().old_stone else "perto do lago, na estrada oeste")
		"voices": return "Fale com Brunna, Elsbeth e Gerda."
	return ""


func dialogue(id: String, ambient: String = "") -> void:
	if not IDS.has(id):
		world.hud._on_dialogue_requested(id.capitalize(), {"henning": "Ajudo Brunna a manter a forja acesa. Se procura uma lâmina nova, fale com ela.", "eliza": "Gerda conhece cada canteiro. Eu cuido das caixas para a feira.", "helga": "Otto está cuidando dos viajantes. Entre e descanse quando precisar."}.get(id, ambient))
		return
	state().talked[id] = true
	var q: String = IDS[id]
	var line: String = ambient
	var actions: Array[Dictionary] = []
	var opening: Dictionary = {
		"road": "Bandidos e lobos estão fechando nossa rota. Não preciso de herói; preciso de alguém que volte vivo e traga resultado.",
		"herbs": "Minhas reservas acabaram. Folha-prata cresce perto do rio; três ramos bastam.",
		"forge": "Konrad disse que você limpou a estrada. Traga duas insígnias desses bandidos; eu reaproveito o ferro e você fica com uma lâmina melhor.",
		"oldstone": "Perto do rio há uma pedra que ninguém sabe nomear. Não é túmulo, não é marco e ninguém lê os riscos nela.",
		"voices": "Estrada nenhuma vive só de pedra. Conheça Brunna, Elsbeth e Gerda; depois volte e eu conto o que viajante nenhum nota de primeira."
	}
	if quest(q) == "available":
		line = opening[q]
		actions.append({"label": "Aceitar: " + String(content.quests[q].title), "action": func() -> void: accept(q); dialogue(id)})
	elif quest(q) == "active":
		line = "Não persiga glória. Limpe a rota e volte." if q == "road" else progress(q)
		if readiness(q): actions.append({"label": "Entregar missão", "action": func() -> void: complete(q); dialogue(id)})
	else:
		var chats: Array = content.chat.get(id, [])
		line = String(chats[world.community.day() % chats.size()]) if not chats.is_empty() else ambient
	if id == "konrad" and quest("road") == "done":
		actions.append({"label": "Voltar ao posto" if world.story_flags.get("konrad_recruited", false) else "Patrulhar comigo", "action": func() -> void:
			world.set_konrad_recruited(not world.story_flags.get("konrad_recruited", false))
			dialogue(id)})
	if id == "elsbeth": actions.append({"label": "Tratamento · 12 coroas", "action": func() -> void: treatment(); dialogue(id)})
	if id == "otto":
		actions.append({"label": "Descansar · 8 coroas", "action": func() -> void: rest(); dialogue(id)})
		actions.append({"label": "Vender peles de lobo · 7 coroas cada", "action": func() -> void: sell_pelts(); dialogue(id)})
	if content.shops.has(id): actions.append({"label": "Ver mercadorias", "action": shop.bind(id)})
	actions.append({"label": "Vida da vila e serviços", "action": world.get_node(^"PauseMenu").open_community.bind(id)})
	world.get_node(^"PauseMenu").open_reference_dialogue(id.capitalize() + " — " + ROLES[id], line, actions)


func treatment() -> bool:
	if world.player.inventory.coins < 12 or world.player.health.current_hp == world.player.health.max_hp: return false
	world.player.inventory.coins -= 12
	world.player.health.heal(world.player.health.max_hp)
	queue_save()
	return true


func rest() -> bool:
	if world.player.inventory.coins < 8: return false
	world.player.inventory.coins -= 8
	world.player.health.heal(world.player.health.max_hp)
	world.player.stamina.restore(world.player.stamina.max_stamina)
	world.community.new_day()
	world.get_node(^"/root/GameClock").set_hour(7.0)
	for id: String in ["herb_north", "herb_east", "herb_south"]: world.story_flags.erase(id)
	for i: int in world.wolves.size():
		world.story_flags.erase("wolf_down_%d" % i)
		world.wolves[i].restore_camp_state(false)
	world.story_flags["camp_reset_due"] = true
	world._try_reset_camp()
	var extra: BanditDummy = world.entities.get_node(^"ReferenceBandit") as BanditDummy
	if world.player.global_position.distance_to(extra.spawn_position()) > 168:
		world.story_flags.erase("html_extra_bandit_down")
		extra.restore_camp_state(false)
	world.refresh_world_flags()
	queue_save()
	return true


func sell_pelts() -> void:
	var quantity: int = world.player.inventory.get_quantity(&"html_wolf_pelt")
	if quantity > 0 and world.player.inventory.remove_item(&"html_wolf_pelt", quantity): world.player.inventory.coins += quantity * 7
	queue_save()


func shop(id: String) -> void:
	var stock: Dictionary = {}
	for key: String in content.shops[id]:
		stock[StringName("html_" + key)] = maxi(1, roundi(float(content.items[key].price) * (1.0 - minf(0.15, reputation() * 0.03))))
	if id == "brunna" and world.story_flags.get("crypt_cleared", false): stock[&"html_warden_blade"] = maxi(1, roundi(138 * (1.0 - minf(0.15, reputation() * 0.03))))
	if id == "brunna" and quest("road") == "done":
		for key: StringName in [&"ash_greatsword", &"rusted_dual_blades", &"shortbow"]: stock[key] = InventoryComponent.SHOP_STOCK[key]
	world.get_node(^"PauseMenu").open_shop(id.capitalize() + " — mercadorias", stock)


func journal() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for id: String in content.quests:
		result.append({"title": content.quests[id].title, "step": "Concluída" if quest(id) == "done" else (progress(id) if quest(id) == "active" else content.quests[id].description), "done": quest(id) == "done", "id": id})
	return result


func story(point_id: StringName, speaker: String, text: String, point: StoryPoint) -> bool:
	if String(point_id).begins_with("herb_"):
		if world.story_flags.get(String(point_id), false): return true
		if world.player.inventory.add_item(&"html_silverleaf"):
			world.story_flags[String(point_id)] = true
			point.set_enabled(false)
			world.hud._on_dialogue_requested("Folha-prata", "+1 Folha-prata · %d/3" % world.player.inventory.get_quantity(&"html_silverleaf"))
			queue_save()
		return true
	if point_id == &"html_old_stone":
		state().old_stone = true
		world.chronicle.discover("old_stone", "Pedra Antiga")
		queue_save()
		world.hud._on_dialogue_requested("Pedra que Não Tem Nome", "Símbolos antigos cobrem a pedra. Você não consegue lê-los. Talvez Gerda queira saber que a encontrou.")
		return true
	if point.is_dungeon_entrance:
		var actions: Array[Dictionary] = [{"label": "Entrar nas ruínas", "action": func() -> void:
			world.get_node(^"PauseMenu")._close_menu()
			enter_ruins()}]
		world.get_node(^"PauseMenu").open_reference_dialogue("Portal de Pedra-Muda", "Um arco muito antigo. Os símbolos não pertencem a nenhuma escrita conhecida e o ar do outro lado é frio demais.\nUma vez dentro, vença o guardião ou caia para voltar. Cair custa XP e coroas.", actions)
		return true
	if point_id == &"merchant":
		var otto: VillagerNPC = world.entities.get_node(^"Otto") as VillagerNPC
		if otto.can_interact() and otto.global_position.distance_to(point.global_position) < 72: shop("otto")
		else: world.hud._on_dialogue_requested("Banca de provisões", "Otto atende na estalagem, a oeste da praça.")
		return true
	if point_id in [&"royal_road_travel", &"royal_road_post", &"grunwald_delivery", &"grunwald_capital_stall"]:
		world.hud._on_dialogue_requested("Estrada de Grünwald", "A ronda protege a passagem. Converse com Konrad, Brunna, Elsbeth, Otto e Gerda para conhecer o que acontece aqui.")
		return true
	if point_id == &"well":
		world.player.stamina.restore(world.player.stamina.max_stamina)
		world.hud._on_dialogue_requested(speaker, "Água fresca. Seu fôlego foi recuperado.")
		return true
	world.hud._on_dialogue_requested(speaker, text)
	return true


func marker(target: Node2D) -> String:
	if target is VillagerNPC:
		var id: String = String(target.npc_id)
		if not IDS.has(id): return ""
		var q: String = IDS[id]
		if quest(q) == "done": return ""
		return "!" if quest(q) == "available" else ("✓" if readiness(q) else "◆")
	if target is StoryPoint:
		if target.point_id == &"html_old_stone": return "◆" if quest("oldstone") == "active" and not state().old_stone else ""
		if String(target.point_id).begins_with("herb_"): return "◆" if quest("herbs") == "active" and not world.story_flags.get(String(target.point_id), false) else ""
		if target.is_dungeon_entrance: return "◆" if not world.story_flags.get("crypt_cleared", false) else ""
	return ""


func objectives() -> Array[Vector2]:
	var points: Array[Vector2] = []
	for node: Node in world.get_tree().get_nodes_in_group(&"npc"):
		if node is VillagerNPC and not marker(node).is_empty() and node.can_interact(): points.append(node.global_position)
	for node: Node in world.get_tree().get_nodes_in_group(&"story_point"):
		if node is StoryPoint and not marker(node).is_empty(): points.append(node.global_position)
	return points


func clear_crypt() -> void:
	world.story_flags["crypt_cleared"] = true
	world.story_flags["crypt_cleared_%d" % world.crypt_seed] = true
	world.chronicle.discover("warden", "Câmara do Guardião")
	if not state().get("guardian_reward", false):
		world.player.inventory.add_item(&"html_guardian_clasp")
		world.player.inventory.add_item(&"html_ancient_shard")
		state()["guardian_reward"] = true
		add_reputation(2)
	world.hud._on_dialogue_requested("Guardião Sem Nome", "O Guardião caiu. O selo permite voltar a Grünwald. Brunna pode examinar o material que você encontrou.")


func item_alias(id: StringName) -> StringName:
	if not active(): return id
	return {&"medicinal_leaf": &"html_silverleaf", &"recovered_iron": &"html_bandit_token", &"wolf_pelt": &"html_wolf_pelt", &"healing_tonic": &"html_red_tonic"}.get(id, id)


func loot(rng: RandomNumberGenerator, elite: bool) -> ItemData:
	var ids: Array[StringName] = [&"html_crypt_coif", &"html_grave_gloves", &"html_stone_leggings", &"html_rune_blade"]
	var start: int = rng.randi_range(0, ids.size() - 1)
	for offset: int in ids.size():
		var id: StringName = ids[(start + offset) % ids.size()]
		if world.player.inventory.get_quantity(id) == 0: return world.player.inventory.find_item(id)
	return world.player.inventory.find_item(&"html_red_tonic") if not elite else null


func enter_ruins() -> bool:
	var attempts: int = int(state().get("attempts", 0))
	state()["bag_at_entry"] = world.player.inventory.quantities.duplicate()
	if world.enter_crypt(1047 + attempts * 7919):
		state()["attempts"] = attempts + 1
		return true
	return false


func rescue() -> void:
	var player: Player = world.player
	var was_in_ruins: bool = world.in_dungeon
	var xp_loss: int = mini(player.progression.xp, ceili(player.progression.xp_to_next * (0.10 if was_in_ruins else 0.08)))
	var gold_loss: int = floori(player.inventory.coins * 0.2) if was_in_ruins else mini(4, player.inventory.coins)
	if was_in_ruins:
		var original: Dictionary = state().get("bag_at_entry", {})
		for id: StringName in player.inventory.quantities.keys():
			var key: String = String(id).trim_prefix("html_")
			if not content.items.has(key): continue
			var definition: Dictionary = content.items[key]
			if definition.has("slot") or definition.type == "quest": continue
			var found: int = maxi(0, player.inventory.get_quantity(id) - int(original.get(String(id), 0)))
			if found > 0: player.inventory.remove_item(id, ceili(found * 0.5))
		world.exit_crypt()
	player.progression.xp -= xp_loss
	player.inventory.coins -= gold_loss
	player.clear_in_flight_attacks()
	player.reset_combat_state()
	player.global_position = player.rescue_position
	player.health.current_hp = player.health.max_hp
	player.health.health_changed.emit(player.health.current_hp, player.health.max_hp)
	player.stamina.restore(player.stamina.max_stamina)
	player.combat_feedback.emit("Resgatado · -%d XP · -%d coroas" % [xp_loss, gold_loss], Color("#e0b85c"))
	queue_save()


func validate() -> void:
	for key: String in ["quests", "talked", "kills"]:
		if not state().get(key) is Dictionary: state()[key] = {}
	for id: String in content.quests:
		if not state().quests.get(id, "available") in ["available", "active", "done"]: state().quests[id] = "available"
	for id: String in ["bandit", "wolf"]: state().kills[id] = clampi(int(state().kills.get(id, 0)), 0, 100000)
	if not content.quests.has(state().get("tracked", "")): state()["tracked"] = ""
	state()["old_stone"] = state().get("old_stone", false) == true


func sync() -> void:
	if not active(): return
	var extra: BanditDummy = world.entities.get_node_or_null(^"ReferenceBandit") as BanditDummy
	if extra != null: extra.restore_camp_state(world.story_flags.get("html_extra_bandit_down", false))
	var archer: BanditDummy = world.entities.get_node_or_null(^"ReferenceArcher") as BanditDummy
	if archer != null: archer.restore_camp_state(world.story_flags.get("html_archer_down", false))


func on_dawn() -> void:
	if not active(): return
	world.chronicle.discover("dawn", "Uma noite em Grünwald")
	for id: String in ["herb_north", "herb_east", "herb_south"]: world.story_flags.erase(id)
	world.story_flags["html_extra_reset_due"] = true


func try_reset_extra() -> void:
	if not active() or world.in_dungeon or not world.story_flags.get("html_extra_reset_due", false): return
	var extra: BanditDummy = world.entities.get_node_or_null(^"ReferenceBandit") as BanditDummy
	if extra != null and world.player.global_position.distance_to(extra.spawn_position()) > 168:
		world.story_flags.erase("html_extra_bandit_down")
		world.story_flags.erase("html_extra_reset_due")
		extra.restore_camp_state(false)
		var archer: BanditDummy = world.entities.get_node_or_null(^"ReferenceArcher") as BanditDummy
		if archer != null:
			world.story_flags.erase("html_archer_down")
			archer.restore_camp_state(false)


func queue_save() -> void:
	if not active() or world.in_dungeon or _save_requested: return
	_save_requested = true
	autosave.call_deferred()


func autosave() -> void:
	_save_requested = false
	var saves: Node = world.get_node(^"/root/SaveManager")
	if String(saves.get("slot_directory")) == "user://" or world.in_dungeon: return
	saves.save_game(world.player, world.konrad)
