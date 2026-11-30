extends SceneTree

var _failures: int = 0


func _initialize() -> void:
	await _run_all()
	if _failures > 0:
		push_error("COMBAT SMOKE TEST FAILED: %d failure(s)" % _failures)
		quit(1)
	else:
		print("COMBAT SMOKE TEST PASSED: all checks ok.")
		quit(0)


func _assert(cond: bool, msg: String) -> void:
	if not cond:
		_failures += 1
		push_error("ASSERT FAILED: " + msg)


func _run_all() -> void:
	_test_health_component()
	_test_stamina_component()
	_test_hitbox_single_hit_and_teams()
	var clock_script: GDScript = load("res://scripts/autoload/game_clock.gd") as GDScript
	var game_clock: Node = clock_script.new()
	game_clock.name = "GameClock"
	root.add_child(game_clock)
	var save_script: GDScript = load("res://scripts/autoload/save_manager.gd") as GDScript
	var save_manager: Node = save_script.new()
	save_manager.name = "SaveManager"
	root.add_child(save_manager)
	await _test_player_parry_block_and_death()
	game_clock.queue_free()
	save_manager.queue_free()
	await process_frame


func _test_health_component() -> void:
	var hc := HealthComponent.new()
	hc.max_hp = 50
	hc._ready()
	_assert(hc.current_hp == 50, "HealthComponent starts at max_hp")
	var dealt: int = hc.take_damage(20)
	_assert(dealt == 20 and hc.current_hp == 30, "take_damage reduces HP")
	var healed: int = hc.heal(10)
	_assert(healed == 10 and hc.current_hp == 40, "heal restores HP")
	var lethal: int = hc.take_damage(100)
	_assert(lethal == 40 and hc.current_hp == 0 and hc.is_dead(), "lethal damage clamps to 0 and marks dead")
	_assert(hc.take_damage(10) == 0, "dead entity takes 0 damage")
	_assert(hc.heal(10) == 0, "dead entity cannot heal")
	hc.free()


func _test_stamina_component() -> void:
	var sc := StaminaComponent.new()
	sc.max_stamina = 40.0
	sc._ready()
	_assert(sc.consume(15.0) and is_equal_approx(sc.current_stamina, 25.0), "consume deducts stamina")
	_assert(not sc.consume(30.0) and is_equal_approx(sc.current_stamina, 25.0), "consume fails if insufficient")
	_assert(sc.absorb_block_hit(20.0) and is_equal_approx(sc.current_stamina, 5.0), "block holds when stamina >= cost")
	_assert(not sc.absorb_block_hit(20.0) and is_equal_approx(sc.current_stamina, 0.0), "guard break when stamina < cost")
	sc.free()


func _test_hitbox_single_hit_and_teams() -> void:
	var hb := Hitbox.new()
	hb.team = &"player"
	hb.set_active(true)
	var target_id: int = 12345
	_assert(hb.try_register_target(target_id), "first hit registers")
	_assert(not hb.try_register_target(target_id), "duplicate hit in same active window rejected")
	hb.set_active(true)
	_assert(hb.try_register_target(target_id), "new active window resets hit list")
	hb.set_active(false)
	_assert(not hb.try_register_target(target_id), "inactive hitbox rejects hits")
	hb.free()


