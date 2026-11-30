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
	add_child(shape_node)


func _ready() -> void:
	super._ready()
	owner_node = get_tree().get_first_node_in_group(&"player") as Node2D
	set_active.call_deferred(true)


func _physics_process(delta: float) -> void:
	if not is_active:
		return
	global_position += travel_direction * travel_speed * delta
	remaining_time -= delta
	if remaining_time <= 0.0:
		set_active(false)
		queue_free()
