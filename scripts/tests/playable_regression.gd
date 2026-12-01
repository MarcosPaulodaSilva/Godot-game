extends SceneTree

const MAIN: PackedScene = preload("res://scenes/main.tscn")
const SAVE_SCRIPT: GDScript = preload("res://scripts/autoload/save_manager.gd")
const CLOCK_SCRIPT: GDScript = preload("res://scripts/autoload/game_clock.gd")

var failures: int = 0
var world: MainWorld
var player: Player
var capture_dir: String = ""


func _initialize() -> void:
	run.call_deferred()


func run() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--captures="):
			capture_dir = arg.trim_prefix("--captures=")
	var clock: Node = root.get_node_or_null(^"GameClock")
	if clock == null:
		clock = CLOCK_SCRIPT.new()
		clock.name = "GameClock"
		root.add_child(clock)
	clock.set("paused", true)
	clock.call("set_hour", 11.0)
	var saves: Node = root.get_node_or_null(^"SaveManager")
	if saves == null:
		saves = SAVE_SCRIPT.new()
		saves.name = "SaveManager"
		root.add_child(saves)
	world = MAIN.instantiate() as MainWorld
	root.add_child(world)
	current_scene = world
	player = world.player
	await ticks(10)
	await screenshot("01-chegada")
	await motion_checks()
	await inventory_checks()
	await village_and_combat()
	await combat_contacts()
	await dungeon_checks(saves)
	await lake_quest()
	world.queue_free()
	await process_frame
	await process_frame
	print("PLAYABLE REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)


func motion_checks() -> void:
	var art: ActorArt = player.get_node(^"ActorArt") as ActorArt
	var start: Vector2 = player.global_position
	check(not player.has_node(^"AimIndicator"), "Aiming does not draw the old cursor arrow")
	player.global_position = Vector2(-85, 118)
	player.reset_combat_state()
	await ticks(6)
	var walk_poses: Dictionary = {}
	Input.action_press(&"move_right")
	for i in range(27):
		await physics_frame
		if art.frame_coords.y in range(1, 5):
			walk_poses[art.frame_coords.y] = true
	await screenshot("28-caminhada-em-jogo")
	check(walk_poses.size() == 4 and art.frame_coords.x == 1, "Movement plays four right-facing walk poses")
	var run_poses: Dictionary = {}
	Input.action_press(&"run")
	for i in range(25):
		await physics_frame
		if art.frame_coords.y in range(5, 9):
			run_poses[art.frame_coords.y] = true
	await screenshot("29-corrida-em-jogo")
	check(run_poses.size() == 4, "Sprint plays a different four-pose cycle")
	Input.action_release(&"run")
	await tap(&"dodge")
	check(art.frame_coords.y == 9, "Dodge uses its own pose")
	Input.action_release(&"move_right")
	await ticks(28)
	check(art.frame_coords.y == 0, "Stopping restores the idle pose")
	player.global_position = start
	player.reset_combat_state()
	await ticks(8)


func lake_quest() -> void:
	player.global_position = Vector2(0, 48)
	world.choose_konrad_duty(&"post")
	check(await move_to(Vector2(-62, 57)), "Can approach Gerda near the well")
	await tap(&"interact")
	check(world.story_flags.get("landing_started", false), "E opens Gerda's lake task")
	for place in [Vector2(-62, 19), Vector2(-165, 17), Vector2(-316, 21), Vector2(-440, 16),
			Vector2(-462, -25), Vector2(-487, -71), Vector2(-514, -109), Vector2(-524, -148), Vector2(-524, -166)]:
		check(await move_to(place), "Can follow the west trail onto the pier at %s" % place)
	await tap(&"interact")
	check(world.story_flags.get("landing_rope", false), "A player on the pier can collect the rope")
	for place in [Vector2(-524, -143), Vector2(-515, -107), Vector2(-487, -70), Vector2(-462, -25),
			Vector2(-440, 16), Vector2(-314, 20), Vector2(-164, 16), Vector2(-65, 15), Vector2(-66, 54)]:
		check(await move_to(place), "Can return from the lake along the trail at %s" % place)
	await tap(&"interact")
	check(world.story_flags.get("landing_done", false), "Returning the rope finishes the request")


func check(ok: bool, description: String) -> void:
	if not ok:
		failures += 1
		push_error(description)


func ticks(count: int) -> void:
	for i in range(count):
		await physics_frame


func tap(action: StringName) -> void:
	var event := InputEventAction.new()
	event.action = action
	event.pressed = true
	Input.parse_input_event(event)
	await ticks(3)
	event = InputEventAction.new()
	event.action = action
	event.pressed = false
	Input.parse_input_event(event)
	await ticks(2)


func mouse_button(button: MouseButton, held: bool) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = button
	event.button_mask = (MOUSE_BUTTON_MASK_LEFT if button == MOUSE_BUTTON_LEFT else MOUSE_BUTTON_MASK_RIGHT) if held else 0
	event.pressed = held
	Input.parse_input_event(event)


func move_to(target: Vector2, frames: int = 220) -> bool:
	for i in range(frames):
		var offset: Vector2 = target - player.global_position
		for action in [&"move_left", &"move_right", &"move_up", &"move_down"]:
			Input.action_release(action)
		if offset.length() < 9.0:
			return true
		if absf(offset.x) >= 5.0:
			Input.action_press(&"move_right" if offset.x > 0.0 else &"move_left")
		if absf(offset.y) >= 5.0:
			Input.action_press(&"move_down" if offset.y > 0.0 else &"move_up")
		await physics_frame
	for action in [&"move_left", &"move_right", &"move_up", &"move_down"]:
		Input.action_release(action)
	return false


func screenshot(file_name: String) -> void:
	if capture_dir.is_empty():
		return
	await RenderingServer.frame_post_draw
	var image: Image = root.get_texture().get_image()
	check(image != null and not image.is_empty() and image.save_png(capture_dir.path_join(file_name + ".png")) == OK, "Failed to save rendered capture " + file_name)


func inventory_checks() -> void:
	var inv: InventoryComponent = player.inventory
	var ids: Dictionary = {}
	var names: Dictionary = {}
	var rarity_counts: Dictionary = {}
	for item in inv.catalog:
		var name_key: String = item.display_name.to_lower()
		check(not item.id.is_empty() and not ids.has(item.id) and not name_key.is_empty() and not names.has(name_key), "Duplicated or missing catalog identity")
		check(item.rarity >= ItemData.Rarity.COMMON and item.rarity <= ItemData.Rarity.LEGENDARY, "Invalid rarity: " + String(item.id))
		ids[item.id] = true
		names[name_key] = true
		rarity_counts[item.rarity] = true
		match item.category:
			ItemData.Category.WEAPON:
				check(item.weapon_type != ItemData.WeaponType.NONE and (item.weapon_type == ItemData.WeaponType.BOW or (item.attack_data != null and item.attack_data.damage > 0)), "Unusable weapon " + String(item.id))
			ItemData.Category.ARMOR:
				check(item.equip_slot != ItemData.EquipSlot.NONE and (item.bonus_hp != 0 or item.bonus_stamina != 0 or item.bonus_damage != 0 or item.bonus_defense != 0 or item.bonus_crit_chance != 0 or item.bonus_dodge_stamina != 0), "Armor without slot or stats " + String(item.id))
			ItemData.Category.CONSUMABLE:
				check(item.heal_amount > 0 or item.restore_stamina > 0, "Inert consumable " + String(item.id))
	check(ids.size() == 73 and rarity_counts.size() == 5, "Unexpected catalog totals")
	var original: Dictionary = inv.to_dict()
	var original_hp: int = player.health.current_hp
	inv.add_item(&"warden_chest")
	check(inv.equip_item(&"warden_chest") and player.health.max_hp > original_hp and player.health.current_hp == original_hp, "Equipping HP gear must not heal")
	check(inv.unequip_item(ItemData.EquipSlot.CHEST) and player.health.max_hp == original_hp, "Unequip must remove HP bonus")
	inv.add_item(&"healing_tonic", 8000)
	check(inv.get_quantity(&"healing_tonic") == InventoryComponent.STACK_LIMIT and not inv.add_item(&"healing_tonic"), "Stack must saturate without overflow")
	check(not inv.use_consumable(&"healing_tonic", player.health), "Full HP should not consume healing")
	inv.add_item(&"longbow")
	inv.equip_weapon(&"longbow")
	await tap(&"weapon_mode")
	check(inv.equipped_weapon_id == &"iron_sword", "Q must restore melee weapon")
	await tap(&"weapon_mode")
	check(inv.equipped_weapon_id == &"longbow", "Q must restore specifically selected bow")
	var rng := RandomNumberGenerator.new()
	rng.seed = 13
	for i in range(100):
		var common_drop: ItemData = inv.roll_crypt_loot(rng)
		var elite_drop: ItemData = inv.roll_crypt_loot(rng, true)
		check(common_drop != null and not InventoryComponent.SHOP_STOCK.has(common_drop.id) and common_drop.category != ItemData.Category.QUEST, "Chest must exclude shop and quest items")
		check(elite_drop != null and elite_drop.rarity >= ItemData.Rarity.RARE and elite_drop.category != ItemData.Category.CONSUMABLE, "Captain must drop rare-or-better gear")
	var empty_inventory := InventoryComponent.new()
	check(empty_inventory.roll_crypt_loot(rng) == null, "Empty drop pool must be safe")
	empty_inventory.free()
	inv.from_dict({"items": {"unknown": 99, "healing_tonic": {}, "stamina_tonic": -1}, "equipped_weapon": "unknown"})
	check(inv.equipped_weapon_id.is_empty() and not player.ranged_mode and inv.quantities.is_empty(), "Corrupt item IDs and counts must not leave stale equipment")
	inv.from_dict(original)
	inv.add_item(&"warden_chest")
	inv.add_item(&"scout_dagger")
	inv.add_item(&"longbow")
	inv.equip_weapon(&"scout_dagger")
	await tap(&"inventory_menu")
	var menu: CanvasLayer = world.get_node(^"PauseMenu") as CanvasLayer
	check(menu.visible and paused, "I opens and pauses inventory")
	menu.call("_inspect_inventory_item", &"longbow")
	await screenshot("02-inventario")
	await tap(&"inventory_menu")


func village_and_combat() -> void:
	check(await move_to(Vector2(-46, 37)), "Gerda is reachable on foot")
	await tap(&"interact")
	check(world.hud.dialogue_label.text.begins_with("Gerda\n"), "Contextual E opens Gerda dialogue")
	await screenshot("03-praca")
	for pos in [Vector2(166, 22), Vector2(270, 21), Vector2(372, 29), Vector2(471, 83)]:
		check(await move_to(pos), "Forest path blocked at %s" % pos)
	await screenshot("04-acampamento")
	var bandit: BanditDummy = world.bandit_east
	await ticks(12)
	check(bandit.ai_state != BanditDummy.AIState.IDLE, "Camp enemy detects the player on the open path")
	Input.action_press(&"move_left")
	Input.action_press(&"move_up")
	await ticks(1)
	await tap(&"dodge")
	Input.action_release(&"move_left")
	Input.action_release(&"move_up")
	check(player.state == Player.State.DODGE, "Space triggers dodge during rendered combat")
	await ticks(24)
	check(await move_to(Vector2(362, 18)), "The camp trail permits a retreat on foot")
	for i in range(80):
		if player.state == Player.State.MOVE:
			break
		await physics_frame
	await tap(&"weapon_mode")
	check(player.ranged_mode, "Q changes to bow after retreat")
	mouse_button(MOUSE_BUTTON_LEFT, true)
	await ticks(3)
	mouse_button(MOUSE_BUTTON_LEFT, false)
	check(player.get("_bow_cooldown") > 0.0, "Left mouse fires with the bow")
	var art: ActorArt = player.get_node(^"ActorArt") as ActorArt
	check(art.frame_coords.y == 15, "The bow has a release pose")
	await screenshot("32-arco-em-jogo")
	await tap(&"ability_pulse")
	check(player.get("_pulse_cooldown") > 0.0, "R activates pulse")
	player.health.take_damage(player.health.max_hp)
	await ticks(65)
	check(player.state == Player.State.MOVE and player.global_position.distance_to(player.rescue_position) < 12.0, "Lethal damage returns player to village rescue")


func combat_contacts() -> void:
	var enemy: BanditDummy = preload("res://scenes/enemies/bandit_dummy.tscn").instantiate() as BanditDummy
	enemy.position = Vector2(117, 185)
	enemy.detection_radius = 0.0
	world.add_child(enemy)
	player.global_position = Vector2(86, 185)
	player.reset_combat_state()
	player.inventory.equip_weapon(&"iron_sword")
	world.hud.dismiss_dialogue()
	await ticks(6)
	player.set("_using_mouse_aim", false)
	player.aim_direction = Vector2.RIGHT
	var enemy_hp: int = enemy.health.current_hp
	Input.action_press(&"attack")
	await ticks(3)
	Input.action_release(&"attack")
	var art: ActorArt = player.get_node(^"ActorArt") as ActorArt
	var blade: Sprite2D = art.get_node(^"Weapon") as Sprite2D
	check(art.frame_coords.y == 11 and blade.visible and not player.hitbox.is_active, "Sword windup poses the hand before the damage window")
	player.inventory.add_item(&"warden_chest")
	check(player.inventory.equip_item(&"warden_chest") and player.state == Player.State.ATTACK,
		"Changing armor can update stats without interrupting a swing")
	player.aim_direction = Vector2.LEFT
	for i in range(20):
		if player.slash_visual.visible:
			break
		await physics_frame
	check(player.slash_visual.visible and player.hitbox.is_active, "The sword arc must be visible during the real hit window")
	check(art.frame_coords == Vector2i(1, 12) and is_zero_approx(player.hitbox_pivot.rotation), "Swing animation and collision keep the original direction after aiming elsewhere")
	await ticks(2)
	await screenshot("30-golpe-em-jogo")
	await ticks(24)
	check(enemy.health.current_hp < enemy_hp, "Left mouse sword attack must reach enemy through physical hitbox")
	player.inventory.unequip_item(ItemData.EquipSlot.CHEST)
	await ticks(20)
	player.global_position = Vector2(86, 185)
	enemy.global_position = Vector2(111, 185)
	enemy.velocity = Vector2.ZERO
	player.aim_direction = Vector2.RIGHT
	enemy.call("_start_windup", Vector2.LEFT)
	enemy.set("_state_timer", 0.10)
	var hp_before: int = player.health.current_hp
	mouse_button(MOUSE_BUTTON_RIGHT, true)
	await ticks(10)
	var shield: Sprite2D = art.get_node(^"Shield") as Sprite2D
	check(shield.visible and art.frame_coords.y == 10, "Blocking raises the shield on a guard pose")
	await screenshot("31-escudo-em-jogo")
	check(player.riposte_timer > 0.0 and player.health.current_hp == hp_before, "Late block must parry a physical enemy hit")
	mouse_button(MOUSE_BUTTON_RIGHT, false)
	await ticks(4)
	player.global_position = Vector2(86, 185)
	enemy.global_position = Vector2(111, 185)
	mouse_button(MOUSE_BUTTON_RIGHT, true)
	await ticks(18)
	var stamina_before: float = player.stamina.current_stamina
	enemy.global_position = player.global_position + Vector2(24, 0)
	enemy.set("_knockback_velocity", Vector2.ZERO)
	enemy.call("_start_windup", Vector2.LEFT)
	enemy.set("_state_timer", 0.06)
	await ticks(10)
	check(player.health.current_hp == hp_before and player.stamina.current_stamina < stamina_before, "Early block must spend stamina on contact")
	mouse_button(MOUSE_BUTTON_RIGHT, false)
	enemy.queue_free()
	await ticks(4)


func knockback_checks(crypt: CryptDungeon) -> void:
	var captain: BanditDummy = get_first_node_in_group(&"miniboss") as BanditDummy
	var boss: UnnamedGuardian = get_first_node_in_group(&"boss") as UnnamedGuardian
	var hit := Hitbox.new()
	crypt.add_child(hit)
	var entrance: CryptLayout.RoomNode = crypt.layout.rooms[0]
	var blocked_direction: Vector2 = Vector2.ZERO
	for side: Vector2i in [Vector2i.UP, Vector2i.LEFT, Vector2i.DOWN, Vector2i.RIGHT]:
		var neighbor_id: int = int(crypt.layout.occupied.get(entrance.grid_pos + side, -1))
		if not entrance.neighbors.has(neighbor_id):
			blocked_direction = Vector2(side)
			break
	var boundary: Vector2 = crypt.entrance_position + blocked_direction * CryptDungeon.ROOM_SIZE * 0.5
	for attack: AttackData in [world.bandit_east.primary_attack, captain.primary_attack, boss.primary_attack]:
		var origin: Vector2 = crypt.entrance_position
		player.reset_combat_state()
		player.health.heal(999)
		player.global_position = origin
		hit.global_position = origin - blocked_direction * 20.0
		hit.configure_from_attack(attack)
		player._on_hurtbox_hit_received(hit)
		await ticks(32)
		var distance: float = player.global_position.distance_to(origin)
		if attack == world.bandit_east.primary_attack:
			check(distance < 1.0, "A regular bandit hit must not throw the player")
		else:
			check(distance >= 24.0 and distance <= 35.0, "Heavy impact must be visible and bounded, got %.1f px" % distance)
			player.reset_combat_state()
			player.health.heal(999)
			player.global_position = boundary - blocked_direction * 32.0
			hit.global_position = player.global_position - blocked_direction * 20.0
			player._on_hurtbox_hit_received(hit)
			await ticks(22)
			var clearance: float = (boundary - player.global_position).dot(blocked_direction)
			check(clearance > 8.0 and clearance < 19.0 and player.get("_knockback_velocity").is_zero_approx(), "Heavy impact must stop at the wall with no residual force")
	var ordinary: BanditDummy = preload("res://scenes/enemies/bandit_dummy.tscn").instantiate() as BanditDummy
	ordinary.position = crypt.entrance_position
	ordinary.detection_radius = 0.0
	crypt.add_child(ordinary)
	player.global_position = crypt.entrance_position - blocked_direction * 54.0
	var ordinary_origin: Vector2 = ordinary.global_position
	hit.global_position = ordinary_origin - blocked_direction * 18.0
	hit.damage = 1
	hit.knockback_force = 230.0
	hit.stagger_duration = 0.4
	ordinary._on_hurtbox_hit_received(hit)
	await ticks(20)
	check(ordinary.health.current_hp < ordinary.health.max_hp and ordinary.global_position.distance_to(ordinary_origin) < 5.0,
		"A greatsword staggers common enemies without sending them across the room")
	ordinary.queue_free()
	hit.queue_free()
	player.reset_combat_state()
	player.health.heal(999)
	player.global_position = crypt.entrance_position


func dungeon_checks(saves: Node) -> void:
	for value in range(-32, 96):
		var layout: CryptLayout = CryptLayout.generate(value)
		check(layout != null and layout.validate(), "Generation failed: %d" % value)
		if layout != null:
			var links: int = 0
			for room in layout.rooms:
				for neighbor in room.neighbors:
					var offset: Vector2i = room.grid_pos - layout.rooms[neighbor].grid_pos
					check(absi(offset.x) + absi(offset.y) == 1 and layout.rooms[neighbor].neighbors.has(room.id), "Invalid doorway graph")
					links += 1
			check(links == (layout.rooms.size() - 1) * 2, "A shortcut can bypass a gate")
	player.global_position = Vector2(0, 48)
	for location in [Vector2(-20, -75), Vector2(81, -24), Vector2(104, 46)]:
		check(await move_to(location), "Cannot reach village report: %s" % location)
		await tap(&"interact")
	check(world.story_flags.get("road_quest_complete", false), "E should read all three village reports")
	for location in [Vector2(166, 24), Vector2(240, 28), Vector2(250, 88), Vector2(282, 131),
			Vector2(294, 178), Vector2(297, 235), Vector2(296, 283)]:
		check(await move_to(location), "Farm driveway or central aisle is blocked: %s" % location)
	await screenshot("18-fazenda")
	for location in [Vector2(297, 185), Vector2(286, 130), Vector2(250, 83), Vector2(244, 23),
			Vector2(348, 20), Vector2(365, -50), Vector2(401, -113), Vector2(447, -164),
			Vector2(499, -185), Vector2(524, -205), Vector2(524, -217)]:
		check(await move_to(location), "Ruin trail cannot be followed on foot: %s" % location)
	await screenshot("19-ruina-do-marco")
	await tap(&"interact")
	check(world.in_dungeon, "E at the opening of the ruined arch must enter the crypt")
	if not world.in_dungeon:
		world.enter_crypt(1047)
	for seed_value in [1047, 1048, 1049, 1050]:
		if seed_value != 1047:
			check(world.enter_crypt(seed_value), "Cannot enter crypt")
		await ticks(3)
		check(not world.bandit_east.is_physics_processing() or world.bandit_east.process_mode == Node.PROCESS_MODE_DISABLED, "Camp AI remains active inside crypt")
		check(not world.konrad_guard.is_visible_in_tree() and not world.konrad_guard.can_process(), "Village guard leaked into the crypt view")
		var crypt: CryptDungeon = world.get_node(^"CryptDungeon") as CryptDungeon
		check(crypt.get_interaction_hint(crypt._exit_pos).is_empty(), "Boss portal available before kill")
		if seed_value == 1047:
			await screenshot("05-cripta")
			await knockback_checks(crypt)
		for i in range(1, crypt.layout.main_path.size()):
			var previous: CryptLayout.RoomNode = crypt.layout.rooms[crypt.layout.main_path[i - 1]]
			var current: CryptLayout.RoomNode = crypt.layout.rooms[crypt.layout.main_path[i]]
			var direction := Vector2(current.grid_pos - previous.grid_pos)
			var boundary: Vector2 = (Vector2(previous.grid_pos) + direction * 0.5) * CryptDungeon.ROOM_SIZE
			player.global_position = boundary - direction * 22.0
			player.velocity = Vector2.ZERO
			var room_enemies: Array = crypt._room_enemies.get(previous.id, []).duplicate()
			if seed_value == 1047 and i == 2:
				await ticks(2)
				check(player.hitbox.wall_between(boundary - direction * 22.0, boundary + direction * 22.0), "Closed gate also blocks hitbox line of sight")
			if not room_enemies.is_empty():
				check(player.move_and_collide(direction * 44.0, true) != null, "Locked door must physically block seed %d room %d" % [seed_value, i])
				for enemy in room_enemies:
					(enemy.get_node(^"HealthComponent") as HealthComponent).take_damage(9999)
				await ticks(3)
			check(player.move_and_collide(direction * 44.0) == null, "Cleared door must physically open seed %d room %d" % [seed_value, i])
			if current.type == CryptLayout.RoomType.REST:
				player.health.take_damage(20)
				player.global_position = Vector2(current.grid_pos) * CryptDungeon.ROOM_SIZE
				await tap(&"interact")
				check(player.health.current_hp == player.health.max_hp, "E at brazier restores HP")
			elif current.type == CryptLayout.RoomType.TREASURE:
				player.global_position = Vector2(current.grid_pos) * CryptDungeon.ROOM_SIZE
				await tap(&"interact")
				check(crypt.get_interaction_hint(player.global_position).is_empty(), "E opens chest once")
		var boss: UnnamedGuardian = get_first_node_in_group(&"boss") as UnnamedGuardian
		boss.health.take_damage(9999)
		check(crypt._exit_active, "Boss defeat must activate portal")
		if seed_value == 1047:
			var save_path: String = "user://regression-%d.json" % Time.get_ticks_usec()
			check(bool(saves.call("save_game", player, world.konrad, save_path)), "Crypt save writes")
			check(bool(saves.call("load_game", player, world.konrad, save_path)), "Crypt save loads")
			DirAccess.remove_absolute(ProjectSettings.globalize_path(save_path))
			var corrupt_path: String = save_path + ".corrupt"
			var bad: FileAccess = FileAccess.open(corrupt_path, FileAccess.WRITE)
			bad.store_string(JSON.stringify({"schema_version": 1, "player": {"x": {}}}))
			bad.close()
			check(not bool(saves.call("load_game", player, world.konrad, corrupt_path)), "Reject malformed save rather than applying partial state")
			DirAccess.remove_absolute(ProjectSettings.globalize_path(corrupt_path))
			crypt = world.get_node(^"CryptDungeon") as CryptDungeon
			check(player.global_position == crypt.entrance_position and crypt.active_seed == seed_value, "Load starts at matching entrance")
			check(crypt._reward_claimed("captain") and crypt._reward_claimed("guardian"), "Load must persist rewards already obtained")
			boss = get_first_node_in_group(&"boss") as UnnamedGuardian
			var coins: int = player.inventory.coins
			boss.health.take_damage(9999)
			check(player.inventory.coins == coins and boss.xp_reward == 0, "Reload cannot duplicate boss rewards")
		player.global_position = crypt._exit_pos
		await tap(&"interact")
		check(not world.in_dungeon and world.bandit_east.process_mode == Node.PROCESS_MODE_INHERIT, "E at seal returns to active overworld")