func _test_player_parry_block_and_death() -> void:
	var main_packed: PackedScene = load("res://scenes/main.tscn") as PackedScene
	_assert(main_packed != null, "main.tscn loads")
	if main_packed == null:
		return

	var main_inst: Node = main_packed.instantiate()
	root.add_child(main_inst)
	current_scene = main_inst
	await process_frame

	var player: Player = main_inst.get_node_or_null(^"Entities/Player") as Player
	var bandit: BanditDummy = main_inst.get_node_or_null(^"Entities/BanditEast") as BanditDummy
	var bandit_nw: BanditDummy = main_inst.get_node_or_null(^"Entities/BanditNorthWest") as BanditDummy
	_assert(player != null and bandit != null, "Player and BanditEast exist in main.tscn")
	if player == null or bandit == null:
		main_inst.queue_free()
		return
	var menu: Node = main_inst.get_node(^"PauseMenu")
	var inventory_key := InputEventKey.new()
	inventory_key.keycode = KEY_I
	inventory_key.physical_keycode = KEY_I
	inventory_key.unicode = 105
	inventory_key.pressed = true
	Input.parse_input_event(inventory_key)
	await process_frame
	_assert(menu.visible and int(menu.get("_page")) == 4, "I opens the inventory page")
	inventory_key.pressed = false
	Input.parse_input_event(inventory_key)
	menu.call("_close_menu")
	var escape_key := InputEventKey.new()
	escape_key.keycode = KEY_ESCAPE
	escape_key.physical_keycode = KEY_ESCAPE
	escape_key.pressed = true
	Input.parse_input_event(escape_key)
	await process_frame
	_assert(menu.visible and int(menu.get("_page")) == 0, "Escape opens the pause menu")
	escape_key.pressed = false
	Input.parse_input_event(escape_key)
	menu.call("_close_menu")

	var start_pos: Vector2 = player.global_position
	player.global_position = Vector2(240, 35)
	start_pos = player.global_position
	Input.action_press("move_right")
	player._physics_process(0.1)
	Input.action_release("move_right")
	_assert(player.global_position.x > start_pos.x, "WASD movement changes player position")
	player.move_direction = Vector2.RIGHT
	player.stamina.current_stamina = 100.0
	Input.action_press("run")
	player._process_move_state(1.0)
	Input.action_release("run")
	_assert(player.velocity.x > player.walk_speed and player.stamina.current_stamina < 100.0, "Shift run increases speed and consumes stamina")
	player.stamina.current_stamina = 100.0
	_assert(player._try_enter_dodge() and player.hurtbox.invulnerable, "Space dodge spends stamina and grants i-frames")
	player._process_dodge_state(player.dodge_duration)
	_assert(player.state == Player.State.MOVE and not player.hurtbox.invulnerable, "Dodge recovery returns to movement")
	player._enter_block()
	player._exit_block()
	player.stamina.current_stamina = 100.0
	_assert(player._toggle_weapon_mode(), "Q switches from melee to bow mode when a bow is owned")
	_assert(player.ranged_mode, "Q activates ranged combat mode")
	_assert(player.inventory.equipped_weapon_id == &"shortbow", "Q equips the bow instead of firing on every press")
	_assert(player._cast_bow(), "Attack input fires an arrow in ranged mode")
	_assert(is_equal_approx(player.stamina.current_stamina, 86.0) and player._bow_cooldown > 0.0, "Bow attack spends stamina and starts cooldown")
	_assert(player._toggle_weapon_mode() and not player.ranged_mode, "Q switches back to melee mode")
	_assert(player.inventory.equipped_weapon_id == &"iron_sword", "Q restores the previous melee weapon")
	player._cast_arcane_pulse()
	var after_pulse: float = player.stamina.current_stamina
	_assert(is_equal_approx(after_pulse, 58.0) and player._pulse_cooldown > 0.0, "R pulse spends stamina and starts cooldown")
	player._cast_arcane_pulse()
	_assert(is_equal_approx(player.stamina.current_stamina, after_pulse), "R pulse cannot bypass its cooldown")

	# 1) Test Parry
	player._enter_block()
	player._block_elapsed = 0.05
	var hp_before: int = player.health.current_hp
	var stam_before: float = player.stamina.current_stamina
	bandit.hitbox.configure_from_attack(bandit.primary_attack)
	bandit.hitbox.set_active(true)
	player._on_hurtbox_hit_received(bandit.hitbox)
	_assert(player.health.current_hp == hp_before, "Parry prevents HP damage")
	_assert(is_equal_approx(player.stamina.current_stamina, stam_before), "Parry costs 0 stamina")
	_assert(player.riposte_timer > 0.0, "Parry opens riposte window")
	_assert(bandit.ai_state == BanditDummy.AIState.STAGGER, "Parry staggers attacker")

	# 2) Test Block (after parry window)
	player._block_elapsed = player.parry_window + 0.1
	player._on_hurtbox_hit_received(bandit.hitbox)
	_assert(player.health.current_hp == hp_before, "Block prevents HP damage while stamina holds")
	_assert(player.stamina.current_stamina < stam_before, "Block consumes stamina")

	# 3) Test Guard Break
	player.stamina.current_stamina = 5.0
	player._on_hurtbox_hit_received(bandit.hitbox)
	_assert(player.state == Player.State.STAGGER, "Guard break puts player in STAGGER")
	_assert(player.health.current_hp < hp_before, "Guard break deals reduced chip damage")

	# 4) Test Enemy Death
	bandit.health.take_damage(999)
	_assert(bandit.ai_state == BanditDummy.AIState.DEAD, "Bandit enters DEAD state at 0 HP")
	_assert(not bandit.hitbox.is_active, "Dead bandit hitbox is inactive")

	# 5) Test GameClock phases
	var clock_script: GDScript = load("res://scripts/autoload/game_clock.gd") as GDScript
	var clock: Node = clock_script.new()
	clock.set("start_hour", 8.0)
	clock._ready()
	_assert(clock.get("current_phase") == 1, "08:00 is DAY")
	clock.call("set_hour", 18.0)
	_assert(clock.get("current_phase") == 2, "18:00 is DUSK")
	clock.call("set_hour", 22.0)
	_assert(clock.get("current_phase") == 3, "22:00 is NIGHT")
	clock.call("set_hour", 6.0)
	_assert(clock.get("current_phase") == 0, "06:00 is DAWN")
	clock.free()

	# 6) Test Companion Konrad (INCAPACITATED -> revive & reposition)
	var konrad: KonradCompanion = main_inst.get_node_or_null(^"Entities/Konrad") as KonradCompanion
	_assert(konrad != null, "Konrad exists in main.tscn")
	if konrad != null:
		(main_inst as MainWorld).set_konrad_recruited(true)
		await physics_frame
		konrad.health.take_damage(999)
		_assert(konrad.companion_state == KonradCompanion.CompanionState.INCAPACITATED, "Konrad enters INCAPACITATED at 0 HP")
		_assert(konrad.hurtbox.invulnerable, "Incapacitated Konrad is invulnerable")
		konrad.revive()
		_assert(konrad.companion_state == KonradCompanion.CompanionState.FOLLOW and konrad.health.current_hp > 0, "Revived Konrad returns to FOLLOW with HP")
		konrad.global_position = player.global_position + Vector2(400, 0)
		konrad._physics_process(0.016)
		_assert(konrad.global_position.distance_to(player.global_position) < konrad.teleport_distance, "Far Konrad repositions safely near player")

	# 7) Test Inventory & Weapon Switching (Passo 8)
	_assert(player.inventory != null, "Player has InventoryComponent")
	if player.inventory != null:
		var weapon_types: Dictionary = {}
		for catalog_item in player.inventory.catalog:
			if catalog_item != null and catalog_item.category == ItemData.Category.WEAPON:
				weapon_types[catalog_item.weapon_type] = int(weapon_types.get(catalog_item.weapon_type, 0)) + 1
		var all_weapon_types: bool = weapon_types.size() == 4
		for weapon_type in [ItemData.WeaponType.SWORD, ItemData.WeaponType.GREATSWORD, ItemData.WeaponType.DAGGER, ItemData.WeaponType.BOW]:
			all_weapon_types = all_weapon_types and int(weapon_types.get(weapon_type, 0)) >= 5
		_assert(all_weapon_types, "Each of the four weapon types has at least five variants")
		var armor_slots: Dictionary = {}
		for catalog_item in player.inventory.catalog:
			if catalog_item != null and catalog_item.category == ItemData.Category.ARMOR:
				armor_slots[catalog_item.equip_slot] = int(armor_slots.get(catalog_item.equip_slot, 0)) + 1
		var all_armor_slots: bool = armor_slots.size() == 7
		for slot in range(ItemData.EquipSlot.HEAD, ItemData.EquipSlot.RING + 1):
			all_armor_slots = all_armor_slots and int(armor_slots.get(slot, 0)) >= 5
		_assert(all_armor_slots, "Every armor and jewelry slot has at least five variants")
		var consumable_count: int = 0
		for catalog_item in player.inventory.catalog:
			if catalog_item != null and catalog_item.category == ItemData.Category.CONSUMABLE:
				consumable_count += 1
		_assert(consumable_count >= 5, "Catalog has at least five distinct consumables")
		var legendary_count: int = 0
		for catalog_item in player.inventory.catalog:
			if catalog_item != null and catalog_item.rarity == ItemData.Rarity.LEGENDARY:
				legendary_count += 1
		_assert(legendary_count > 0, "Catalog contains a legendary reward tier")
		var loot_rng := RandomNumberGenerator.new()
		loot_rng.seed = 8842
		var rolled_item: ItemData = player.inventory.roll_crypt_loot(loot_rng)
		_assert(rolled_item != null and rolled_item.category != ItemData.Category.QUEST, "Crypt loot rolls a usable catalog item, never quest-only material")
		var chest_armor: ItemData = player.inventory.find_item(&"warden_chest")
		player.inventory.add_item(chest_armor.id)
		var base_hp_before_armor: int = player.health.max_hp
		_assert(player.inventory.equip_item(chest_armor.id), "Chest armor equips into its named slot")
		player.apply_progression_stats()
		_assert(player.health.max_hp == base_hp_before_armor + chest_armor.bonus_hp, "Armor bonuses affect derived player HP")
		_assert(not player.inventory.sell_item(chest_armor.id, 1), "Equipped armor cannot be sold")
		if player.inventory.get_quantity(&"steel_greatsword") == 0:
			player.inventory.add_item(&"steel_greatsword", 1)
		_assert(player.inventory.add_item(&"steel_greatsword", 1) == (not player.inventory.find_item(&"steel_greatsword").unique_item), "Unique item steel_greatsword cannot duplicate")
		_assert(player.inventory.get_quantity(&"steel_greatsword") == 1, "Unique item quantity stays 1")
		if player.inventory.get_quantity(&"scout_dagger") == 0:
			player.inventory.add_item(&"scout_dagger", 1)
		_assert(player.inventory.equip_weapon(&"scout_dagger"), "Can equip scout_dagger")
		_assert(player.primary_attack.attack_name == &"dagger_thrust", "Equipping dagger changes player primary_attack")
		player.health.take_damage(50)
		var hp_mid: int = player.health.current_hp
		var tonics_before: int = player.inventory.get_quantity(&"healing_tonic")
		_assert(player.inventory.use_consumable(&"healing_tonic", player.health), "Healing tonic heals damaged player")
		_assert(player.health.current_hp > hp_mid and player.inventory.get_quantity(&"healing_tonic") == tonics_before - 1, "Tonic restores HP and decrements quantity")
		player.stamina.current_stamina = 10.0
		player.inventory.add_item(&"stamina_tonic")
		var stamina_before_tonic: float = player.stamina.current_stamina
		_assert(player.inventory.use_consumable(&"stamina_tonic", player.health, player.stamina), "Stamina tonic can be used while HP is full")
		_assert(player.stamina.current_stamina > stamina_before_tonic, "Stamina tonic restores stamina")
		var coins_before: int = player.inventory.coins
		_assert(player.inventory.buy_item(&"healing_tonic", 12), "Shop purchase deducts currency and grants item")
		_assert(player.inventory.coins == coins_before - 12, "Shop purchase updates wallet")
		_assert(not player.inventory.sell_item(&"scout_dagger", 22), "Equipped weapon cannot be sold")
		_assert(player.inventory.sell_item(&"healing_tonic", 6), "Consumable surplus can be sold")
		_assert(not player.inventory.sell_item(&"medicinal_leaf", 10), "Quest items cannot be sold")
		bandit_nw = main_inst.get_node(^"Entities/BanditNorthWest") as BanditDummy
		var iron_before_nw: int = player.inventory.get_quantity(&"recovered_iron")
		bandit_nw.health.take_damage(999)
		_assert(player.inventory.get_quantity(&"recovered_iron") == iron_before_nw + 1, "Each defeated bandit drops one recovered iron")

	# 8) Test Progression & Level-Down + DeathResolver (Passo 9)
	_assert(player.progression != null, "Player has ProgressionComponent")
	if player.progression != null:
		# Isolate the progression check from XP earned by earlier combat and story tests.
		player.progression.level = 1
		player.progression.xp = 35
		player.progression.xp_to_next = 100
		player.progression.points_earned = 0
		player.progression.points_available = 0
		player.progression.points_invested = 0
		player.progression.vit = 0
		player.progression.str_stat = 0
		player.progression.vig = 0
		player.progression.gain_xp(85)
		_assert(player.progression.level == 2 and player.progression.points_available == 2, "Reaching 120 total XP levels up to 2 with 2 points")
		_assert(player.progression.invest_point(&"vit"), "Can invest point in VIT")
		_assert(player.progression.points_invested == 1 and player.progression.points_available == 1, "Invested and available points tracked separately")
		player.progression.lose_xp(50)
		_assert(player.progression.level == 1 and player.progression.points_earned == 0 and player.progression.points_invested == 0, "Level-down revokes earned and invested points cleanly")

	var world: MainWorld = main_inst as MainWorld
	_assert(get_nodes_in_group(&"npc").size() >= 6, "Grünwald has a small working population beyond the quest giver")
	_assert((main_inst.get_node(^"Entities/BanditEast") as Node2D).visible and (main_inst.get_node(^"Entities/BanditNorthWest") as Node2D).visible, "Bandits are visible only in their forest camp at the edge of town")
	_assert(main_inst.get_node_or_null(^"TestArena/FarmhousePlaceholder") != null and main_inst.get_node_or_null(^"TestArena/WatchHousePlaceholder") != null and main_inst.get_node_or_null(^"TestArena/NorthHousePlaceholder") != null, "Expanded overworld has multiple collision-backed homes")
	var tree_count: int = 0
	for world_child in (main_inst.get_node(^"TestArena") as Node).get_children():
		if String(world_child.name).contains("Tree"):
			tree_count += 1
	_assert(tree_count >= 10, "Expanded overworld includes a forest edge and tree collisions")
	var entrance: StoryPoint = main_inst.get_node(^"TestArena/CryptEntrance") as StoryPoint
	world._on_story_point_triggered(&"crypt_entrance", "", "", entrance)
	_assert(not world.in_dungeon, "Crypt entrance stays locked before hearing all three village accounts")
	var voice_ids: Array[StringName] = [&"vozes_mural", &"vozes_banca", &"vozes_guilda"]
	var voice_paths: Array[NodePath] = [^"TestArena/MuralAvisos", ^"TestArena/BancaPraca", ^"TestArena/PlacaGuilda"]
	for i in range(voice_ids.size()):
		var point: StoryPoint = main_inst.get_node(voice_paths[i]) as StoryPoint
		var point_id: StringName = voice_ids[i]
		world._on_story_point_triggered(point_id, point.speaker, point.text, point)
	_assert(bool(world.story_flags.get("road_quest_complete", false)), "Three accounts complete the Grünwald road quest")
	player.inventory.remove_item(&"medicinal_leaf", player.inventory.get_quantity(&"medicinal_leaf"))
	var leaves_before: int = player.inventory.coins
	world._on_villager_dialogue("Elsbeth", "")
	var herb_ids: Array[StringName] = [&"herb_north", &"herb_east", &"herb_south"]
	var herb_paths: Array[NodePath] = [^"TestArena/HerbNorth", ^"TestArena/HerbEast", ^"TestArena/HerbSouth"]
	for i in range(herb_ids.size()):
		var herb: StoryPoint = main_inst.get_node(herb_paths[i]) as StoryPoint
		var herb_id: StringName = herb_ids[i]
		world._collect_quest_herb(herb_id, herb)
	_assert(player.inventory.get_quantity(&"medicinal_leaf") == 3, "Herb quest collects three quest-only items")
	world._on_villager_dialogue("Elsbeth", "")
	_assert(bool(world.story_flags.get("leaves_quest_complete", false)) and player.inventory.get_quantity(&"medicinal_leaf") == 0, "Elsbeth turns in herbs once and records trust")
	_assert(player.inventory.coins == leaves_before + 25, "Herb delivery grants its coin reward")
	menu.call("open_shop")
	_assert(int(menu.get("_page")) == 6, "E at Otto's stall opens the integrated shop page")
	var iron_before_turnin: int = player.inventory.get_quantity(&"recovered_iron")
	menu.call("_turn_in_iron")
	_assert(bool(world.story_flags.get("ferro_quest_complete", false)) and player.inventory.get_quantity(&"recovered_iron") == iron_before_turnin - 2, "Shop turns in recovered iron and completes the smith's order")
	menu.call("_close_menu")

	DeathResolver.resolve_overworld_death(player, Vector2(-10, 30))
	_assert(player.health.current_hp == player.health.max_hp and player.state == Player.State.MOVE, "DeathResolver restores player to MOVE at full HP")
	_assert(player.global_position.is_equal_approx(Vector2(-10, 30)), "DeathResolver moves player to rescue position")

	# 9) Test Save/Load JSON (Passo 10)
	var sm: Node = root.get_node(^"SaveManager")
	var prior_save_path: String = String(sm.get("save_path"))
	var test_save_path: String = "user://test-save-v1.json"
	if FileAccess.file_exists(test_save_path):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(test_save_path))
	sm.set("save_path", test_save_path)
	menu.call("_open_menu")
	player.velocity = Vector2.ZERO
	player.global_position = Vector2(77, -33)
	player.inventory.equip_weapon(&"steel_greatsword")
	player.last_melee_weapon_id = &"steel_greatsword"
	var neck_item: ItemData = player.inventory.find_item(&"crypt_amulet")
	player.inventory.add_item(neck_item.id)
	player.inventory.equip_item(neck_item.id)
	player.inventory.coins = 91
	world.story_flags["saved_flag_probe"] = true
	menu.call("_show_page", 5)
	await process_frame
	var save_page: VBoxContainer = menu.get("_content") as VBoxContainer
	_assert(save_page.get_child_count() == 4, "Save/load menu has one clean set of actions")
	menu.call("_save_from_menu")
	await process_frame
	_assert(bool(sm.call("has_save")), "Save button writes to the configured local slot")
	var saved_button_count: int = save_page.get_child_count()
	menu.call("_save_from_menu")
	await process_frame
	_assert(save_page.get_child_count() == saved_button_count, "Saving refreshes the menu without duplicating buttons")
	player.global_position = Vector2.ZERO
	player.velocity = Vector2.ZERO
	player.inventory.coins = 0
	world.story_flags.erase("saved_flag_probe")
	player.inventory.equip_weapon(&"iron_sword")
	menu.call("_load_from_menu")
	await process_frame
	_assert(player.global_position.is_equal_approx(Vector2(77, -33)), "Load button restores saved world position")
	_assert(player.inventory.coins == 91 and bool(world.story_flags.get("saved_flag_probe", false)), "Load button restores wallet and story progress")
	_assert(player.global_position.is_equal_approx(Vector2(77, -33)), "Loaded position matches saved position")
	_assert(player.inventory.equipped_weapon_id == &"steel_greatsword", "Loaded equipped weapon matches saved weapon")
	_assert(player.inventory.get_equipped_item(ItemData.EquipSlot.NECKLACE).id == &"crypt_amulet", "Load restores equipped necklace slot")
	_assert(player.inventory.get_equipped_item(ItemData.EquipSlot.CHEST).id == &"warden_chest", "Load restores equipped armor slot")
	_assert(player.last_melee_weapon_id == &"steel_greatsword", "Load restores the melee weapon paired with the bow toggle")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(test_save_path))
	sm.set("save_path", prior_save_path)
	menu.call("_close_menu")

	# 10) Test CryptLayout & CryptDungeon + UnnamedGuardian (Passo 11)
	var layout_a: CryptLayout = CryptLayout.generate(1047)
	var layout_b: CryptLayout = CryptLayout.generate(1047)
	_assert(layout_a != null and layout_a.validate(), "CryptLayout generates valid reachable layout for seed 1047")
	_assert(layout_b != null and layout_a.rooms.size() == layout_b.rooms.size(), "CryptLayout is deterministic for same seed")
	_assert(layout_a.main_path.size() == 8 and layout_a.rooms[layout_a.main_path[3]].type == CryptLayout.RoomType.MINI_BOSS and layout_a.rooms[layout_a.main_path.back()].type == CryptLayout.RoomType.BOSS, "Crypt path places a miniboss before the final boss")
	for idx in range(layout_a.rooms.size()):
		_assert(layout_a.rooms[idx].grid_pos == layout_b.rooms[idx].grid_pos, "Deterministic room position matches")

	if main_inst is MainWorld:
		_assert(world.enter_crypt(1047) and world.in_dungeon, "MainWorld enters CryptDungeon")
		var crypt: CryptDungeon = world.get_node(^"CryptDungeon") as CryptDungeon
		_assert(crypt != null and not crypt._entry_gates.has(1) and crypt._entry_gates.has(2), "Crypt starts with the first fight open and later rooms sealed")
		if crypt != null:
			_kill_room_encounter(crypt, layout_a.main_path[1])
			_assert(not crypt._entry_gates.has(2), "First bandit room opens the next combat room")
			_kill_room_encounter(crypt, layout_a.main_path[2])
			var miniboss_nodes: Array[Node] = get_nodes_in_group(&"miniboss")
			_assert(miniboss_nodes.size() == 1, "Crypt spawns one named miniboss encounter")
			for miniboss_node in miniboss_nodes:
				(miniboss_node.get_node(^"HealthComponent") as HealthComponent).take_damage(9999)
			_kill_room_encounter(crypt, layout_a.main_path[5])
			_assert(not crypt._entry_gates.has(7), "Defeating the miniboss and final bandit wave opens the boss chamber")
		var boss_nodes: Array[Node] = get_nodes_in_group(&"boss")
		_assert(not boss_nodes.is_empty(), "UnnamedGuardian spawned in BOSS room")
		if not boss_nodes.is_empty():
			var boss: UnnamedGuardian = boss_nodes[0] as UnnamedGuardian
			boss.health.take_damage(120)
			_assert(boss.phase_two, "UnnamedGuardian enters phase 2 below 50% HP")
			boss.health.take_damage(999)
			_assert(boss.ai_state == UnnamedGuardian.AIState.DEAD, "UnnamedGuardian dies at 0 HP")
			_assert(crypt._exit_active, "Final boss defeat opens the exit seal")
			_assert(bool(world.story_flags.get("crypt_cleared", false)), "Crypt marked cleared on boss defeat")
			var tonics_after_clear: int = player.inventory.get_quantity(&"healing_tonic")
			world._on_crypt_cleared(1047)
			_assert(player.inventory.get_quantity(&"healing_tonic") == tonics_after_clear, "Unique crypt reward does not duplicate")
		world.exit_crypt()
		_assert(not world.in_dungeon, "MainWorld exits CryptDungeon back to overworld")
		await process_frame

	main_inst.queue_free()
	await process_frame


func _kill_room_encounter(crypt: CryptDungeon, room_id: int) -> void:
	var encounters: Dictionary = crypt.get("_room_enemies")
	var enemies: Array = (encounters.get(room_id, []) as Array).duplicate()
	for enemy in enemies:
		var health: HealthComponent = (enemy as Node).get_node_or_null(^"HealthComponent") as HealthComponent
		if health != null:
			health.take_damage(9999)
