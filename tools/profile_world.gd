extends SceneTree

var world: MainWorld
var output: String

func _initialize() -> void:
	if OS.get_cmdline_user_args().is_empty():
		push_error("Pass an existing output directory after --")
		quit(1)
		return
	output = OS.get_cmdline_user_args()[0]
	run.call_deferred()

func ticks(n: int) -> void:
	for i: int in n:
		await physics_frame

func shot(file: String, at: Vector2, zoom_value: float) -> void:
	var camera: Camera2D = world.get_node(^"Camera2D")
	camera.set_physics_process(false)
	camera.limit_left = -1000000
	camera.limit_top = -1000000
	camera.limit_right = 1000000
	camera.limit_bottom = 1000000
	camera.zoom = Vector2.ONE * zoom_value
	camera.position = at
	camera.force_update_scroll()
	await ticks(3)
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(output.path_join(file + ".png"))

func profile(label: String) -> void:
	var samples: Array[float] = []
	for i: int in 180:
		await physics_frame
		samples.append(Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS) * 1000.0)
	samples.sort()
	print(label, " physics_ms median=", samples[90], " p95=", samples[171], " max=", samples[-1])

func run() -> void:
	await ticks(2)
	root.size = Vector2i(1600,900)
	root.get_node(^"GameClock").set("paused", true)
	root.get_node(^"GameClock").call("set_hour", 11.0)
	change_scene_to_file("res://scenes/main.tscn")
	await create_timer(0.5).timeout
	world = current_scene as MainWorld
	var start: int = Time.get_ticks_usec()
	var routes := VillageRoutes.new()
	var direction: Vector2 = routes.direction(world.player, Vector2(-500,-250))
	print("nav_first_call_ms=", (Time.get_ticks_usec()-start)/1000.0, " direction=", direction)
	await profile("village")
	await shot("village-overview", Vector2.ZERO, 1.25)
	await shot("farm", Vector2(270,185), 2.2)
	await shot("village-square", Vector2(0,-30), 2.2)
	world.set_capital_zone(&"city", Vector2(0,48))
	await ticks(60)
	await profile("city")
	await shot("city-overview", Vector2.ZERO, 1.25)
	await shot("city-market", Vector2(0,105), 2.0)
	await shot("castle-front", Vector2(0,-172), 2.0)
	root.get_node(^"GameClock").call("set_hour", 21.0)
	await ticks(140)
	await shot("city-night", Vector2(0,50), 1.6)
	world.set_capital_zone(&"hall", Vector2(0,137))
	await ticks(60)
	await shot("palace-hall", Vector2.ZERO, 2.0)
	world.queue_free()
	await process_frame
	await process_frame
	quit()
