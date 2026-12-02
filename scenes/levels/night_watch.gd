extends Node2D

const SHADE: PackedScene = preload("res://scenes/enemies/bandit_dummy.tscn")
const WAVE_HOURS: Array[float] = [20.6, 23.1, 25.6, 28.1]
const ENTRANCES: Array[Vector2] = [Vector2(-448, 16), Vector2(384, 15), Vector2(-36, 244)]
var _hour: float = -1.0
var _wave: int = -1


func _ready() -> void:
	var clock: Node = get_node_or_null(^"/root/GameClock")
	if clock != null:
		clock.connect("time_updated", _on_hour)


func _on_hour(hour: float) -> void:
	if not is_inside_tree():
		return
	var world: MainWorld = get_parent() as MainWorld
	var night_hour: float = hour + 24.0 if hour < 6.0 else hour
	if (hour >= 6.0 and hour < 20.0) or world.in_dungeon or not world.capital_zone.is_empty():
		if _wave >= 0:
			clear_shades()
		_hour = -1.0
		_wave = -1
		return
	if _hour > night_hour + 0.5:
		clear_shades()
		_wave = -1
	_hour = night_hour
	var next_wave: int = -1
	for i in range(WAVE_HOURS.size()):
		if night_hour >= WAVE_HOURS[i]:
			next_wave = i
	if next_wave <= _wave:
		return
	_wave = next_wave
	if get_child_count() >= 4:
		return
	var quantity: int = mini(4 - get_child_count(), 1 + floori(_wave / 2.0))
	var entry: Vector2 = ENTRANCES[_wave % ENTRANCES.size()]
	for i in range(quantity):
		var shade: BanditDummy = SHADE.instantiate() as BanditDummy
		if world.reference_campaign.active():
			shade.set_script(preload("res://scenes/enemies/ruin_creature.gd"))
			shade.set("kind", "shadow")
		shade.position = entry + Vector2(i * 13.0, 0.0)
		shade.add_to_group(&"night_shade")
		shade.raid_leg = (_wave + i) % BanditDummy.RAID_ROUTE.size()
		shade.routes = world.village_routes
		shade.move_speed = 106.0
		shade.detection_radius = 115.0
		shade.xp_reward = 12
		(shade.get_node(^"ActorArt") as ActorArt).sheet_key = &"shade"
		shade.modulate = Color(0.60, 0.60, 1.0, 0.84)
		add_child(shade)
		shade.health.died.connect(shade.queue_free)
	if _wave == 0:
		world.hud._on_dialogue_requested("RONDA DE GRÜNWALD", "Sombras na estrada! A ronda vai interceptá-las enquanto os moradores entram em casa.")


func clear_shades() -> void:
	for child in get_children():
		if not child.is_queued_for_deletion():
			child.queue_free()
