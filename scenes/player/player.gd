class_name Player
extends CharacterBody2D

signal combat_feedback(label: String, color: Color)

enum State { MOVE, ATTACK, BLOCK, DODGE, STAGGER, DEAD }
enum AttackPhase { STARTUP, ACTIVE, RECOVERY }

@export var walk_speed: float = 120.0
@export var run_speed: float = 195.0
@export var run_stamina_per_sec: float = 14.0
@export var acceleration: float = 1400.0
@export var friction: float = 1600.0
@export var primary_attack: AttackData
@export var dodge_speed: float = 320.0
@export var dodge_duration: float = 0.24
@export var dodge_iframes: float = 0.18
@export var dodge_stamina_cost: float = 20.0
@export var base_defense: int = 0
@export var parry_window: float = 0.18
@export var base_stamina_regen: float = 28.0
@export var riposte_window: float = 1.35
@export var parry_stun_duration: float = 1.1
@export var rescue_position: Vector2 = Vector2(-20, 40)
var combat_permitted: bool = true

var move_direction: Vector2 = Vector2.ZERO
var aim_direction: Vector2 = Vector2.DOWN
var facing_direction: Vector2 = Vector2.DOWN
var attack_direction: Vector2 = Vector2.DOWN
var shot_direction: Vector2 = Vector2.DOWN
var shot_pose_left: float = 0.0
var is_running: bool = false

var state: State = State.MOVE
var attack_phase: AttackPhase = AttackPhase.STARTUP
var riposte_timer: float = 0.0
var ranged_mode: bool = false
var last_bow_id: StringName = &"shortbow"
var last_melee_weapon_id: StringName = &"iron_sword"

@onready var health: HealthComponent = $HealthComponent
@onready var stamina: StaminaComponent = $StaminaComponent
@onready var inventory: InventoryComponent = $InventoryComponent
@onready var progression: ProgressionComponent = $ProgressionComponent
@onready var hitbox: Hitbox = $HitboxPivot/Hitbox
@onready var hitbox_pivot: Node2D = $HitboxPivot
@onready var hurtbox: Hurtbox = $Hurtbox
@onready var slash_visual: Node2D = $ActorArt/SwingTrail

var _using_mouse_aim: bool = true
var _state_timer: float = 0.0
var _block_elapsed: float = 0.0
var _dodge_dir: Vector2 = Vector2.DOWN
var _knockback_velocity: Vector2 = Vector2.ZERO
var _buffered_action: StringName = &""
var _buffer_time: float = 0.0
var _flash_timer: float = 0.0
var _bow_cooldown: float = 0.0
var _pulse_cooldown: float = 0.0

const MAX_KNOCKBACK_SPEED: float = 265.0
const KNOCKBACK_DECELERATION: float = 1100.0
const ABILITY_HITBOX_SCRIPT: Script = preload("res://scenes/player/player_ability_hitbox.gd")


func _ready() -> void:
	add_to_group(&"player")
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	if hitbox != null:
		hitbox.owner_node = self
		hitbox.team = &"player"
		hitbox.set_active(false)
	if hurtbox != null:
		hurtbox.team = &"player"
		hurtbox.hit_received.connect(_on_hurtbox_hit_received)
	if health != null:
		health.died.connect(_on_died)
	if stamina != null:
		stamina.guard_broken.connect(_on_guard_broken)
	if inventory != null:
		inventory.weapon_equipped.connect(_on_weapon_equipped)
		inventory.armor_changed.connect(apply_progression_stats)
		_on_weapon_equipped(inventory.get_equipped_weapon())
	else:
		apply_progression_stats()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		_using_mouse_aim = true


func _physics_process(delta: float) -> void:
	if state == State.DEAD:
		return

	_update_timers(delta)
	_update_move_input()
	_update_aim()
	_buffer_combat_inputs()
	if state == State.MOVE and combat_permitted:
		if Input.is_action_just_pressed("weapon_mode"):
			_toggle_weapon_mode()
		elif Input.is_action_just_pressed("ability_pulse"):
			_cast_arcane_pulse()

	match state:
		State.MOVE:
			_process_move_state(delta)
		State.ATTACK:
			_process_attack_state(delta)
		State.BLOCK:
			_process_block_state(delta)
		State.DODGE:
			_process_dodge_state(delta)
		State.STAGGER:
			_process_stagger_state(delta)

	move_and_slide()
	# Keep the impact separate from movement so it cannot build up every frame.
	if not _knockback_velocity.is_zero_approx():
		var collision: KinematicCollision2D = move_and_collide(_knockback_velocity * delta)
		if collision != null:
			_knockback_velocity = Vector2.ZERO
		else:
			_knockback_velocity = _knockback_velocity.move_toward(Vector2.ZERO, KNOCKBACK_DECELERATION * delta)


