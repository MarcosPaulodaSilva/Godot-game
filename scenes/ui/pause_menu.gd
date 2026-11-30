extends CanvasLayer

enum Page { MENU, HISTORY, MAP, SETTINGS, INVENTORY }

const PANEL_COLOR := Color(0.055, 0.065, 0.085, 0.96)
const GOLD := Color(0.86, 0.72, 0.43, 1.0)
const MUTED := Color(0.72, 0.75, 0.79, 1.0)

var _is_open: bool = false
var _page: Page = Page.MENU
var _chapter_index: int = 0
var _content: VBoxContainer
var _title: Label
var _footer: Label


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_interface()
	visible = false


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("inventory_menu"):
		if _is_open and _page == Page.INVENTORY:
			_close_menu()
		else:
			_is_open = true
			visible = true
			get_tree().paused = true
			_show_page(Page.INVENTORY)
		get_viewport().set_input_as_handled()
		return
	if not event.is_action_pressed("ui_cancel"):
		return
	if _is_open:
		if _page == Page.MENU:
			_close_menu()
		else:
			_show_page(Page.MENU)
	else:
		_open_menu()
	get_viewport().set_input_as_handled()


func _build_interface() -> void:
	var shade := ColorRect.new()
	shade.color = Color(0.015, 0.02, 0.03, 0.72)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(shade)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(640, 470)
	var style := StyleBoxFlat.new()
	style.bg_color = PANEL_COLOR
	style.border_color = GOLD
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	style.content_margin_left = 24
	style.content_margin_right = 24
	style.content_margin_top = 18
	style.content_margin_bottom = 18
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 14)
	panel.add_child(column)

	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_color_override("font_color", GOLD)
	_title.add_theme_font_size_override("font_size", 28)
	column.add_child(_title)

	_content = VBoxContainer.new()
	_content.add_theme_constant_override("separation", 12)
	column.add_child(_content)

	_footer = Label.new()
	_footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_footer.add_theme_color_override("font_color", MUTED)
	_footer.text = "ESC · voltar"
	column.add_child(_footer)


func _open_menu() -> void:
	_is_open = true
	_page = Page.MENU
	visible = true
	get_tree().paused = true
	_show_page(Page.MENU)


func _close_menu() -> void:
	_is_open = false
	visible = false
	get_tree().paused = false


func _show_page(page: Page) -> void:
	_page = page
	for child in _content.get_children():
		child.queue_free()
	match page:
		Page.MENU:
			_title.text = "GRÜNWALD"
			_add_button("Continuar", _close_menu)
			_add_button("História", func() -> void: _show_page(Page.HISTORY))
			_add_button("Mapa", func() -> void: _show_page(Page.MAP))
			_add_button("Configurações", func() -> void: _show_page(Page.SETTINGS))
		Page.HISTORY:
			_show_history()
		Page.MAP:
			_show_map()
		Page.SETTINGS:
			_show_settings()
		Page.INVENTORY:
			_show_inventory()


func _show_history() -> void:
	_title.text = "CADERNO DE VIAGEM"
	var chapters: Array[Dictionary] = _get_chapters()
	_chapter_index = clampi(_chapter_index, 0, chapters.size() - 1)
	var chapter: Dictionary = chapters[_chapter_index]
	var heading := Label.new()
	heading.text = "%d / %d  ·  %s" % [_chapter_index + 1, chapters.size(), chapter.title]
	heading.add_theme_color_override("font_color", GOLD)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_content.add_child(heading)
	var body := RichTextLabel.new()
	body.fit_content = true
	body.scroll_active = true
	body.custom_minimum_size = Vector2(0, 245)
	body.bbcode_enabled = true
	body.add_theme_color_override("default_color", Color(0.9, 0.9, 0.87, 1.0))
	body.text = chapter.text
	_content.add_child(body)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 24)
	_content.add_child(row)
	var previous := _make_button("Anterior")
	previous.disabled = _chapter_index == 0
	previous.pressed.connect(func() -> void: _chapter_index -= 1; _show_page(Page.HISTORY))
	row.add_child(previous)
	var next := _make_button("Próximo")
	next.disabled = _chapter_index >= chapters.size() - 1
	next.pressed.connect(func() -> void: _chapter_index += 1; _show_page(Page.HISTORY))
	row.add_child(next)
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _get_chapters() -> Array[Dictionary]:
	var main_node: Node = get_tree().current_scene
	var flags: Dictionary = main_node.get("story_flags") if main_node != null and main_node.get("story_flags") is Dictionary else {}
	var chapters: Array[Dictionary] = [
		{"title": "Um mundo já antigo", "text": "Vadronia, Migriard e Vitehria existiam muito antes desta jornada. Em Vadronia, estradas, florestas e montanhas guardam vestígios de uma civilização cujo nome e língua se perderam. Ninguém conhece uma explicação completa."},
		{"title": "Chegada a Grünwald", "text": "Grünwald é um pequeno vilarejo de Vadronia, sustentado por moradores, patrulhas e viajantes. O protagonista chega sem profecia ou destino grandioso: sua importância será conquistada pelo que fizer."},
	]
	var heard_count: int = 0
	for flag in ["vozes_mural", "vozes_banca", "vozes_guilda"]:
		if bool(flags.get(flag, false)):
			heard_count += 1
	if heard_count > 0:
		chapters.append({"title": "As vozes da vila", "text": "Os avisos de Grünwald falam de noites perigosas e de uma pedra antiga partida a leste. Na praça, moradores discordam sobre há quanto tempo ela está rachada. A Guilda registra os relatos, mas ninguém afirma saber ler os símbolos."})
	if bool(flags.get("crypt_entered", false)):
		chapters.append({"title": "A Cripta do Marco Partido", "text": "Você entrou na cripta sob o marco antigo. Salas e encontros guardam o caminho até um Guardião Sem Nome. A origem do lugar e da civilização antiga continuam sem resposta."})
	if bool(flags.get("crypt_cleared", false)):
		chapters.append({"title": "O selo azul", "text": "O Guardião Sem Nome foi derrotado e o selo abriu o caminho de volta a Grünwald. A vitória registra um feito local; ela não explica quem construiu a cripta nem o que significam seus símbolos."})
	return chapters


