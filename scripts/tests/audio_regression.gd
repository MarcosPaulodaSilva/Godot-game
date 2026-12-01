extends SceneTree

var failures: int = 0
var audio: Node


func _initialize() -> void:
	run.call_deferred()


func check(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)


func wait_theme(region: StringName) -> void:
	await create_timer(0.85).timeout
	var player: AudioStreamPlayer = audio.get("_music") as AudioStreamPlayer
	check(audio.get("_region") == region and player.playing, "Playing the theme for " + region)
	check(player.stream.resource_path == "res://assets/audio/%s.ogg" % region, "Correct source for " + region)
	check((player.stream as AudioStreamOggVorbis).loop, "Theme loops")
	var position: float = player.get_playback_position()
	audio.call("play_region", region)
	await create_timer(0.10).timeout
	check(player.get_playback_position() >= position, "Repeated region request keeps the current song position")


func run() -> void:
	audio = root.get_node(^"GameAudio")
	check(DisplayServer.get_name() != "headless", "This test requires rendered Godot with audio")
	change_scene_to_file("res://scenes/ui/title_screen.tscn")
	await wait_theme(&"title")
	change_scene_to_file("res://scenes/main.tscn")
	await wait_theme(&"village")
	var world: MainWorld = current_scene as MainWorld
	for zone: StringName in [&"city", &"hall", &"archives", &"city", &""]:
		world.set_capital_zone(zone, Vector2(0,48))
		await wait_theme(&"castle" if zone in [&"hall", &"archives"] else (&"city" if zone == &"city" else &"village"))
	var saves: Node = root.get_node(^"SaveManager")
	var path: String = "user://audio-regression-%d.json" % Time.get_ticks_usec()
	world.set_capital_zone(&"archives", CapitalDistrict.ARCHIVE_ENTRY)
	check(saves.call("save_game", world.player, world.konrad, path), "Save in castle")
	world.set_capital_zone(&"city", CapitalDistrict.GATE)
	check(saves.call("load_game", world.player, world.konrad, path), "Load castle save")
	await wait_theme(&"castle")
	DirAccess.remove_absolute(path)
	world.set_capital_zone(&"city", Vector2(0,298))
	world.set_capital_zone(&"hall", Vector2(0,137))
	world.set_capital_zone(&"", Vector2(0,48))
	await wait_theme(&"village")
	world.enter_crypt(1047)
	await wait_theme(&"crypt")
	var crypt: CryptDungeon = world.get_node(^"CryptDungeon") as CryptDungeon
	for room: CryptLayout.RoomNode in crypt.layout.rooms:
		if room.type == CryptLayout.RoomType.BOSS:
			world.player.global_position = Vector2(room.grid_pos) * CryptDungeon.ROOM_SIZE
			break
	var boss: UnnamedGuardian = get_first_node_in_group(&"boss") as UnnamedGuardian
	boss.process_mode = Node.PROCESS_MODE_DISABLED
	boss.set_physics_process(false)
	await wait_theme(&"guardian")
	for shroud: Polygon2D in crypt.get("_room_shrouds").values():
		shroud.queue_free()
	crypt.get("_room_shrouds").clear()
	boss.health.take_damage(9999)
	await wait_theme(&"crypt")
	world.exit_crypt()
	await wait_theme(&"village")
	paused = true
	audio.call("play_region", &"city")
	await wait_theme(&"city")
	paused = false
	print("AUDIO REGRESSION: %d failure(s)." % failures)
	if failures:
		quit(1)
	else:
		root.propagate_notification(Node.NOTIFICATION_WM_CLOSE_REQUEST)
