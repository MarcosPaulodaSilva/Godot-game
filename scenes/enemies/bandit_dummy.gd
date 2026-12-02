class_name BanditDummy
extends CharacterBody2D

enum AIState { IDLE, CHASE, WINDUP, ATTACK, RECOVER, STAGGER, RETURN, DEAD }

const RAID_ROUTE: Array[Vector2] = [Vector2(-90, 41), Vector2(25, 62), Vector2(104, 7)]
const HIT_RECOIL_SPEED: float = 70.0

@export var move_speed: float = 78.0
@export var detection_radius: float = 155.0
@export var leash_radius: float = 250.0
@export var attack_trigger_range: float = 26.0
@export var perception_interval: float = 0.15
@export var xp_reward: int = 35
@export var creature_id: String = "bandit"
@export var primary_attack: AttackData

var ai_state: AIState = AIState.IDLE
var routes: VillageRoutes
var raid_leg: int = -1
var _player_helped: bool = false
var _spawn_position: Vector2 = Vector2.ZERO
var _target: Node2D = null
var _last_known_pos: Vector2 = Vector2.ZERO
var _has_last_known: bool = false
var _aim_dir: Vector2 = Vector2.DOWN
var _state_timer: float = 0.0
var _perception_timer: float = 0.0
var _knockback_velocity: Vector2 = Vector2.ZERO
var _flash_timer: float = 0.0
var _base_color: Color = Color(0.76, 0.25, 0.25, 1.0)

@onready var health: HealthComponent = $HealthComponent
@onready var hitbox: Hitbox = $HitboxPivot/Hitbox
@onready var hitbox_pivot: Node2D = $HitboxPivot
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var body_visual: Polygon2D = $BodyVisual
@onready var slash_visual: Polygon2D = $HitboxPivot/SlashVisual
@onready var telegraph_visual: Polygon2D = $HitboxPivot/TelegraphVisual


func _ready() -> void:
	add_to_group(&"enemy")
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	if raid_leg >= 0:
		collision_mask = VillageRoutes.WALLS
	_spawn_position = global_position
	if body_visual != null:
		_base_color = body_visual.color
	if hitbox != null:
		hitbox.owner_node = self
		hitbox.team = &"enemy"
		hitbox.set_active(false)
	if hurtbox != null:
		hurtbox.team = &"enemy"
		hurtbox.hit_received.connect(_on_hurtbox_hit_received)
	if health != null:
		health.died.connect(_on_died)
	if slash_visual != null:
		slash_visual.visible = false
	if telegraph_visual != null:
		telegraph_visual.visible = false


func _physics_process(delta: float) -> void:
	if ai_state == AIState.DEAD:
		return

	if _flash_timer > 0.0:
		_flash_timer = maxf(0.0, _flash_timer - delta)

	_perception_timer -= delta
	if _perception_timer <= 0.0:
		_perception_timer = perception_interval
		_update_perception()

	match ai_state:
		AIState.IDLE:
			if raid_leg >= 0:
				_march_through_village()
			else:
				velocity = velocity.move_toward(Vector2.ZERO, 800.0 * delta)
		AIState.CHASE:
			_process_chase(delta)
		AIState.WINDUP:
			_process_windup(delta)
		AIState.ATTACK:
			_process_attack(delta)
		AIState.RECOVER:
			_process_recover(delta)
		AIState.STAGGER:
			_process_stagger(delta)
		AIState.RETURN:
			_process_return(delta)

	move_and_slide()
	if not _knockback_velocity.is_zero_approx():
		var bumped: bool = move_and_collide(_knockback_velocity * delta) != null
		_knockback_velocity = Vector2.ZERO if bumped else _knockback_velocity.move_toward(Vector2.ZERO, 1100.0 * delta)
	_update_visuals()


func _update_perception() -> void:
	if ai_state in [AIState.WINDUP, AIState.ATTACK, AIState.STAGGER]:
		return

	if raid_leg < 0 and global_position.distance_to(_spawn_position) > leash_radius:
		_target = null
		_has_last_known = false
		ai_state = AIState.RETURN
		return

	_target = _nearest_visible_target()
	if _target != null:
		_last_known_pos = _target.global_position
		_has_last_known = true
		if ai_state == AIState.IDLE or ai_state == AIState.RETURN:
			ai_state = AIState.CHASE


