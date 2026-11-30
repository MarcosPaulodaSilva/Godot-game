extends Node2D

@onready var target: Hurtbox = $Hurtbox
var _marker: Polygon2D
var _flash: float = 0.0


func _ready() -> void:
	_marker = $Pad
	target.team = &"training"
	target.hit_received.connect(_hit)


func _hit(attack: Hitbox) -> void:
	if attack.team != &"player":
		return
	var player: Player = get_tree().get_first_node_in_group(&"player") as Player
	if player != null:
		player.combat_feedback.emit("Treino · %d de dano" % attack.damage, Color("#efcb80"))
	_flash = 0.16
	_marker.color = Color("#f4d293")


func _process(delta: float) -> void:
	if _flash > 0.0:
		_flash = maxf(0.0, _flash - delta)
		if _flash == 0.0:
			_marker.color = Color("#947048")
