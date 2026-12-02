class_name VillagerNPC
extends CharacterBody2D

const PHASE_DUSK: int = 2
const PHASE_NIGHT: int = 3
const GUARD_SLASH: AttackData = preload("res://resources/attacks/konrad_slash.tres")
const GUARD_PATROL: Array[Vector2] = [Vector2(118, -14), Vector2(72, 53), Vector2(-50, 61), Vector2(-135, 18), Vector2(47, 0)]

signal dialogue_requested(speaker: String, line: String)

@export var npc_id: StringName = &"gerda"
@export var display_name: String = "Gerda"
@export var move_speed: float = 55.0
@export var interact_radius: float = 30.0
@export var work_position: Vector2 = Vector2(-45, 20)
@export var afternoon_position: Vector2 = Vector2.ZERO
@export var home_position: Vector2 = Vector2(-180, -45)
@export var work_stop: Vector2
@export var meeting_position: Vector2
@export var sprite_key: StringName = &"gerda"
@export var profession: String = ""
@export var guard_duty: bool = false
@export var patrol_points: Array[Vector2] = []
@export var extra_lines: PackedStringArray = []
var _talk_count: int = 0

@export var day_line: String = "As ervas da praça estão secando bem hoje. Cuidado nas ruínas no bosque ao nordeste."
@export var dusk_line: String = "Vamos nos reunir na praça até as lanternas serem acesas."

var is_sheltered: bool = false
var _goal_position: Vector2 = Vector2.ZERO
var _wants_shelter: bool = false
var _game_clock: Node
var routes: VillageRoutes
var _pause_left: float = 0.0
var _route_leg: int = 0
var _guard_attack_left: float = 0.0
var _guard_cooldown: float = 0.0
var _uses_afternoon_post: bool = false

@onready var body_col: CollisionShape2D = $CollisionShape2D
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var health: HealthComponent = $HealthComponent
@onready var guard_hitbox: Hitbox = get_node_or_null(^"GuardSwing/Hitbox") as Hitbox
@export var outfit_color: Color = Color("#65a880")
var _village_active: bool = true


func _ready() -> void:
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	collision_mask = VillageRoutes.WALLS
	add_to_group(&"npc")
	if hurtbox != null:
		hurtbox.team = &"player"
		hurtbox.hit_received.connect(_on_hurtbox_hit)
	health.died.connect(_enter_shelter)
	$BodyVisual.color = outfit_color
	($ActorArt as ActorArt).apply_sheet(sprite_key)
	if guard_hitbox != null:
		guard_hitbox.owner_node = self
		guard_hitbox.configure_from_attack(GUARD_SLASH)
	_game_clock = get_node_or_null(^"/root/GameClock")
	if _game_clock != null:
		_game_clock.connect("phase_changed", _on_phase_changed)
		_apply_phase(int(_game_clock.get("current_phase")))
		if afternoon_position != Vector2.ZERO:
			_game_clock.connect("time_updated", _on_time_updated)
			_on_time_updated(float(_game_clock.get("current_hour")))


func set_village_active(active: bool) -> void:
	_village_active = active
	visible = active and not is_sheltered
	hurtbox.invulnerable = not visible
	body_col.set_deferred("disabled", not visible)
	if not active:
		_guard_attack_left = 0.0
		_set_guard_swing(false)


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

	if guard_duty and _defend_village(delta):
		return
	if global_position.distance_squared_to(_goal_position) <= 36.0:
		velocity = Vector2.ZERO
		if _wants_shelter:
			_enter_shelter()
		else:
			_next_routine_stop(delta)
		return
	_walk_to(_goal_position, move_speed)


func _walk_to(destination: Vector2, speed: float) -> void:
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null:
		speed *= world.community.recovery_speed(String(npc_id))
	var direction: Vector2 = routes.direction(self, destination) if routes != null else global_position.direction_to(destination)
	velocity = direction * speed
	move_and_slide()