func _nearest_visible_target() -> Node2D:
	var groups: Array[StringName] = [&"player", &"companion"]
	if raid_leg >= 0:
		groups.append(&"npc")
	var closest: float = detection_radius
	var target: Node2D
	for group: StringName in groups:
		for actor: Node2D in get_tree().get_nodes_in_group(group):
			if not actor.is_visible_in_tree() or actor.is_queued_for_deletion():
				continue
			var actor_health: HealthComponent = actor.get_node_or_null(^"HealthComponent") as HealthComponent
			var actor_hurtbox: Hurtbox = actor.get_node_or_null(^"Hurtbox") as Hurtbox
			var distance: float = global_position.distance_to(actor.global_position)
			var allowed: bool = actor.global_position.length() <= 270.0 if raid_leg >= 0 else _spawn_position.distance_to(actor.global_position) <= leash_radius
			if allowed and distance < closest and actor_health != null and not actor_health.is_dead() and actor_hurtbox != null and not actor_hurtbox.invulnerable and _has_line_of_sight(actor):
				closest = distance
				target = actor
	return target


func _find_player() -> Node2D:
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if players.is_empty():
		return null
	var candidate: Node2D = players[0] as Node2D
	if candidate == null:
		return null
	var candidate_health: HealthComponent = candidate.get_node_or_null(^"HealthComponent") as HealthComponent
	if candidate_health != null and candidate_health.is_dead():
		return null
	return candidate


func _has_line_of_sight(target_node: Node2D) -> bool:
	var space_state: PhysicsDirectSpaceState2D = get_world_2d().direct_space_state
	if space_state == null:
		return true
	var query := PhysicsRayQueryParameters2D.create(global_position, target_node.global_position, VillageRoutes.WALLS)
	var hit: Dictionary = space_state.intersect_ray(query)
	return hit.is_empty()


func _process_chase(_delta: float) -> void:
	if not is_instance_valid(_target) or (raid_leg < 0 and _spawn_position.distance_to(_target.global_position) > leash_radius):
		_target = null
	if _target != null:
		_last_known_pos = _target.global_position
		var to_target: Vector2 = _target.global_position - global_position
		if to_target.length() <= attack_trigger_range and _has_line_of_sight(_target):
			_start_windup(to_target.normalized())
			return
		_walk_toward(_target.global_position, move_speed)
	elif _has_last_known:
		var to_last: Vector2 = _last_known_pos - global_position
		if to_last.length() <= 10.0:
			_has_last_known = false
			ai_state = AIState.RETURN
			return
		_walk_toward(_last_known_pos, move_speed * 0.85)
		if velocity.is_zero_approx():
			_has_last_known = false
			ai_state = AIState.RETURN
	else:
		ai_state = AIState.RETURN


func _start_windup(dir: Vector2) -> void:
	if primary_attack == null:
		return
	ai_state = AIState.WINDUP
	_aim_dir = dir if dir.length_squared() > 0.01 else Vector2.DOWN
	_state_timer = primary_attack.startup_time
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
		_state_timer = primary_attack.recovery_time


func _process_recover(delta: float) -> void:
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0.0:
		ai_state = AIState.CHASE if _target != null or _has_last_known else AIState.RETURN


func _process_stagger(delta: float) -> void:
	velocity = velocity.move_toward(Vector2.ZERO, 800.0 * delta)
	_state_timer -= delta
	if _state_timer <= 0.0:
		ai_state = AIState.CHASE if _target != null else AIState.RETURN


func _process_return(_delta: float) -> void:
	if raid_leg >= 0:
		_march_through_village()
		return
	var to_spawn: Vector2 = _spawn_position - global_position
	if to_spawn.length() <= 6.0:
		global_position = _spawn_position
		velocity = Vector2.ZERO
		ai_state = AIState.IDLE
		return
	_walk_toward(_spawn_position, move_speed * 0.85)


