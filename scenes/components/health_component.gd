class_name HealthComponent
extends Node

signal health_changed(current: int, maximum: int)
signal damaged(amount: int, source_position: Vector2)
signal died

@export var max_hp: int = 100

var current_hp: int = 100


func _ready() -> void:
	current_hp = max_hp


func is_dead() -> bool:
	return current_hp <= 0


func take_damage(amount: int, source_position: Vector2 = Vector2.ZERO) -> int:
	if is_dead() or amount <= 0:
		return 0
	var applied: int = mini(amount, current_hp)
	current_hp -= applied
	health_changed.emit(current_hp, max_hp)
	damaged.emit(applied, source_position)
	if current_hp <= 0:
		died.emit()
	return applied


func heal(amount: int) -> int:
	if is_dead() or amount <= 0:
		return 0
	var before: int = current_hp
	current_hp = mini(max_hp, current_hp + amount)
	var healed: int = current_hp - before
	if healed > 0:
		health_changed.emit(current_hp, max_hp)
	return healed
