extends SceneTree

var failures: int = 0


func _initialize() -> void:
	run.call_deferred()


func check(ok: bool, message: String) -> void:
	if not ok:
		failures += 1
		push_error(message)


func frames(count: int = 3) -> void:
	for i: int in count: await process_frame


func run() -> void:
	var saves: Node = root.get_node(^"SaveManager")
	saves.set("campaign_profile", "html0259")
	var directory: String = "user://reference-campaign-test-%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(directory)
	saves.set("slot_directory", directory)
	saves.select_slot(0, false)
	change_scene_to_file("res://scenes/main.tscn")
	await frames()
	var w: MainWorld = current_scene as MainWorld
	var campaign: ReferenceCampaign = w.reference_campaign
	var inv: InventoryComponent = w.player.inventory
	check(campaign.active(), "New reference campaign activates explicitly")
	check(inv.coins == 32 and inv.get_quantity(&"html_red_tonic") == 2, "Original starting money and consumables")
	check(inv.equipped_weapon_id == &"html_rusty_sword" and inv.get_equipped_item(ItemData.EquipSlot.SECONDARY).id == &"html_round_shield", "Reference sword and shield equipped")
	check(w.player.health.max_hp == 110 and w.player.stamina.max_stamina == 100, "Reference starting derived values")
	check(campaign.content.items.size() == 17 and campaign.journal().size() == 5, "Seventeen original definitions and five quests")
	check(not campaign.complete("road"), "Unaccepted quest cannot be completed")
	check(campaign.accept("road"), "Road quest accepted")
	await frames()
	check(saves.has_save(), "Reference actions autosave only into the isolated selected slot")
	for enemy: BanditDummy in [w.bandit_east, w.bandit_nw, w.entities.get_node(^"ReferenceBandit")]: enemy.health.take_damage(1000)
	for wolf: BanditDummy in w.wolves: wolf.health.take_damage(1000)
	check(campaign.readiness("road") and inv.get_quantity(&"html_bandit_token") == 3 and inv.get_quantity(&"html_wolf_pelt") <= 2, "Actual enemy deaths update road and source loot")
	var before: int = inv.coins
	check(campaign.complete("road") and not campaign.complete("road"), "Road completion unique")
	check(inv.coins == before + 45 and inv.get_quantity(&"html_leather_torso") == 1, "Road rewards match HTML")
	campaign.accept("herbs")
	for node: String in ["HerbNorth", "HerbEast", "HerbSouth"]:
		var point: StoryPoint = w.test_arena.get_node(NodePath(node)) as StoryPoint
		campaign.story(point.point_id, point.speaker, point.text, point)
	check(campaign.complete("herbs") and inv.get_quantity(&"html_silverleaf") == 0, "Herbs consumed and completed")
	campaign.accept("forge")
	check(campaign.complete("forge") and inv.get_quantity(&"html_iron_sword") == 1, "Brunna reuses two bandit tokens")
	campaign.accept("oldstone")
	var stone: StoryPoint = w.test_arena.get_node(^"ReferenceOldStone") as StoryPoint
	campaign.story(stone.point_id, stone.speaker, stone.text, stone)
	check(campaign.complete("oldstone") and inv.get_quantity(&"html_old_amulet") == 1, "Gerda old-stone quest and reward")
	campaign.accept("voices")
	for id: String in ["brunna", "elsbeth", "gerda"]: campaign.dialogue(id)
	w.get_node(^"PauseMenu")._close_menu()
	check(campaign.complete("voices") and campaign.reputation() == 5, "Otto voices objective uses real NPC identities")
	var menu: CanvasLayer = w.get_node(^"PauseMenu")
	menu._open_menu()
	menu._show_page(menu.Page.INVENTORY)
	await frames()
	check(menu._title.text == "INVENTÁRIO & EQUIPAMENTO", "Inventory layout matches reference grouping")
	menu._show_page(menu.Page.CHARACTER)
	await frames()
	check(menu._title.text == "PERSONAGEM", "Dedicated reference character panel")
	menu._close_menu()
	check(saves.save_game(w.player, w.konrad), "Save reference campaign in isolated namespace")
	w.story_flags.clear()
	check(saves.load_game(w.player, w.konrad), "Load reference campaign")
	check(campaign.reputation() == 5 and inv.get_equipped_item(ItemData.EquipSlot.SECONDARY) != null, "Quest state and shield survive load")
	for id: String in campaign.content.items:
		var item: ItemData = inv.find_item(StringName("html_" + id))
		check(item != null and not "origem a definir" in menu._catalog_details(item, inv), "Source item has a playable origin: " + id)
	for id: String in w.chronicle.memory_catalog():
		if w.chronicle.memory_eligible(id): w.chronicle.hear(id)
	check((w.chronicle.state().memories as Dictionary).size() >= 5, "Original local memories unlock from actual quest context")
	var original_coins: int = inv.coins
	var original_xp: int = w.player.progression.xp
	w.player.health.take_damage(10000)
	await frames(60)
	check(not w.player.health.is_dead() and inv.coins == maxi(0, original_coins - 4) and w.player.progression.xp <= original_xp, "Actual overworld death rescues with source penalties")
	check(campaign.enter_ruins(), "Reference ruins enter without legacy report gates")
	await frames()
	var tonic_before: int = inv.get_quantity(&"html_red_tonic")
	inv.add_item(&"html_red_tonic", 4)
	inv.add_item(&"html_crypt_coif")
	inv.coins = 200
	w.player.health.take_damage(10000)
	await frames(60)
	check(not w.in_dungeon and not w.player.health.is_dead() and inv.coins == 160, "Actual ruins death returns with twenty-percent coin loss")
	check(inv.get_quantity(&"html_red_tonic") == tonic_before + 2 and inv.get_quantity(&"html_crypt_coif") > 0, "Ruins loss affects half new supplies and protects equipment")
	w.atmosphere.forced = "clear"
	root.get_node(^"GameClock").set_hour(18.7)
	await frames(900)
	check(int(w.story_flags.get("html_chatter_day", 0)) > 0, "Residents reach the square and start an original dusk conversation")
	print("REFERENCE CAMPAIGN REGRESSION: %d failure(s)." % failures)
	quit(0 if failures == 0 else 1)
