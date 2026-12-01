extends "res://scripts/tests/full_campaign_run.gd"
## Clone a real completed save, then buy/equip through UI and replay real enemies.

func run() -> void:
	if OS.get_cmdline_user_args().size()<3:
		push_error("Expected output directory, checkpoint file and mode")
		quit(1)
		return
	await ticks(2)
	var original: String = OS.get_cmdline_user_args()[1]
	var mode: String = OS.get_cmdline_user_args()[2]
	var clone: String = output.path_join("trial-save.json")
	if DirAccess.copy_absolute(original,clone)!=OK:
		push_error("Cannot clone run checkpoint")
		quit(1)
		return
	var saves: Node = root.get_node(^"SaveManager")
	saves.set("save_path",clone)
	saves.set("pending_load",true)
	saves.set("active_slot",0)
	change_scene_to_file("res://scenes/main.tscn")
	await scene_changed
	await ticks(12)
	world=current_scene as MainWorld
	player=world.player
	menu=world.get_node(^"PauseMenu") as CanvasLayer
	last_hp=player.health.current_hp
	player.health.damaged.connect(func(amount: int,_source: Vector2) -> void: damage_taken+=amount)
	player.health.died.connect(func() -> void: deaths+=1)
	log_event("Trial clone of completed campaign; mode "+mode)
	if mode=="prepare":
		await interact(point("BancaOtto"))
		await click(player.inventory.find_item(&"rusted_dual_blades").display_name)
		await close_menu()
		await interact(point("RoyalRoadTravel"))
		routes=VillageRoutes.new()
		await walk(Vector2(0,135))
		await walk(Vector2(280,135))
		await interact(city(&"wolfram"))
		await click(player.inventory.find_item(&"iron_helm").display_name)
		await close_menu()
		await walk(Vector2(280,135))
		await walk(Vector2(0,135))
		await interact(city(&"city_exit"))
		routes=VillageRoutes.new()
		await best_armor()
		await equip(&"relic_greatsword")
		await interact(village("Helga"))
		await save_load()
		await shot("build-prepared")
		log_event("Prepared gear checkpoint using earned money")
	elif mode=="inspect":
		await tap(&"inventory_menu")
		await click(player.inventory.get_equipped_weapon().display_name)
		await shot("inventory-build")
		await close_menu()
	else:
		trial_weapon=StringName(mode)
		if player.inventory.get_quantity(trial_weapon)==0:
			fail("Weapon not owned in actual run")
			return
		# Dismiss Konrad through his normal dialogue, to compare the weapons alone.
		for i: int in 600:
			world._update_nearby_interaction()
			if world.get("_nearby_interaction")==world.konrad:
				steer(Vector2.ZERO)
				await tap(&"interact")
				await click("Volte para a praça")
				break
			steer(player.global_position.direction_to(world.konrad.global_position))
			await ticks()
		await equip(trial_weapon)
		for stop: Vector2 in [Vector2(-220,15),Vector2(-126,8),Vector2(120,8),Vector2(232,16),Vector2(348,20),Vector2(365,-50),Vector2(400,-112),Vector2(447,-164),Vector2(495,-186)]:
			await walk(stop)
		await interact(point("CryptEntrance"))
		await ticks(6)
		var crypt: CryptDungeon=world.get_node(^"CryptDungeon") as CryptDungeon
		record_combat=true
		var room: CryptLayout.RoomNode=crypt.layout.rooms[crypt.layout.main_path[1]]
		await walk(Vector2(room.grid_pos)*CryptDungeon.ROOM_SIZE,18)
		for enemy: Node2D in crypt._room_enemies.get(room.id,[]).duplicate():
			await fight(enemy,trial_weapon)
		log_event("Weapon trial completed")
		await shot("weapon-result")
	write_result(true)
	world.queue_free()
	routes=null
	await process_frame
	await process_frame
	quit()
