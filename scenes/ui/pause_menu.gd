extends CanvasLayer

enum Page { MENU, HISTORY, MAP, SETTINGS, INVENTORY, SAVE_LOAD, SHOP, CATALOG, DEV, REFERENCES, COMPANION, AUDIENCE, COMMUNITY, CHARACTER, REFERENCE_DIALOGUE }

var _reference_speaker: String = ""
var _reference_line: String = ""
var _reference_actions: Array[Dictionary] = []
var _center: CenterContainer
var _shade: ColorRect

var _community_npc: String = ""
var _community_transcript: String = ""
var _community_message: String = ""

const DEV_PANEL: Script = preload("res://scenes/ui/developer_panel.gd")
const CHAPTER: Script = preload("res://scripts/world/grunwald_chapter.gd")

const PANEL_COLOR := Color(0.075, 0.117, 0.132, 0.98)
const GOLD := Color(0.86, 0.72, 0.43, 1.0)
const MUTED := Color(0.72, 0.75, 0.79, 1.0)

var _is_open: bool = false
var _page: Page = Page.MENU
var _chapter_index: int = 0
var _inventory_selection: StringName = &""
var _inventory_detail: VBoxContainer
var _content: VBoxContainer
var _frame: PanelContainer
var _scroll: ScrollContainer
var _title: Label
var _footer: Label
var _shop_title: String = "BANCA DA PRAÇA"
var _shop_stock: Dictionary = InventoryComponent.SHOP_STOCK
var _audience_options: Array[String] = []
var _audience_decision: Callable


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_interface()
	visible = false


func _unhandled_input(event: InputEvent) -> void:
	var inventory_pressed: bool = event.is_action_pressed("inventory_menu")
	if event is InputEventKey:
		var key_event: InputEventKey = event as InputEventKey
		var is_i_key: bool = key_event.physical_keycode == KEY_I or key_event.keycode == KEY_I or key_event.unicode == 105
		inventory_pressed = inventory_pressed or (key_event.pressed and not key_event.echo and is_i_key)
	if inventory_pressed:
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
		if _page == Page.CHARACTER:
			_show_page(Page.INVENTORY)
		elif _page in [Page.MENU, Page.COMPANION, Page.AUDIENCE, Page.REFERENCE_DIALOGUE]:
			_close_menu()
		else:
			_show_page(Page.MENU)
	else:
		_open_menu()
	get_viewport().set_input_as_handled()


func _build_interface() -> void:
	var shade := ColorRect.new()
	_shade = shade
	shade.theme = preload("res://assets/vadronia/world/field_theme.tres")
	shade.color = Color(0.015, 0.02, 0.03, 0.72)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(shade)

	var center := CenterContainer.new()
	_center = center
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.add_child(center)

	_frame = PanelContainer.new()
	_frame.custom_minimum_size = Vector2(640, 470)
	var style := StyleBoxFlat.new()
	style.bg_color = PANEL_COLOR
	style.border_color = GOLD
	style.set_border_width_all(1)
	style.border_width_top = 3
	style.set_corner_radius_all(3)
	style.content_margin_left = 24
	style.content_margin_right = 24
	style.content_margin_top = 18
	style.content_margin_bottom = 18
	_frame.add_theme_stylebox_override("panel", style)
	center.add_child(_frame)

	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 14)
	_frame.add_child(column)

	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_color_override("font_color", GOLD)
	_title.add_theme_font_size_override("font_size", 28)
	column.add_child(_title)

	_content = VBoxContainer.new()
	_content.add_theme_constant_override("separation", 12)
	_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_scroll = ScrollContainer.new()
	_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	column.add_child(_scroll)
	_scroll.add_child(_content)

	_footer = Label.new()
	_footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_footer.add_theme_color_override("font_color", MUTED)
	_footer.text = "ESC · voltar"
	column.add_child(_footer)


