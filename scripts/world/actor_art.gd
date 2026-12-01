class_name ActorArt
extends Sprite2D

# All four views share the same bottom pivot and pixel scale.
@export var sheet_key: StringName = &"player"

var _prev: Vector2
var _direction: Vector2 = Vector2.DOWN
var _actor: Node2D
var _body: Polygon2D
var _health: HealthComponent
var _attack_pivot: Node2D
var _telegraph: CanvasItem
var _swing: CanvasItem


func _ready() -> void:
	_actor = get_parent() as Node2D
	_prev = _actor.global_position
	_body = _actor.get_node_or_null(^"BodyVisual") as Polygon2D
	_health = _actor.get_node_or_null(^"HealthComponent") as HealthComponent
	_attack_pivot = _actor.get_node_or_null(^"HitboxPivot") as Node2D
	_telegraph = _actor.get_node_or_null(^"HitboxPivot/TelegraphVisual") as CanvasItem
	_swing = _actor.get_node_or_null(^"HitboxPivot/SlashVisual") as CanvasItem
	var shadow: Polygon2D = _actor.get_node_or_null(^"Shadow") as Polygon2D
	if shadow != null:
		shadow.position.y = 1.0
	apply_sheet(sheet_key)
	if _body != null and texture != null:
		_body.hide()


func apply_sheet(key: StringName) -> void:
	var source: String = "res://assets/vadronia/actors/%s.png" % key
	if not ResourceLoader.exists(source):
		return
	sheet_key = key
	texture = load(source) as Texture2D
	hframes = 4
	vframes = 1
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	scale = Vector2.ONE * 2.0 / _actor.scale
	offset = Vector2(0, -13)
	frame = 0


func face(direction: Vector2) -> void:
	if direction.length_squared() < 0.001:
		return
	_direction = direction
	frame_coords.x = _frame_for(_direction)


func _frame_for(direction: Vector2) -> int:
	if absf(direction.x) > absf(direction.y):
		return 1 if direction.x > 0.0 else 3
	return 0 if direction.y > 0.0 else 2


func _physics_process(delta: float) -> void:
	if texture == null:
		return
	var travel: Vector2 = _actor.global_position - _prev
	_prev = _actor.global_position
	_update_pose(travel, delta)
	_update_tint()


func _update_pose(travel: Vector2, _delta: float) -> void:
	var telegraphing: bool = _telegraph != null and _telegraph.visible
	var swinging: bool = _swing != null and _swing.visible
	if telegraphing or swinging:
		face(_attack_pivot.global_transform.x)
	elif travel.length_squared() > 0.025 and travel.length_squared() < 256.0:
		face(travel)


func _update_tint() -> void:
	if _body != null:
		var flash: bool = _body.color.r > 0.94 and _body.color.g > 0.94 and _body.color.b > 0.94
		self_modulate = Color(1.45, 1.45, 1.45) if flash else Color(1, 1, 1, _body.color.a)
	if _health != null and _health.is_dead():
		self_modulate = Color(0.68, 0.58, 0.66, 0.68)
		rotation = -1.2
	else:
		rotation = 0.0
