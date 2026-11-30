class_name RuneHazard
extends Node2D

@export var telegraph_duration: float = 0.9
@export var radius: float = 28.0
@export var damage: int = 22

var _elapsed: float = 0.0
var _detonated: bool = false

@onready var fill_visual: Polygon2D = $FillVisual


func _ready() -> void:
	add_to_group(&"transient_hazard")


func _process(delta: float) -> void:
	_elapsed += delta
	if not _detonated:
		var t: float = clampf(_elapsed / telegraph_duration, 0.0, 1.0)
		if fill_visual != null:
			fill_visual.scale = Vector2.ONE * (0.25 + 0.75 * t)
			fill_visual.color = Color(0.95, 0.35, 0.25, 0.25 + 0.55 * t)
		if _elapsed >= telegraph_duration:
			_detonate()
	else:
		if _elapsed >= telegraph_duration + 0.22:
			queue_free()


func _detonate() -> void:
	_detonated = true
	if fill_visual != null:
		fill_visual.scale = Vector2.ONE
		fill_visual.color = Color(1.0, 0.85, 0.45, 0.9)

	for group_name in [&"player", &"companion"]:
		for node in get_tree().get_nodes_in_group(group_name):
			if not (node is Node2D):
				continue
			var target: Node2D = node as Node2D
			if target.global_position.distance_to(global_position) > radius:
				continue
			var hurtbox: Hurtbox = target.get_node_or_null(^"Hurtbox") as Hurtbox
			if hurtbox != null and hurtbox.invulnerable:
				continue
			var hc: HealthComponent = target.get_node_or_null(^"HealthComponent") as HealthComponent
			if hc != null and not hc.is_dead():
				hc.take_damage(damage, global_position)