func _open_menu() -> void:
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null:
		world.hud.set_interaction_hint("")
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
	_center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_shade.color.a = 0.18 if page == Page.REFERENCE_DIALOGUE else 0.72
	if page == Page.REFERENCE_DIALOGUE:
		_center.anchor_top = 1.0
		_center.anchor_bottom = 1.0
		_center.offset_top = -440
		_center.offset_bottom = -20
	_frame.custom_minimum_size.y = 0.0 if page == Page.COMPANION else 470.0
	_frame.custom_minimum_size.x = 900.0 if page in [Page.INVENTORY, Page.CHARACTER] else 640.0
	_content.add_theme_constant_override("separation", 8 if page == Page.CHARACTER else 12)
	if page == Page.REFERENCE_DIALOGUE: _frame.custom_minimum_size.y = 0.0
	_scroll.custom_minimum_size.y = 195.0 if page == Page.COMPANION else 420.0
	if page in [Page.INVENTORY, Page.CHARACTER]: _scroll.custom_minimum_size.y = 520.0
	if page == Page.REFERENCE_DIALOGUE: _scroll.custom_minimum_size.y = 235.0
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_scroll.scroll_vertical = 0
	_footer.text = "ESC · fechar" if page in [Page.COMPANION, Page.AUDIENCE, Page.REFERENCE_DIALOGUE] else "ESC · voltar"
	if page == Page.INVENTORY: _footer.text = "I · fechar     ESC · menu"
	_clear_page()
	match page:
		Page.MENU:
			var world: MainWorld = get_tree().current_scene as MainWorld
			_title.text = world.location_name().to_upper() if world != null else "GRÜNWALD"
			_add_button("Continuar", _close_menu)
			_add_button("Diário e história", func() -> void: _show_page(Page.HISTORY))
			_add_button("Mapa", func() -> void: _show_page(Page.MAP))
			_add_button("Salvar / carregar", func() -> void: _show_page(Page.SAVE_LOAD))
			_add_button("Catálogo de itens", func() -> void: _show_page(Page.CATALOG))
			_add_button("Configurações", func() -> void: _show_page(Page.SETTINGS))
			var saves: Node = get_node_or_null(^"/root/SaveManager")
			if saves != null and int(saves.get("active_slot")) == 0:
				_add_button("Ferramentas de teste", func() -> void: _show_page(Page.DEV))
			_add_button("Voltar ao menu inicial", _confirm_title)
		Page.HISTORY:
			_show_history()
		Page.MAP:
			_show_map()
		Page.SETTINGS:
			_show_settings()
		Page.INVENTORY:
			_show_inventory()
		Page.SAVE_LOAD:
			_show_save_load()
		Page.SHOP:
			_show_shop()
		Page.CATALOG:
			_show_catalog()
		Page.DEV:
			_show_dev()
		Page.REFERENCES:
			_show_references()
		Page.COMPANION:
			_show_companion()
		Page.AUDIENCE:
			_show_audience()
		Page.COMMUNITY:
			preload("res://scenes/ui/community_page.gd").render(self, get_tree().current_scene as MainWorld, _community_npc, _community_transcript, _community_message)
		Page.CHARACTER:
			preload("res://scenes/ui/character_page.gd").render(self, _get_player(), get_tree().current_scene as MainWorld)
		Page.REFERENCE_DIALOGUE:
			_title.text = _reference_speaker
			var line := Label.new()
			line.text = _reference_line
			line.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			_content.add_child(line)
			for action: Dictionary in _reference_actions: _add_button(action.label, action.action)
			_add_button("Fechar conversa", _close_menu)


func _clear_page() -> void:
	for child in _content.get_children():
		_content.remove_child(child)
		child.queue_free()


func open_companion() -> void:
	_is_open = true
	visible = true
	get_tree().paused = true
	_show_page(Page.COMPANION)


func open_community(npc: String = "", transcript: String = "") -> void:
	_community_npc = npc
	_community_transcript = transcript
	_community_message = ""
	_open_menu()
	_show_page(Page.COMMUNITY)


func open_reference_dialogue(speaker: String, line: String, actions: Array[Dictionary]) -> void:
	_reference_speaker = speaker
	_reference_line = line
	_reference_actions = actions
	_open_menu()
	_show_page(Page.REFERENCE_DIALOGUE)


func _show_companion() -> void:
	var world: MainWorld = get_tree().current_scene as MainWorld
	_title.text = "KONRAD"
	_add_button("Vida da vila e serviços de Konrad", open_community.bind("konrad"))
	var duty: String = world.konrad_status()
	_add_label("Konrad está " + duty + ".")
	if duty != "acompanhando":
		_add_button("Siga comigo", func() -> void:
			world.choose_konrad_duty(&"follow")
			_close_menu())
	if duty == "acompanhando":
		_add_button("Espere aqui", func() -> void:
			world.choose_konrad_duty(&"wait")
			_close_menu())
	if duty != "rondando a praça":
		_add_button("Volte para a praça", func() -> void:
			world.choose_konrad_duty(&"post")
			_close_menu())
	_add_button("Fechar conversa", _close_menu)


func open_shop(shop_title: String = "BANCA DA PRAÇA", stock: Dictionary = InventoryComponent.SHOP_STOCK) -> void:
	_shop_title = shop_title
	_shop_stock = stock
	_is_open = true
	visible = true
	get_tree().paused = true
	_show_page(Page.SHOP)


func open_audience(options: Array[String], decision: Callable) -> void:
	_audience_options = options
	_audience_decision = decision
	_open_menu()
	_show_page(Page.AUDIENCE)


func _show_audience() -> void:
	_title.text = "AUDIÊNCIA COM OS MORIGAN"
	var transcript := RichTextLabel.new()
	transcript.fit_content = true
	transcript.scroll_active = false
	transcript.bbcode_enabled = true
	transcript.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	transcript.text = "[b]Beatrice[/b]  A feira precisa de farinha. O que a vila deve testar primeiro?\n[b]Henry[/b]  Reunir as cargas e abrir os registros.\n[b]Julian[/b]  Escoltar os condutores na próxima viagem.\n[b]Nicasia[/b]  Temos os dois relatos da estrada. A ruína fica para outra conversa."
	_content.add_child(transcript)
	for index: int in range(_audience_options.size()):
		_add_button(_audience_options[index], func() -> void:
			_close_menu()
			_audience_decision.call(index))
	_add_button("Responder depois", _close_menu)


func _show_save_load(message: String = "") -> void:
	_clear_page()
	_title.text = "JORNADA"
	var current: Node = get_node_or_null(^"/root/SaveManager")
	if current != null and String(current.get("save_path")) == String(current.call("slot_path", int(current.get("active_slot")))):
		_title.text = String(current.call("slot_label", int(current.get("active_slot")))).to_upper()
	if not message.is_empty():
		_add_label(message)
	_add_button("Salvar partida", _save_from_menu)
	var save_manager: Node = get_node_or_null(^"/root/SaveManager")
	var load_button := _make_button("Carregar partida")
	load_button.disabled = save_manager == null or not bool(save_manager.call("has_save"))
	load_button.pressed.connect(_load_from_menu)
	_content.add_child(load_button)
	if load_button.disabled:
		_add_label("Ainda não existe um jogo salvo.")
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _save_from_menu() -> void:
	var player: Player = _get_player()
	var save_manager: Node = get_node_or_null(^"/root/SaveManager")
	if player != null and player.health.is_dead():
		_show_save_load("Aguarde o resgate na praça para salvar.")
		return
	var success: bool = player != null and save_manager != null and bool(save_manager.call("save_game", player, _get_konrad()))
	_show_save_load("Jornada salva." if success else "Não foi possível salvar agora.")


