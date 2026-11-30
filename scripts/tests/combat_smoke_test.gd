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
	await _test_player_parry_block_and_death()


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
	await process_frame

	var player: Player = main_inst.get_node_or_null(^"Entities/Player") as Player
	var bandit: BanditDummy = main_inst.get_node_or_null(^"Entities/BanditEast") as BanditDummy
	_assert(player != null and bandit != null, "Player and BanditEast exist in main.tscn")
	if player == null or bandit == null:
		main_inst.queue_free()
		return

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
		_assert(not player.inventory.add_item(&"steel_greatsword", 1), "Unique item steel_greatsword cannot duplicate")
		_assert(player.inventory.get_quantity(&"steel_greatsword") == 1, "Unique item quantity stays 1")
		_assert(player.inventory.equip_weapon(&"scout_dagger"), "Can equip scout_dagger")
		_assert(player.primary_attack.attack_name == &"dagger_thrust", "Equipping dagger changes player primary_attack")
		player.health.take_damage(50)
		var hp_mid: int = player.health.current_hp
		var tonics_before: int = player.inventory.get_quantity(&"healing_tonic")
		_assert(player.inventory.use_consumable(&"healing_tonic", player.health), "Healing tonic heals damaged player")
		_assert(player.health.current_hp > hp_mid and player.inventory.get_quantity(&"healing_tonic") == tonics_before - 1, "Tonic restores HP and decrements quantity")

	# 8) Test Progression & Level-Down + DeathResolver (Passo 9)
	_assert(player.progression != null, "Player has ProgressionComponent")
	if player.progression != null:
		# BanditEast death in test 4 already granted 35 XP
		player.progression.gain_xp(85)
		_assert(player.progression.level == 2 and player.progression.points_available == 2, "Reaching 120 total XP levels up to 2 with 2 points")
		_assert(player.progression.invest_point(&"vit"), "Can invest point in VIT")
		_assert(player.progression.points_invested == 1 and player.progression.points_available == 1, "Invested and available points tracked separately")
		player.progression.lose_xp(50)
		_assert(player.progression.level == 1 and player.progression.points_earned == 0 and player.progression.points_invested == 0, "Level-down revokes earned and invested points cleanly")

	DeathResolver.resolve_overworld_death(player, Vector2(-10, 30))
	_assert(player.health.current_hp == player.health.max_hp and player.state == Player.State.MOVE, "DeathResolver restores player to MOVE at full HP")
	_assert(player.global_position.is_equal_approx(Vector2(-10, 30)), "DeathResolver moves player to rescue position")

	# 9) Test Save/Load JSON (Passo 10)
	var save_script: GDScript = load("res://scripts/autoload/save_manager.gd") as GDScript
	var sm: Node = save_script.new()
	var test_save_path: String = "user://test-save-v1.json"
	player.global_position = Vector2(77, -33)
	player.inventory.equip_weapon(&"steel_greatsword")
	_assert(sm.call("save_game", player, konrad, test_save_path), "SaveManager writes JSON save")
	player.global_position = Vector2.ZERO
	player.inventory.equip_weapon(&"iron_sword")
	_assert(sm.call("load_game", player, konrad, test_save_path), "SaveManager loads JSON save")
	_assert(player.global_position.is_equal_approx(Vector2(77, -33)), "Loaded position matches saved position")
	_assert(player.inventory.equipped_weapon_id == &"steel_greatsword", "Loaded equipped weapon matches saved weapon")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(test_save_path))
	sm.free()

	# 10) Test CryptLayout & CryptDungeon + UnnamedGuardian (Passo 11)
	var layout_a: CryptLayout = CryptLayout.generate(1047)
	var layout_b: CryptLayout = CryptLayout.generate(1047)
	_assert(layout_a != null and layout_a.validate(), "CryptLayout generates valid reachable layout for seed 1047")
	_assert(layout_b != null and layout_a.rooms.size() == layout_b.rooms.size(), "CryptLayout is deterministic for same seed")
	for idx in range(layout_a.rooms.size()):
		_assert(layout_a.rooms[idx].grid_pos == layout_b.rooms[idx].grid_pos, "Deterministic room position matches")

	if main_inst is MainWorld:
		var world: MainWorld = main_inst as MainWorld
		_assert(world.enter_crypt(1047) and world.in_dungeon, "MainWorld enters CryptDungeon")
		var boss_nodes: Array[Node] = get_nodes_in_group(&"boss")
		_assert(not boss_nodes.is_empty(), "UnnamedGuardian spawned in BOSS room")
		if not boss_nodes.is_empty():
			var boss: UnnamedGuardian = boss_nodes[0] as UnnamedGuardian
			boss.health.take_damage(120)
			_assert(boss.phase_two, "UnnamedGuardian enters phase 2 below 50% HP")
			boss.health.take_damage(999)
			_assert(boss.ai_state == UnnamedGuardian.AIState.DEAD, "UnnamedGuardian dies at 0 HP")
			_assert(bool(world.story_flags.get("crypt_cleared", false)), "Crypt marked cleared on boss defeat")
			var tonics_after_clear: int = player.inventory.get_quantity(&"healing_tonic")
			world._on_crypt_cleared(1047)
			_assert(player.inventory.get_quantity(&"healing_tonic") == tonics_after_clear, "Unique crypt reward does not duplicate")
		world.exit_crypt()
		_assert(not world.in_dungeon, "MainWorld exits CryptDungeon back to overworld")

	main_inst.free()
