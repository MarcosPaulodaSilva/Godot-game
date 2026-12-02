extends SceneTree
## End-to-end run: inputs, UI and normal combat. No health/loot/quest injection.

var world: MainWorld
var player: Player
var menu: CanvasLayer
var routes := VillageRoutes.new()
var output: String
var journal: Array[Dictionary] = []
var fights: Array[Dictionary] = []
var damage_taken: int = 0
var deaths: int = 0
var last_hp: int = 100
var started: int
var trial_weapon: StringName = &""
var record_combat: bool = false
var film_frame: int = 0


func _initialize() -> void:
	if OS.get_cmdline_user_args().is_empty():
		push_error("Pass an existing output directory after --")
		quit(1)
		return
	output = OS.get_cmdline_user_args()[0]
	record_combat = "--record" in OS.get_cmdline_user_args()
	started = Time.get_ticks_msec()
	run.call_deferred()


func ticks(count: int = 1) -> void:
	for i: int in count:
		await physics_frame


func log_event(label: String) -> void:
	var row: Dictionary = {"event":label,"seconds":(Time.get_ticks_msec()-started)/1000.0}
	if is_instance_valid(player):
		row.merge({"position":str(player.global_position),"hp":player.health.current_hp,"level":player.progression.level,"coins":player.inventory.coins,"items":player.inventory.quantities.duplicate(),"equipment":player.inventory.equipped_items.duplicate(),"weapon":player.inventory.equipped_weapon_id,"hour":root.get_node(^"GameClock").get("current_hour")})
	journal.append(row)
	print(JSON.stringify(row))
	write_result(false)


func write_result(complete: bool) -> void:
	var file: FileAccess = FileAccess.open(output.path_join("run.json"),FileAccess.WRITE)
	file.store_string(JSON.stringify({"complete":complete,"events":journal,"fights":fights,"damage_taken":damage_taken,"deaths":deaths,"flags":world.story_flags if is_instance_valid(world) else {}},"\t"))


func fail(message: String) -> void:
	log_event("FAILED: "+message)
	push_error(message)
	quit(1)


