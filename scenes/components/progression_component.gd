class_name ProgressionComponent
extends Node

signal progression_changed(level: int, xp: int, xp_to_next: int)

@export var base_xp_to_next: int = 100
@export var base_hp: int = 100
@export var base_stamina: float = 100.0
@export var hp_per_vit: int = 12
@export var hp_per_level: int = 5
@export var stamina_per_vig: float = 10.0
@export var stamina_per_level: float = 4.0
@export var damage_per_str: float = 3.0
@export var base_damage_bonus: int = 0
@export var damage_per_level: int = 1

var level: int = 1
var xp: int = 0
var xp_to_next: int = 100

# Separados conforme Bíblia/AGENTS: obtidos, disponíveis e investidos
var points_earned: int = 0
var points_available: int = 0
var points_invested: int = 0

var vit: int = 0
var str_stat: int = 0
var vig: int = 0
var dex: int = 0
var intelligence: int = 0


func _ready() -> void:
	xp_to_next = _xp_required_for_level(level)


func gain_xp(amount: int) -> void:
	if amount <= 0:
		return
	xp += amount
	while xp >= xp_to_next:
		xp -= xp_to_next
		level += 1
		points_earned += 2
		points_available += 2
		xp_to_next = _xp_required_for_level(level)
	progression_changed.emit(level, xp, xp_to_next)


func lose_xp(amount: int) -> void:
	if amount <= 0:
		return
	xp -= amount
	while xp < 0 and level > 1:
		level -= 1
		xp_to_next = _xp_required_for_level(level)
		xp += xp_to_next
		_revoke_level_points(2)
	if xp < 0:
		xp = 0
	progression_changed.emit(level, xp, xp_to_next)


func invest_point(stat_name: StringName) -> bool:
	if points_available <= 0:
		return false
	match stat_name:
		&"vit":
			vit += 1
		&"str":
			str_stat += 1
		&"vig":
			vig += 1
		&"dex":
			dex += 1
		&"int":
			intelligence += 1
		_:
			return false
	points_available -= 1
	points_invested += 1
	progression_changed.emit(level, xp, xp_to_next)
	return true


func get_max_hp() -> int:
	return base_hp + vit * hp_per_vit + (level - 1) * hp_per_level


func reset_points() -> void:
	vit = 0
	str_stat = 0
	vig = 0
	dex = 0
	intelligence = 0
	points_available = points_earned
	points_invested = 0
	progression_changed.emit(level, xp, xp_to_next)


func get_max_stamina() -> float:
	return base_stamina + float(vig) * stamina_per_vig + float(level - 1) * stamina_per_level


func get_damage_bonus() -> int:
	return base_damage_bonus + roundi(str_stat * damage_per_str) + (level - 1) * damage_per_level


func _revoke_level_points(count: int) -> void:
	points_earned = maxi(0, points_earned - count)
	var to_remove: int = count
	var from_avail: int = mini(points_available, to_remove)
	points_available -= from_avail
	to_remove -= from_avail

	while to_remove > 0 and points_invested > 0:
		if vit > 0:
			vit -= 1
		elif str_stat > 0:
			str_stat -= 1
		elif vig > 0:
			vig -= 1
		elif dex > 0:
			dex -= 1
		elif intelligence > 0:
			intelligence -= 1
		else:
			break
		points_invested -= 1
		to_remove -= 1


func _xp_required_for_level(lvl: int) -> int:
	return base_xp_to_next + (lvl - 1) * 40


func to_dict() -> Dictionary:
	return {
		"level": level,
		"xp": xp,
		"points_earned": points_earned,
		"points_available": points_available,
		"points_invested": points_invested,
		"vit": vit,
		"str_stat": str_stat,
		"vig": vig,
		"dex": dex,
		"intelligence": intelligence,
	}


func from_dict(data: Dictionary) -> void:
	level = maxi(1, int(data.get("level", 1)))
	xp = maxi(0, int(data.get("xp", 0)))
	xp_to_next = _xp_required_for_level(level)
	vit = maxi(0, int(data.get("vit", 0)))
	str_stat = maxi(0, int(data.get("str_stat", 0)))
	vig = maxi(0, int(data.get("vig", 0)))
	dex = maxi(0, int(data.get("dex", 0)))
	intelligence = maxi(0, int(data.get("intelligence", 0)))
	points_invested = vit + str_stat + vig + dex + intelligence
	points_earned = maxi(points_invested, int(data.get("points_earned", points_invested)))
	points_available = maxi(0, points_earned - points_invested)
	progression_changed.emit(level, xp, xp_to_next)