func _update_timers(delta: float) -> void:
	_buffer_time = maxf(0.0, _buffer_time - delta)
	if _buffer_time == 0.0:
		_buffered_action = &""
	_bow_cooldown = maxf(0.0, _bow_cooldown - delta)
	shot_pose_left = maxf(0.0, shot_pose_left - delta)
	_pulse_cooldown = maxf(0.0, _pulse_cooldown - delta)
	if riposte_timer > 0.0:
		riposte_timer = maxf(0.0, riposte_timer - delta)
	if _flash_timer > 0.0:
		_flash_timer = maxf(0.0, _flash_timer - delta)


func _update_move_input() -> void:
	move_direction = Input.get_vector("move_left", "move_right", "move_up", "move_down")


func _update_aim() -> void:
	var right_stick := Vector2(
		Input.get_joy_axis(0, JOY_AXIS_RIGHT_X),
		Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)
	)
	if right_stick.length() > 0.25:
		_using_mouse_aim = false
		aim_direction = right_stick.normalized()
	elif _using_mouse_aim:
		var to_mouse: Vector2 = get_global_mouse_position() - global_position
		if to_mouse.length_squared() > 4.0:
			aim_direction = to_mouse.normalized()
	elif move_direction.length_squared() > 0.01:
		aim_direction = move_direction.normalized()

	if move_direction.length_squared() > 0.01:
		facing_direction = move_direction.normalized()


func _buffer_combat_inputs() -> void:
	if not combat_permitted:
		return
	if Input.is_action_just_pressed("attack"):
		_buffered_action = &"attack"
		_buffer_time = 0.18
	elif Input.is_action_just_pressed("dodge"):
		_buffered_action = &"dodge"
		_buffer_time = 0.18


func _process_move_state(delta: float) -> void:
	hurtbox.invulnerable = false
	stamina.regen_paused = false

	if combat_permitted and Input.is_action_pressed("block"):
		_enter_block()
		return
	if combat_permitted and (_buffered_action == &"dodge" or Input.is_action_just_pressed("dodge")):
		_buffered_action = &""
		if _try_enter_dodge():
			return
	if combat_permitted and (_buffered_action == &"attack" or Input.is_action_just_pressed("attack")):
		_buffered_action = &""
		if _try_enter_attack():
			return

	var wants_run: bool = Input.is_action_pressed("run") and move_direction.length_squared() > 0.01
	is_running = wants_run and stamina.consume(run_stamina_per_sec * delta)
	var target_speed: float = run_speed if is_running else walk_speed

	if move_direction.length_squared() > 0.0:
		velocity = velocity.move_toward(move_direction * target_speed, acceleration * delta)
	else:
		velocity = velocity.move_toward(Vector2.ZERO, friction * delta)


func _try_enter_attack() -> bool:
	if ranged_mode:
		return _cast_bow()
	if primary_attack == null or inventory.get_equipped_weapon() == null:
		return false
	if not stamina.consume(maxf(7.0, primary_attack.stamina_cost - progression.dex * 0.12)):
		return false

	state = State.ATTACK
	attack_phase = AttackPhase.STARTUP
	_state_timer = primary_attack.startup_time
	stamina.regen_paused = true

	var is_riposte: bool = riposte_timer > 0.0
	var dmg_mult: float = 1.35 if is_riposte else 1.0
	var stagger_bonus: float = 0.35 if is_riposte else 0.0
	if is_riposte:
		riposte_timer = 0.0
		combat_feedback.emit("RIPOSTE!", Color(1.0, 0.85, 0.2))

	attack_direction = aim_direction
	hitbox_pivot.rotation = attack_direction.angle()
	hitbox.position = Vector2(primary_attack.attack_range, 0.0)
	hitbox.configure_from_attack(primary_attack, dmg_mult, stagger_bonus)
	if progression != null:
		hitbox.damage += progression.get_damage_bonus() + int(inventory.get_equipment_totals().damage)
	var crit_chance: float = float(inventory.get_equipment_totals().crit)
	if randf() < clampf(crit_chance, 0.0, 0.75):
		hitbox.damage = roundi(float(hitbox.damage) * 1.5)
	hitbox.set_active(false)
	return true