func _load_from_menu() -> void:
	var player: Player = _get_player()
	var save_manager: Node = get_node_or_null(^"/root/SaveManager")
	var success: bool = player != null and save_manager != null and bool(save_manager.call("load_game", player, _get_konrad()))
	_show_save_load("Jornada carregada." if success else "Não foi possível carregar o arquivo salvo.")


func _get_konrad() -> KonradCompanion:
	var scene: Node = get_tree().current_scene
	return scene.get_node_or_null(^"Entities/Konrad") as KonradCompanion if scene != null else null


func _show_shop(message: String = "") -> void:
	_clear_page()
	_title.text = _shop_title
	var player: Player = _get_player()
	if player == null or player.inventory == null:
		_add_label("A banca não pode atender nesta área.")
		_add_button("Voltar", func() -> void: _close_menu())
		return
	_add_label("Coroas: %d" % player.inventory.coins)
	if not message.is_empty():
		_add_label(message)
	for id: StringName in _shop_stock:
		var price: int = _shop_stock[id]
		var village: MainWorld = get_tree().current_scene as MainWorld
		if village != null and village.capital_zone.is_empty():
			price = maxi(1, roundi(price * village.community.trade_multiplier()))
		var item: ItemData = player.inventory.find_item(id)
		if item == null:
			continue
		var already_owned: bool = item.unique_item and player.inventory.get_quantity(id) > 0
		var button := _make_button("%s  ·  %d coroas" % [item.display_name, price])
		button.disabled = player.inventory.coins < price or already_owned
		button.pressed.connect(_buy_shop_item.bind(id, price))
		_content.add_child(button)
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null and world.capital_zone.is_empty() and not bool(world.story_flags.get("ferro_quest_complete", false)) and player.inventory.get_quantity(&"recovered_iron") >= 2:
		_add_button("Entregar ferro recuperado  ·  +35 coroas", _turn_in_iron)
	if world != null and world.capital_zone.is_empty():
		_add_button("Vida da vila e serviços de Otto", open_community.bind("otto"))
	_add_label("Venda: metade do valor. Itens únicos e equipados ficam protegidos.")
	for item in player.inventory.catalog:
		var reference_material: bool = world != null and world.reference_campaign.active() and item != null and String(item.id).begins_with("html_")
		if item == null or item.unique_item or item.value <= 0 or (item.category == ItemData.Category.QUEST and not reference_material):
			continue
		if item.category == ItemData.Category.WEAPON and player.inventory.equipped_weapon_id == item.id:
			continue
		if player.inventory.equipped_items.values().has(item.id) or player.inventory.get_quantity(item.id) <= 0:
			continue
		var sell_price: int = maxi(1, int(floor(float(item.value) / 2.0)))
		var sell_button := _make_button("Vender %s  ·  %d coroas" % [item.display_name, sell_price])
		sell_button.pressed.connect(_sell_shop_item.bind(item.id, sell_price))
		_content.add_child(sell_button)
	_add_button("Fechar banca", _close_menu)


func _buy_shop_item(item_id: StringName, price: int) -> void:
	var player: Player = _get_player()
	var bought: bool = player != null and player.inventory != null and player.inventory.buy_item(item_id, price)
	if bought: _remember_reference_progress()
	_show_shop("Compra concluída." if bought else "Coroas insuficientes ou item único já obtido.")


func _sell_shop_item(item_id: StringName, price: int) -> void:
	var player: Player = _get_player()
	var sold: bool = player != null and player.inventory != null and player.inventory.sell_item(item_id, price)
	if sold: _remember_reference_progress()
	_show_shop("Item vendido." if sold else "Este item não pode ser vendido.")


func _turn_in_iron() -> void:
	var player: Player = _get_player()
	var world: MainWorld = get_tree().current_scene as MainWorld
	var delivered: bool = world != null and not bool(world.story_flags.get("ferro_quest_complete", false)) and player != null and player.inventory.remove_item(&"recovered_iron", 2)
	if delivered:
		player.inventory.coins += 35
		player.progression.gain_xp(30)
		player.apply_progression_stats()
		var scene: Node = get_tree().current_scene
		if scene != null and scene.get("story_flags") is Dictionary:
			var flags: Dictionary = scene.get("story_flags")
			flags["ferro_quest_complete"] = true
			flags["brunna_trust"] = int(flags.get("brunna_trust", 0)) + 2
	_show_shop("Entrega registrada." if delivered else "Ainda faltam peças de ferro.")


func open_latest_history() -> void:
	_open_menu()
	_chapter_index = _get_chapters().size() - 1
	_show_page(Page.HISTORY)


