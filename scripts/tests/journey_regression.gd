extends SceneTree

const TITLE: String = "res://scenes/ui/title_screen.tscn"
var failures: int = 0
var output: String = ""


func _initialize() -> void:
	run.call_deferred()


func expect(condition: bool, msg: String) -> void:
	if not condition:
		failures += 1
		push_error(msg)


func picture(name: String) -> void:
	if output.is_empty():
		return
	await RenderingServer.frame_post_draw
	expect(root.get_texture().get_image().save_png(output.path_join(name + ".png")) == OK, "Capture failed: " + name)


func frames(count: int = 3) -> void:
	for i in range(count):
		await process_frame


func run() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--captures="):
			output = arg.trim_prefix("--captures=")
	var saves: Node = root.get_node(^"SaveManager")
	var directory := "user://journey-regression-%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(directory)
	saves.set("slot_directory", directory)
	change_scene_to_file(TITLE)
	await frames()
	expect(current_scene.name == &"TitleScreen", "Boot must open title")
	var version: Label = current_scene.find_child("GameVersion", true, false) as Label
	expect(version != null and String(ProjectSettings.get_setting("application/config/version")) in version.text, "The title identifies the current game version")
	await picture("34-tela-inicial-versao")
	current_scene.call("_show_slots")
	await frames()
	await picture("08-slots")
	current_scene.call("_play_slot", 1)
	await frames()
	var world: MainWorld = current_scene as MainWorld
	expect(world != null and not world.konrad.visible and world.konrad_guard.visible, "New journey starts with independent guard")
	if world == null:
		quit(1)
		return
	var clock: Node = root.get_node(^"GameClock")
	clock.call("set_hour", 12.0)
	await frames(30)
	var trees: int = 0
	for child in world.test_arena.get_children():
		if String(child.name).contains("Tree"):
			trees += 1
	expect(trees >= 140, "The orchard and contiguous woods should remain in the exterior")
	var guides: Array[Vector2] = [Vector2.DOWN, Vector2.RIGHT, Vector2.UP, Vector2.LEFT]
	for actor in world.entities.get_children():
		var art: ActorArt = actor.get_node_or_null(^"ActorArt") as ActorArt
		if art == null or actor is Player:
			continue
		expect(art.texture.get_size() == Vector2(96, 32) and art.hframes == 4 and art.vframes == 1, "Each cast member uses the same directional atlas scale")
		for i in range(guides.size()):
			art.face(guides[i])
			expect(art.frame == i, "Direction should select the matching static pose")
		art.face(Vector2.DOWN)
	var player_art: ActorArt = world.player.get_node(^"ActorArt") as ActorArt
	player_art.face(Vector2.RIGHT)
	await frames(16)
	expect(player_art.frame == 1, "Standing still keeps the last pose without cycling frames")
	player_art.face(Vector2.DOWN)
	await picture("35-elenco-versao-final")
	var saved_position: Vector2 = world.player.global_position
	world.player.global_position = Vector2(-523, -146)
	var camera: FollowCamera = world.get_node(^"Camera2D") as FollowCamera
	camera.frame_player(2.2)
	await frames(16)
	await picture("22-lago-grunwald")
	var tree_art: Sprite2D = world.test_arena.get_node(^"TarnBeltTree1/Art") as Sprite2D
	world.player.global_position = tree_art.global_position + Vector2(0, -12)
	for i in range(23):
		await physics_frame
	expect(tree_art.modulate.a < 0.53, "The canopy fades when it covers the hero's upper body")
	world.player.global_position = saved_position
	for i in range(23):
		await physics_frame
	expect(tree_art.modulate.a > 0.95, "The canopy returns to full opacity away from the player")
	world.player.global_position = Vector2(296, 236)
	camera.frame_player(2.2)
	await frames()
	await picture("18-fazenda")
	world.player.global_position = Vector2(524, -207)
	camera.frame_player(2.2)
	await frames()
	await picture("19-ruina-do-marco")
	world.player.global_position = saved_position
	camera.frame_player(2.2)
	var menu: CanvasLayer = world.get_node(^"PauseMenu") as CanvasLayer
	menu.call("_open_menu")
	menu.call("_show_page", 8)
	expect(int(menu.get("_page")) == 0, "Developer tools denied outside lab")
	menu.call("_show_page", 2)
	await frames()
	expect(menu.find_child("GrunwaldMap", true, false) != null, "ESC opens the current map")
	expect(world.gerda.global_position in world.map_objectives()
		and (world.test_arena.get_node(^"MuralAvisos") as StoryPoint).global_position in world.map_objectives(),
		"A fresh journey locates favors alongside unread reports")
	await picture("36-mapa-sem-spoilers")
	menu.call("_show_page", 7)
	await frames()
	var catalog: ItemList = menu.find_child("CatalogMatches", true, false) as ItemList
	var search: LineEdit = menu.find_child("CatalogSearch", true, false) as LineEdit
	expect(catalog != null and catalog.item_count == world.player.inventory.catalog.size(), "All catalog entries are visible in ESC")
	if catalog != null and search != null:
		for row: int in range(catalog.item_count):
			var details: String = String(catalog.get_item_metadata(row))
			expect("Onde encontrar:" in details and "origem a definir" not in details, "Every catalog item shows a playable source")
			var icon: AtlasTexture = catalog.get_item_icon(row) as AtlasTexture
			expect(icon != null and icon.atlas != null and icon.region.size == Vector2(32, 32), "Every catalog row shows an item icon")
		search.text = "estrada leste"
		search.text_changed.emit(search.text)
		await frames()
		expect(catalog.item_count == 1 and "Folha medicinal" in catalog.get_item_text(0), "Catalog search can locate an item by its place")
		await picture("37-catalogo-onde-encontrar")
	menu.call("_close_menu")
	world.konrad_guard.interact()
	expect(not world.konrad.visible and "0/3" in world.hud.dialogue_label.text, "Zero reputation cannot recruit and explains threshold")
	await picture("11-konrad")
	var eliza: VillagerNPC = world.get_node(^"Entities/Eliza") as VillagerNPC
	var henning: VillagerNPC = world.get_node(^"Entities/Henning") as VillagerNPC
	eliza.interact()
	var crate: StoryPoint = world.get_node(^"TestArena/HarvestCrate") as StoryPoint
	crate.interact()
	eliza.interact()
	world.player.inventory.add_item(&"recovered_iron", 2)
	henning.interact()
	for name in [&"MuralAvisos", &"BancaPraca", &"PlacaGuilda"]:
		(world.test_arena.get_node(NodePath(String(name))) as StoryPoint).interact()
	expect(world.village_reputation() == 3 and not world.konrad.visible, "Three distinct deeds earn trust, guard waits for conversation")
	var rewards: int = world.player.inventory.coins
	(world.test_arena.get_node(^"MuralAvisos") as StoryPoint).interact()
	expect(world.player.inventory.coins == rewards and "+35 XP" not in world.hud.dialogue_label.text, "Rereading reports does not claim or announce the reward again")
	world.konrad_guard.interact()
	expect(world.konrad.visible and not world.konrad_guard.visible, "Konrad joins only after trusted conversation")
	world.konrad.global_position = world.player.global_position + Vector2(12, 0)
	world.konrad.interact()
	expect(int(menu.get("_page")) == 10 and paused, "Talking to the companion opens his command panel")
	await picture("24-escolhas-konrad")
	menu.call("_close_menu")
	world.choose_konrad_duty(&"wait")
	var wait_position: Vector2 = world.konrad.global_position
	world.player.global_position = Vector2(360, -26)
	for i in range(30):
		await physics_frame
	expect(world.konrad.global_position.distance_to(wait_position) < 2.0, "Konrad must not teleport to the player while waiting")
	expect(world.enter_crypt(1047), "World can enter the crypt with Konrad outside")
	expect(not world.konrad.visible, "Waiting outside cannot follow through the portal")
	await frames()
	await picture("25-cripta-polida")
	var cave_save: String = directory.path_join("waiting-outside.json")
	expect(bool(saves.call("save_game", world.player, world.konrad, cave_save)), "Can save inside the crypt with Konrad outside")
	expect(bool(saves.call("load_game", world.player, world.konrad, cave_save)), "Can load Konrad's standing order from inside the crypt")
	DirAccess.remove_absolute(cave_save)
	expect(world.in_dungeon and not world.konrad.visible, "The crypt save keeps the companion outside")
	world.exit_crypt()
	expect(world.konrad.visible and world.konrad.global_position.distance_to(wait_position) < 2.0, "Return preserves Konrad's waiting spot")
	world.player.global_position = Vector2(0, 48)
	menu.call("_open_menu")
	menu.call("_show_page", 1)
	await frames()
	await picture("23-diario-grunwald")
	menu.call("_close_menu")
	var rejected_save: String = directory.path_join("invalid-fields.json")
	var invalid_file: FileAccess = FileAccess.open(rejected_save, FileAccess.WRITE)
	expect(invalid_file != null, "Can create corrupt save fixture")
	if invalid_file != null:
		invalid_file.store_string(JSON.stringify({"schema_version": 1, "player": {"last_bow": []},
			"hour": [], "story_flags": {"must_not_apply": true}}))
		invalid_file.close()
		expect(not bool(saves.call("load_game", world.player, world.konrad, rejected_save))
			and not world.story_flags.has("must_not_apply"), "Invalid save never mutates the current journey")
		DirAccess.remove_absolute(rejected_save)
	var coins: int = world.player.inventory.coins
	expect(bool(saves.call("save_game", world.player, world.konrad)), "Marcos slot writes")
	expect(FileAccess.file_exists(saves.call("slot_path", 1)) and not FileAccess.file_exists(saves.call("slot_path", 0)), "Normal save must not create lab file")
	change_scene_to_file(TITLE)
	await frames()
	current_scene.call("_play_slot", 0)
	await frames()
	world = current_scene as MainWorld
	expect(not world.konrad.visible and world.village_reputation() == 0, "Fresh lab starts independently")
	world.player.inventory.coins = 777
	expect(bool(saves.call("save_game", world.player, world.konrad)), "Lab has an independent save")
	menu = world.get_node(^"PauseMenu") as CanvasLayer
	menu.call("_open_menu")
	menu.call("_show_page", 8)
	expect(int(menu.get("_page")) == 8, "Developer controls open in lab")
	await frames()
	await picture("12-laboratorio")
	menu.call("_close_menu")
	change_scene_to_file(TITLE)
	await frames()
	current_scene.call("_play_slot", 1)
	await frames(6)
	world = current_scene as MainWorld
	expect(world.konrad.visible and world.konrad.waiting and world.village_reputation() == 3 and world.player.inventory.coins == coins, "Title restores trust, waiting order and original currency from Marcos slot")
	world.choose_konrad_duty(&"post")
	expect(not world.konrad.visible and world.konrad_guard.visible, "Returning to the plaza restores the guard")
	world.konrad_guard.interact()
	expect(paused, "Trusted guard opens orders when approached again")
	(world.get_node(^"PauseMenu") as CanvasLayer).call("_close_menu")
	world.choose_konrad_duty(&"follow")
	expect(world.konrad.visible and not world.konrad.waiting, "Follow can resume without doing the reputation quests again")
	world.player.global_position = Vector2(-180, -52)
	expect(bool(saves.call("save_game", world.player, world.konrad)), "Test can reproduce a legacy save inside a relocated house")
	expect(bool(saves.call("load_game", world.player, world.konrad)), "Legacy position loads")
	for i in range(3):
		await physics_frame
	expect(world.player.global_position.distance_to(Vector2(0, 48)) < 4.0, "Old saves overlapping moved terrain recover at the plaza")
	clock.call("set_hour", 6.0)
	clock.call("advance_time", 300.0)
	expect(is_equal_approx(float(clock.get("current_hour")), 20.0), "Daylight lasts five minutes")
	clock.call("advance_time", 120.0)
	expect(is_equal_approx(float(clock.get("current_hour")), 6.0), "Night ends in two minutes")
	world.gerda.health.take_damage(999)
	world.bandit_east.health.take_damage(999)
	expect(world.gerda.is_sheltered and world.bandit_east.health.is_dead(), "Defeat hides a villager and clears a bandit until dawn")
	clock.call("set_hour", 21.45)
	await frames(3)
	expect(get_nodes_in_group(&"night_shade").size() == 1, "Dusk starts a bounded first raid")
	await picture("13-noite-em-grunwald")
	clock.call("set_hour", 4.6)
	await frames(3)
	expect(get_nodes_in_group(&"night_shade").size() <= 4, "Night raids respect the cap")
	world.player.global_position = world.bandit_east.spawn_position()
	clock.call("set_hour", 6.0)
	for i in range(24):
		await physics_frame
	expect(world.bandit_east.health.is_dead(), "A bandit cannot respawn next to the player")
	world.player.global_position = Vector2(0, 48)
	expect(get_nodes_in_group(&"night_shade").is_empty(), "Dawn clears lingering shades")
	expect(world.gerda.visible and not world.gerda.health.is_dead(), "Villagers are alive again at dawn")
	for i in range(28):
		await physics_frame
	expect(not world.bandit_east.health.is_dead() and world.bandit_east.global_position.distance_to(world.bandit_east.spawn_position()) < 3.0, "Bandit returns to camp at dawn out of player range")
	await finish_first_chapter(world, saves, directory)
	world.player.health.take_damage(world.player.health.max_hp)
	expect(not bool(saves.call("save_game", world.player, world.konrad)), "Saving during defeat cannot overwrite a journey")
	for id in [0, 1]:
		DirAccess.remove_absolute(saves.call("slot_path", id))
	DirAccess.remove_absolute(directory)
	current_scene.queue_free()
	await frames()
	print("JOURNEY REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)


func finish_first_chapter(world: MainWorld, saves: Node, directory: String) -> void:
	var post: StoryPoint = world.test_arena.get_node(^"RoyalRoadPost") as StoryPoint
	var brunna: VillagerNPC = world.entities.get_node(^"Brunna") as VillagerNPC
	var menu: CanvasLayer = world.get_node(^"PauseMenu") as CanvasLayer
	var clock: Node = root.get_node(^"GameClock")
	clock.call("set_hour", 12.0)
	await frames(8)
	post.interact()
	brunna.interact()
	expect(not world.story_flags.has("grunwald_report_endorsed") and not menu.visible, "Two jobs and old reports give no royal invitation")
	world.gerda.interact()
	(world.test_arena.get_node(^"LandingRope") as StoryPoint).interact()
	world.gerda.interact()
	var portal: StoryPoint = world.test_arena.get_node(^"CryptEntrance") as StoryPoint
	expect(portal.global_position in world.map_objectives(), "Three villagers helped and three reports read point toward the crypt")
	brunna.interact()
	expect(not world.story_flags.has("grunwald_report_endorsed"), "Village fame alone does not confirm a crypt report")
	portal.interact()
	await frames()
	var crypt: CryptDungeon = world.get_node_or_null(^"CryptDungeon") as CryptDungeon
	expect(crypt != null, "Campaign reaches the crypt through the normal portal")
	if crypt == null:
		return
	for room_id: int in crypt.layout.main_path:
		var foes: Array = crypt._room_enemies.get(room_id, []).duplicate()
		for foe: Node in foes:
			(foe.get_node(^"HealthComponent") as HealthComponent).take_damage(9999)
		await physics_frame
	expect(crypt._exit_active, "Chapter expedition opens the seal when the Guardian falls")
	var action := InputEventAction.new()
	action.action = &"interact"
	action.pressed = true
	world.player.global_position = crypt._exit_pos
	crypt._unhandled_input(action)
	await frames()
	expect(not world.in_dungeon and brunna.global_position in world.map_objectives(), "The seal returns the player and the map marks Brunna")
	post.interact()
	expect(not world.story_flags.has("morigan_invitation_received"), "Returning from the crypt does not skip the Guild")
	brunna.interact()
	expect(post.global_position in world.map_objectives(), "Brunna's endorsement marks the Royal Road post")
	var checkpoint: String = directory.path_join("chapter.json")
	expect(bool(saves.call("save_game", world.player, world.konrad, checkpoint)), "Save the chapter after endorsement")
	world.story_flags.erase("grunwald_report_endorsed")
	expect(bool(saves.call("load_game", world.player, world.konrad, checkpoint)), "Reload the Guild endorsement")
	await frames()
	world.player.global_position = post.global_position + Vector2(0, 12)
	await physics_frame
	expect(not world.player.test_move(world.player.global_transform, Vector2.ZERO), "Royal Road post approach is walkable")
	world._unhandled_input(action)
	await frames()
	expect(world.story_flags.get("morigan_invitation_received", false) == true and menu.visible, "E at the post receives the letter and opens the chronicle")
	var pages: Array = menu.call("_get_chapters")
	expect(pages.back().title == "O convite dos Morigan" and "Beatrice Morigan" in String(pages.back().text), "The visible final page is the invitation from Beatrice")
	await picture("42-convite-morigan")
	menu.call("_close_menu")
	expect(bool(saves.call("save_game", world.player, world.konrad, checkpoint)), "Save the completed chapter")
	world.story_flags.erase("morigan_invitation_received")
	expect(bool(saves.call("load_game", world.player, world.konrad, checkpoint)), "Load the completed chapter")
	expect(world.story_flags.get("morigan_invitation_received", false) == true, "The completed chapter and the letter persist")
	DirAccess.remove_absolute(checkpoint)
