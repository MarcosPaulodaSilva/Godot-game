class_name Hurtbox
extends Area2D

signal hit_received(hitbox: Hitbox)

@export var team: StringName = &"player"

var invulnerable: bool = false


func _ready() -> void:
	monitoring = true
	monitorable = true
	area_entered.connect(_on_area_entered)


func _on_area_entered(area: Area2D) -> void:
	if invulnerable:
		return
	if not (area is Hitbox):
		return
	var hitbox: Hitbox = area as Hitbox
	if hitbox.team == team:
		return
	if hitbox.wall_between(hitbox.get_hit_origin(), global_position):
		return
	if not hitbox.try_register_target(get_instance_id()):
		return
	hitbox.hit_landed.emit(self)
	hit_received.emit(hitbox)
