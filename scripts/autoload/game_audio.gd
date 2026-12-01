extends Node

const CONFIG_PATH: String = "user://grunwald-audio.cfg"
const THEMES: Dictionary = {
	&"title": "res://assets/audio/title.ogg",
	&"village": "res://assets/audio/village.ogg",
	&"city": "res://assets/audio/city.ogg",
	&"castle": "res://assets/audio/castle.ogg",
	&"crypt": "res://assets/audio/crypt.ogg",
	&"guardian": "res://assets/audio/guardian.ogg"
}
const THEME_GAIN: Dictionary = {&"title": 0.40, &"village": 0.40, &"crypt": 0.40, &"guardian": 0.40}

var _music: AudioStreamPlayer
var _effect: AudioStreamPlayer
var _region: StringName
var _config := ConfigFile.new()
var _closing: bool = false
var _transition: Tween
var _requested_region: StringName


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	get_tree().auto_accept_quit = false
	_config.load(CONFIG_PATH)
	for bus in [&"Music", &"Effects"]:
		if AudioServer.get_bus_index(bus) < 0:
			AudioServer.add_bus()
			AudioServer.set_bus_name(AudioServer.get_bus_count() - 1, bus)
		_apply_volume(bus, get_volume(bus))
	_music = AudioStreamPlayer.new()
	_music.bus = &"Music"
	add_child(_music)
	_effect = AudioStreamPlayer.new()
	_effect.bus = &"Effects"
	_effect.max_polyphony = 5
	add_child(_effect)


func _notification(what: int) -> void:
	if what != NOTIFICATION_WM_CLOSE_REQUEST or _closing:
		return
	_closing = true
	if _transition != null:
		_transition.kill()
	_music.stop()
	_effect.stop()
	_music.stream = null
	_effect.stream = null
	# Give the audio thread time to release the active playback before quitting.
	await get_tree().create_timer(0.12, true, false, true).timeout
	get_tree().quit()


func play_region(region: StringName) -> void:
	if _closing or DisplayServer.get_name() == "headless" or region == _requested_region or not THEMES.has(region):
		return
	var track: AudioStreamOggVorbis = load(THEMES[region]) as AudioStreamOggVorbis
	if track == null:
		return
	_requested_region = region
	track.loop = true
	if _transition != null:
		_transition.kill()
	_transition = create_tween()
	_transition.set_ignore_time_scale(true)
	if _music.playing:
		_transition.tween_property(_music, "volume_linear", 0.0, 0.25)
	_transition.tween_callback(func() -> void:
		_music.stop()
		_music.stream = track
		_music.volume_linear = 0.0
		_region = region
		_music.play())
	_transition.tween_property(_music, "volume_linear", float(THEME_GAIN.get(region, 1.0)), 0.45)


func effect(id: StringName) -> void:
	if _closing or DisplayServer.get_name() == "headless":
		return
	var clip: AudioStream = load("res://assets/audio/%s.wav" % id) as AudioStream
	if clip != null:
		_effect.stream = clip
		_effect.play()


func get_volume(bus: StringName) -> float:
	var saved: Variant = _config.get_value("sound", String(bus), 0.62)
	if not (saved is int or saved is float) or not is_finite(float(saved)):
		return 0.62
	return clampf(float(saved), 0.0, 1.0)


func set_volume(bus: StringName, value: float) -> void:
	if not is_finite(value) or bus not in [&"Music", &"Effects"]:
		return
	var volume: float = clampf(value, 0.0, 1.0)
	_apply_volume(bus, volume)
	_config.set_value("sound", String(bus), volume)
	_config.save(CONFIG_PATH)


func _apply_volume(bus: StringName, volume: float) -> void:
	var index: int = AudioServer.get_bus_index(bus)
	if index >= 0:
		AudioServer.set_bus_volume_db(index, linear_to_db(maxf(volume, 0.001)))
		AudioServer.set_bus_mute(index, volume < 0.001)