func _show_history() -> void:
	_title.text = "CADERNO DE VIAGEM"
	_add_button("Vida da vila, crônicas e bestiário", open_community)
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null:
		var objective := Label.new()
		if world.reference_campaign.active():
			objective.text = "GRÜNWALD\nAjude os moradores, equipe-se e torne a rota segura."
		elif world.story_flags.get("morigan_invitation_received", false):
			objective.text = MoriganChapter.TITLE + "\n" + MoriganChapter.objective(world.story_flags, world.capital_zone)
		else:
			objective.text = CHAPTER.TITLE + "\n" + CHAPTER.objective(world.story_flags, world.in_dungeon)
		objective.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		objective.add_theme_color_override("font_color", GOLD)
		_content.add_child(objective)
		var trust := Label.new()
		trust.text = "Reputação %d · Konrad %s" % [world.village_reputation(), world.konrad_status()] if world.reference_campaign.active() else "Confiança %d/%d   ·   Konrad %s" % [mini(world.village_reputation(), world.RECRUIT_REPUTATION), world.RECRUIT_REPUTATION, world.konrad_status()]
		trust.add_theme_color_override("font_color", MUTED)
		_content.add_child(trust)
		_content.add_child(HSeparator.new())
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
	body.custom_minimum_size = Vector2(0, 105)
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
	if world != null:
		_content.add_child(HSeparator.new())
		for entry in world.village_journal():
			var name_label := Label.new()
			name_label.text = entry.title
			name_label.add_theme_color_override("font_color", Color("#9cdbba") if entry.done else GOLD)
			_content.add_child(name_label)
			var step := Label.new()
			step.text = entry.step
			step.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			step.add_theme_color_override("font_color", MUTED)
			_content.add_child(step)
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _get_chapters() -> Array[Dictionary]:
	var main_node: Node = get_tree().current_scene
	if main_node is MainWorld and main_node.reference_campaign.active():
		var chapters: Array[Dictionary] = [{"title": "Chegada a Grünwald", "text": "Um pequeno vilarejo na estrada de Vadronia. Ajude os moradores, equipe-se e torne a rota segura."}]
		for quest: Dictionary in main_node.reference_campaign.journal():
			if main_node.reference_campaign.quest(quest.id) != "available": chapters.append({"title": quest.title, "text": quest.step})
		if main_node.story_flags.get("crypt_cleared", false): chapters.append({"title": "Pedra-Muda", "text": "Você superou o Guardião Sem Nome e voltou a Grünwald. A origem dos símbolos continua sem resposta."})
		return chapters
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
		chapters.append({"title": "As vozes da vila", "text": "Os avisos de Grünwald falam de noites perigosas e de um marco de pedra partido numa ruína ao nordeste. Na praça, moradores discordam sobre há quanto tempo ela está rachada. A Guilda registra os relatos, mas ninguém afirma saber ler os símbolos."})
	if bool(flags.get("leaves_quest_started", false)):
		var delivered: bool = bool(flags.get("leaves_quest_complete", false))
		chapters.append({"title": "Folhas para Elsbeth", "text": "Elsbeth pediu três folhas medicinais da estrada a leste." + (" Você as encontrou e voltou para ajudá-la." if delivered else " A tarefa ainda está em andamento.")})
	var player: Player = _get_player()
	var recovered_iron: int = player.inventory.get_quantity(&"recovered_iron") if player != null and player.inventory != null else 0
	if recovered_iron > 0 or bool(flags.get("ferro_quest_complete", false)):
		chapters.append({"title": "Ferro recuperado", "text": "Henning, na forja, e Otto, na banca da praça, recebem ferro recuperado dos bandidos." + (" A entrega foi registrada." if bool(flags.get("ferro_quest_complete", false)) else "")})
	if bool(flags.get("landing_done", false)):
		chapters.append({"title": "O ancoradouro", "text": "Você recuperou a corda do deque para Gerda. Com ela, o ancoradouro voltou a servir aos moradores."})
	if bool(flags.get("harvest_done", false)):
		chapters.append({"title": "A colheita de Eliza", "text": "Você levou a caixa da horta a Eliza, que pôde abastecer a feira de Grünwald."})
	if bool(flags.get("crypt_entered", false)):
		chapters.append({"title": "A Cripta do Marco Partido", "text": "Você atravessou o portal da ruína do Marco Partido e entrou na cripta. Salas e encontros guardam o caminho até um Guardião Sem Nome. A origem do lugar e da civilização antiga continuam sem resposta."})
	if bool(flags.get("crypt_cleared", false)):
		chapters.append({"title": "O selo azul", "text": "O Guardião Sem Nome foi derrotado e o selo abriu o caminho de volta a Grünwald. A vitória registra um feito local; ela não explica quem construiu a cripta nem o que significam seus símbolos."})
	if bool(flags.get("grunwald_report_endorsed", false)):
		chapters.append({"title": "O relato da Guilda", "text": "Brunna reuniu seu relato e os depoimentos de moradores que você ajudou. Em Vadronia, Nicasia Morigan leu os primeiros relatos da vila e quer ouvir quem esteve na ruína. Brunna indicou onde retirar a carta da regente."})
	if bool(flags.get("morigan_invitation_received", false)):
		chapters.append({"title": "O convite dos Morigan", "text": CHAPTER.LETTER})
		chapters.append_array(MoriganChapter.chronicle(flags))
	return chapters


