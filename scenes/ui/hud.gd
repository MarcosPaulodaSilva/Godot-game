class_name HUD
extends CanvasLayer

@export var player_path: NodePath

@onready var hp_bar: ProgressBar = $MarginContainer/VBoxContainer/HpBar
@onready var stamina_bar: ProgressBar = $MarginContainer/VBoxContainer/StaminaBar
@onready var status_line: Label = $MarginContainer/VBoxContainer/StatusLine
@onready var feedback_label: Label = $FeedbackLabel
@onready var clock_label: Label = $ClockLabel
@onready var dialogue_panel: PanelContainer = $DialoguePanel
@onready var dialogue_label: Label = $DialoguePanel/DialogueLabel

var _feedback_timer: float = 0.0
var _dialogue_timer: float = 0.0


func _ready() -> void:
	if feedback_label != null:
		feedback_label.text = ""
	if dialogue_panel != null:
		dialogue_panel.visible = false

	_connect_npcs()
	_update_clock_label()
	GameClock.time_updated.connect(_on_time_updated)

	if player_path.is_empty():
		return
	var player: Node = get_node_or_null(player_path)
	if player == null:
		return

	var hp_comp: HealthComponent = player.get_node_or_null(^"HealthComponent") as HealthComponent
	if hp_comp != null:
		hp_bar.max_value = hp_comp.max_hp
		hp_bar.value = hp_comp.current_hp
		hp_comp.health_changed.connect(_on_health_changed)

	var stam_comp: StaminaComponent = player.get_node_or_null(^"StaminaComponent") as StaminaComponent
	if stam_comp != null:
		stamina_bar.max_value = stam_comp.max_stamina
		stamina_bar.value = stam_comp.current_stamina
		stam_comp.stamina_changed.connect(_on_stamina_changed)

	var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
	if prog != null:
		prog.progression_changed.connect(func(_l: int, _x: int, _n: int) -> void: _update_status_line(player))

	var inv: InventoryComponent = player.get_node_or_null(^"InventoryComponent") as InventoryComponent
	if inv != null:
		inv.inventory_changed.connect(func() -> void: _update_status_line(player))

	_update_status_line(player)

	if player.has_signal(&"combat_feedback"):
		player.connect(&"combat_feedback", _on_combat_feedback)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var key_ev: InputEventKey = event as InputEventKey
		if key_ev.pressed and not key_ev.echo and key_ev.physical_keycode == KEY_F6:
			GameClock.advance_hours(3.0)


func _process(delta: float) -> void:
	if _feedback_timer > 0.0:
		_feedback_timer = maxf(0.0, _feedback_timer - delta)
		if _feedback_timer == 0.0 and feedback_label != null:
			feedback_label.text = ""
	if _dialogue_timer > 0.0:
		_dialogue_timer = maxf(0.0, _dialogue_timer - delta)
		if _dialogue_timer == 0.0 and dialogue_panel != null:
			dialogue_panel.visible = false


func _connect_npcs() -> void:
	for npc in get_tree().get_nodes_in_group(&"npc"):
		if npc.has_signal(&"dialogue_requested"):
			npc.connect(&"dialogue_requested", _on_dialogue_requested)


func _on_time_updated(_hour: float) -> void:
	_update_clock_label()


func _update_clock_label() -> void:
	if clock_label != null:
		clock_label.text = "%s — %s" % [GameClock.get_formatted_time(), GameClock.get_phase_label()]


func _on_dialogue_requested(speaker: String, line: String) -> void:
	if dialogue_panel == null or dialogue_label == null:
		return
	dialogue_label.text = "%s: %s" % [speaker, line]
	dialogue_panel.visible = true
	_dialogue_timer = 4.5


func _on_health_changed(current: int, maximum: int) -> void:
	hp_bar.max_value = maximum
	hp_bar.value = current


func _on_stamina_changed(current: float, maximum: float) -> void:
	stamina_bar.max_value = maximum
	stamina_bar.value = current


func _update_status_line(player: Node) -> void:
	if status_line == null or player == null:
		return
	var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
	var inv: InventoryComponent = player.get_node_or_null(^"InventoryComponent") as InventoryComponent
	var lvl_str: String = "Nv %d (%d/%d XP)" % [prog.level, prog.xp, prog.xp_to_next] if prog != null else ""
	var weapon_name: String = ""
	var tonics: int = 0
	if inv != null:
		var w: ItemData = inv.get_equipped_weapon()
		weapon_name = w.display_name if w != null else "-"
		tonics = inv.get_quantity(&"healing_tonic")
	status_line.text = "%s  |  Arma: %s  |  Tônicos: %d" % [lvl_str, weapon_name, tonics]


func _on_combat_feedback(text: String, color: Color) -> void:
	if feedback_label == null:
		return
	feedback_label.text = text
	feedback_label.modulate = color
	_feedback_timer = 1.1
