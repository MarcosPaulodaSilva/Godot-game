class_name FollowCamera
extends Camera2D

@export var target_path: NodePath
@export var follow_speed: float = 10.0
@export var look_ahead_distance: float = 36.0
@export var look_ahead_speed: float = 6.0

var _target: Node2D = null
var _current_look_ahead: Vector2 = Vector2.ZERO
var _framing_offset: Vector2 = Vector2.ZERO


func _ready() -> void:
	if not target_path.is_empty():
		_target = get_node_or_null(target_path) as Node2D
	frame_player(zoom.x)


func frame_player(zoom_level: float) -> void:
	var in_village: bool = zoom_level < 3.0
	limit_left = -630 if in_village else -10000000
	limit_right = 630 if in_village else 10000000
	limit_top = -350 if in_village else -10000000
	limit_bottom = 350 if in_village else 10000000
	zoom = Vector2.ONE * zoom_level
	_framing_offset = Vector2(0, -48) if in_village else Vector2.ZERO
	_current_look_ahead = Vector2.ZERO
	if _target != null:
		global_position = _target.global_position + _framing_offset
		force_update_scroll()


func _physics_process(delta: float) -> void:
	if _target == null:
		return

	var desired_look_ahead: Vector2 = Vector2.ZERO
	var facing: Variant = _target.get("facing_direction")
	if facing is Vector2:
		desired_look_ahead = (facing as Vector2) * look_ahead_distance

	var look_t: float = 1.0 - exp(-look_ahead_speed * delta)
	_current_look_ahead = _current_look_ahead.lerp(desired_look_ahead, look_t)

	var desired_pos: Vector2 = _target.global_position + _framing_offset + _current_look_ahead
	var follow_t: float = 1.0 - exp(-follow_speed * delta)
	global_position = global_position.lerp(desired_pos, follow_t)
