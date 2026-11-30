class_name DeathResolver
extends RefCounted

static func resolve_overworld_death(player: CharacterBody2D, rescue_position: Vector2) -> void:
	if player == null:
		return

	var prog: ProgressionComponent = player.get_node_or_null(^"ProgressionComponent") as ProgressionComponent
	if prog != null:
		var loss: int = maxi(15, roundi(float(prog.xp) * 0.3))
		prog.lose_xp(loss)
		player.call("apply_progression_stats")

	player.global_position = rescue_position
	player.velocity = Vector2.ZERO
	player.set("state", 0)
	var hurtbox: Hurtbox = player.get_node_or_null(^"Hurtbox") as Hurtbox
	var health: HealthComponent = player.get_node_or_null(^"HealthComponent") as HealthComponent
	var stamina: StaminaComponent = player.get_node_or_null(^"StaminaComponent") as StaminaComponent
	if hurtbox != null:
		hurtbox.invulnerable = false
	if health != null:
		health.current_hp = health.max_hp
		health.health_changed.emit(health.current_hp, health.max_hp)
	if stamina != null:
		stamina.regen_paused = false
		stamina.current_stamina = stamina.max_stamina
		stamina.stamina_changed.emit(stamina.current_stamina, stamina.max_stamina)
	player.emit_signal("combat_feedback", "Resgatado na praça (-XP)", Color(0.95, 0.78, 0.35))

