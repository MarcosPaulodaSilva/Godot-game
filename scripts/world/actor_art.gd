class_name ActorArt
extends Sprite2D

@export var sheet_key: StringName = &"player"
@export var height: float = 37.0

var _prev: Vector2
var _distance: float = 0.0
var _row: int = 0
var _body: Polygon2D


func _ready() -> void:
	var parent: Node2D = get_parent() as Node2D
	_prev = parent.global_position
	_body = parent.get_node_or_null(^"BodyVisual") as Polygon2D
	var shadow: Polygon2D = parent.get_node_or_null(^"Shadow") as Polygon2D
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
	hframes = 7
	vframes = 8 if key == &"player" else 4
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	scale = Vector2.ONE * (height / 43.0)
	offset = Vector2(0, -23)
	frame_coords = Vector2i.ZERO


func _process(_delta: float) -> void:
	if texture == null:
		return
	var parent: Node2D = get_parent() as Node2D
	var travel: Vector2 = parent.global_position - _prev
	_prev = parent.global_position
	var walking: bool = travel.length_squared() > 0.02 and travel.length_squared() < 225.0
	if walking:
		var angle: float = Vector2.DOWN.angle_to(travel)
		_row = posmod(roundi(-angle * vframes / TAU), vframes)
		_distance = fposmod(_distance + travel.length(), 44.0)
	frame_coords = Vector2i(1 + mini(5, floori(_distance * 6.0 / 44.0)) if walking else 0, _row)
	if _body != null:
		var flash: bool = _body.color.r > 0.94 and _body.color.g > 0.94 and _body.color.b > 0.94
		self_modulate = Color(1.55, 1.55, 1.55) if flash else Color(1, 1, 1, _body.color.a)
		var health: HealthComponent = parent.get_node_or_null(^"HealthComponent") as HealthComponent
		if health != null and health.is_dead():
			self_modulate = Color(0.68, 0.56, 0.58, 0.58)
			rotation = -1.2
		else:
			rotation = 0.0
