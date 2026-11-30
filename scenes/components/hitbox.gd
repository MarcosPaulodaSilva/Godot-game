class_name Hitbox
extends Area2D

signal hit_landed(hurtbox: Area2D)

@export var team: StringName = &"player"
@export var damage: int = 20
@export var knockback_force: float = 140.0
@export var stagger_duration: float = 0.25
@export var block_stamina_cost: float = 22.0

var owner_node: Node2D = null
var is_active: bool = false
var _hit_targets: Dictionary = {}

@onready var collision_shape: CollisionShape2D = $CollisionShape2D


func _ready() -> void:
	monitoring = false
	monitorable = true
	if collision_shape != null:
		collision_shape.disabled = true


func configure_from_attack(attack: AttackData, damage_multiplier: float = 1.0, stagger_bonus: float = 0.0) -> void:
	if attack == null:
		return
	damage = maxi(1, roundi(float(attack.damage) * damage_multiplier))
	knockback_force = attack.knockback
	stagger_duration = attack.stagger_duration + stagger_bonus
	block_stamina_cost = attack.block_stamina_cost


func set_active(active: bool) -> void:
	is_active = active
	set_deferred("monitoring", active)
	if collision_shape != null:
		collision_shape.set_deferred("disabled", not active)
	if active:
		_hit_targets.clear()


func try_register_target(target_id: int) -> bool:
	if not is_active:
		return false
	if _hit_targets.has(target_id):
		return false
	_hit_targets[target_id] = true
	return true