func _process_attack_state(delta: float) -> void:
	velocity = velocity.move_toward(Vector2.ZERO, friction * 1.4 * delta)
	_state_timer -= delta

	match attack_phase:
		AttackPhase.STARTUP:
			if _state_timer <= 0.0:
				attack_phase = AttackPhase.ACTIVE
				_state_timer = primary_attack.active_time
				hitbox.set_active(true)
				_play_effect(&"swing")
		AttackPhase.ACTIVE:
			if _state_timer <= 0.0:
				attack_phase = AttackPhase.RECOVERY
				_state_timer = primary_attack.recovery_time
				hitbox.set_active(false)
		AttackPhase.RECOVERY:
			if _buffered_action == &"dodge" and _try_enter_dodge():
				_buffered_action = &""
				return
			if _state_timer <= 0.0:
				state = State.MOVE
				stamina.regen_paused = false
				if _buffered_action == &"attack":
					_buffered_action = &""
					_try_enter_attack()


func _enter_block() -> void:
	state = State.BLOCK
	_block_elapsed = 0.0
	stamina.regen_paused = true


func _process_block_state(delta: float) -> void:
	_block_elapsed += delta
	if not Input.is_action_pressed("block"):
		_exit_block()
		return
	if _buffered_action == &"dodge" or Input.is_action_just_pressed("dodge"):
		_buffered_action = &""
		_exit_block()
		_try_enter_dodge()
		return

	var target_vel: Vector2 = move_direction * (walk_speed * 0.45)
	velocity = velocity.move_toward(target_vel, acceleration * delta)


func _exit_block() -> void:
	state = State.MOVE
	stamina.regen_paused = false


func _try_enter_dodge() -> bool:
	var equipment: Dictionary = inventory.get_equipment_totals()
	if not stamina.consume(maxf(8.0, dodge_stamina_cost - float(equipment.dodge_stamina) - progression.dex * 0.4)):
		return false
	state = State.DODGE
	_state_timer = dodge_duration
	_dodge_dir = move_direction.normalized() if move_direction.length_squared() > 0.01 else aim_direction.normalized()
	stamina.regen_paused = true
	hurtbox.invulnerable = true
	hitbox.set_active(false)
	if slash_visual != null:
		slash_visual.visible = false
	return true


func _cast_bow() -> bool:
	if _bow_cooldown > 0.0 or not stamina.consume(14.0):
		return false
	_bow_cooldown = 0.6
	shot_direction = aim_direction
	shot_pose_left = 0.21
	var equipment: Dictionary = inventory.get_equipment_totals()
	var damage: int = 14 + progression.get_damage_bonus() + int(equipment.damage)
	var crit: float = float(equipment.crit)
	if randf() < clampf(crit, 0.0, 0.75):
		damage = roundi(float(damage) * 1.5)
	_spawn_ability_hitbox(aim_direction, 520.0, 0.9, 5.0, damage, 110.0, 0.08, 12.0)
	_play_effect(&"arrow")
	combat_feedback.emit("Flecha", Color(0.92, 0.84, 0.61))
	return true


func _toggle_weapon_mode() -> bool:
	var want_bow: bool = not ranged_mode
	var preferred: StringName = last_bow_id if want_bow else last_melee_weapon_id
	var preferred_item: ItemData = inventory.find_item(preferred)
	var equipped: bool = preferred_item != null and (preferred_item.weapon_type == ItemData.WeaponType.BOW) == want_bow and inventory.equip_weapon(preferred)
	if not equipped:
		for item in inventory.catalog:
			if item.category == ItemData.Category.WEAPON and (item.weapon_type == ItemData.WeaponType.BOW) == want_bow and inventory.equip_weapon(item.id):
				equipped = true
				break
	if not equipped:
		combat_feedback.emit("Você não tem um arco" if want_bow else "Você não tem uma arma corpo a corpo", Color(0.9, 0.6, 0.4))
		return false
	combat_feedback.emit("Modo arco" if ranged_mode else "Modo corpo a corpo", Color(0.92, 0.84, 0.61))
	return true


