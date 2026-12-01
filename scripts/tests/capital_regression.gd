extends SceneTree

var failures: int = 0
var captures: String = ""
var world: MainWorld
var menu: CanvasLayer


func _initialize() -> void:
	for arg: String in OS.get_cmdline_user_args():
		if arg.begins_with("--captures="):
			captures = arg.trim_prefix("--captures=")
	run.call_deferred()


func check(passed: bool, message: String) -> void:
	if not passed:
		failures += 1
		push_error(message)


func ticks(count: int = 6) -> void:
	for i: int in range(count):
		await physics_frame


func capture(file_name: String) -> void:
	if captures.is_empty():
		return
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(captures.path_join(file_name + ".png"))


func press_at(target: Node2D) -> void:
	var found: bool = false
	for offset: Vector2 in [Vector2(0,18), Vector2(-17,6), Vector2(17,6), Vector2(0,-18), Vector2(0,10), Vector2(-11,0), Vector2(11,0)]:
		world.player.global_position = target.global_position + offset
		await ticks(2)
		if world._inside_changed_terrain(world.player):
			continue
		world._update_nearby_interaction()
		if world.get("_nearby_interaction") == target:
			found = true
			break
	check(found, "Approachable interaction for " + String(target.name))
	if found:
		var action := InputEventAction.new()
		action.action = &"interact"
		action.pressed = true
		world._unhandled_input(action)
		if not paused:
			await ticks()


func stop(id: StringName) -> Node2D:
	return world.district.stops[id]


func button(text: String) -> Button:
	for candidate: Button in menu.find_children("*", "Button", true, false):
		if text in candidate.text:
			return candidate
	return null


func check_street_connections() -> void:
	var query := PhysicsShapeQueryParameters2D.new()
	query.shape = (world.player.get_node(^"CollisionShape2D") as CollisionShape2D).shape
	query.collision_mask = VillageRoutes.WALLS
	var space: PhysicsDirectSpaceState2D = world.player.get_world_2d().direct_space_state
	var origin := Vector2i(world.player.global_position.round())
	var searched: Dictionary[Vector2i, bool] = {origin: true}
	var walkable: Array[Vector2i] = [origin]
	var head: int = 0
	while head < walkable.size():
		var point: Vector2i = walkable[head]
		head += 1
		for direction: Vector2i in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
			var next: Vector2i = point + direction * 8
			if searched.has(next) or absi(next.x) > 593 or next.y < -302 or next.y > 324:
				continue
			query.transform = Transform2D(0.0, Vector2(next) + Vector2(0,2))
			var open: bool = space.intersect_shape(query, 1).is_empty()
			searched[next] = open
			if open:
				walkable.append(next)
	for id: StringName in [&"signe", &"mathilde", &"wolfram", &"rikard", &"castle_gate", &"capital_wait", &"city_exit"]:
		var target: Vector2 = stop(id).global_position
		var can_reach: bool = false
		for point: Vector2i in walkable:
			if Vector2(point).distance_squared_to(target) <= 21.0 * 21.0 and not world.player.hitbox.wall_between(Vector2(point), target):
				can_reach = true
				break
		check(can_reach, "An open walking route connects the south gate to " + String(id))


func check_city_hours(clock: Node) -> void:
	var civilians: Array[VillagerNPC] = []
	for node: Node2D in world.district.stops.values():
		if node is VillagerNPC and not node.guard_duty:
			civilians.append(node)
	clock.call("set_hour", 18.0)
	await ticks(760)
	for npc: VillagerNPC in civilians:
		check(npc.visible and npc.global_position.distance_to(npc.meeting_position) < 12.0,
			"%s reaches the local evening stop at %s (expected %s)" % [npc.name, npc.global_position, npc.meeting_position])
	clock.call("set_hour", 20.0)
	await ticks(760)
	for npc: VillagerNPC in civilians:
		check(npc.is_sheltered, "%s reaches shelter at night from %s (expected %s)" % [npc.name, npc.global_position, npc.home_position])
	clock.call("set_hour", 12.0)
	await ticks(155)


