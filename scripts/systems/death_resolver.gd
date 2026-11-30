class_name DeathResolver
extends RefCounted

static func resolve_overworld_death(player: Player, rescue_position: Vector2) -> void:
	if player == null:
		return

	var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
	if prog != null:
		var loss: int = maxi(15, roundi(float(prog.xp) * 0.3))
		prog.lose_xp(loss)
		player.apply_progression_stats()

	player.global_position = rescue_position
	player.velocity = Vector2.ZERO
	player.state = Player.State.MOVE
	player.hurtbox.invulnerable = false
	player.stamina.regen_paused = false
	player.health.current_hp = player.health.max_hp
	player.health.health_changed.emit(player.health.current_hp, player.health.max_hp)
	player.stamina.current_stamina = player.stamina.max_stamina
	player.stamina.stamina_changed.emit(player.stamina.current_stamina, player.stamina.max_stamina)
	player.combat_feedback.emit("Resgatado na praça (-XP)", Color(0.95, 0.78, 0.35))
