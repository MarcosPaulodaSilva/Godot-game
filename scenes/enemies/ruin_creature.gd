extends BanditDummy

const ORB: Script = preload("res://scripts/combat/ruin_orb.gd")
var kind: String = "husk"
var _attack_count: int = 0
var _lamp_timer: float = 0.0
var _lamp_protected: bool = false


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
			primary_attack.damage = 12
			attack_trigger_range = 125.0
			primary_attack.startup_time = 0.9
			primary_attack.recovery_time = 1.6
			$ActorArt.sheet_key = &"shade"
			$ActorArt.modulate = Color("#80cfca")
		"archer":
			creature_id = "bandit"
			move_speed = 64
			attack_trigger_range = 130
			primary_attack.damage = 8
			primary_attack.startup_time = 0.86
			primary_attack.recovery_time = 0.92
			$HealthComponent.max_hp = 34
			$ActorArt.modulate = Color("#a2b889")
		"veteran":
			creature_id = "bandit"
			move_speed = 80
			primary_attack.damage = 14
			primary_attack.startup_time = 0.62
			primary_attack.recovery_time = 0.72
			$HealthComponent.max_hp = 72
			$ActorArt.modulate = Color("#c4a18b")
		"shadow":
			creature_id = "shade"
			move_speed = 90
			primary_attack.damage = 9
			primary_attack.startup_time = 0.7
			$HealthComponent.max_hp = 28
	xp_reward = 26 if kind == "veteran" else (12 if kind == "shadow" else 14)
	super._ready()
	health.current_hp = health.max_hp


func _process_chase(delta: float) -> void:
	if kind in ["sentry", "archer"] and is_instance_valid(_target) and global_position.distance_to(_target.global_position) < 60.0:
		_walk_toward(global_position + _target.global_position.direction_to(global_position) * 30, move_speed)
		return
	super._process_chase(delta)


func _process_windup(delta: float) -> void:
	if kind not in ["sentry", "archer"]:
		super._process_windup(delta)
		return
	velocity = Vector2.ZERO
	_state_timer -= delta
	if _state_timer <= 0:
		telegraph_visual.hide()
		var orb: Node2D = ORB.new() as Node2D
		orb.direction = _aim_dir
		orb.arcane = kind == "sentry"
		orb.damage = primary_attack.damage
		get_parent().add_child(orb)
		orb.global_position = global_position + _aim_dir * 15
		ai_state = AIState.RECOVER
		_state_timer = primary_attack.recovery_time


func _process_attack(delta: float) -> void:
	super._process_attack(delta)
	if kind in ["wolf", "hound"] and ai_state == AIState.ATTACK:
		velocity = _aim_dir * 180.0


func _start_windup(direction: Vector2) -> void:
	if kind == "veteran":
		_attack_count += 1
		primary_attack.damage = 22 if _attack_count % 3 == 0 else 14
		primary_attack.startup_time = 0.95 if _attack_count % 3 == 0 else 0.62
		primary_attack.block_stamina_cost = 30 if _attack_count % 3 == 0 else 18
	var damage: int = primary_attack.damage
	if kind == "shadow" and _lamp_protected: primary_attack.damage = maxi(3, roundi(damage * 0.65))
	super._start_windup(direction)
	primary_attack.damage = damage


func _walk_toward(destination: Vector2, speed: float) -> void:
	super._walk_toward(destination, speed * (0.62 if kind == "shadow" and _lamp_protected else 1.0))


func _physics_process(delta: float) -> void:
	if kind == "shadow":
		_lamp_timer -= delta
		if _lamp_timer <= 0:
			_lamp_timer = 0.2
			_lamp_protected = false
			for lamp: Node in get_tree().get_nodes_in_group(&"night_light"):
				if lamp is PointLight2D and lamp.enabled and global_position.distance_to(lamp.global_position) < 62:
					_lamp_protected = true
					break
	super._physics_process(delta)


func _on_died() -> void:
	super._on_died()
	if kind == "wolf":
		var player: Player = _find_player() as Player
		if player != null:
			var world: MainWorld = get_tree().current_scene as MainWorld
			if world != null and world.reference_campaign.active():
				if randf() < 0.55: player.inventory.add_item(&"html_wolf_pelt")
			else: player.inventory.add_item(&"wolf_pelt")
