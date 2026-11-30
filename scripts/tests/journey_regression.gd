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
	await picture("07-menu-inicial")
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
		if art == null:
			continue
		expect(art.texture.get_size() == Vector2(96, 28) and art.hframes == 4 and art.vframes == 1, "Each cast member uses the same directional atlas scale")
		for i in range(guides.size()):
			art.face(guides[i])
			expect(art.frame == i, "Direction should select the matching static pose")
		art.face(Vector2.DOWN)
	var player_art: ActorArt = world.player.get_node(^"ActorArt") as ActorArt
	player_art.face(Vector2.RIGHT)
	await frames(16)
	expect(player_art.frame == 1, "Standing still keeps the last pose without cycling frames")
	player_art.face(Vector2.DOWN)
	await picture("09-grunwald")
	var saved_position: Vector2 = world.player.global_position
	world.player.global_position = Vector2(296, 236)
	var camera: FollowCamera = world.get_node(^"Camera2D") as FollowCamera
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
	menu.call("_show_page", 7)
	await frames()
	await picture("10-catalogo")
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
	world.konrad_guard.interact()
	expect(world.konrad.visible and not world.konrad_guard.visible, "Konrad joins only after trusted conversation")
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
	expect(world.konrad.visible and world.village_reputation() == 3 and world.player.inventory.coins == coins, "Title restores trust and original currency from Marcos slot")
	world.player.global_position = Vector2(-180, -52)
	expect(bool(saves.call("save_game", world.player, world.konrad)), "Test can reproduce a legacy save inside a relocated house")
	expect(bool(saves.call("load_game", world.player, world.konrad)), "Legacy position loads")
	for i in range(3):
		await physics_frame
	expect(world.player.global_position.distance_to(Vector2(0, 48)) < 4.0, "Old saves overlapping moved terrain recover at the plaza")
	clock.call("set_hour", 21.45)
	await frames(3)
	expect(get_nodes_in_group(&"night_shade").size() == 1, "Dusk starts a bounded first raid")
	await picture("13-noite-em-grunwald")
	clock.call("set_hour", 4.6)
	await frames(3)
	expect(get_nodes_in_group(&"night_shade").size() <= 4, "Night raids respect the cap")
	clock.call("set_hour", 6.0)
	await frames(3)
	expect(get_nodes_in_group(&"night_shade").is_empty(), "Dawn clears lingering shades")
	for id in [0, 1]:
		DirAccess.remove_absolute(saves.call("slot_path", id))
	DirAccess.remove_absolute(directory)
	current_scene.queue_free()
	await frames()
	print("JOURNEY REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)
