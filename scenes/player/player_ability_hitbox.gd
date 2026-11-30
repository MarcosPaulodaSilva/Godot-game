class_name PlayerAbilityHitbox
extends Hitbox

var travel_direction: Vector2 = Vector2.ZERO
var travel_speed: float = 0.0
var remaining_time: float = 0.0
var _duration: float
var _radius: float


func configure_ability(direction: Vector2, speed: float, duration: float, radius: float, hit_damage: int, knockback: float, stagger: float) -> void:
	travel_direction = direction.normalized()
	travel_speed = speed
	remaining_time = duration
	_duration = duration
	_radius = radius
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
	if speed > 0.0:
		var arrow := Sprite2D.new()
		arrow.texture = load("res://assets/vadronia/combat/arrow.png") as Texture2D
		arrow.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		arrow.rotation = travel_direction.angle()
		arrow.position.y = -7.0
		arrow.offset.x = -3.0
		z_index = 2
		add_child(arrow)
	else:
		z_index = -1


func _draw() -> void:
	if travel_speed > 0.0 or _duration <= 0.0:
		return
	var life: float = clampf(remaining_time / _duration, 0.0, 1.0)
	var radius: float = lerpf(_radius, _radius * 0.6, life)
	draw_circle(Vector2.ZERO, radius, Color(0.33, 0.59, 0.74, life * 0.12))
	draw_arc(Vector2.ZERO, radius, 0.0, TAU, 40, Color(0.55, 0.83, 0.85, life * 0.95), 2.0)
	for i in range(6):
		var direction: Vector2 = Vector2.from_angle(i * TAU / 6.0 + 0.29)
		draw_line(direction * (radius - 5.0), direction * (radius + 1.0), Color(0.89, 0.95, 0.77, life), 2.0)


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
	if travel_speed == 0.0:
		queue_redraw()
	if remaining_time <= 0.0:
		set_active(false)
		queue_free()
