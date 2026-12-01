class_name DeathResolver
extends RefCounted

static func resolve_overworld_death(player: Player, rescue_position: Vector2) -> void:
	if player == null:
		return

	if player.progression != null:
		var loss: int = maxi(15, roundi(float(player.progression.xp) * 0.3))
		player.progression.lose_xp(loss)
		player.apply_progression_stats()

	player.clear_in_flight_attacks()
	player.global_position = rescue_position
	player.reset_combat_state()
	player.health.current_hp = player.health.max_hp
	player.health.health_changed.emit(player.health.current_hp, player.health.max_hp)
	player.stamina.current_stamina = player.stamina.max_stamina
	player.stamina.stamina_changed.emit(player.stamina.current_stamina, player.stamina.max_stamina)
	player.combat_feedback.emit("Resgatado na praça (-XP)", Color(0.95, 0.78, 0.35))

