extends Node2D

@onready var target: Hurtbox = $Hurtbox
var _marker: Sprite2D
var _flash: float = 0.0


func _ready() -> void:
	var art := Sprite2D.new()
	_marker = art
	art.texture = load("res://assets/vadronia/world/dummy.png") as Texture2D
	art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	art.scale = Vector2.ONE * 1.35
	art.offset.y = -8.0
	add_child(art)
	$Post.hide()
	$Pad.hide()
	target.team = &"training"
	target.hit_received.connect(_hit)


func _hit(attack: Hitbox) -> void:
	if attack.team != &"player":
		return
	var player: Player = get_tree().get_first_node_in_group(&"player") as Player
	if player != null:
		player.combat_feedback.emit("Treino · %d de dano" % attack.damage, Color("#efcb80"))
	_flash = 0.16
	_marker.self_modulate = Color(1.45, 1.45, 1.35)


func _process(delta: float) -> void:
	if _flash > 0.0:
		_flash = maxf(0.0, _flash - delta)
		if _flash == 0.0:
			_marker.self_modulate = Color.WHITE
