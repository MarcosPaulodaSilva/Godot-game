extends SceneTree

var failures: int = 0
var world: MainWorld


func _initialize() -> void:
	run.call_deferred()


func check(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)


func ticks(count: int) -> void:
	for i: int in count:
		await physics_frame


func clear_passage(from: Vector2, to: Vector2) -> bool:
	var query := PhysicsShapeQueryParameters2D.new()
	var feet := CircleShape2D.new()
	feet.radius = 6.0
	query.shape = feet
	query.collision_mask = VillageRoutes.WALLS
	query.transform.origin = from
	query.motion = to - from
	var result: PackedFloat32Array = world.player.get_world_2d().direct_space_state.cast_motion(query)
	return result.size() == 2 and result[0] >= 0.99


func run() -> void:
	root.get_node(^"GameClock").set("paused", true)
	root.get_node(^"GameClock").call("set_hour", 11.0)
	change_scene_to_file("res://scenes/main.tscn")
	await scene_changed
	await ticks(3)
	world = current_scene as MainWorld
	check(clear_passage(Vector2(296,180),Vector2(296,322)), "Both farm gates and the aisle accept the player's body")
	for x: float in [220.0, 250.0, 340.0, 390.0]:
		check(not clear_passage(Vector2(x,180),Vector2(x,214)), "North fence is solid")
		check(not clear_passage(Vector2(x,282),Vector2(x,322)), "South fence is solid")
	for y: float in [215.0, 248.0, 262.0, 294.0]:
		check(not clear_passage(Vector2(177,y),Vector2(205,y)), "West fence has no walk-through gaps")
		check(not clear_passage(Vector2(407,y),Vector2(431,y)), "East fence has no walk-through gaps")
	var routes := VillageRoutes.new()
	routes.direction(world.player,Vector2(-500,-250))
	var cursor: int = routes.get("_bake_cursor")
	check(cursor > 0 and cursor <= VillageRoutes.BAKE_CELLS_PER_FRAME, "Cold navigation preparation respects the budget")
	routes.direction(world.player,Vector2(-500,-250))
	check(routes.get("_bake_cursor") == cursor, "A second blocked actor shares the current frame's budget")
	for i: int in 40:
		await physics_frame
		routes.direction(world.player,Vector2(-500,-250))
	check(routes.get("_grid_ready"), "Incremental preparation eventually completes")
	world.set_capital_zone(&"city",Vector2(0,48))
	await ticks(5)
	var lights: Array[Node] = get_nodes_in_group(&"night_light")
	var texture: Texture2D
	var city_lamps: int = 0
	for node: Node in lights:
		if not world.district.is_ancestor_of(node):
			continue
		var light: PointLight2D = node as PointLight2D
		if texture == null:
			texture = light.texture
		check(light.texture == texture, "City lamps reuse one texture")
		city_lamps += 1
	await ticks(180)
	for node: Node in lights:
		if world.district.is_ancestor_of(node):
			check(not (node as PointLight2D).enabled, "Exterior lights turn off during daylight")
	check(city_lamps == 10, "Ten street lamps follow the clock")
	root.get_node(^"GameClock").call("set_hour",21.0)
	await ticks(180)
	for node: Node in lights:
		if world.district.is_ancestor_of(node):
			check((node as PointLight2D).enabled, "Exterior lights illuminate the city at night")
	world.set_capital_zone(&"hall",CapitalDistrict.HALL_ENTRY)
	await ticks(180)
	check(world.day_night.color.r > 0.95, "Interior ambient light remains readable at night")
	world.queue_free()
	await process_frame
	await process_frame
	print("WORLD POLISH REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)
