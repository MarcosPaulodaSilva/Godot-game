extends "res://scripts/tests/full_campaign_run.gd"
## Native reference campaign through normal input/UI. No injected quest/loot/health.


func heal_if_needed() -> void:
	if player.health.current_hp > player.health.max_hp * 0.45 or player.inventory.get_quantity(&"html_red_tonic") == 0: return
	await close_menu()
	await tap(&"inventory_menu")
	menu.set("_inventory_selection", &"html_red_tonic")
	menu.call("_inspect_inventory_item", &"html_red_tonic")
	await click("Usar")
	await close_menu()


func talk(name: String, action: String = "") -> void:
	await interact(village(name))
	if not action.is_empty(): await click(action)
	await close_menu()


func run() -> void:
	await ticks(2)
	var saves: Node = root.get_node(^"SaveManager")
	var directory: String = "user://reference-input-run-%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(directory)
	saves.set("campaign_profile", "html0259")
	saves.set("slot_directory", directory)
	change_scene_to_file("res://scenes/ui/title_screen.tscn")
	await scene_changed
	await click("Jogar")
	await click("Laboratório")
	while not current_scene is MainWorld: await process_frame
	world = current_scene as MainWorld
	player = world.player
	menu = world.get_node(^"PauseMenu") as CanvasLayer
	player.health.damaged.connect(func(amount: int, _source: Vector2) -> void: damage_taken += amount)
	player.health.died.connect(func() -> void: deaths += 1)
	log_event("Started HTML-reference campaign in isolated Godot save")
	await shot("01-reference-start")
	await talk("KonradGuard", "Aceitar: A Estrada")
	await talk("Otto", "Aceitar: Vozes")
	await talk("Brunna", "Aceitar: Ferro")
	await talk("Elsbeth", "Aceitar: Folhas")
	await talk("Gerda", "Aceitar: Pedra")
	for stop: Vector2 in [Vector2(-126, 8), Vector2(-220, 15), Vector2(-321, 10), Vector2(-440, 16), Vector2(-560, 27)]: await walk(stop)
	await interact(point("ReferenceOldStone"))
	for stop: Vector2 in [Vector2(-440, 16), Vector2(-321, 10), Vector2(-220, 15), Vector2(-126, 8)]: await walk(stop)
	await talk("Gerda", "Entregar missão")
	for name: String in ["HerbNorth", "HerbEast", "HerbSouth"]: await interact(point(name))
	await talk("Elsbeth", "Entregar missão")
	await talk("Otto", "Entregar missão")
	await equip(&"html_old_amulet")
	await interact(village("Brunna"))
	await click("Ver mercadorias")
	await click("Gibão de Couro")
	await close_menu()
	await equip(&"html_leather_torso")
	for stop: Vector2 in [Vector2(120, 8), Vector2(232, 16), Vector2(348, 20), Vector2(407, 37)]: await walk(stop)
	await fight(world.wolves[0], &"html_rusty_sword")
	await fight(world.bandit_east, &"html_rusty_sword")
	await fight(world.entities.get_node(^"ReferenceBandit"), &"html_rusty_sword")
	await fight(world.bandit_nw, &"html_rusty_sword")
	await fight(world.entities.get_node(^"ReferenceArcher"), &"html_rusty_sword")
	await fight(world.wolves[1], &"html_rusty_sword")
	await talk("KonradGuard", "Entregar missão")
	await talk("KonradGuard", "Patrulhar comigo")
	await talk("Brunna", "Entregar missão")
	await equip(&"html_iron_sword")
	await equip(&"html_leather_torso")
	await talk("Brunna", "Ver mercadorias")
	await interact(village("Brunna"))
	await click("Ver mercadorias")
	await click("Botas do Caçador")
	await close_menu()
	await equip(&"html_hunter_boots")
	await tap(&"inventory_menu")
	await shot("02-reference-inventory")
	await click("Personagem · atributos")
	await shot("03-reference-character")
	while player.progression.points_available > 0: await click("Força +1")
	await close_menu()
	await save_load()
	for stop: Vector2 in [Vector2(120, 8), Vector2(232, 16), Vector2(348, 20), Vector2(365, -50), Vector2(400, -112), Vector2(447, -164), Vector2(495, -186)]: await walk(stop)
	await interact(point("CryptEntrance"))
	await shot("04-reference-portal")
	await click("Entrar nas ruínas")
	if not world.in_dungeon:
		fail("Native reference portal did not enter crypt")
		return
	await ticks(6)
	var crypt: CryptDungeon = world._active_crypt
	for room_id: int in crypt.layout.main_path:
		var room: CryptLayout.RoomNode = crypt.layout.rooms[room_id]
		var center: Vector2 = Vector2(room.grid_pos) * CryptDungeon.ROOM_SIZE
		await walk(center, 18)
		await ticks(6)
		for enemy: Node in (crypt._room_enemies.get(room_id, []) as Array).duplicate():
			if not enemy.get_node(^"HealthComponent").is_dead(): await fight(enemy, &"html_iron_sword")
		for item: Dictionary in crypt._interactables:
			if not item.used and (item.pos as Vector2).distance_to(center) < 80:
				await walk(item.pos, 14)
				await tap(&"interact")
		await shot("reference-room-%d" % room_id)
	await walk(crypt._exit_pos, 14)
	await tap(&"interact")
	await ticks(6)
	if world.in_dungeon or not world.story_flags.get("crypt_cleared", false):
		fail("Reference guardian/return not completed")
		return
	await equip(&"html_guardian_clasp")
	await talk("Brunna", "Ver mercadorias")
	await interact(village("Brunna"))
	await click("Ver mercadorias")
	if button("Lâmina do Marco") != null: await click("Lâmina do Marco")
	await close_menu()
	await talk("Otto", "Descansar")
	await save_load()
	for id: String in world.reference_campaign.content.quests:
		if world.reference_campaign.quest(id) != "done":
			fail("Reference quest incomplete: " + id)
			return
	log_event("FINISHED native reference quests and guardian")
	write_result(true)
	quit(0)
