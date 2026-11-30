extends Node

enum Phase { DAWN, DAY, DUSK, NIGHT }

signal phase_changed(new_phase: Phase)
signal time_updated(hour: float)

@export var day_duration_seconds: float = 180.0
@export var start_hour: float = 8.0

var current_hour: float = 8.0
var current_phase: Phase = Phase.DAY
var paused: bool = false


func _ready() -> void:
	current_hour = fposmod(start_hour, 24.0)
	current_phase = _compute_phase(current_hour)


func _process(delta: float) -> void:
	if paused or day_duration_seconds <= 0.0:
		return
	var hours_per_second: float = 24.0 / day_duration_seconds
	set_hour(current_hour + hours_per_second * delta)


func set_hour(hour: float) -> void:
	current_hour = fposmod(hour, 24.0)
	time_updated.emit(current_hour)
	var next_phase: Phase = _compute_phase(current_hour)
	if next_phase != current_phase:
		current_phase = next_phase
		phase_changed.emit(current_phase)


func advance_hours(hours: float) -> void:
	set_hour(current_hour + hours)


func get_phase_label() -> String:
	match current_phase:
		Phase.DAWN:
			return "Amanhecer"
		Phase.DAY:
			return "Dia"
		Phase.DUSK:
			return "Entardecer"
		Phase.NIGHT:
			return "Noite"
	return "Dia"


func get_formatted_time() -> String:
	var h: int = int(floor(current_hour)) % 24
	var m: int = int(floor((current_hour - floor(current_hour)) * 60.0)) % 60
	return "%02d:%02d" % [h, m]


func _compute_phase(hour: float) -> Phase:
	if hour >= 5.0 and hour < 7.0:
		return Phase.DAWN
	if hour >= 7.0 and hour < 17.0:
		return Phase.DAY
	if hour >= 17.0 and hour < 19.0:
		return Phase.DUSK
	return Phase.NIGHT
