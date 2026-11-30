class_name StoryPoint
extends Node2D

signal triggered(point_id: StringName, speaker: String, text: String)

@export var point_id: StringName = &"vozes_mural"
@export var speaker: String = "MURAL DE AVISOS"
@export_multiline var text: String = ""
@export var interact_radius: float = 28.0
@export var is_dungeon_entrance: bool = false

var _active: bool = true


func _ready() -> void:
	add_to_group(&"story_point")
	if is_dungeon_entrance:
		$Visual.scale = Vector2(1.8, 2.0)
		$Visual.color = Color("#676682")
		$SignAccent.color = Color("#b3a3ff")
	elif String(point_id).begins_with("herb_"):
		$Visual.polygon = PackedVector2Array([Vector2(-6, 3), Vector2(-5, -6), Vector2(0, -2), Vector2(6, -8), Vector2(4, 4)])
		$Visual.color = Color("#a5ca68")
		$SignAccent.hide()
	elif point_id == &"merchant":
		$Visual.scale = Vector2(1.8, 1.35)
		$Visual.color = Color("#ad6942")
		$SignAccent.color = Color("#ffd38b")


func set_enabled(enabled: bool) -> void:
	_active = enabled
	visible = enabled


func can_interact() -> bool:
	return _active


func get_interaction_hint() -> String:
	if is_dungeon_entrance:
		return "Investigar o Marco Partido"
	if point_id == &"merchant":
		return "Abrir a banca de Otto"
	if String(point_id).begins_with("herb_"):
		return "Examinar erva silvestre"
	return "Ler " + speaker.capitalize()


func interact() -> void:
	if _active:
		triggered.emit(point_id, speaker, text)
