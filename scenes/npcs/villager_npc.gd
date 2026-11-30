class_name VillagerNPC
extends CharacterBody2D

const PHASE_DUSK: int = 2
const PHASE_NIGHT: int = 3

signal dialogue_requested(speaker: String, line: String)

@export var npc_id: StringName = &"gerda"
@export var display_name: String = "Gerda"
@export var move_speed: float = 55.0
@export var interact_radius: float = 30.0
@export var work_position: Vector2 = Vector2(-45, 20)
@export var home_position: Vector2 = Vector2(-180, -45)
@export var sprite_key: StringName = &"gerda"
@export var profession: String = ""
@export var guard_duty: bool = false
@export var extra_lines: PackedStringArray = []
var _talk_count: int = 0

@export var day_line: String = "As ervas da praça estão secando bem hoje. Cuidado nas ruínas no bosque ao nordeste."
@export var dusk_line: String = "Já está escurecendo... melhor voltar para dentro antes que as sombras apareçam."

var is_sheltered: bool = false
var _goal_position: Vector2 = Vector2.ZERO
var _wants_shelter: bool = false
var _game_clock: Node
var _guard_stop: float = 0.0
var _guard_leg: int = 0

@onready var body_col: CollisionShape2D = $CollisionShape2D
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var health: HealthComponent = $HealthComponent
@export var outfit_color: Color = Color("#65a880")
var _village_active: bool = true


func _ready() -> void:
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	add_to_group(&"npc")
	if hurtbox != null:
		hurtbox.team = &"civil"
	$BodyVisual.color = outfit_color
	($ActorArt as ActorArt).apply_sheet(sprite_key)
	_game_clock = get_node_or_null(^"/root/GameClock")
	if _game_clock != null:
		_game_clock.connect("phase_changed", _on_phase_changed)
		_apply_phase(int(_game_clock.get("current_phase")))


func set_village_active(active: bool) -> void:
	_village_active = active
	visible = active and not is_sheltered


func can_interact() -> bool:
	return _village_active and not is_sheltered


func interact() -> void:
	if can_interact():
		var player: Node2D = get_tree().get_first_node_in_group(&"player") as Node2D
		if player != null:
			($ActorArt as ActorArt).face(player.global_position - global_position)
		var phase: int = int(_game_clock.get("current_phase")) if _game_clock != null else 1
		var line: String = dusk_line if phase in [PHASE_DUSK, PHASE_NIGHT] else day_line
		if phase not in [PHASE_DUSK, PHASE_NIGHT] and not extra_lines.is_empty():
			var index: int = _talk_count % (extra_lines.size() + 1)
			if index > 0:
				line = extra_lines[index - 1]
			_talk_count += 1
		dialogue_requested.emit(display_name, line)


func _physics_process(delta: float) -> void:
	if is_sheltered:
		velocity = Vector2.ZERO
		return

	var to_goal: Vector2 = _goal_position - global_position
	if to_goal.length() <= 6.0:
		velocity = Vector2.ZERO
		if guard_duty:
			_guard_stop += delta
			if _guard_stop >= 7.0:
				_guard_stop = 0.0
				_guard_leg = (_guard_leg + 1) % 3
				var patrol: Array[Vector2] = [Vector2.ZERO, Vector2(-24, 40), Vector2(21, 37)]
				_goal_position = work_position + patrol[_guard_leg]
			return
		if _wants_shelter:
			_enter_shelter()
		return

	velocity = to_goal.normalized() * move_speed
	move_and_slide()


func _on_phase_changed(new_phase: int) -> void:
	_apply_phase(new_phase)


func _apply_phase(phase: int) -> void:
	if phase in [PHASE_DUSK, PHASE_NIGHT] and not guard_duty:
		_wants_shelter = true
		_goal_position = home_position
	else:
		_wants_shelter = false
		_exit_shelter()
		_goal_position = work_position


func _enter_shelter() -> void:
	is_sheltered = true
	visible = false
	if hurtbox != null:
		hurtbox.invulnerable = true
	if body_col != null:
		body_col.set_deferred("disabled", true)


func _exit_shelter() -> void:
	is_sheltered = false
	visible = _village_active
	if hurtbox != null:
		hurtbox.invulnerable = false
	if body_col != null:
		body_col.set_deferred("disabled", false)