func _march_through_village() -> void:
	if global_position.distance_squared_to(RAID_ROUTE[raid_leg]) <= 64.0:
		raid_leg = (raid_leg + 1) % RAID_ROUTE.size()
	_walk_toward(RAID_ROUTE[raid_leg], move_speed)


func _walk_toward(destination: Vector2, speed: float) -> void:
	var direction: Vector2 = routes.direction(self, destination) if routes != null else global_position.direction_to(destination)
	velocity = direction * speed
	if not direction.is_zero_approx():
		_aim_dir = direction


func on_parried(stun_duration: float) -> void:
	if ai_state == AIState.DEAD:
		return
	hitbox.set_active(false)
	if slash_visual != null:
		slash_visual.visible = false
	if telegraph_visual != null:
		telegraph_visual.visible = false
	ai_state = AIState.STAGGER
	_state_timer = stun_duration
	_flash_timer = 0.2


func _on_hurtbox_hit_received(incoming: Hitbox) -> void:
	if ai_state == AIState.DEAD:
		return
	var source_pos: Vector2 = incoming.owner_node.global_position if incoming.owner_node != null else incoming.global_position
	if incoming.owner_node is Player or incoming.owner_node is KonradCompanion:
		_player_helped = true
	var dealt: int = health.take_damage(incoming.damage, source_pos)
	if dealt > 0:
		_flash_timer = 0.14
		var away: Vector2 = (global_position - source_pos).normalized()
		_knockback_velocity = away * clampf(incoming.knockback_force, 0.0, HIT_RECOIL_SPEED)
		if incoming.owner_node != null:
			_target = incoming.owner_node
			_last_known_pos = _target.global_position
			_has_last_known = true
		if incoming.stagger_duration > 0.0 and ai_state != AIState.DEAD:
			hitbox.set_active(false)
			if slash_visual != null:
				slash_visual.visible = false
			if telegraph_visual != null:
				telegraph_visual.visible = false
			ai_state = AIState.STAGGER
			_state_timer = incoming.stagger_duration


func spawn_position() -> Vector2:
	return _spawn_position


func restore_camp_state(defeated: bool) -> void:
	if defeated == health.is_dead():
		return
	health.current_hp = 0 if defeated else health.max_hp
	health.health_changed.emit(health.current_hp, health.max_hp)
	_set_defeated_state(defeated)
	if not defeated:
		global_position = _spawn_position
		_target = null
		_has_last_known = false
		_perception_timer = 0.0
		_flash_timer = 0.0
	_update_visuals()


func _on_died() -> void:
	_set_defeated_state(true)
	if raid_leg >= 0 and not _player_helped:
		return
	var player: Node2D = _find_player()
	if player != null:
		var world: MainWorld = get_tree().current_scene as MainWorld
		if world != null:
			world.chronicle.record_kill("shade" if raid_leg >= 0 else creature_id)
		var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
		if prog != null:
			prog.gain_xp(xp_reward)
			if player.has_method("apply_progression_stats"):
				player.call("apply_progression_stats")


func _set_defeated_state(defeated: bool) -> void:
	ai_state = AIState.DEAD if defeated else AIState.IDLE
	velocity = Vector2.ZERO
	_knockback_velocity = Vector2.ZERO
	hitbox.set_active(false)
	hurtbox.invulnerable = defeated
	if slash_visual != null:
		slash_visual.visible = false
	if telegraph_visual != null:
		telegraph_visual.visible = false
	var body_col: CollisionShape2D = get_node_or_null(^"CollisionShape2D") as CollisionShape2D
	if body_col != null:
		body_col.set_deferred("disabled", defeated)


func _update_visuals() -> void:
	if body_visual == null:
		return
	if ai_state == AIState.DEAD:
		body_visual.color = Color(0.28, 0.22, 0.22, 0.55)
		return
	if _flash_timer > 0.0:
		body_visual.color = Color(1.0, 1.0, 1.0, 1.0)
	elif ai_state == AIState.WINDUP:
		body_visual.color = Color(1.0, 0.72, 0.2, 1.0)
	elif ai_state == AIState.STAGGER:
		body_visual.color = Color(0.95, 0.9, 0.35, 1.0)
	else:
		body_visual.color = _base_color