func _show_map() -> void:
	var world: MainWorld = get_tree().current_scene as MainWorld
	_title.text = "MAPA · " + (world.location_name().to_upper() if world != null else "GRÜNWALD")
	var zone: StringName = world.capital_zone if world != null else &""
	var texture_path: String = "res://assets/vadronia/world/grunwald_map.png"
	match zone:
		&"city": texture_path = "res://assets/vadronia/capital/mapa.png"
		&"hall": texture_path = "res://assets/vadronia/capital/salao.png"
		&"archives": texture_path = "res://assets/vadronia/capital/arquivo.png"
	var map := TextureRect.new()
	map.name = "GrunwaldMap"
	map.texture = load(texture_path) as Texture2D
	map.custom_minimum_size = Vector2(550, 250)
	map.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	map.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	map.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_content.add_child(map)
	if zone.is_empty():
		_map_legend([["Lago", Color("#86b9b8")], ["Praça", Color("#9ad0c2")], ["Ruína", Color("#ddbbff")],
			["Fazenda", Color("#dcb76f")], ["Acampamento", Color("#ffb983")]])
	elif zone == &"city":
		_add_label("Norte · Castelo Morigan     Sul · Estrada Real\nOeste · Guilda, estalagem e alimentos     Leste · Oficina e cargas")
	if world != null:
		var player_location: Vector2 = world.player.global_position
		var objectives: Array[Vector2] = world.map_objectives()
		var player_key: String = "Você"
		if world.in_dungeon:
			player_location = (world.test_arena.get_node(^"CryptEntrance") as Node2D).global_position
			player_key = "Portal usado"
		map.draw.connect(_draw_map_marks.bind(map, player_location, objectives, world.in_dungeon))
		_map_legend([[player_key, Color("#f4fbff")], ["Objetivo de missão", Color("#ffe68a")]])
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _map_legend(entries: Array) -> void:
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 16)
	for entry in entries:
		var label := Label.new()
		label.text = "%s %s" % ["◆" if entry[0] == "Objetivo de missão" else "●", entry[0]]
		label.add_theme_color_override("font_color", entry[1])
		label.add_theme_font_size_override("font_size", 16)
		row.add_child(label)
	_content.add_child(row)


func _draw_map_marks(map: TextureRect, player_location: Vector2, objectives: Array[Vector2], underground: bool) -> void:
	var map_size: Vector2 = map.texture.get_size()
	var fit: float = minf(map.size.x / map_size.x, map.size.y / map_size.y)
	var painted := Rect2((map.size - map_size * fit) * 0.5, map_size * fit)
	for goal in objectives:
		var point: Vector2 = _map_position(goal, painted)
		var diamond := PackedVector2Array([point + Vector2(0, -5), point + Vector2(5, 0),
			point + Vector2(0, 5), point + Vector2(-5, 0)])
		map.draw_colored_polygon(diamond, Color("#ffe68a"))
		diamond.append(diamond[0])
		map.draw_polyline(diamond, Color("#2d2934"), 1.25)
	var marker: Vector2 = _map_position(player_location, painted)
	map.draw_arc(marker, 8.0, 0.0, TAU, 24, Color("#212735"), 3.5, true)
	map.draw_arc(marker, 8.0, 0.0, TAU, 24, Color("#f4fbff"), 1.8, true)
	if not underground:
		map.draw_circle(marker, 3.2, Color("#f4fbff"), true, -1.0, true)


func _map_position(world_position: Vector2, painted: Rect2) -> Vector2:
	var fraction: Vector2 = (world_position + Vector2(640, 360)) / Vector2(1280, 720)
	return painted.position + fraction.clamp(Vector2.ZERO, Vector2.ONE) * painted.size


func _show_settings() -> void:
	_title.text = "CONFIGURAÇÕES"
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null:
		var atmosphere := CheckButton.new()
		atmosphere.text = "Atmosfera · chuva e névoa suaves"
		atmosphere.button_pressed = world.atmosphere.enabled
		atmosphere.toggled.connect(world.atmosphere.set_enabled)
		_content.add_child(atmosphere)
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
	var audio: Node = get_node_or_null(^"/root/GameAudio")
	if audio != null:
		for bus in [&"Music", &"Effects"]:
			_add_label("Música" if bus == &"Music" else "Efeitos")
			var volume := HSlider.new()
			volume.max_value = 1.0
			volume.step = 0.05
			volume.value = float(audio.call("get_volume", bus))
			volume.value_changed.connect(func(value: float) -> void: audio.call("set_volume", bus, value))
			_content.add_child(volume)
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _confirm_title() -> void:
	_clear_page()
	_title.text = "VOLTAR AO INÍCIO"
	_add_label("Salve antes de sair se quiser manter seu progresso.")
	_add_button("Voltar ao menu inicial", func() -> void:
		_close_menu()
		var clock: Node = get_node_or_null(^"/root/GameClock")
		if clock != null:
			clock.set("paused", false)
		get_tree().change_scene_to_file("res://scenes/ui/title_screen.tscn"))
	_add_button("Cancelar", func() -> void: _show_page(Page.MENU))


