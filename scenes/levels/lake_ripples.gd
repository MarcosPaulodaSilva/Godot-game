extends Node2D

const RIPPLE_ORIGINS: Array[Vector2] = [
	Vector2(-550, -235), Vector2(-507, -249), Vector2(-484, -212),
	Vector2(-563, -198), Vector2(-533, -208), Vector2(-520, -227),
]
var _time: float = 0.0


func _process(delta: float) -> void:
	if not is_visible_in_tree():
		return
	var step: int = floori(_time * 8.0)
	_time = fposmod(_time + delta, 24.0)
	if floori(_time * 8.0) != step:
		queue_redraw()


func _draw() -> void:
	for i in range(RIPPLE_ORIGINS.size()):
		var age: float = fposmod(_time / 4.0 + float(i) * 0.43, 1.0)
		var tint := Color(0.72, 0.93, 0.84, sin(age * PI) * 0.4)
		var center: Vector2 = RIPPLE_ORIGINS[i] + Vector2(0, floorf(age * 3.0) * 2.0)
		var width: float = float(4 + floori(age * 7.0)) * 2.0
		draw_rect(Rect2(center - Vector2(width * 0.5, 0), Vector2(width, 2)), tint)
