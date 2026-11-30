extends Node

enum Phase { DAWN, DAY, DUSK, NIGHT }

signal phase_changed(new_phase: Phase)
signal time_updated(hour: float)

const LIGHT_START: float = 6.0
const NIGHT_START: float = 20.0
const LIGHT_HOURS: float = NIGHT_START - LIGHT_START
const DARK_HOURS: float = 24.0 - LIGHT_HOURS

@export var daylight_seconds: float = 300.0
@export var night_seconds: float = 120.0
@export var start_hour: float = 8.0

var current_hour: float = 8.0
var current_phase: Phase = Phase.DAY
var paused: bool = false


func _ready() -> void:
	current_hour = fposmod(start_hour, 24.0)
	current_phase = _compute_phase(current_hour)


func _process(delta: float) -> void:
	if not paused:
		advance_time(delta)


func advance_time(seconds: float) -> void:
	if seconds <= 0.0 or daylight_seconds <= 0.0 or night_seconds <= 0.0:
		return
	var remaining: float = seconds
	while remaining > 0.0:
		var daylight: bool = current_hour >= LIGHT_START and current_hour < NIGHT_START
		var rate: float = LIGHT_HOURS / daylight_seconds if daylight else DARK_HOURS / night_seconds
		var boundary: float = NIGHT_START if daylight else LIGHT_START
		var seconds_to_boundary: float = fposmod(boundary - current_hour, 24.0) / rate
		if remaining < seconds_to_boundary:
			set_hour(current_hour + rate * remaining)
			return
		remaining -= seconds_to_boundary
		set_hour(boundary)


func set_hour(hour: float) -> void:
	current_hour = fposmod(hour, 24.0)
	var next_phase: Phase = _compute_phase(current_hour)
	if next_phase != current_phase:
		current_phase = next_phase
		phase_changed.emit(current_phase)
	time_updated.emit(current_hour)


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
	if hour >= LIGHT_START and hour < 7.0:
		return Phase.DAWN
	if hour >= 7.0 and hour < 18.0:
		return Phase.DAY
	if hour >= 18.0 and hour < NIGHT_START:
		return Phase.DUSK
	return Phase.NIGHT
