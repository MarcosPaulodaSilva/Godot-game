class_name KonradCompanion
extends CharacterBody2D

signal state_changed(new_state: int)
signal commands_requested

enum CompanionState { FOLLOW, WINDUP, ATTACK, RECOVER, STAGGER, INCAPACITATED, DEAD }

@export var companion_id: StringName = &"konrad"
@export var display_name: String = "Konrad"
@export var move_speed: float = 112.0
@export var follow_distance: float = 34.0
@export var teleport_distance: float = 220.0
@export var combat_radius: float = 135.0
@export var revive_duration: float = 12.0
@export var interact_radius: float = 32.0
@export var primary_attack: AttackData

var waiting: bool = false
var companion_state: CompanionState = CompanionState.FOLLOW
var _leader: Node2D = null
var _enemy_target: Node2D = null
var _aim_dir: Vector2 = Vector2.DOWN
var _state_timer: float = 0.0
var _stuck_timer: float = 0.0
var _last_pos: Vector2 = Vector2.ZERO
var _knockback_velocity: Vector2 = Vector2.ZERO
var _flash_timer: float = 0.0
var _base_color: Color = Color(0.28, 0.52, 0.38, 1.0)

@onready var health: HealthComponent = $HealthComponent
@onready var hitbox: Hitbox = $HitboxPivot/Hitbox
@onready var hitbox_pivot: Node2D = $HitboxPivot
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var body_visual: Polygon2D = $BodyVisual
@onready var slash_visual: Polygon2D = $HitboxPivot/SlashVisual
@onready var status_label: Label = $StatusLabel


func _ready() -> void:
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	add_to_group(&"companion")
	_last_pos = global_position
	if body_visual != null:
		_base_color = body_visual.color
	if hitbox != null:
		hitbox.owner_node = self
		hitbox.team = &"player"
		hitbox.set_active(false)
	if hurtbox != null:
		hurtbox.team = &"player"
		hurtbox.hit_received.connect(_on_hurtbox_hit_received)
	if health != null:
		health.died.connect(_on_health_zero)
	if slash_visual != null:
		slash_visual.visible = false
	if status_label != null:
		status_label.text = ""


func can_interact() -> bool:
	return is_visible_in_tree() and companion_state != CompanionState.DEAD


func interact() -> void:
	if companion_state == CompanionState.INCAPACITATED:
		revive()
	else:
		commands_requested.emit()


func set_waiting(value: bool) -> void:
	waiting = value
	if not waiting or companion_state == CompanionState.INCAPACITATED:
		return
	velocity = Vector2.ZERO
	_knockback_velocity = Vector2.ZERO
	companion_state = CompanionState.FOLLOW
	hitbox.set_active(false)
	slash_visual.hide()


func _physics_process(delta: float) -> void:
	if companion_state == CompanionState.DEAD:
		return

	if _flash_timer > 0.0:
		_flash_timer = maxf(0.0, _flash_timer - delta)

	_find_leader()

	match companion_state:
		CompanionState.FOLLOW:
			_process_follow(delta)
		CompanionState.WINDUP:
			_process_windup(delta)
		CompanionState.ATTACK:
			_process_attack(delta)
		CompanionState.RECOVER:
			_process_recover(delta)
		CompanionState.STAGGER:
			_process_stagger(delta)
		CompanionState.INCAPACITATED:
			_process_incapacitated(delta)

	move_and_slide()
	if not _knockback_velocity.is_zero_approx():
		var bumped: bool = move_and_collide(_knockback_velocity * delta) != null
		_knockback_velocity = Vector2.ZERO if bumped else _knockback_velocity.move_toward(Vector2.ZERO, 1100.0 * delta)
	_update_visuals()


func _find_leader() -> void:
	if _leader != null and is_instance_valid(_leader):
		return
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if not players.is_empty():
		_leader = players[0] as Node2D


func _process_follow(delta: float) -> void:
	if waiting or _leader == null:
		velocity = Vector2.ZERO
		return

	var dist_to_leader: float = global_position.distance_to(_leader.global_position)
	if dist_to_leader > teleport_distance:
		_reposition_near_leader()
		return

	_enemy_target = _find_nearest_enemy()
	if _enemy_target != null and dist_to_leader <= combat_radius:
		var to_enemy: Vector2 = _enemy_target.global_position - global_position
		var attack_range: float = primary_attack.attack_range if primary_attack != null else 22.0
		if to_enemy.length() <= attack_range + 4.0:
			_start_windup(to_enemy.normalized())
			return
		_aim_dir = to_enemy.normalized()
		velocity = _aim_dir * move_speed
		_check_stuck(delta)
		return

	if dist_to_leader > follow_distance:
		var to_leader: Vector2 = (_leader.global_position - global_position).normalized()
		_aim_dir = to_leader
		velocity = to_leader * move_speed
		_check_stuck(delta)
	else:
		_stuck_timer = 0.0
		velocity = velocity.move_toward(Vector2.ZERO, 900.0 * delta)


func _check_stuck(delta: float) -> void:
	if global_position.distance_to(_last_pos) < 1.5 and velocity.length_squared() > 100.0:
		_stuck_timer += delta
		if _stuck_timer >= 1.5:
			_reposition_near_leader()
	else:
		_stuck_timer = 0.0
	_last_pos = global_position


