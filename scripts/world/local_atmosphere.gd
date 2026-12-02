extends Control

var enabled: bool = true
var forced: String = "auto"
var _elapsed: float = 0.0
var _rain: PackedVector2Array = []
var _weather_stamp: String = ""
var _weather: String = "clear"


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var config := ConfigFile.new()
	if config.load("user://atmosphere.cfg") == OK:
		enabled = bool(config.get_value("visual", "enabled", true))
	var rng := RandomNumberGenerator.new()
	rng.seed = 731
	for i: int in 48: _rain.append(Vector2(rng.randf(), rng.randf()))


func set_enabled(value: bool) -> void:
	enabled = value
	var config := ConfigFile.new()
	config.set_value("visual", "enabled", enabled)
	config.save("user://atmosphere.cfg")


func weather() -> String:
	if forced in ["clear", "mist", "rain"]: return forced
	var world: MainWorld = get_tree().current_scene as MainWorld
	if world == null: return "clear"
	var clock: Node = get_node(^"/root/GameClock")
	var stamp: String = "%d:%d" % [world.community.day(), floori(float(clock.get("current_hour")) / 8.0)]
	if stamp == _weather_stamp: return _weather
	_weather_stamp = stamp
	var rng := RandomNumberGenerator.new()
	rng.seed = world.community.day() * 41 + floori(float(clock.get("current_hour")) / 8.0) * 17
	var value: float = rng.randf()
	_weather = "rain" if value < 0.28 else ("mist" if value < 0.48 else "clear")
	return _weather


func _process(delta: float) -> void:
	_elapsed += delta
	var world: MainWorld = get_tree().current_scene as MainWorld
	visible = enabled and world != null and not world.in_dungeon and world.capital_zone not in [&"hall", &"archives"]
	if visible: queue_redraw()


func _draw() -> void:
	var current: String = weather()
	if current == "mist": draw_rect(Rect2(Vector2.ZERO, size), Color(0.75, 0.85, 0.87, 0.065))
	if current != "rain": return
	for i: int in _rain.size():
		var origin: Vector2 = _rain[i] * size
		var point := Vector2(fposmod(origin.x - _elapsed * 45, size.x), fposmod(origin.y + _elapsed * (150 + i % 5 * 15), size.y))
		draw_line(point, point + Vector2(-3, 9), Color(0.72, 0.84, 0.91, 0.17), 1.0)
