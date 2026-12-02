extends Node2D

var direction: Vector2 = Vector2.RIGHT
var speed: float = 150.0
var lifetime: float = 2.5
var reflected: bool = false
var hitbox: Hitbox


func _ready() -> void:
	hitbox = preload("res://scenes/components/hitbox.tscn").instantiate() as Hitbox
	hitbox.team = &"enemy"
	hitbox.owner_node = self
	hitbox.damage = 12
	hitbox.arcane = true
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
	draw_rect(Rect2(-5, -5, 10, 10), Color("#27374b"))
	draw_rect(Rect2(-3, -3, 6, 6), Color("#ffe69c") if reflected else Color("#83e5e7"))
