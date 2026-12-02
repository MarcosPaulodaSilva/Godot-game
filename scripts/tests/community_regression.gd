extends SceneTree

var failures: int = 0


func _initialize() -> void:
	run.call_deferred()


func check(ok: bool, label: String) -> void:
	if not ok:
		failures += 1
		push_error(label)


func frames(count: int = 3) -> void:
	for i: int in count: await process_frame


func run() -> void:
	change_scene_to_file("res://scenes/main.tscn")
	await frames()
	var w: MainWorld = current_scene as MainWorld
	var c: VillageCommunity = w.community
	var notes: TravelChronicle = w.chronicle
	var clock: Node = root.get_node(^"GameClock")
	clock.set("paused", true)
	var menu: CanvasLayer = w.get_node(^"PauseMenu")
	var inv: InventoryComponent = w.player.inventory
	w.player.progression.gain_xp(100)
	check(w.player.progression.invest_point(&"dex") and w.player.progression.invest_point(&"int"), "Reference dexterity and intelligence can be invested")
	w.player.apply_progression_stats()
	check(w.player.effective_parry_window() > w.player.parry_window, "Dexterity affects parry timing")
	w.player.health.take_damage(60)
	var before_heal: int = w.player.health.current_hp
	inv.use_consumable(&"healing_tonic", w.player.health, w.player.stamina)
	check(w.player.health.current_hp - before_heal == inv.find_item(&"healing_tonic").heal_amount + 2, "Intelligence increases tonic healing")
	w.player.progression.reset_points()
	check(w.player.progression.points_available == 2 and w.player.progression.dex == 0 and w.player.progression.intelligence == 0, "Respec refunds exactly earned points")
	w.player.apply_progression_stats()
	w.atmosphere.forced = "rain"
	check(w.atmosphere.weather() == "rain", "Laboratory weather override")
	w.atmosphere.forced = "auto"
	for id: StringName in [&"crypt_amulet", &"ring_of_vigil", &"duelist_gloves", &"iron_helm"]:
		inv.add_item(id)
		check(inv.equip_item(id), "Existing equipment accepts reference bonus: " + String(id))
	w.player.apply_progression_stats()
	check(float(inv.get_equipment_totals().ward) > 0 and float(inv.get_equipment_totals().block) > 0, "Arcane protection and block bonuses aggregate")
	check(w.player.stamina.regen_rate > 28 and w.player.effective_parry_window() > w.player.parry_window, "Equipment modifies real regeneration and parry window")
	check(w.wolves.size() == 2 and w.wolves[0].health.current_hp == 45, "Two properly initialized forest wolves")
	w.wolves[0].health.take_damage(500)
	check(inv.get_quantity(&"wolf_pelt") == 1, "Wolf drops an obtainable pelt")
	check(int(notes.state().kills.get("wolf", 0)) == 1, "Bestiary records wolf defeat once")
	check(w.story_flags.get("wolf_down_0", false), "Wolf defeat persists")
	var coins: int = inv.coins
	check(c.contribute("palisade", false), "Gold contribution accepted")
	check(inv.coins == coins - 12 and int(c.project("palisade").progress) == 12, "Exact contribution charged")
	inv.add_item(&"recovered_iron", 2)
	check(c.contribute("palisade", true) and c.contribute("palisade", true), "Materials have a community use")
	check(int(c.project("palisade").level) == 1, "Construction levels advance at threshold")
	inv.coins = 0
	check(not c.contribute("palisade", false), "Insufficient gold cannot create progress")
	w.story_flags["leaves_quest_complete"] = true
	w.player.health.take_damage(20)
	check(c.bond("elsbeth"), "Trusted resident provides care")
	check(not c.bond("elsbeth"), "Daily bond cannot be repeated")
	w.gerda.health.take_damage(80)
	c.assess(w.gerda)
	check(c.recovery_speed("gerda") < 1.0, "Persistent injuries affect movement")
	inv.add_item(&"medicinal_leaf", 3)
	check(c.care("gerda", true), "Herbal care reduces injury")
	check(not c.care("gerda", true), "Care limited to once per day")
	for id: String in TravelChronicle.MEMORIES:
		w.story_flags[TravelChronicle.MEMORIES[id][0]] = true
		check(notes.hear(id), "Story memory becomes available after relevant deed: " + id)
		check(not notes.hear(id), "Memories cannot duplicate: " + id)
	check(notes.compile_notes() and not notes.compile_notes(), "Compilation reward unique")
	for day_number: int in 4:
		c.state()["day"] = day_number + 1
		var r: Dictionary = c.request()
		check(c.accept_request() and not c.accept_request(), "Daily request acceptance once")
		match String(r.type):
			"medicine": inv.add_item(&"medicinal_leaf", 2)
			"supplies": inv.add_item(&"wolf_pelt", 2)
			"roadwatch":
				c.record_kill("bandit")
				c.record_kill("bandit")
				c.record_kill("wolf")
			"works":
				inv.coins += 24
				c.contribute("infirmary", false)
				c.contribute("infirmary", false)
		check(c.complete_request() and not c.complete_request(), "Request completion/reward once: " + String(r.type))
	c.state()["security"] = 20
	c.state().erase("need")
	check(c.help_urgent(), "Urgent security need accepted")
	check(not c.help_urgent(), "Urgent reward blocked before objective")
	for i: int in 3: c.record_kill("bandit")
	check(c.help_urgent() and not c.help_urgent(), "Urgent objective completed once")
	notes.probe()
	menu.open_community("gerda", "Gerda\nVamos registrar as memórias da vila.")
	await frames()
	check(paused and menu.get("_page") == menu.Page.COMMUNITY, "Community menu accessible, pauses gameplay")
	for path: String in OS.get_cmdline_user_args():
		if path.begins_with("--capture="):
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_png(path.trim_prefix("--capture="))
	menu._close_menu()
	var saves: Node = root.get_node(^"SaveManager")
	var path: String = "user://community-regression-%d.json" % Time.get_ticks_usec()
	check(saves.save_game(w.player, w.konrad, path), "Save isolated community journey")
	var saved_day: int = c.day()
	var saved_progress: int = int(c.project("palisade").progress)
	var saved_injury: int = int(c.state().injuries.get("gerda", 0))
	w.story_flags.clear()
	check(saves.load_game(w.player, w.konrad, path), "Reload saved community journey")
	check(c.day() == saved_day and int(c.project("palisade").progress) == saved_progress, "Day and projects restored without advancing day")
	check(notes.state().get("compiled", false), "Memories persist across load")
	check(int(c.state().injuries.get("gerda", 0)) == saved_injury and c.recovery_speed("gerda") < 1, "Injuries survive reload")
	check(w.wolves[0].health.is_dead(), "Wolves do not respawn on reload")
	clock.call("set_hour", 23.0)
	clock.call("set_hour", 6.0)
	check(c.day() == saved_day + 1 and not w.wolves[0].health.is_dead(), "Dawn advances day and respawns wolves")
	check(w.enter_crypt(1047), "Existing crypt still opens")
	await frames()
	var kinds: Dictionary = {}
	for enemy: Node in get_nodes_in_group(&"enemy"):
		if enemy.get_parent() == w._active_crypt and enemy is BanditDummy: kinds[enemy.creature_id] = true
	check(kinds.has("husk") and kinds.has("hound") and kinds.has("sentry"), "Crypt contains all three reference creature roles")
	var orb: Node2D = preload("res://scripts/combat/ruin_orb.gd").new() as Node2D
	current_scene.add_child(orb)
	var before: Vector2 = orb.direction
	orb.on_parried(0.2)
	check(orb.direction == -before and orb.hitbox.team == &"player" and orb.hitbox.damage == 26, "Sentinel orb reflects through existing parry contract")
	orb.queue_free()
	DirAccess.remove_absolute(path)
	print("COMMUNITY REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)
