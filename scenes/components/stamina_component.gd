class_name StaminaComponent
extends Node

signal stamina_changed(current: float, maximum: float)
signal guard_broken

@export var max_stamina: float = 100.0
@export var regen_rate: float = 28.0
@export var regen_delay: float = 0.75

var current_stamina: float = 100.0
var _regen_cooldown: float = 0.0
var regen_paused: bool = false


func _ready() -> void:
	current_stamina = max_stamina


func _physics_process(delta: float) -> void:
	if regen_paused:
		return
	if _regen_cooldown > 0.0:
		_regen_cooldown = maxf(0.0, _regen_cooldown - delta)
		return
	if current_stamina < max_stamina:
		current_stamina = minf(max_stamina, current_stamina + regen_rate * delta)
		stamina_changed.emit(current_stamina, max_stamina)


func has_enough(cost: float) -> bool:
	return current_stamina >= cost


func consume(cost: float, allow_partial: bool = false) -> bool:
	if cost <= 0.0:
		return true
	if not allow_partial and current_stamina < cost:
		return false
	current_stamina = maxf(0.0, current_stamina - cost)
	_regen_cooldown = regen_delay
	stamina_changed.emit(current_stamina, max_stamina)
	return true


func restore(amount: float) -> float:
	if amount <= 0.0:
		return 0.0
	var before: float = current_stamina
	current_stamina = minf(max_stamina, current_stamina + amount)
	var restored: float = current_stamina - before
	if restored > 0.0:
		stamina_changed.emit(current_stamina, max_stamina)
	return restored


func absorb_block_hit(cost: float) -> bool:
	var broke: bool = current_stamina < cost
	consume(cost, true)
	if broke:
		guard_broken.emit()
	return not broke
