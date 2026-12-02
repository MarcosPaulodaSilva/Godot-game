extends Node2D

var kind: String = "wolf"
var _previous: Vector2
var _left: bool = false


func _ready() -> void:
	_previous = get_parent().position
	z_index = 1


func _process(_delta: float) -> void:
	var actor: Node2D = get_parent() as Node2D
	var move: Vector2 = actor.position - _previous
	_previous = actor.position
	if absf(move.x) > 0.02: _left = move.x < 0
	scale.x = -1 if _left else 1
	rotation = -1.2 if (actor as BanditDummy).health.is_dead() else 0.0
	queue_redraw()


func _draw() -> void:
	var coat := Color("#526276") if kind == "hound" else Color("#928c84")
	draw_rect(Rect2(-17, -17, 27, 14), Color("#302f3d"))
	draw_rect(Rect2(-15, -16, 24, 10), coat)
	draw_rect(Rect2(4, -24, 12, 17), coat)
	draw_rect(Rect2(12, -17, 9, 7), coat.lightened(0.15))
	draw_rect(Rect2(5, -29, 4, 8), coat.darkened(0.3))
	draw_rect(Rect2(12, -20, 2, 2), Color("#9bede1") if kind == "hound" else Color("#181e24"))
	for x: int in [-13, -4, 5, 11]: draw_rect(Rect2(x, -7, 4, 9), coat.darkened(0.25))
	draw_rect(Rect2(-23, -18, 10, 5), coat)
