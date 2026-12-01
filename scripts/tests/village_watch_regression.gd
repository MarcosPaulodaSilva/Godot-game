extends SceneTree

var failures: int = 0
var capture_dir: String = ""


func _initialize() -> void:
	for argument: String in OS.get_cmdline_user_args():
		if argument.begins_with("--captures="):
			capture_dir = argument.trim_prefix("--captures=")
	run.call_deferred()


func check(passed: bool, message: String) -> void:
	if not passed:
		failures += 1
		push_error(message)


func ticks(count: int) -> void:
	for i: int in range(count):
		await physics_frame


func capture(file_name: String) -> void:
	if capture_dir.is_empty():
		return
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(capture_dir.path_join(file_name + ".png"))


func run() -> void:
	var clock: Node = root.get_node(^"GameClock")
	clock.set("paused", true)
	clock.call("set_hour", 8.0)
	change_scene_to_file("res://scenes/main.tscn")
	await scene_changed
	await ticks(3)
	var world: MainWorld = current_scene as MainWorld
	if world == null:
		quit(1)
		return
	var civilians: Array[VillagerNPC] = []
	for npc: VillagerNPC in get_nodes_in_group(&"npc"):
		if not npc.guard_duty:
			civilians.append(npc)
	var camera: Camera2D = world.get_node(^"Camera2D") as Camera2D
	camera.set_physics_process(false)
	camera.global_position = Vector2(0, 25)
	camera.force_update_scroll()
	world.player.global_position = Vector2(503, -220)
	var guard_start: Vector2 = world.konrad_guard.global_position
	await ticks(250)
	check(world.konrad_guard.global_position.distance_to(guard_start) >= 40.0, "Konrad patrols before recruitment")
	for npc: VillagerNPC in civilians:
		check(npc.global_position.distance_to(npc.work_stop) <= 12.0,
			"%s reaches a second daytime stop (at %s, expected %s)" % [npc.name, npc.global_position, npc.work_stop])
	clock.call("set_hour", 18.0)
	await ticks(610)
	for npc: VillagerNPC in civilians:
		check(npc.visible and not npc.is_sheltered and npc.global_position.distance_to(npc.meeting_position) <= 7.0,
			"%s reaches the square at dusk (at %s, expected %s)" % [npc.name, npc.global_position, npc.meeting_position])
	check(get_nodes_in_group(&"night_shade").is_empty(), "The raid only starts at night")
	await capture("44-moradores-entardecer")
	clock.call("set_hour", 20.0)
	await ticks(605)
	for npc: VillagerNPC in civilians:
		check(npc.is_sheltered and npc.global_position.distance_to(npc.home_position) <= 8.0,
			"%s walks home after nightfall (at %s, expected %s)" % [npc.name, npc.global_position, npc.home_position])
	clock.call("set_hour", 20.65)
	await ticks(4)
	var shade: BanditDummy = get_first_node_in_group(&"night_shade") as BanditDummy
	check(shade != null, "First raid spawns a shadow")
	if shade != null:
		var spawn: Vector2 = shade.global_position
		await ticks(135)
		check(is_instance_valid(shade) and shade.global_position.distance_to(spawn) > 140.0 and shade.global_position.length() < spawn.length(),
			"A shadow advances toward the square with the player far away")
		var fought: bool = false
		for i: int in range(620):
			await physics_frame
			if not is_instance_valid(shade):
				fought = true
				break
			if shade.health.current_hp < shade.health.max_hp:
				fought = true
				await capture("45-konrad-defende-grunwald")
				break
		check(fought, "The village guard damages a shadow without player intervention")
		world.set_konrad_recruited(true)
		world.choose_konrad_duty(&"wait")
		world.konrad.global_position = Vector2(515, -222)
	for hour: float in [23.15, 1.65]:
		clock.call("set_hour", 19.5)
		await ticks(3)
		clock.call("set_hour", hour)
		await ticks(4)
		var wave: Array[Node] = get_nodes_in_group(&"night_shade")
		check(not wave.is_empty(), "Later night entrances spawn their raid")
		var positions: Array[Vector2] = []
		for raider: BanditDummy in wave:
			positions.append(raider.global_position)
		await ticks(180)
		for i: int in range(wave.size()):
			var raider: BanditDummy = wave[i] as BanditDummy
			check(is_instance_valid(raider) and raider.global_position.length() < positions[i].length() - 45.0,
				"Each flank advances without Konrad or the player drawing aggro (hour %.2f)" % hour)
	clock.call("set_hour", 6.0)
	await ticks(8)
	check(get_nodes_in_group(&"night_shade").is_empty(), "Dawn removes surviving shadows")
	for npc: VillagerNPC in civilians:
		check(npc.visible and not npc.is_sheltered, "%s comes outside at dawn" % npc.name)
	world.queue_free()
	await ticks(5)
	print("VILLAGE WATCH REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)