func _reposition_near_leader() -> void:
	if _leader == null:
		return
	_stuck_timer = 0.0
	var offset: Vector2 = Vector2(-follow_distance * 0.8, 0.0)
	if _leader.get("facing_direction") is Vector2:
		var face: Vector2 = _leader.get("facing_direction") as Vector2
		if face.length_squared() > 0.01:
			offset = -face.normalized() * (follow_distance * 0.8)
	global_position = _leader.global_position + offset
	velocity = Vector2.ZERO


func _find_nearest_enemy() -> Node2D:
	if _leader == null:
		return null
	var best: Node2D = null
	var best_dist: float = combat_radius
	for node in get_tree().get_nodes_in_group(&"enemy"):
		if not (node is Node2D):
			continue
		var enemy: Node2D = node as Node2D
		var eh: HealthComponent = enemy.get_node_or_null(^"HealthComponent") as HealthComponent
		if eh != null and eh.is_dead():
			continue
		var d: float = _leader.global_position.distance_to(enemy.global_position)
		if enemy.can_process() and d <= best_dist and not hitbox.wall_between(global_position, enemy.global_position):
			best_dist = d
			best = enemy
	return best


func _start_windup(dir: Vector2) -> void:
	if primary_attack == null:
		return
	companion_state = CompanionState.WINDUP
	_aim_dir = dir if dir.length_squared() > 0.01 else Vector2.DOWN
	_state_timer = primary_attack.startup_time
	velocity = Vector2.ZERO
	hitbox_pivot.rotation = _aim_dir.angle()
	hitbox.position = Vector2(primary_attack.attack_range, 0.0)
	hitbox.configure_from_attack(primary_attack)
	hitbox.set_active(false)


func _process_windup(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0.0:
		companion_state = CompanionState.ATTACK
		_state_timer = primary_attack.active_time
		hitbox.set_active(true)
		if slash_visual != null:
			slash_visual.visible = true


func _process_attack(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0.0:
		hitbox.set_active(false)
		if slash_visual != null:
			slash_visual.visible = false
		companion_state = CompanionState.RECOVER
		_state_timer = primary_attack.recovery_time


func _process_recover(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0.0:
		companion_state = CompanionState.FOLLOW


func _process_stagger(delta: float) -> void:
	velocity = velocity.move_toward(Vector2.ZERO, 800.0 * delta)
	_state_timer -= delta
	if _state_timer <= 0.0:
		companion_state = CompanionState.FOLLOW


func _process_incapacitated(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if status_label != null:
		status_label.text = "Ferido · %ds" % ceili(maxf(0.0, _state_timer))
	if _state_timer <= 0.0:
		# Em overworld no slice, recupera com HP baixo em vez de permadeath injusto
		revive(0.35)


func revive(hp_ratio: float = 0.5) -> void:
	if companion_state != CompanionState.INCAPACITATED:
		return
	health.current_hp = maxi(1, roundi(float(health.max_hp) * hp_ratio))
	health.health_changed.emit(health.current_hp, health.max_hp)
	hurtbox.invulnerable = false
	companion_state = CompanionState.FOLLOW
	if status_label != null:
		status_label.text = ""
	state_changed.emit(companion_state)


func _on_hurtbox_hit_received(incoming: Hitbox) -> void:
	if companion_state in [CompanionState.INCAPACITATED, CompanionState.DEAD]:
		return
	var source_pos: Vector2 = incoming.owner_node.global_position if incoming.owner_node != null else incoming.global_position
	var dealt: int = health.take_damage(incoming.damage, source_pos)
	if dealt > 0:
		_flash_timer = 0.14
		var away: Vector2 = (global_position - source_pos).normalized()
		_knockback_velocity = away * clampf(incoming.knockback_force, 0.0, 265.0) if not waiting else Vector2.ZERO
		if incoming.stagger_duration > 0.0 and companion_state != CompanionState.INCAPACITATED:
			hitbox.set_active(false)
			if slash_visual != null:
				slash_visual.visible = false
			companion_state = CompanionState.STAGGER
			_state_timer = incoming.stagger_duration


func _on_health_zero() -> void:
	if companion_state in [CompanionState.INCAPACITATED, CompanionState.DEAD]:
		return
	companion_state = CompanionState.INCAPACITATED
	_state_timer = revive_duration
	velocity = Vector2.ZERO
	hitbox.set_active(false)
	hurtbox.invulnerable = true
	if slash_visual != null:
		slash_visual.visible = false
	state_changed.emit(companion_state)


func _update_visuals() -> void:
	if body_visual == null:
		return
	if companion_state == CompanionState.INCAPACITATED:
		body_visual.color = Color(0.85, 0.55, 0.2, 0.75)
	elif _flash_timer > 0.0:
		body_visual.color = Color(1.0, 1.0, 1.0, 1.0)
	elif companion_state == CompanionState.STAGGER:
		body_visual.color = Color(0.95, 0.85, 0.35, 1.0)
	else:
		body_visual.color = _base_color