func _show_map() -> void:
	_title.text = "MAPA CONHECIDO"
	var main_node: Node = get_tree().current_scene
	var in_dungeon: bool = bool(main_node.get("in_dungeon")) if main_node != null else false
	var label := Label.new()
	label.custom_minimum_size = Vector2(0, 260)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", 20)
	label.text = "VADRONIA\n  └─ Grünwald%s\n       • Praça e casas\n       • Estrada a leste\n       • Marco Partido%s" % ["  ← VOCÊ" if not in_dungeon else "", "  ← VOCÊ" if in_dungeon else " (relatos)" ]
	_content.add_child(label)
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _show_settings() -> void:
	_title.text = "CONFIGURAÇÕES"
	_add_button("Controles e ajuda", func() -> void: _show_controls())
	var main_node: Node = get_tree().current_scene
	var hud: CanvasLayer = main_node.get_node_or_null(^"HUD") as CanvasLayer if main_node != null else null
	var hud_toggle := CheckButton.new()
	hud_toggle.text = "Exibir HUD"
	hud_toggle.button_pressed = hud.visible if hud != null else true
	hud_toggle.toggled.connect(func(enabled: bool) -> void:
		if hud != null:
			hud.visible = enabled
	)
	_content.add_child(hud_toggle)
	var volume_label := Label.new()
	volume_label.text = "Volume geral"
	_content.add_child(volume_label)
	var volume := HSlider.new()
	volume.min_value = 0.0
	volume.max_value = 1.0
	volume.step = 0.05
	volume.value = db_to_linear(AudioServer.get_bus_volume_db(0))
	volume.value_changed.connect(func(value: float) -> void:
		AudioServer.set_bus_volume_db(0, linear_to_db(maxf(value, 0.001)))
		AudioServer.set_bus_mute(0, value <= 0.001)
	)
	_content.add_child(volume)
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _show_controls() -> void:
	_title.text = "CONTROLES"
	var label := Label.new()
	label.text = "WASD · mover\nShift · correr\nEspaço · esquiva\nBotão direito · atacar\nBotão esquerdo · bloquear / aparar\nQ · arco\nR · Pulso Arcano\nE · interagir\nI · inventário\nESC · pausar"
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", 19)
	_content.add_child(label)
	_add_button("Voltar", func() -> void: _show_page(Page.SETTINGS))


func _show_inventory() -> void:
	_title.text = "INVENTÁRIO"
	var scene: Node = get_tree().current_scene
	var player: Player = scene.get_node_or_null(^"Entities/Player") as Player if scene != null else null
	if player == null or player.inventory == null:
		_add_label("Inventário indisponível nesta área.")
		_add_button("Voltar", _close_menu)
		return
	var equipped: ItemData = player.inventory.get_equipped_weapon()
	_add_label("Arma equipada: %s" % (equipped.display_name if equipped != null else "Nenhuma"))
	for item in player.inventory.catalog:
		if item == null:
			continue
		var quantity: int = player.inventory.get_quantity(item.id)
		if item.category == ItemData.Category.WEAPON and quantity > 0:
			var marker: String = "  · equipada" if equipped != null and equipped.id == item.id else ""
			var weapon_button := _make_button("%s%s" % [item.display_name, marker])
			weapon_button.pressed.connect(_equip_inventory_weapon.bind(item.id))
			_content.add_child(weapon_button)
		elif item.category == ItemData.Category.CONSUMABLE and quantity > 0:
			var item_button := _make_button("Usar %s  ·  %d" % [item.display_name, quantity])
			item_button.pressed.connect(_use_inventory_item.bind(item.id))
			_content.add_child(item_button)
	_add_button("Fechar inventário", _close_menu)


func _equip_inventory_weapon(item_id: StringName) -> void:
	var player: Player = _get_player()
	if player != null and player.inventory.equip_weapon(item_id):
		_show_page(Page.INVENTORY)


func _use_inventory_item(item_id: StringName) -> void:
	var player: Player = _get_player()
	if player != null and player.inventory.use_consumable(item_id, player.health):
		_show_page(Page.INVENTORY)


func _get_player() -> Player:
	var scene: Node = get_tree().current_scene
	return scene.get_node_or_null(^"Entities/Player") as Player if scene != null else null


func _add_label(text: String) -> void:
	var label := Label.new()
	label.text = text
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.add_theme_color_override("font_color", MUTED)
	_content.add_child(label)


func _add_button(label: String, action: Callable) -> void:
	var button := _make_button(label)
	button.pressed.connect(action)
	_content.add_child(button)


func _make_button(label: String) -> Button:
	var button := Button.new()
	button.text = label
	button.custom_minimum_size = Vector2(0, 44)
	button.focus_mode = Control.FOCUS_ALL
	button.add_theme_font_size_override("font_size", 18)
	return button
