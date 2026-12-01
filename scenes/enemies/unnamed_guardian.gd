class_name UnnamedGuardian
extends CharacterBody2D

signal boss_defeated

enum AIState { IDLE, CHASE, WINDUP, ATTACK, RECOVER, STAGGER, DEAD }

@export var move_speed: float = 68.0
@export var detection_radius: float = 210.0
@export var attack_trigger_range: float = 34.0
@export var xp_reward: int = 120
@export var primary_attack: AttackData
@export var rune_scene: PackedScene

var ai_state: AIState = AIState.IDLE
var phase_two: bool = false

var _target: Node2D = null
var _aim_dir: Vector2 = Vector2.DOWN
var _state_timer: float = 0.0
var _rune_cooldown: float = 2.6
var _knockback_velocity: Vector2 = Vector2.ZERO
var _flash_timer: float = 0.0
var _base_color: Color = Color(0.45, 0.24, 0.56, 1.0)

@onready var health: HealthComponent = $HealthComponent
@onready var hitbox: Hitbox = $HitboxPivot/Hitbox
@onready var hitbox_pivot: Node2D = $HitboxPivot
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var body_visual: Polygon2D = $BodyVisual
@onready var telegraph_visual: Polygon2D = $HitboxPivot/TelegraphVisual
@onready var slash_visual: Polygon2D = $HitboxPivot/SlashVisual


func _ready() -> void:
	add_to_group(&"enemy")
	add_to_group(&"boss")
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	if body_visual != null:
		_base_color = body_visual.color
	if hitbox != null:
		hitbox.owner_node = self
		hitbox.team = &"enemy"
		var attack_shape := RectangleShape2D.new()
		attack_shape.size = Vector2(30, 28)
		hitbox.collision_shape.shape = attack_shape
		hitbox.set_active(false)
	if hurtbox != null:
		hurtbox.team = &"enemy"
		var hurt_shape := CircleShape2D.new()
		hurt_shape.radius = 12.0
		(hurtbox.get_node(^"CollisionShape2D") as CollisionShape2D).shape = hurt_shape
		hurtbox.hit_received.connect(_on_hurtbox_hit_received)
	if health != null:
		health.died.connect(_on_died)
		health.health_changed.connect(_on_health_changed)
	if telegraph_visual != null:
		telegraph_visual.visible = false
	if slash_visual != null:
		slash_visual.visible = false


func _physics_process(delta: float) -> void:
	if ai_state == AIState.DEAD:
		return

	if _flash_timer > 0.0:
		_flash_timer = maxf(0.0, _flash_timer - delta)

	_find_target()
	if phase_two and _target != null and ai_state in [AIState.CHASE, AIState.RECOVER]:
		_rune_cooldown -= delta
		if _rune_cooldown <= 0.0:
			_rune_cooldown = 3.2
			_spawn_rune_under_target()

	match ai_state:
		AIState.IDLE:
			velocity = Vector2.ZERO
			if _target != null:
				ai_state = AIState.CHASE
		AIState.CHASE:
			_process_chase()
		AIState.WINDUP:
			_process_windup(delta)
		AIState.ATTACK:
			_process_attack(delta)
		AIState.RECOVER:
			_process_recover(delta)
		AIState.STAGGER:
			_process_stagger(delta)

	move_and_slide()
	if not _knockback_velocity.is_zero_approx():
		var bumped: bool = move_and_collide(_knockback_velocity * delta) != null
		_knockback_velocity = Vector2.ZERO if bumped else _knockback_velocity.move_toward(Vector2.ZERO, 1100.0 * delta)
	_update_visuals()


func _find_target() -> void:
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if players.is_empty():
		_target = null
		return
	var p: Node2D = players[0] as Node2D
	if p == null:
		_target = null
		return
	var ph: HealthComponent = p.get_node_or_null(^"HealthComponent") as HealthComponent
	if ph != null and ph.is_dead():
		_target = null
		return
	_target = null
	if global_position.distance_to(p.global_position) <= detection_radius and not hitbox.wall_between(global_position, p.global_position):
		_target = p


func _process_chase() -> void:
	if _target == null:
		ai_state = AIState.IDLE
		velocity = Vector2.ZERO
		return
	var to_target: Vector2 = _target.global_position - global_position
	if to_target.length() <= attack_trigger_range:
		_start_windup(to_target.normalized())
		return
	_aim_dir = to_target.normalized()
	var spd: float = move_speed * (1.22 if phase_two else 1.0)
	velocity = _aim_dir * spd


