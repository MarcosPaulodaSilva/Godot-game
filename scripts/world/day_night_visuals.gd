class_name DayNightVisuals
extends CanvasModulate

@export var day_color: Color = Color(1.0, 1.0, 1.0, 1.0)
@export var dusk_color: Color = Color(0.92, 0.68, 0.54, 1.0)
@export var night_color: Color = Color(0.42, 0.46, 0.64, 1.0)
@export var dawn_color: Color = Color(0.86, 0.76, 0.80, 1.0)


func _process(delta: float) -> void:
	var main_node: Node = get_tree().current_scene
	if main_node != null and main_node.get("in_dungeon") == true:
		return
	var clock: Node = get_node_or_null(^"/root/GameClock")
	if clock == null:
		return
	var h: float = float(clock.get("current_hour"))
	var target: Color = _target_color_for_hour(h)
	if main_node != null and main_node.get("capital_zone") in [&"hall", &"archives"]:
		target = day_color
	color = color.lerp(target, 1.0 - exp(-2.5 * delta))

	var light_strength: float = _light_strength_for_hour(h)
	for node in get_tree().get_nodes_in_group(&"night_light"):
		if node is PointLight2D:
			var light: PointLight2D = node as PointLight2D
			light.energy = lerpf(light.energy, light_strength, 1.0 - exp(-3.0 * delta))
			light.enabled = light.energy > 0.01


func _target_color_for_hour(h: float) -> Color:
	if h >= 6.0 and h < 7.0:
		return night_color.lerp(dawn_color, h - 6.0)
	if h >= 7.0 and h < 9.0:
		return dawn_color.lerp(day_color, (h - 7.0) / 2.0)
	if h >= 9.0 and h < 18.0:
		return day_color
	if h >= 18.0 and h < 19.5:
		return day_color.lerp(dusk_color, (h - 18.0) / 1.5)
	if h >= 19.5 and h < 20.5:
		return dusk_color.lerp(night_color, h - 19.5)
	return night_color


func _light_strength_for_hour(h: float) -> float:
	if h >= 18.5 or h < 6.7:
		return 0.95
	return 0.0