func _show_catalog() -> void:
	_title.text = "CATÁLOGO DE ITENS"
	var player: Player = _get_player()
	if player == null:
		return
	var search := LineEdit.new()
	search.name = "CatalogSearch"
	search.placeholder_text = "Buscar por nome, tipo, raridade ou local"
	_content.add_child(search)
	var matches := ItemList.new()
	matches.custom_minimum_size = Vector2(530, 215)
	matches.fixed_icon_size = Vector2i(32, 32)
	matches.name = "CatalogMatches"
	_content.add_child(matches)
	var info := Label.new()
	info.name = "CatalogDetails"
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_content.add_child(info)
	var refill := func(query: String) -> void:
		matches.clear()
		info.text = ""
		var needle: String = query.strip_edges().to_lower()
		for item in player.inventory.catalog:
			var details: String = _catalog_details(item, player.inventory)
			if not needle.is_empty() and not details.to_lower().contains(needle):
				continue
			var row: int = matches.add_item(item.display_name, ItemArt.icon(item))
			matches.set_item_metadata(row, details)
		if matches.item_count > 0:
			matches.select(0)
			info.text = String(matches.get_item_metadata(0))
		else:
			info.text = "Nenhum item encontrado."
	search.text_changed.connect(refill)
	matches.item_selected.connect(func(index: int) -> void: info.text = String(matches.get_item_metadata(index)))
	refill.call("")
	_add_button("Referências de arte", func() -> void: _show_page(Page.REFERENCES))
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _catalog_details(item: ItemData, inv: InventoryComponent) -> String:
	if String(item.id).begins_with("html_"):
		var source: String = {"rusty_sword": "equipamento inicial", "round_shield": "equipamento inicial", "red_tonic": "Otto, missão de Elsbeth e estrada", "iron_sword": "Brunna e missão Ferro Recuperado", "leather_torso": "Brunna e missão A Estrada de Grünwald", "hunter_boots": "Brunna", "old_amulet": "Gerda, missão Pedra que Não Tem Nome", "wolf_pelt": "lobos da estrada, por chance", "bandit_token": "bandidos da estrada", "silverleaf": "ervas da margem e favores de confiança", "ancient_shard": "encontros nas ruínas", "rune_blade": "tesouros das ruínas", "crypt_coif": "tesouros das ruínas", "grave_gloves": "tesouros das ruínas", "stone_leggings": "tesouros das ruínas", "guardian_clasp": "primeira vitória sobre o Guardião", "warden_blade": "Brunna, após vencer o Guardião"}.get(String(item.id).trim_prefix("html_"), "campanha de Grünwald")
		return _item_details(item) + "\nOnde encontrar: " + source
	var places: PackedStringArray = []
	if inv.starting_items.has(String(item.id)):
		places.append("equipamento inicial")
	if InventoryComponent.SHOP_STOCK.has(item.id):
		places.append("banca de Otto, na praça")
	if MoriganChapter.PROVISION_STOCK.has(item.id):
		places.append("Mathilde, mercado oeste de Vadronia")
	if MoriganChapter.ARMORER_STOCK.has(item.id):
		places.append("Wolfram, Rua dos Ofícios em Vadronia")
	if MoriganChapter.CLOTH_STOCK.has(item.id):
		places.append("Oskar, pátio de cargas de Vadronia")
	match item.id:
		&"medicinal_leaf": places.append("três tufos na estrada leste, durante a missão de Elsbeth")
		&"recovered_iron": places.append("bandidos do acampamento sudeste e da cripta")
		&"wolf_pelt": places.append("lobos no bosque leste, fora da vila")
		&"guardian_fragment": places.append("primeira vitória sobre o Guardião Sem Nome")
		&"marco_blade": places.append("Brunna, após a vitória sobre o Guardião")
		&"healing_tonic": places.append("recompensa da primeira vitória na cripta")
	if inv.is_crypt_loot_candidate(item):
		places.append("baú da cripta, por sorteio")
	if inv.is_crypt_loot_candidate(item, true):
		places.append("capitão da cripta, por sorteio")
	return _item_details(item) + "\nOnde encontrar: " + (" · ".join(places) if not places.is_empty() else "origem a definir")


func _show_references() -> void:
	_title.text = "REFERÊNCIAS DE ARTE"
	for collection in [["Personagens da vila e Morigan", "npcs-vila"], ["Protagonista", "player"], ["Castelo Morigan", "castelo-morigan"]]:
		_add_label(collection[0])
		var picture := TextureRect.new()
		picture.texture = load("res://assets/vadronia/portraits/%s-referencias.jpg" % collection[1]) as Texture2D
		picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		picture.custom_minimum_size = Vector2(550, 460 if collection[1] == "npcs-vila" else 160)
		_content.add_child(picture)
	_add_button("Voltar ao catálogo", func() -> void: _show_page(Page.CATALOG))


func _show_dev() -> void:
	var saves: Node = get_node_or_null(^"/root/SaveManager")
	var world: MainWorld = get_tree().current_scene as MainWorld
	if saves == null or world == null or int(saves.get("active_slot")) != 0:
		_show_page(Page.MENU)
		return
	_title.text = "FERRAMENTAS DE TESTE"
	var panel: VBoxContainer = DEV_PANEL.new()
	_content.add_child(panel)
	panel.call("configure", world, saves)
	_add_button("Voltar", func() -> void: _show_page(Page.MENU))


func _show_controls() -> void:
	_title.text = "CONTROLES"
	var label := Label.new()
	label.text = "WASD · mover\nShift · correr\nEspaço · esquiva\nBotão esquerdo · atacar / disparar\nBotão direito · bloquear / aparar\nQ · alternar espada e arco\nR · Pulso Arcano\nE · interagir\nI · inventário\nESC · pausar"
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", 19)
	_content.add_child(label)
	_add_button("Voltar", func() -> void: _show_page(Page.SETTINGS))