func _next_routine_stop(delta: float) -> void:
	var phase: int = int(_game_clock.get("current_phase")) if _game_clock != null else 1
	if not guard_duty and phase == PHASE_DUSK:
		return
	_pause_left -= delta
	if _pause_left > 0.0:
		return
	if guard_duty:
		_pause_left = 0.75
		var patrol: Array[Vector2] = patrol_points if not patrol_points.is_empty() else GUARD_PATROL
		_route_leg = (_route_leg + 1) % patrol.size()
		_goal_position = patrol[_route_leg]
	elif not _uses_afternoon_post and work_stop != Vector2.ZERO:
		_route_leg = 1 - _route_leg
		_pause_left = 2.5 if _route_leg == 1 else 4.0
		_goal_position = work_stop if _route_leg == 1 else work_position


func _defend_village(delta: float) -> bool:
	if guard_hitbox == null:
		return false
	if _guard_attack_left > 0.0:
		_guard_attack_left = maxf(0.0, _guard_attack_left - delta)
		_set_guard_swing(_guard_attack_left > 0.0 and _guard_attack_left <= GUARD_SLASH.active_time)
		return true
	_guard_cooldown = maxf(0.0, _guard_cooldown - delta)
	var enemy: Node2D
	var closest: float = 230.0
	for candidate: Node2D in get_tree().get_nodes_in_group(&"night_shade"):
		if candidate.is_queued_for_deletion():
			continue
		var distance: float = global_position.distance_to(candidate.global_position)
		if distance < closest:
			closest = distance
			enemy = candidate
	if enemy == null:
		return false
	if closest <= 24.0 and not guard_hitbox.wall_between(global_position, enemy.global_position):
		velocity = Vector2.ZERO
		if _guard_cooldown <= 0.0:
			var direction: Vector2 = global_position.direction_to(enemy.global_position)
			($ActorArt as ActorArt).face(direction)
			$GuardSwing.rotation = direction.angle()
			_guard_attack_left = GUARD_SLASH.startup_time + GUARD_SLASH.active_time
			_guard_cooldown = 0.30
	else:
		_walk_to(enemy.global_position, move_speed * 1.55)
	return true


func _set_guard_swing(active: bool) -> void:
	if guard_hitbox != null and guard_hitbox.is_active != active:
		guard_hitbox.set_active(active)
		$GuardSwing/Slash.visible = active


func _on_phase_changed(new_phase: int) -> void:
	_apply_phase(new_phase)


func _on_hurtbox_hit(attack: Hitbox) -> void:
	health.take_damage(attack.damage)
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world != null:
		world.community.assess(self)


func _on_time_updated(hour: float) -> void:
	if afternoon_position == Vector2.ZERO: return
	var afternoon: bool = hour >= 11.0 and hour < 15.0
	if afternoon == _uses_afternoon_post:
		return
	_uses_afternoon_post = afternoon
	if not is_sheltered and int(_game_clock.get("current_phase")) < PHASE_DUSK:
		_goal_position = afternoon_position if afternoon else work_position


func _apply_phase(phase: int) -> void:
	if health.is_dead() and phase in [PHASE_DUSK, PHASE_NIGHT]:
		return
	if phase == PHASE_NIGHT and not guard_duty:
		_wants_shelter = true
		_goal_position = home_position
	elif phase == PHASE_DUSK and not guard_duty:
		_wants_shelter = false
		_goal_position = meeting_position
	else:
		_wants_shelter = false
		if health.is_dead():
			global_position = work_position if guard_duty else home_position
			health.current_hp = health.max_hp
			health.health_changed.emit(health.current_hp, health.max_hp)
		_exit_shelter()
		_pause_left = 1.0 if guard_duty else 3.0
		_route_leg = 0
		_goal_position = afternoon_position if _uses_afternoon_post else work_position


func _enter_shelter() -> void:
	is_sheltered = true
	_guard_attack_left = 0.0
	_set_guard_swing(false)
	velocity = Vector2.ZERO
	visible = false
	if hurtbox != null:
		hurtbox.invulnerable = true
	if body_col != null:
		body_col.set_deferred("disabled", true)


func _exit_shelter() -> void:
	is_sheltered = false
	visible = _village_active
	if hurtbox != null:
		hurtbox.invulnerable = not _village_active
	if body_col != null:
		body_col.set_deferred("disabled", not _village_active)
