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
		var stone := Sprite2D.new()
		stone.texture = load("res://assets/vadronia/world/rocks.png") as Texture2D
		stone.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		stone.scale = Vector2.ONE * 0.83
		stone.offset.y = -12.0
		stone.modulate = Color(0.70, 0.66, 1.0)
		add_child(stone)
		$Visual.hide()
		$SignAccent.z_index = 1
	elif String(point_id).begins_with("herb_"):
		$Visual.polygon = PackedVector2Array([Vector2(-6, 3), Vector2(-5, -6), Vector2(0, -2), Vector2(6, -8), Vector2(4, 4)])
		$Visual.color = Color("#a5ca68")
		$SignAccent.hide()
	elif point_id == &"merchant":
		$Visual.scale = Vector2(1.8, 1.35)
		$Visual.color = Color("#ad6942")
		$SignAccent.color = Color("#ffd38b")
	var sprite_key: String = ""
	match point_id:
		&"merchant", &"vozes_banca": sprite_key = "stall"
		&"vozes_guilda", &"vozes_mural": sprite_key = "sign"
		&"harvest_crate": sprite_key = "produce"
		&"well":
			$Visual.hide()
			$SignAccent.hide()
	if String(point_id).begins_with("herb_"):
		sprite_key = "plants"
	if not sprite_key.is_empty():
		var art := Sprite2D.new()
		art.texture = load("res://assets/vadronia/world/%s.png" % sprite_key) as Texture2D
		art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		var width: float = 53.0 if sprite_key == "stall" else (24.0 if sprite_key == "sign" else 20.0)
		art.scale = Vector2.ONE * width / art.texture.get_width()
		art.offset.y = -art.texture.get_height() * 0.40
		add_child(art)
		$Visual.hide()
		$SignAccent.hide()


func set_enabled(enabled: bool) -> void:
	_active = enabled
	visible = enabled


func can_interact() -> bool:
	return _active


func get_interaction_hint() -> String:
	if point_id == &"well":
		return "Beber água do poço"
	if point_id == &"harvest_crate":
		return "Examinar caixa da colheita"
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