func _show_inventory() -> void:
	_title.text = "INVENTÁRIO & EQUIPAMENTO"
	var scene: Node = get_tree().current_scene
	var player: Player = scene.get_node_or_null(^"Entities/Player") as Player if scene != null else null
	if player == null or player.inventory == null:
		_add_label("Inventário indisponível nesta área.")
		_add_button("Voltar", _close_menu)
		return
	var inv: InventoryComponent = player.inventory
	var equipped: ItemData = inv.get_equipped_weapon()
	_add_label("%d coroas   ·   Arma ativa: %s" % [inv.coins, equipped.display_name if equipped != null else "Nenhuma"])
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 18)
	_content.add_child(row)
	var list_scroll := ScrollContainer.new()
	list_scroll.custom_minimum_size = Vector2(400, 390)
	list_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	row.add_child(list_scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_scroll.add_child(list)
	_inventory_label(list, "MOCHILA", GOLD)
	var detail_scroll := ScrollContainer.new()
	detail_scroll.custom_minimum_size = Vector2(380, 390)
	detail_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	row.add_child(detail_scroll)
	for pane: ScrollContainer in [list_scroll, detail_scroll]:
		var border := StyleBoxFlat.new()
		border.bg_color = Color("#0d1017")
		border.border_color = Color("#443924")
		border.set_border_width_all(1)
		border.content_margin_left = 7
		border.content_margin_right = 7
		border.content_margin_top = 5
		border.content_margin_bottom = 5
		pane.add_theme_stylebox_override("panel", border)
	_inventory_detail = VBoxContainer.new()
	_inventory_detail.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inventory_detail.add_theme_constant_override("separation", 8)
	detail_scroll.add_child(_inventory_detail)

	var owned: Array[ItemData] = []
	for item in inv.catalog:
		if item != null and inv.get_quantity(item.id) > 0:
			owned.append(item)
	owned.sort_custom(func(a: ItemData, b: ItemData) -> bool:
		if a.category != b.category:
			return a.category < b.category
		if a.category == ItemData.Category.ARMOR and a.equip_slot != b.equip_slot:
			return a.equip_slot < b.equip_slot
		return a.display_name.nocasecmp_to(b.display_name) < 0)
	if inv.get_quantity(_inventory_selection) == 0:
		_inventory_selection = owned[0].id if not owned.is_empty() else &""
	var selection_group := ButtonGroup.new()
	var category: int = -1
	for item in owned:
		if item.category != category:
			category = item.category
			_inventory_label(list, ["Armas", "Armaduras e joias", "Consumíveis", "Materiais e missão"][category], GOLD)
		var is_equipped: bool = inv.equipped_weapon_id == item.id or inv.equipped_items.values().has(item.id)
		var button := _make_button("%s%s  ×%d" % ["◆  " if is_equipped else "", item.display_name, inv.get_quantity(item.id)])
		button.icon = ItemArt.icon(item)
		button.add_theme_constant_override("icon_max_width", 30)
		button.alignment = HORIZONTAL_ALIGNMENT_LEFT
		button.toggle_mode = true
		button.button_group = selection_group
		button.set_pressed_no_signal(item.id == _inventory_selection)
		button.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		button.pressed.connect(_inspect_inventory_item.bind(item.id))
		list.add_child(button)
	_inspect_inventory_item(_inventory_selection)
	_add_button("Personagem · atributos e estatísticas", func() -> void: _show_page(Page.CHARACTER))


func _inventory_label(parent: VBoxContainer, value: String, color: Color = Color.WHITE) -> void:
	var label := Label.new()
	label.text = value
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_color_override("font_color", color)
	parent.add_child(label)


func _inspect_inventory_item(id: StringName) -> void:
	_inventory_selection = id
	for child in _inventory_detail.get_children():
		_inventory_detail.remove_child(child)
		child.queue_free()
	var player: Player = _get_player()
	var inv: InventoryComponent = player.inventory
	var item: ItemData = inv.find_item(id)
	if item == null:
		_inventory_label(_inventory_detail, "Inventário vazio", MUTED)
		return
	var portrait := TextureRect.new()
	portrait.texture = ItemArt.icon(item)
	portrait.custom_minimum_size = Vector2(64, 64)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_inventory_detail.add_child(portrait)
	_inventory_label(_inventory_detail, _item_details(item))
	var worn: ItemData = null
	if item.category == ItemData.Category.WEAPON:
		worn = inv.get_equipped_weapon()
	elif item.category == ItemData.Category.ARMOR:
		worn = inv.get_equipped_item(item.equip_slot)
	if item.category in [ItemData.Category.WEAPON, ItemData.Category.ARMOR]:
		if worn != null and worn != item:
			_inventory_label(_inventory_detail, "Em uso: " + worn.display_name, MUTED)
		elif worn == null:
			_inventory_label(_inventory_detail, "Espaço vazio", MUTED)
		if worn != item:
			var comparison: PackedStringArray = []
			for stat: Array in [["Dano", "bonus_damage"], ["Defesa", "bonus_defense"], ["Vida", "bonus_hp"], ["Fôlego", "bonus_stamina"]]:
				var difference: float = float(item.get(stat[1])) - (float(worn.get(stat[1])) if worn != null else 0.0)
				if not is_zero_approx(difference): comparison.append("%s %+.0f" % [stat[0], difference])
			if not comparison.is_empty(): _inventory_label(_inventory_detail, "Comparação\n" + " · ".join(comparison), GOLD)
		if worn != item:
			var equip := _make_button("Equipar")
			equip.pressed.connect(_equip_inventory_item.bind(id))
			_inventory_detail.add_child(equip)
		elif item.category == ItemData.Category.ARMOR:
			var remove_button := _make_button("Retirar")
			remove_button.pressed.connect(_remove_inventory_item.bind(item.equip_slot))
			_inventory_detail.add_child(remove_button)
	elif item.category == ItemData.Category.CONSUMABLE:
		var use := _make_button("Usar")
		use.disabled = player.health.is_dead() or not ((item.heal_amount > 0 and player.health.current_hp < player.health.max_hp) or (item.restore_stamina > 0 and player.stamina.current_stamina < player.stamina.max_stamina))
		use.pressed.connect(_use_inventory_item.bind(id))
		_inventory_detail.add_child(use)
	_inventory_label(_inventory_detail, "EQUIPAMENTO", GOLD)
	var slots := GridContainer.new()
	slots.columns = 2
	_inventory_detail.add_child(slots)
	var names: Array[String] = ["Cabeça", "Torso", "Mãos", "Pernas", "Botas", "Colar", "Anel"]
	_equipment_card(slots, "Mão principal", inv.get_equipped_weapon())
	if inv.get_equipped_item(ItemData.EquipSlot.SECONDARY) != null: _equipment_card(slots, "Secundária", inv.get_equipped_item(ItemData.EquipSlot.SECONDARY))
	for index: int in names.size():
		_equipment_card(slots, names[index], inv.get_equipped_item((index + 1) as ItemData.EquipSlot))


func _equipment_card(parent: GridContainer, name: String, equipment: ItemData) -> void:
	var slot := PanelContainer.new()
	slot.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parent.add_child(slot)
	var description := Label.new()
	description.text = name + "\n" + (equipment.display_name if equipment != null else "vazio")
	description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	description.custom_minimum_size.x = 120
	description.add_theme_font_size_override("font_size", 16)
	slot.add_child(description)


func _remove_inventory_item(slot: ItemData.EquipSlot) -> void:
	var player: Player = _get_player()
	if player != null and player.inventory.unequip_item(slot):
		_remember_reference_progress()
		_show_page(Page.INVENTORY)


func _equip_inventory_item(item_id: StringName) -> void:
	var player: Player = _get_player()
	if player != null and player.inventory.equip_item(item_id):
		player.apply_progression_stats()
		_remember_reference_progress()
		_show_page(Page.INVENTORY)


func _rarity_text(rarity: ItemData.Rarity) -> String:
	return ["Comum", "Incomum", "Raro", "Épico", "Lendário"][clampi(rarity, 0, 4)]


func _item_details(item: ItemData) -> String:
	var lines: PackedStringArray = ["%s · %s" % [item.display_name, _rarity_text(item.rarity)]]
	if not item.description.is_empty(): lines.append(item.description)
	if item.category == ItemData.Category.WEAPON:
		lines.append("Tipo: %s" % ["nenhum", "espada", "espada grande", "adagas", "arco"][clampi(item.weapon_type, 0, 4)])
	if item.category == ItemData.Category.ARMOR:
		lines.append("Slot: %s" % ["nenhum", "cabeça", "peito", "mãos", "pernas", "pés", "colar", "anel", "secundária"][clampi(item.equip_slot, 0, 8)])
	if item.attack_data != null:
		lines.append("Golpe: %d dano base · %.0f stamina" % [item.attack_data.damage, item.attack_data.stamina_cost])
	elif item.weapon_type == ItemData.WeaponType.BOW:
		lines.append("Disparo: 14 dano base · 14 stamina")
	if item.bonus_hp != 0: lines.append("Vida: %+d" % item.bonus_hp)
	if item.bonus_stamina != 0.0: lines.append("Stamina: %+.0f" % item.bonus_stamina)
	if item.bonus_damage != 0: lines.append("Dano: %+d" % item.bonus_damage)
	if item.bonus_defense != 0: lines.append("Defesa: %+d" % item.bonus_defense)
	if item.bonus_crit_chance != 0.0: lines.append("Crítico: %+.0f%%" % (item.bonus_crit_chance * 100.0))
	if item.bonus_dodge_stamina != 0.0: lines.append("Redução de custo da esquiva: %+.0f" % item.bonus_dodge_stamina)
	if item.bonus_block != 0.0: lines.append("Redução do custo de bloqueio: %.1f" % item.bonus_block)
	if item.bonus_parry != 0.0: lines.append("Janela de aparo: +%.0f ms" % (item.bonus_parry * 1000))
	if item.bonus_stamina_regen != 0.0: lines.append("Regeneração de stamina: +%.1f/s" % item.bonus_stamina_regen)
	if item.bonus_ward != 0.0: lines.append("Proteção arcana: %.0f%%" % (item.bonus_ward * 100))
	if item.heal_amount > 0: lines.append("Cura: %d" % item.heal_amount)
	if item.restore_stamina > 0.0: lines.append("Recupera stamina: %.0f" % item.restore_stamina)
	return "\n".join(lines)


func _use_inventory_item(item_id: StringName) -> void:
	var player: Player = _get_player()
	if player != null and player.inventory.use_consumable(item_id, player.health, player.stamina):
		_remember_reference_progress()
		_show_page(Page.INVENTORY)


func _invest_stat(stat_name: StringName) -> void:
	var player: Player = _get_player()
	if player != null and player.progression.invest_point(stat_name):
		player.apply_progression_stats()
		_remember_reference_progress()
		_show_page(Page.CHARACTER if _page == Page.CHARACTER else Page.INVENTORY)


func _remember_reference_progress() -> void:
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null: world.reference_campaign.queue_save()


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