func _cast_arcane_pulse() -> void:
	if _pulse_cooldown > 0.0 or not stamina.consume(28.0):
		return
	_pulse_cooldown = 7.0
	_spawn_ability_hitbox(Vector2.ZERO, 0.0, 0.16, 44.0, 16, 210.0, 0.25, 18.0)
	combat_feedback.emit("Pulso Arcano", Color(0.55, 0.78, 1.0))


func _spawn_ability_hitbox(direction: Vector2, speed: float, duration: float, radius: float, damage: int, knockback: float, stagger: float, offset: float) -> void:
	var scene: Node = get_tree().current_scene
	if scene == null:
		return
	var ability := Area2D.new()
	ability.set_script(ABILITY_HITBOX_SCRIPT)
	ability.call("configure_ability", direction, speed, duration, radius, damage, knockback, stagger)
	scene.add_child(ability)
	ability.global_position = global_position
	if offset > 0 and direction != Vector2.ZERO and not ability.call("wall_between", global_position, global_position + direction.normalized() * offset):
		ability.global_position += direction.normalized() * offset


func _process_dodge_state(delta: float) -> void:
	_state_timer -= delta
	var elapsed: float = dodge_duration - _state_timer
	hurtbox.invulnerable = elapsed <= dodge_iframes
	velocity = _dodge_dir * dodge_speed
	if _state_timer <= 0.0:
		hurtbox.invulnerable = false
		stamina.regen_paused = false
		state = State.MOVE


func _enter_stagger(duration: float) -> void:
	state = State.STAGGER
	_state_timer = duration
	hitbox.set_active(false)
	if slash_visual != null:
		slash_visual.visible = false
	hurtbox.invulnerable = false
	stamina.regen_paused = false


func _process_stagger_state(delta: float) -> void:
	velocity = velocity.move_toward(Vector2.ZERO, friction * delta)
	_state_timer -= delta
	if _state_timer <= 0.0:
		state = State.MOVE


func _on_hurtbox_hit_received(incoming: Hitbox) -> void:
	if state == State.DEAD:
		return

	var force: float = clampf(incoming.knockback_force, 0.0, MAX_KNOCKBACK_SPEED)
	var source_pos: Vector2 = incoming.get_hit_origin()
	var incoming_damage: int = incoming.damage
	if incoming.arcane:
		incoming_damage = maxi(1, roundi(incoming_damage * (1.0 - clampf(float(inventory.get_equipment_totals().ward), 0.0, 0.6))))
	var away_dir: Vector2 = (global_position - source_pos).normalized()
	if away_dir.length_squared() < 0.01:
		away_dir = -aim_direction

	if state == State.BLOCK:
		if _block_elapsed <= effective_parry_window():
			riposte_timer = riposte_window
			_flash_timer = 0.16
			_play_effect(&"parry")
			combat_feedback.emit("PARRY!", Color(0.4, 0.95, 1.0))
			if incoming.owner_node != null and incoming.owner_node.has_method("on_parried"):
				incoming.owner_node.call("on_parried", parry_stun_duration)
			return

		var held: bool = stamina.absorb_block_hit(maxf(8.0, incoming.block_stamina_cost - progression.vig * 0.3 - float(inventory.get_equipment_totals().block)))
		if held:
			_knockback_velocity = away_dir * (force * 0.35)
			_play_effect(&"guard")
			combat_feedback.emit("BLOCK", Color(0.8, 0.85, 0.95))
			return
		_knockback_velocity = away_dir * force
		health.take_damage(maxi(1, incoming_damage / 2 - base_defense - int(inventory.get_equipment_totals().defense)), source_pos)
		return

	var defense: int = base_defense + int(inventory.get_equipment_totals().defense)
	var dealt: int = health.take_damage(maxi(1, incoming_damage - defense), source_pos)
	if dealt > 0:
		_play_effect(&"hurt")
		_flash_timer = 0.14
		_knockback_velocity = away_dir * force
		combat_feedback.emit("-%d" % dealt, Color(1.0, 0.35, 0.35))
		if incoming.stagger_duration > 0.0 and state != State.DEAD:
			_enter_stagger(incoming.stagger_duration)


func _on_guard_broken() -> void:
	if state == State.DEAD:
		return
	combat_feedback.emit("GUARD BREAK!", Color(1.0, 0.45, 0.2))
	_enter_stagger(0.55)


