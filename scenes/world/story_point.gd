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
		$Visual.hide()
		$SignAccent.hide()
	elif point_id in [&"city_exit", &"castle_gate", &"palace_exit", &"archives_door", &"report_table", &"heinrich_memorial"]:
		$Visual.hide()
		$SignAccent.hide()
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
		&"merchant", &"vozes_banca", &"grunwald_capital_stall": sprite_key = "stall"
		&"vozes_guilda", &"vozes_mural": sprite_key = "sign"
		&"harvest_crate", &"grunwald_delivery": sprite_key = "produce"
		&"landing_rope": sprite_key = "rope"
		&"lake_sign", &"east_trail_sign", &"royal_road_post", &"royal_road_travel", &"capital_wait", &"city_directions", &"food_market", &"makers_market", &"nobles_street": sprite_key = "sign"
		&"well":
			$Visual.hide()
			$SignAccent.hide()
	if String(point_id).begins_with("herb_"):
		sprite_key = "plants"
	if not sprite_key.is_empty():
		var art := Sprite2D.new()
		art.texture = load("res://assets/vadronia/world/%s.png" % sprite_key) as Texture2D
		art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		var width: float = (60.0 if point_id == &"merchant" else 53.0) if sprite_key == "stall" else (24.0 if sprite_key == "sign" else 20.0)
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
	match point_id:
		&"royal_road_travel": return "Viajar para Vadronia"
		&"city_exit": return "Viajar para Grünwald"
		&"castle_gate": return "Apresentar seu registro"
		&"palace_exit": return speaker
		&"archives_door": return "Entrar na Sala dos Relatórios"
		&"capital_wait": return "Esperar até as 7h"
		&"grunwald_delivery": return "Conferir a primeira remessa"
		&"grunwald_capital_stall": return "Negociar na banca das carroças"
	if point_id == &"royal_road_post":
		return "Examinar posto da Estrada Real"
	if point_id == &"landing_rope":
		return "Examinar a corda"
	if point_id == &"well":
		return "Beber água do poço"
	if point_id == &"harvest_crate":
		return "Examinar caixa da colheita"
	if is_dungeon_entrance:
		return "Atravessar o portal do Marco Partido"
	if point_id == &"merchant":
		return "Abrir a banca de Otto"
	if String(point_id).begins_with("herb_"):
		return "Examinar erva silvestre"
	return "Ler " + speaker.capitalize()


func interact() -> void:
	if _active:
		triggered.emit(point_id, speaker, text)
