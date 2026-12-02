extends Control

const WORLD_SCENE: String = "res://scenes/main.tscn"
const GOLD := Color("#e2b978")

var _options: VBoxContainer
var _heading: Label
var _status: Label
var _started: bool = false


func _ready() -> void:
	theme = preload("res://assets/vadronia/world/field_theme.tres")
	var audio: Node = get_node_or_null(^"/root/GameAudio")
	if audio != null:
		audio.call("play_region", &"title")
	var backdrop := ColorRect.new()
	backdrop.color = Color("#142019")
	add_child(backdrop)
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var art := TextureRect.new()
	art.texture = load("res://assets/vadronia/title.png") as Texture2D
	art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	add_child(art)
	art.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shade := ColorRect.new()
	shade.color = Color(0.035, 0.08, 0.085, 0.18)
	add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	var positioner := CenterContainer.new()
	add_child(positioner)
	positioner.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	positioner.anchor_right = 0.58
	var panel := PanelContainer.new()
	panel.custom_minimum_size.x = 530.0
	var frame := StyleBoxFlat.new()
	frame.bg_color = Color(0.075, 0.117, 0.132, 0.96)
	frame.border_color = Color("#ab896a")
	frame.set_border_width_all(1)
	frame.border_width_top = 3
	frame.set_corner_radius_all(4)
	frame.shadow_color = Color(0.02, 0.04, 0.06, 0.60)
	frame.shadow_size = 16
	frame.shadow_offset = Vector2(3, 12)
	frame.set_content_margin_all(32.0)
	panel.add_theme_stylebox_override("panel", frame)
	positioner.add_child(panel)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 15)
	panel.add_child(body)
	var title := _label("PROJETO R", 64, GOLD)
	body.add_child(title)
	_heading = _label("Grünwald", 24)
	body.add_child(_heading)
	body.add_child(HSeparator.new())
	_options = VBoxContainer.new()
	_options.add_theme_constant_override("separation", 10)
	body.add_child(_options)
	_status = _label("", 19)
	body.add_child(_status)
	var version := _label("Versão %s" % ProjectSettings.get_setting("application/config/version"), 16, Color("#b9c5c1"))
	version.name = "GameVersion"
	body.add_child(version)
	_show_home()
	var saves: Node = get_node(^"/root/SaveManager")
	if bool(saves.get("title_load_error")):
		saves.set("title_load_error", false)
		_status.text = "O arquivo não pôde ser carregado."


func _label(value: String, size: int, tone: Color = Color("#e9e5cf")) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", tone)
	return label


func _clear() -> void:
	for child in _options.get_children():
		_options.remove_child(child)
		child.queue_free()
	_status.text = ""


func _button(text_value: String, action: Callable) -> Button:
	var button := Button.new()
	button.text = text_value
	button.alignment = HORIZONTAL_ALIGNMENT_LEFT
	button.custom_minimum_size.y = 54.0
	button.add_theme_font_size_override("font_size", 23)
	button.pressed.connect(action)
	_options.add_child(button)
	if _options.get_child_count() == 1:
		button.grab_focus.call_deferred()
	return button


func _show_home() -> void:
	_clear()
	_heading.text = "Grünwald"
	_button("Jogar", func() -> void:
		var saves: Node = get_node(^"/root/SaveManager")
		if String(saves.get("slot_directory")) in ["user://", "user://html0259"]:
			saves.set("campaign_profile", "html0259")
			saves.set("slot_directory", "user://html0259")
			DirAccess.make_dir_recursive_absolute("user://html0259")
		_show_slots())
	_button("Opções", _show_settings)
	_button("Sair", _request_quit)


func _request_quit() -> void:
	get_tree().root.propagate_notification(NOTIFICATION_WM_CLOSE_REQUEST)


func _show_slots() -> void:
	_clear()
	_heading.text = "Escolher jornada"
	var saves: Node = get_node(^"/root/SaveManager")
	for id in [1, 2, 3, 0]:
		var summary: String = saves.call("slot_summary", id)
		var button := _button("%s   ·   %s" % [saves.call("slot_label", id), summary], _play_slot.bind(id))
		button.disabled = summary == "Arquivo inválido"
	if saves.get("campaign_profile") == "html0259":
		_button("Jornadas anteriores", func() -> void:
			saves.set("campaign_profile", "legacy")
			saves.set("slot_directory", "user://")
			_show_slots())
	_button("Voltar", _show_home)


func _show_settings() -> void:
	_clear()
	_heading.text = "Opções"
	var audio: Node = get_node(^"/root/GameAudio")
	for bus in [&"Music", &"Effects"]:
		_options.add_child(_label("Música" if bus == &"Music" else "Efeitos", 20))
		var volume := HSlider.new()
		volume.max_value = 1.0
		volume.step = 0.05
		volume.value = float(audio.call("get_volume", bus))
		volume.value_changed.connect(func(value: float) -> void: audio.call("set_volume", bus, value))
		_options.add_child(volume)
	_button("Voltar", _show_home)


func _play_slot(id: int) -> void:
	if _started:
		return
	var saves: Node = get_node(^"/root/SaveManager")
	var path: String = saves.call("slot_path", id)
	if not bool(saves.call("select_slot", id, saves.call("has_save", path))):
		return
	_started = true
	if get_tree().change_scene_to_file(WORLD_SCENE) != OK:
		_started = false
		saves.set("pending_load", false)
		_status.text = "Não foi possível abrir Grünwald."