func _start_windup(dir: Vector2) -> void:
	if primary_attack == null:
		return
	ai_state = AIState.WINDUP
	_aim_dir = dir if dir.length_squared() > 0.01 else Vector2.DOWN
	_state_timer = primary_attack.startup_time * (0.85 if phase_two else 1.0)
	velocity = Vector2.ZERO
	hitbox_pivot.rotation = _aim_dir.angle()
	hitbox.position = Vector2(primary_attack.attack_range, 0.0)
	hitbox.configure_from_attack(primary_attack)
	hitbox.set_active(false)
	if telegraph_visual != null:
		telegraph_visual.visible = true


func _process_windup(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0.0:
		if telegraph_visual != null:
			telegraph_visual.visible = false
		ai_state = AIState.ATTACK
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
		ai_state = AIState.RECOVER
		_state_timer = primary_attack.recovery_time * (0.85 if phase_two else 1.0)


func _process_recover(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0.0:
		ai_state = AIState.CHASE if _target != null else AIState.IDLE


func _process_stagger(delta: float) -> void:
	velocity = velocity.move_toward(Vector2.ZERO, 800.0 * delta)
	_state_timer -= delta
	if _state_timer <= 0.0:
		ai_state = AIState.CHASE if _target != null else AIState.IDLE


func _spawn_rune_under_target() -> void:
	if rune_scene == null or _target == null or get_parent() == null:
		return
	var rune: Node2D = rune_scene.instantiate() as Node2D
	if rune != null:
		rune.global_position = _target.global_position
		get_parent().add_child(rune)


func on_parried(stun_duration: float) -> void:
	if ai_state == AIState.DEAD:
		return
	hitbox.set_active(false)
	if slash_visual != null:
		slash_visual.visible = false
	if telegraph_visual != null:
		telegraph_visual.visible = false
	ai_state = AIState.STAGGER
	_state_timer = stun_duration * 0.85
	_flash_timer = 0.2


func _on_health_changed(current: int, maximum: int) -> void:
	if not phase_two and current > 0 and float(current) <= float(maximum) * 0.5:
		phase_two = true
		_base_color = Color(0.68, 0.18, 0.42, 1.0)
		_rune_cooldown = 0.8


func _on_hurtbox_hit_received(incoming: Hitbox) -> void:
	if ai_state == AIState.DEAD:
		return
	var source_pos: Vector2 = incoming.owner_node.global_position if incoming.owner_node != null else incoming.global_position
	var dealt: int = health.take_damage(incoming.damage, source_pos)
	if dealt > 0:
		_flash_timer = 0.14
		var away: Vector2 = (global_position - source_pos).normalized()
		_knockback_velocity = away * clampf(incoming.knockback_force * 0.55, 0.0, 48.0)
		if incoming.owner_node != null:
			_target = incoming.owner_node


func _on_died() -> void:
	ai_state = AIState.DEAD
	velocity = Vector2.ZERO
	hitbox.set_active(false)
	hurtbox.invulnerable = true
	if slash_visual != null:
		slash_visual.visible = false
	if telegraph_visual != null:
		telegraph_visual.visible = false
	var col: CollisionShape2D = get_node_or_null(^"CollisionShape2D") as CollisionShape2D
	if col != null:
		col.set_deferred("disabled", true)

	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if not players.is_empty():
		var p: Node = players[0]
		var prog: ProgressionComponent = p.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
		if prog != null:
			prog.gain_xp(xp_reward)
			if p.has_method("apply_progression_stats"):
				p.call("apply_progression_stats")

	boss_defeated.emit()


func _update_visuals() -> void:
	if body_visual == null:
		return
	if ai_state == AIState.DEAD:
		body_visual.color = Color(0.25, 0.2, 0.28, 0.55)
	elif _flash_timer > 0.0:
		body_visual.color = Color(1.0, 1.0, 1.0, 1.0)
	elif ai_state == AIState.WINDUP:
		body_visual.color = Color(1.0, 0.72, 0.25, 1.0)
	elif ai_state == AIState.STAGGER:
		body_visual.color = Color(0.95, 0.9, 0.4, 1.0)
	else:
		body_visual.color = _base_color
