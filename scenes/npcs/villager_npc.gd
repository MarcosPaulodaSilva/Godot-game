class_name VillagerNPC
extends CharacterBody2D

signal dialogue_requested(speaker: String, line: String)

@export var npc_id: StringName = &"gerda"
@export var display_name: String = "Gerda"
@export var move_speed: float = 55.0
@export var interact_radius: float = 30.0
@export var work_position: Vector2 = Vector2(-45, 20)
@export var home_position: Vector2 = Vector2(-180, -45)
@export var day_line: String = "As ervas da praça estão secando bem hoje. Cuidado nas ruínas ao leste."
@export var dusk_line: String = "Já está escurecendo... melhor voltar para dentro antes que as sombras apareçam."

var is_sheltered: bool = false
var _goal_position: Vector2 = Vector2.ZERO
var _wants_shelter: bool = false

@onready var body_col: CollisionShape2D = $CollisionShape2D
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var health: HealthComponent = $HealthComponent


func _ready() -> void:
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	add_to_group(&"npc")
	if hurtbox != null:
		hurtbox.team = &"civil"
	GameClock.phase_changed.connect(_on_phase_changed)
	_apply_phase(GameClock.current_phase)


func _unhandled_input(event: InputEvent) -> void:
	if is_sheltered or not event.is_action_pressed("interact"):
		return
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if players.is_empty():
		return
	var player: Node2D = players[0] as Node2D
	if player != null and global_position.distance_to(player.global_position) <= interact_radius:
		var line: String = dusk_line if GameClock.current_phase in [GameClock.Phase.DUSK, GameClock.Phase.NIGHT] else day_line
		dialogue_requested.emit(display_name, line)


func _physics_process(_delta: float) -> void:
	if is_sheltered:
		velocity = Vector2.ZERO
		return

	var to_goal: Vector2 = _goal_position - global_position
	if to_goal.length() <= 6.0:
		velocity = Vector2.ZERO
		if _wants_shelter:
			_enter_shelter()
		return

	velocity = to_goal.normalized() * move_speed
	move_and_slide()


func _on_phase_changed(new_phase: GameClock.Phase) -> void:
	_apply_phase(new_phase)


func _apply_phase(phase: GameClock.Phase) -> void:
	if phase in [GameClock.Phase.DUSK, GameClock.Phase.NIGHT]:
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
	visible = true
	if hurtbox != null:
		hurtbox.invulnerable = false
	if body_col != null:
		body_col.set_deferred("disabled", false)