func run() -> void:
	var clock: Node = root.get_node(^"GameClock")
	clock.set("paused", true)
	clock.call("set_hour", 8.0)
	change_scene_to_file("res://scenes/main.tscn")
	await scene_changed
	await ticks()
	world = current_scene as MainWorld
	menu = world.get_node(^"PauseMenu") as CanvasLayer
	var road: StoryPoint = world.get_node(^"TestArena/RoyalRoadTravel") as StoryPoint
	await press_at(road)
	check(world.capital_zone.is_empty(), "Travel is gated by the invitation")
	world.story_flags.merge({"morigan_invitation_received": true, "road_quest_complete": true,
		"crypt_cleared": true, "harvest_done": true, "landing_done": true, "leaves_quest_complete": true})
	await press_at(road)
	check(world.capital_zone == &"city" and world.player.position.distance_to(CapitalDistrict.GATE) < 5.0, "The road enters Vadronia at the south gate")
	if world.district == null:
		quit(1)
		return
	check_street_connections()
	check(not world.test_arena.visible and not world.player.combat_permitted, "Capital hides the village and sheathes the weapon")
	check(get_nodes_in_group(&"npc").filter(func(npc: Node) -> bool: return npc.is_visible_in_tree()).size() >= 13, "The daytime city has thirteen active residents")
	var shopkeeper: Node2D = stop(&"mathilde")
	var first_position: Vector2 = shopkeeper.global_position
	await ticks(310)
	check(first_position.distance_to(shopkeeper.global_position) > 8.0, "A market vendor walks between her work stops")
	var gate_guard: Node2D = stop(&"adal")
	check(gate_guard.global_position.distance_to(Vector2(30,-143)) > 6.0, "Gate guard patrols his own district")
	await press_at(stop(&"castle_gate"))
	check(world.capital_zone == &"city", "The gate rejects visitors before Guild registration")
	await capture("51-fachada-morigan")
	await check_city_hours(clock)
	clock.call("set_hour", 12.0)
	await press_at(stop(&"signe"))
	check(world.story_flags.get("capital_registered", false), "Guild records the invitation")
	await press_at(stop(&"mathilde"))
	check(world.story_flags.get("capital_flour", false), "The west market records its flour shortage")
	await capture("46-feira-vadronia")
	await press_at(stop(&"rikard"))
	check(world.story_flags.get("capital_caravan", false), "The east yard records the lost trips")
	await capture("47-patio-cargas")
	world.player.inventory.coins = 100
	await press_at(stop(&"wolfram"))
	var purchase: Button = button("58 coroas")
	check(purchase != null and not purchase.disabled, "The city armorer has a distinct stock")
	if purchase != null:
		purchase.pressed.emit()
		check(world.player.inventory.get_quantity(&"village_blade") == 1 and world.player.inventory.coins == 42, "Capital purchases use the same inventory and currency")
	menu.call("_close_menu")
	clock.call("set_hour", 21.0)
	await press_at(stop(&"castle_gate"))
	check(world.capital_zone == &"city", "The castle closes at night")
	await press_at(stop(&"capital_wait"))
	check(is_equal_approx(float(clock.get("current_hour")), 7.0), "The inn can wait until the guard opens the gate")
	await press_at(stop(&"castle_gate"))
	check(world.capital_zone == &"hall", "Guild and market records grant entry")
	if world.capital_zone != &"hall":
		quit(1)
		return
	await press_at(stop(&"beatrice"))
	await capture("48-audiencia-morigan")
	var decision: Button = button("Testar escolta")
	check(decision != null, "The audience offers its three policies")
	if decision != null:
		decision.pressed.emit()
	check(world.story_flags.get("morigan_stance") == "ensaio", "The selected policy is recorded")
	await press_at(stop(&"henry"))
	await press_at(stop(&"julian"))
	await press_at(stop(&"archives_door"))
	check(world.capital_zone == &"archives", "The audience unlocks the report room")
	if world.capital_zone != &"archives":
		quit(1)
		return
	await press_at(stop(&"kian"))
	await press_at(stop(&"nicasia"))
	check(world.story_flags.get("morigan_order", false) and world.story_flags.get("kian_bridge", false), "Nicasia issues the dispatch and Kian offers his drawing")
	await capture("49-sala-relatorios")
	var saves: Node = root.get_node(^"SaveManager")
	var path: String = "user://capital-regression-%d.json" % Time.get_ticks_usec()
	var position: Vector2 = world.player.global_position
	check(saves.call("save_game", world.player, world.konrad, path), "Archive progress can be saved")
	await press_at(stop(&"palace_exit"))
	check(saves.call("load_game", world.player, world.konrad, path), "Archive progress can be restored")
	await ticks()
	check(world.capital_zone == &"archives" and world.player.global_position.distance_to(position) < 2.0, "Save restores room and exact position")
	await press_at(stop(&"palace_exit"))
	await press_at(stop(&"palace_exit"))
	await press_at(stop(&"rikard"))
	check(world.story_flags.get("morigan_cargo_dispatched", false), "Rikard dispatches the first cargo after checking Beatrice's seal")
	await press_at(stop(&"city_exit"))
	check(world.capital_zone.is_empty() and world.player.combat_permitted, "The road returns to Grünwald and restores combat")
	clock.call("set_hour", 12.0)
	var brunna: VillagerNPC = world.entities.get_node(^"Brunna") as VillagerNPC
	await press_at(brunna)
	var delivery: StoryPoint = world.test_arena.get_node(^"VillageDelivery") as StoryPoint
	check(delivery.can_interact(), "Brunna releases the first shipment")
	var before: int = world.player.inventory.coins
	await press_at(delivery)
	check(world.story_flags.get("chapter_two_complete", false) and world.player.inventory.coins == before + 35, "Inspecting the shipment completes the chapter in Grünwald")
	await capture("50-desfecho-grunwald")
	menu.call("_close_menu")
	await press_at(delivery)
	check(world.player.inventory.coins == before + 35, "The shipment reward is granted once")
	await press_at(world.test_arena.get_node(^"VillageCapitalStall") as StoryPoint)
	check(button("16 coroas") != null, "The new village stall reflects the audience policy")
	menu.call("_close_menu")
	check(saves.call("save_game", world.player, world.konrad, path), "Completed chapter saves")
	world.story_flags.erase("chapter_two_complete")
	check(saves.call("load_game", world.player, world.konrad, path) and world.story_flags.get("chapter_two_complete", false), "Completed chapter persists")
	DirAccess.remove_absolute(path)
	world.queue_free()
	await ticks()
	print("CAPITAL REGRESSION: %d failure(s)." % failures)
	if failures > 0:
		quit(1)
	else:
		Engine.max_fps = 60
		root.propagate_notification(Node.NOTIFICATION_WM_CLOSE_REQUEST)
