extends SceneTree
## Prepared UI sample, isolated from personal journeys. Not a gameplay run.


func _initialize() -> void:
	run.call_deferred()


func run() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if args.is_empty():
		quit(1)
		return
	var saves: Node = root.get_node(^"SaveManager")
	var directory: String = "user://reference-ui-review-%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(directory)
	saves.set("campaign_profile", "html0259")
	saves.set("slot_directory", directory)
	saves.select_slot(0, false)
	change_scene_to_file("res://scenes/main.tscn")
	await process_frame
	await process_frame
	var world: MainWorld = current_scene as MainWorld
	for id: StringName in [&"html_iron_sword", &"html_leather_torso", &"html_hunter_boots", &"html_old_amulet"]: world.player.inventory.add_item(id)
	world.player.inventory.equip_item(&"html_leather_torso")
	world.player.inventory.equip_item(&"html_hunter_boots")
	world.player.progression.gain_xp(100)
	world.player.apply_progression_stats()
	var menu: CanvasLayer = world.get_node(^"PauseMenu")
	menu._inventory_selection = &"html_iron_sword"
	menu._open_menu()
	for page: int in [menu.Page.INVENTORY, menu.Page.CHARACTER]:
		menu._show_page(page)
		await process_frame
		await process_frame
		await RenderingServer.frame_post_draw
		var name: String = "inventory-final.png" if page == menu.Page.INVENTORY else "character-final.png"
		root.get_texture().get_image().save_png(args[0].path_join(name))
		print(JSON.stringify({"page": name, "content": str(menu._content.size), "viewport": str(menu._scroll.size), "horizontal_scroll_visible": menu._scroll.get_h_scroll_bar().visible}))
	quit(0)
