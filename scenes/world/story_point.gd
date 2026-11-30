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


func set_enabled(enabled: bool) -> void:
	_active = enabled


func _unhandled_input(event: InputEvent) -> void:
	if not _active or not event.is_action_pressed("interact"):
		return
	var players: Array[Node] = get_tree().get_nodes_in_group(&"player")
	if players.is_empty():
		return
	var p: Node2D = players[0] as Node2D
	if p != null and global_position.distance_to(p.global_position) <= interact_radius:
		triggered.emit(point_id, speaker, text)
