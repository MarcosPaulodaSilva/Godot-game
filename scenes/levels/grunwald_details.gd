@tool
extends Node2D

const PATH: Color = Color("#77694d")
const PATH_EDGE: Color = Color("#4d5439")


func _draw() -> void:
	draw_colored_polygon(PackedVector2Array([
		Vector2(365, -345), Vector2(628, -345), Vector2(628, 348), Vector2(305, 348),
		Vector2(385, 269), Vector2(402, 134), Vector2(380, 56), Vector2(399, -61)
	]), Color("#314d33"))

	var routes: Array[PackedVector2Array] = [
		PackedVector2Array([Vector2(-520, 15), Vector2(-205, 12), Vector2(-123, 1), Vector2(0, 0), Vector2(165, 5), Vector2(272, 0), Vector2(374, 17), Vector2(464, 66), Vector2(520, 144)]),
		PackedVector2Array([Vector2(-314, 222), Vector2(-264, 182), Vector2(-173, 109), Vector2(-125, 64)]),
		PackedVector2Array([Vector2(-181, -56), Vector2(-155, -36), Vector2(-118, -25)]),
		PackedVector2Array([Vector2(335, -192), Vector2(312, -120), Vector2(272, 0)]),
		PackedVector2Array([Vector2(366, 220), Vector2(305, 231), Vector2(257, 145), Vector2(158, 59), Vector2(124, 49)])
	]
	for route in routes:
		draw_polyline(route, PATH_EDGE, 48.0, true)
		draw_polyline(route, PATH, 34.0, true)

	var rng := RandomNumberGenerator.new()
	rng.seed = 758
	for i in range(430):
		var p := Vector2(rng.randi_range(-610, 610), rng.randi_range(-340, 340))
		var path_near: bool = false
		for route in routes:
			for segment in range(1, route.size()):
				var closest: Vector2 = Geometry2D.get_closest_point_to_segment(p, route[segment - 1], route[segment])
				if p.distance_squared_to(closest) < 510.0:
					path_near = true
					break
		if path_near or (absf(p.x) < 151.0 and absf(p.y) < 98.0):
			continue
		draw_rect(Rect2(p, Vector2(3, 1)), Color("#476443"), true)
		draw_rect(Rect2(p + Vector2(1, -2), Vector2.ONE), Color("#648052"), true)

	draw_circle(Vector2(529, 153), 53.0, Color("#665740"))
	for tent in [Vector2(509, 180), Vector2(570, 129)]:
		draw_colored_polygon(PackedVector2Array([tent + Vector2(-18, 10), tent + Vector2(-9, -14), tent + Vector2(13, -15), tent + Vector2(21, 10)]), Color("#a36c4a"))
		draw_colored_polygon(PackedVector2Array([tent + Vector2(1, 10), tent + Vector2(6, -13), tent + Vector2(13, 10)]), Color("#3e342c"))
	for i in range(8):
		draw_circle(Vector2(529, 151) + Vector2.from_angle(TAU * i / 8.0) * 12.0, 3.0, Color("#969080"))
	draw_circle(Vector2(529, 151), 8.0, Color("#de783e"))
	draw_circle(Vector2(529, 149), 4.0, Color("#ffd078"))
