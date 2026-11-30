class_name PlayerAbilityHitbox
extends Hitbox

var travel_direction: Vector2 = Vector2.ZERO
var travel_speed: float = 0.0
var remaining_time: float = 0.0


func configure_ability(direction: Vector2, speed: float, duration: float, radius: float, hit_damage: int, knockback: float, stagger: float) -> void:
	travel_direction = direction.normalized()
	travel_speed = speed
	remaining_time = duration
	damage = hit_damage
	knockback_force = knockback
	stagger_duration = stagger
	block_stamina_cost = 18.0
	team = &"player"
	collision_layer = 2
	collision_mask = 2
	var shape_node := CollisionShape2D.new()
	var shape := CircleShape2D.new()
	shape.radius = radius
	shape_node.shape = shape
	shape_node.name = "CollisionShape2D"
	add_child(shape_node)
	var visual := Polygon2D.new()
	if speed > 0.0:
		visual.polygon = PackedVector2Array([Vector2(8, 0), Vector2(0, -2), Vector2(-9, -1), Vector2(-9, 1), Vector2(0, 2)])
		visual.rotation = travel_direction.angle()
		visual.color = Color("#f5d490")
	else:
		var points := PackedVector2Array()
		for i in range(24):
			points.append(Vector2.from_angle(TAU * i / 24.0) * radius)
		visual.polygon = points
		visual.color = Color(0.38, 0.72, 1.0, 0.28)
	add_child(visual)


func _ready() -> void:
	super._ready()
	owner_node = get_tree().get_first_node_in_group(&"player") as Node2D
	add_to_group(&"transient_hazard")
	if travel_speed > 0.0:
		hit_landed.connect(_on_projectile_hit)
	set_active.call_deferred(true)


func _on_projectile_hit(_target: Area2D) -> void:
	set_active(false)
	queue_free()


func get_hit_origin() -> Vector2:
	return global_position


func _physics_process(delta: float) -> void:
	if not is_active:
		return
	var next_position: Vector2 = global_position + travel_direction * travel_speed * delta
	if travel_speed > 0.0 and wall_between(global_position, next_position):
		set_active(false)
		queue_free()
		return
	global_position = next_position
	remaining_time -= delta
	if remaining_time <= 0.0:
		set_active(false)
		queue_free()
