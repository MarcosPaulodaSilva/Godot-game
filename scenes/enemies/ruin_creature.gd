extends BanditDummy

const ORB: Script = preload("res://scripts/combat/ruin_orb.gd")
var kind: String = "husk"


func _ready() -> void:
	creature_id = kind
	primary_attack = preload("res://resources/attacks/bandit_slash.tres").duplicate() as AttackData
	primary_attack.knockback = 0
	match kind:
		"wolf", "hound":
			move_speed = 100.0 if kind == "wolf" else 115.0
			primary_attack.damage = 10 if kind == "wolf" else 14
			primary_attack.startup_time = 0.42
			primary_attack.recovery_time = 0.75
			$HealthComponent.max_hp = 45 if kind == "wolf" else 60
			$ActorArt.hide()
			var animal := preload("res://scripts/world/creature_visual.gd").new()
			animal.kind = kind
			add_child(animal)
		"husk":
			move_speed = 48.0
			primary_attack.damage = 18
			primary_attack.startup_time = 0.75
			$ActorArt.modulate = Color("#a7b49c")
		"sentry":
			move_speed = 52.0
			attack_trigger_range = 125.0
			primary_attack.startup_time = 0.9
			primary_attack.recovery_time = 1.6
			$ActorArt.sheet_key = &"shade"
			$ActorArt.modulate = Color("#80cfca")
	xp_reward = 14
	super._ready()
	health.current_hp = health.max_hp


func _process_chase(delta: float) -> void:
	if kind == "sentry" and is_instance_valid(_target) and global_position.distance_to(_target.global_position) < 60.0:
		_walk_toward(global_position + _target.global_position.direction_to(global_position) * 30, move_speed)
		return
	super._process_chase(delta)


func _process_windup(delta: float) -> void:
	if kind != "sentry":
		super._process_windup(delta)
		return
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0:
		telegraph_visual.hide()
		var orb: Node2D = ORB.new() as Node2D
		orb.direction = _aim_dir
		get_parent().add_child(orb)
		orb.global_position = global_position + _aim_dir * 15
		ai_state = AIState.RECOVER
		_state_timer = primary_attack.recovery_time


func _process_attack(delta: float) -> void:
	super._process_attack(delta)
	if kind in ["wolf", "hound"] and ai_state == AIState.ATTACK:
		velocity = _aim_dir * 180.0


func _on_died() -> void:
	super._on_died()
	if kind == "wolf":
		var player: Player = _find_player() as Player
		if player != null: player.inventory.add_item(&"wolf_pelt")
