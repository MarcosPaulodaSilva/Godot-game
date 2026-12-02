extends Node2D

var direction: Vector2 = Vector2.RIGHT
var speed: float = 150.0
var lifetime: float = 2.5
var reflected: bool = false
var arcane: bool = true
var damage: int = 12
var hitbox: Hitbox


func _ready() -> void:
	add_to_group(&"enemy_projectile")
	hitbox = preload("res://scenes/components/hitbox.tscn").instantiate() as Hitbox
	hitbox.team = &"enemy"
	hitbox.owner_node = self
	hitbox.damage = damage
	hitbox.arcane = arcane
	hitbox.knockback_force = 0
	add_child(hitbox)
	var shape := CircleShape2D.new()
	shape.radius = 4.0
	hitbox.collision_shape.shape = shape
	hitbox.hit_landed.connect(func(_target: Area2D) -> void: _finish_hit.call_deferred(reflected))
	hitbox.set_active(true)
	queue_redraw()


func _finish_hit(was_reflected: bool) -> void:
	if was_reflected or not reflected: queue_free()


func on_parried(_duration: float) -> void:
	reflected = true
	direction = -direction
	hitbox.team = &"player"
	hitbox.damage = 26
	hitbox.set_active(true)
	queue_redraw()


func _physics_process(delta: float) -> void:
	lifetime -= delta
	var next: Vector2 = global_position + direction * speed * delta
	if lifetime <= 0.0 or hitbox.wall_between(global_position, next):
		queue_free()
		return
	global_position = next


func _draw() -> void:
	if not arcane:
		draw_line(-direction * 7, direction * 7, Color("#d7bd81"), 2.0)
		draw_line(direction * 7, direction.rotated(0.8) * 2, Color("#e1e9e6"), 2.0)
		return
	draw_rect(Rect2(-5, -5, 10, 10), Color("#27374b"))
	draw_rect(Rect2(-3, -3, 6, 6), Color("#ffe69c") if reflected else Color("#83e5e7"))