func _on_died() -> void:
	state = State.DEAD
	velocity = Vector2.ZERO
	hitbox.set_active(false)
	hurtbox.invulnerable = true
	if slash_visual != null:
		slash_visual.visible = false
	combat_feedback.emit("DERROTADO...", Color(0.9, 0.2, 0.2))
	get_tree().create_timer(0.8).timeout.connect(func() -> void:
		if is_instance_valid(self) and state == State.DEAD:
			var main_node: Node = get_tree().current_scene
			if main_node is MainWorld and main_node.reference_campaign.active():
				main_node.reference_campaign.rescue()
				return
			if main_node != null and main_node.has_method("exit_crypt") and bool(main_node.get("in_dungeon")):
				main_node.call("exit_crypt")
			DeathResolver.resolve_overworld_death(self, rescue_position)
	)


func _play_effect(id: StringName) -> void:
	var audio: Node = get_node_or_null(^"/root/GameAudio")
	if audio != null:
		audio.call("effect", id)


func clear_in_flight_attacks() -> void:
	for hazard: Node in get_tree().get_nodes_in_group(&"transient_hazard"):
		var ability: PlayerAbilityHitbox = hazard as PlayerAbilityHitbox
		if ability != null and ability.owner_node == self:
			ability.set_active(false)
			ability.queue_free()


func reset_combat_state() -> void:
	_enter_stagger(0.0)
	state = State.MOVE
	_buffered_action = &""
	_buffer_time = 0.0
	riposte_timer = 0.0
	_knockback_velocity = Vector2.ZERO
	velocity = Vector2.ZERO
	shot_pose_left = 0.0
	is_running = false


func apply_progression_stats() -> void:
	var equipment: Dictionary = inventory.get_equipment_totals() if inventory != null else {"hp": 0, "stamina": 0.0}
	var max_hp_value: int = progression.get_max_hp() if progression != null else health.max_hp
	var max_stamina_value: float = progression.get_max_stamina() if progression != null else stamina.max_stamina
	if health != null:
		health.max_hp = max_hp_value + int(equipment.hp)
		health.current_hp = mini(health.current_hp, health.max_hp)
		health.health_changed.emit(health.current_hp, health.max_hp)
	if stamina != null:
		stamina.regen_rate = base_stamina_regen + progression.vig * 1.5 + float(equipment.get("stamina_regen", 0.0))
		stamina.max_stamina = max_stamina_value + float(equipment.stamina)
		stamina.current_stamina = minf(stamina.current_stamina, stamina.max_stamina)
		stamina.stamina_changed.emit(stamina.current_stamina, stamina.max_stamina)


func _on_weapon_equipped(item: ItemData) -> void:
	shot_pose_left = 0.0
	if state == State.ATTACK:
		hitbox.set_active(false)
		slash_visual.hide()
		stamina.regen_paused = false
		state = State.MOVE
	if item != null:
		if item.attack_data != null:
			primary_attack = item.attack_data
		ranged_mode = item.weapon_type == ItemData.WeaponType.BOW
		if ranged_mode:
			last_bow_id = item.id
		else:
			last_melee_weapon_id = item.id
		combat_feedback.emit("Equipado: %s" % item.display_name, Color(0.85, 0.92, 1.0))
	else:
		ranged_mode = false
	apply_progression_stats()


func _find_konrad() -> KonradCompanion:
	var comps: Array[Node] = get_tree().get_nodes_in_group(&"companion")
	if comps.is_empty():
		return null
	return comps[0] as KonradCompanion


func attack_pose_progress() -> float:
	var duration: float = primary_attack.startup_time
	if attack_phase == AttackPhase.ACTIVE:
		duration = primary_attack.active_time
	elif attack_phase == AttackPhase.RECOVERY:
		duration = primary_attack.recovery_time
	return 1.0 - clampf(_state_timer / maxf(duration, 0.001), 0.0, 1.0)


func dodge_pose_direction() -> Vector2:
	return _dodge_dir


func is_impact_flash() -> bool:
	return _flash_timer > 0.0


func is_parry_pose() -> bool:
	return _block_elapsed <= effective_parry_window()


func effective_parry_window() -> float:
	return clampf(parry_window + progression.dex * 0.002 + float(inventory.get_equipment_totals().parry), 0.14, 0.27)