func shot(label: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(output.path_join(label+".png"))


func event(action: StringName, pressed: bool) -> void:
	var input := InputEventAction.new()
	input.action = action
	input.pressed = pressed
	Input.parse_input_event(input)


func tap(action: StringName) -> void:
	event(action,true)
	await ticks(2)
	event(action,false)
	await ticks(2)


func steer(dir: Vector2) -> void:
	for pair: Array in [[&"move_left",-dir.x],[&"move_right",dir.x],[&"move_up",-dir.y],[&"move_down",dir.y]]:
		if pair[1] > 0.15:
			Input.action_press(pair[0],pair[1])
		else:
			Input.action_release(pair[0])


func aim(point: Vector2) -> void:
	var dir: Vector2 = player.global_position.direction_to(point)
	for axis: int in [JOY_AXIS_RIGHT_X,JOY_AXIS_RIGHT_Y]:
		var motion := InputEventJoypadMotion.new()
		motion.device = 0
		motion.axis = axis
		motion.axis_value = dir.x if axis == JOY_AXIS_RIGHT_X else dir.y
		Input.parse_input_event(motion)


func walk(point: Vector2, tolerance: float = 7.0) -> void:
	var old: Vector2 = player.global_position
	var stuck: int = 0
	for i: int in 2400:
		for candidate: Node in get_nodes_in_group(&"enemy"):
			if candidate is Node2D and candidate.is_visible_in_tree() and candidate.is_physics_processing() and player.global_position.distance_to(candidate.global_position)<78 and not (candidate.get_node(^"HealthComponent") as HealthComponent).is_dead():
				await fight(candidate,&"iron_sword" if fights.is_empty() else (&"shortbow" if fights.size()==1 else &"village_blade"))
		if player.global_position.distance_to(point) <= tolerance:
			steer(Vector2.ZERO)
			await ticks(5)
			return
		var dir: Vector2 = player.global_position.direction_to(point) if world.in_dungeon else routes.direction(player,point)
		if dir.is_zero_approx() and player.global_position.distance_to(point)<16:
			dir=player.global_position.direction_to(point)
		if stuck > 80:
			dir = dir.rotated(PI/2.0 if i%160 < 80 else -PI/2.0)
		steer(dir)
		await ticks()
		stuck = stuck+1 if player.global_position.distance_to(old) < 0.2 else 0
		old = player.global_position
	steer(Vector2.ZERO)
	fail("Cannot walk to "+str(point)+" from "+str(player.global_position))


func interact(target: Node2D) -> void:
	var target_name: String=String(target.name)
	if target is VillagerNPC:
		for frame: int in 1800:
			world._update_nearby_interaction()
			if world.get("_nearby_interaction") == target:
				steer(Vector2.ZERO)
				await tap(&"interact")
				log_event("Interact "+target_name)
				return
			steer(routes.direction(player,target.global_position))
			await ticks()
		steer(Vector2.ZERO)
		var cached: VillageRoutes.Route = routes._routes.get(player.get_instance_id())
		var route_info: String = "no route"
		if cached != null: route_info = "cursor %d/%d, next %s, goal %s" % [cached.cursor, cached.points.size(), str(cached.points[mini(cached.cursor, cached.points.size() - 1)]) if not cached.points.is_empty() else "none", str(cached.goal)]
		fail("Cannot catch moving NPC %s at %s from %s (%s)" % [target.name, str(target.global_position), str(player.global_position), route_info])
		return
	for attempt: int in 8:
		var offsets: Array[Vector2] = [Vector2(0,18),Vector2(0,-18),Vector2(18,12),Vector2(-18,12),Vector2(0,24),Vector2(22,0),Vector2(-22,0),Vector2(0,-24)]
		var query := PhysicsShapeQueryParameters2D.new()
		query.shape = player.get_node(^"CollisionShape2D").shape
		query.collision_mask = VillageRoutes.WALLS
		query.transform.origin = target.global_position+offsets[attempt]+Vector2(0,2)
		if not player.get_world_2d().direct_space_state.intersect_shape(query,1).is_empty():
			continue
		await walk(target.global_position+offsets[attempt],5)
		await ticks(9)
		world._update_nearby_interaction()
		if world.get("_nearby_interaction") == target:
			await tap(&"interact")
			log_event("Interact "+target_name)
			return
	fail("Cannot interact with "+String(target.name))


func button(fragment: String) -> Button:
	for candidate: Button in root.find_children("*","Button",true,false):
		if candidate.is_visible_in_tree() and fragment.to_lower() in candidate.text.to_lower() and not candidate.disabled:
			return candidate
	return null


func click(fragment: String) -> void:
	var target: Button = button(fragment)
	if target == null:
		fail("Unavailable UI button "+fragment)
		return
	if target.toggle_mode:
		target.set_pressed_no_signal(true)
	target.pressed.emit()
	await ticks(2)


func close_menu() -> void:
	if paused:
		menu.call("_close_menu")
	await ticks(2)


func equip(id: StringName) -> void:
	if player.inventory.get_quantity(id) == 0:
		return
	await close_menu()
	await tap(&"inventory_menu")
	var item: ItemData = player.inventory.find_item(id)
	await click(item.display_name)
	if button("Equipar") != null:
		await click("Equipar")
	log_event("Equip "+item.display_name)
	await close_menu()


func best_armor() -> void:
	var best: Dictionary = {}
	for item: ItemData in player.inventory.catalog:
		if item.category != ItemData.Category.ARMOR or player.inventory.get_quantity(item.id) == 0:
			continue
		var score: float = item.bonus_defense*6.0+item.bonus_hp+item.bonus_damage*4.0+item.bonus_stamina+item.bonus_dodge_stamina*2.0+item.bonus_crit_chance*100.0
		if not best.has(item.equip_slot) or score > best[item.equip_slot][0]:
			best[item.equip_slot]=[score,item.id]
	for slot: int in best:
		await equip(best[slot][1])
	if player.progression.points_available > 0:
		await tap(&"inventory_menu")
		await click("Personagem · atributos")
		while player.progression.points_available > 0:
			await click("Força +1" if player.progression.str_stat <= player.progression.vig else "Vigor +1")
		log_event("Allocated earned attribute points")
		await close_menu()


func heal_if_needed() -> void:
	if player.health.current_hp > player.health.max_hp*0.45:
		return
	if player.inventory.get_quantity(&"healing_tonic") == 0:
		return
	steer(Vector2.ZERO)
	await tap(&"inventory_menu")
	await click(player.inventory.find_item(&"healing_tonic").display_name)
	await click("Usar")
	log_event("Used healing tonic")
	await close_menu()


func fight(enemy: Node2D, weapon: StringName) -> void:
	if not trial_weapon.is_empty():
		weapon=trial_weapon
	if (enemy.get_node(^"HealthComponent") as HealthComponent).is_dead():
		return
	await equip(weapon)
	var hp: HealthComponent = enemy.get_node(^"HealthComponent") as HealthComponent
	var initial: int = player.health.current_hp
	var first: int = Engine.get_physics_frames()
	log_event("Fight "+String(enemy.name)+" with "+String(weapon))
	for frame: int in 7200:
		if record_combat and frame%8==0 and DisplayServer.get_name()!="headless":
			await RenderingServer.frame_post_draw
			var picture: Image=root.get_texture().get_image()
			picture.resize(960,540,Image.INTERPOLATE_NEAREST)
			picture.save_png(output.path_join("frame-%05d.png" % film_frame))
			film_frame+=1
		if hp.is_dead():
			steer(Vector2.ZERO)
			event(&"block",false)
			fights.append({"enemy":enemy.name,"weapon":weapon,"seconds":(Engine.get_physics_frames()-first)/60.0,"hp_start":initial,"hp_end":player.health.current_hp,"companion":world.konrad.visible})
			log_event("Defeated "+String(enemy.name))
			await shot("fight-"+str(fights.size()))
			return
		if player.health.is_dead():
			fail("Player defeated in combat")
			return
		var distance: float = player.global_position.distance_to(enemy.global_position)
		aim(enemy.global_position)
		if player.ranged_mode:
			var away: Vector2 = enemy.global_position.direction_to(player.global_position)
			var escape: Vector2 = away if distance < 72 else (-away if distance > 120 else Vector2.ZERO)
			if player.test_move(player.global_transform,escape*15):
				escape=away.rotated(PI/2)
			steer(escape)
		else:
			var direction: Vector2 = player.global_position.direction_to(enemy.global_position)
			if not world.in_dungeon and player.hitbox.wall_between(player.global_position, enemy.global_position): direction = routes.direction(player, enemy.global_position)
			steer(direction if distance > player.primary_attack.attack_range+2 else Vector2.ZERO)
		var defending: bool = distance < 55 and ((enemy.get("ai_state")==2 and float(enemy.get("_state_timer")) < 0.13) or enemy.get("ai_state")==3)
		for projectile: Node2D in get_nodes_in_group(&"enemy_projectile"):
			if projectile.hitbox.team == &"enemy" and projectile.global_position.distance_to(player.global_position) < 30: defending = true
		event(&"block",defending)
		var period: int = 36 if player.ranged_mode else ceili(60.0*(player.primary_attack.startup_time+player.primary_attack.active_time+player.primary_attack.recovery_time))+2
		if frame%period == 0 and not defending:
			event(&"attack",true)
		elif frame%period == 2:
			event(&"attack",false)
		if frame%420 == 0 and distance < 65:
			event(&"ability_pulse",true)
		elif frame%420 == 2:
			event(&"ability_pulse",false)
		if frame%120 == 0:
			await heal_if_needed()
		await ticks()
	fail("Combat timeout "+String(enemy.name))


func save_load() -> void:
	await close_menu()
	await tap(&"ui_cancel")
	await click("Salvar / carregar")
	await click("Salvar partida")
	await shot("save-menu")
	await click("Carregar partida")
	await close_menu()
	routes = VillageRoutes.new()
	log_event("Saved and loaded using ESC")


func village(name: String) -> Node2D:
	return world.entities.get_node(NodePath(name)) as Node2D


func point(name: String) -> Node2D:
	return world.test_arena.get_node(NodePath(name)) as Node2D


func city(id: StringName) -> Node2D:
	return world.district.stops[id]


func run() -> void:
	await ticks(2)
	var saves: Node = root.get_node(^"SaveManager")
	var directory: String = "user://full-campaign-"+str(Time.get_unix_time_from_system()).replace(".","-")
	DirAccess.make_dir_recursive_absolute(directory)
	saves.set("slot_directory",directory)
	change_scene_to_file("res://scenes/ui/title_screen.tscn")
	await scene_changed
	await click("Jogar")
	await click("Laboratório")
	while not current_scene is MainWorld:
		await process_frame
	world = current_scene as MainWorld
	player = world.player
	menu = world.get_node(^"PauseMenu") as CanvasLayer
	last_hp = player.health.current_hp
	player.health.damaged.connect(func(amount: int,_source: Vector2) -> void: damage_taken+=amount)
	player.health.died.connect(func() -> void: deaths+=1)
	log_event("Fresh journey; save at "+ProjectSettings.globalize_path(saves.get("save_path")))
	await shot("01-new-game")
	await interact(village("Elsbeth"))
	for name: String in ["HerbNorth","HerbEast","HerbSouth"]:
		await interact(point(name))
	await interact(village("Elsbeth"))
	await interact(village("Eliza"))
	await interact(point("HarvestCrate"))
	await interact(village("Eliza"))
	await interact(village("Gerda"))
	for stop: Vector2 in [Vector2(-126,8),Vector2(-220,15),Vector2(-321,10),Vector2(-440,16),Vector2(-462,-25),Vector2(-487,-70),Vector2(-514,-109)]:
		await walk(stop)
	await interact(point("LandingRope"))
	for stop: Vector2 in [Vector2(-514,-109),Vector2(-487,-70),Vector2(-462,-25),Vector2(-440,16),Vector2(-321,10),Vector2(-220,15),Vector2(-126,8)]:
		await walk(stop)
	await interact(village("Gerda"))
	for name: String in ["MuralAvisos","BancaPraca","PlacaGuilda"]:
		await interact(point(name))
	await interact(village("Henning"))
	await best_armor()
	await save_load()
	await interact(village("Helga"))
	for stop: Vector2 in [Vector2(-220,15),Vector2(-126,8),Vector2(120,8),Vector2(232,16),Vector2(348,20),Vector2(407,37),Vector2(467,78)]:
		await walk(stop)
	await walk(Vector2(510,130))
	await fight(world.bandit_east,&"iron_sword")
	await fight(world.bandit_nw,&"shortbow")
	await interact(village("Henning"))
	await interact(village("KonradGuard"))
	await close_menu()
	await interact(village("Helga"))
	await interact(point("BancaOtto"))
	await click("Lâmina de Grünwald")
	await click("Tônico de cura")
	await close_menu()
	await equip(&"village_blade")
	for stop: Vector2 in [Vector2(120,8),Vector2(232,16),Vector2(348,20),Vector2(365,-50),Vector2(400,-112),Vector2(447,-164),Vector2(495,-186)]:
		await walk(stop)
	await interact(point("CryptEntrance"))
	if not world.in_dungeon:
		fail("Crypt entry failed")
		return
	await ticks(6)
	var crypt: CryptDungeon = world.get_node(^"CryptDungeon") as CryptDungeon
	for room_id: int in crypt.layout.main_path:
		var room: CryptLayout.RoomNode = crypt.layout.rooms[room_id]
		var center: Vector2 = Vector2(room.grid_pos)*CryptDungeon.ROOM_SIZE
		await walk(center,18)
		await ticks(6)
		var foes: Array = crypt._room_enemies.get(room_id,[]).duplicate()
		for foe: Node2D in foes:
			if not (foe.get_node(^"HealthComponent") as HealthComponent).is_dead():
				await fight(foe,&"shortbow" if foe.is_in_group(&"boss") else &"village_blade")
		for item: Dictionary in crypt._interactables:
			if (item.pos as Vector2).distance_to(center)<30 and not item.used:
				await walk(item.pos,8)
				await tap(&"interact")
				log_event("Crypt "+String(item.kind))
		await best_armor()
		await shot("room-"+str(room_id))
	if not crypt._exit_active:
		fail("Guardian did not open exit")
		return
	await walk(crypt._exit_pos,12)
	await tap(&"interact")
	routes=VillageRoutes.new()
	await interact(village("Brunna"))
	await equip(&"marco_blade")
	await interact(point("RoyalRoadPost"))
	await shot("02-invitation")
	await close_menu()
	await save_load()
	await interact(point("RoyalRoadTravel"))
	routes=VillageRoutes.new()
	await interact(city(&"capital_wait"))
	await interact(city(&"signe"))
	await interact(city(&"mathilde"))
	await close_menu()
	await interact(city(&"rikard"))
	await interact(city(&"otto_urbano"))
	for item: StringName in [&"linen_gloves", &"leather_boots", &"padded_tunic", &"traveler_legs"]:
		var purchase: Button = button(player.inventory.find_item(item).display_name)
		if purchase != null: purchase.pressed.emit()
	await close_menu()
	await best_armor()
	# Follow the market aisle and the royal avenue instead of cutting stall corners.
	await walk(Vector2(280,135))
	await walk(Vector2(0,135))
	await walk(Vector2(0,-145))
	await interact(city(&"castle_gate"))
	routes=VillageRoutes.new()
	await interact(city(&"beatrice"))
	await click("Testar escolta")
	await close_menu()
	await interact(city(&"henry"))
	await interact(city(&"julian"))
	await interact(city(&"archives_door"))
	routes=VillageRoutes.new()
	await interact(city(&"kian"))
	await interact(city(&"nicasia"))
	await save_load()
	await interact(city(&"palace_exit"))
	routes=VillageRoutes.new()
	await interact(city(&"palace_exit"))
	routes=VillageRoutes.new()
	await interact(city(&"rikard"))
	await interact(city(&"city_exit"))
	routes=VillageRoutes.new()
	await interact(village("Brunna"))
	await interact(point("VillageDelivery"))
	await shot("03-campaign-complete")
	await close_menu()
	await save_load()
	log_event("FINISHED both chapters")
	write_result(world.story_flags.get("chapter_two_complete",false))
	world.queue_free()
	routes=null
	await process_frame
	await process_frame
	quit()
