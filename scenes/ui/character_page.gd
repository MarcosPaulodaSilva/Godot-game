extends RefCounted


static func render(menu: CanvasLayer, player: Player, world: MainWorld) -> void:
	menu._title.text = "PERSONAGEM"
	var progression: ProgressionComponent = player.progression
	var equipment: Dictionary = player.inventory.get_equipment_totals()
	line(menu, "NÍVEL %d · XP %d/%d · %d coroas" % [progression.level, progression.xp, progression.xp_to_next, player.inventory.coins], true)
	line(menu, "ATRIBUTOS · pontos disponíveis: %d" % progression.points_available, true)
	var stats: Array = [["Vitalidade", "vit", progression.vit], ["Força", "str", progression.str_stat], ["Destreza", "dex", progression.dex], ["Inteligência", "int", progression.intelligence], ["Vigor", "vig", progression.vig]]
	for stat: Array in stats:
		var row := HBoxContainer.new()
		menu._content.add_child(row)
		var label := Label.new()
		label.text = "%s: %d" % [stat[0], int(stat[2]) + (5 if world.reference_campaign.active() else 0)]
		label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(label)
		var button: Button = menu._make_button(String(stat[0]) + " +1")
		button.disabled = progression.points_available <= 0
		button.custom_minimum_size = Vector2(145, 35)
		button.add_theme_font_size_override("font_size", 16)
		var style := StyleBoxFlat.new()
		style.bg_color = Color("#223238")
		style.content_margin_top = 3
		style.content_margin_bottom = 3
		style.content_margin_left = 12
		style.content_margin_right = 12
		button.add_theme_stylebox_override("normal", style)
		button.pressed.connect(menu._invest_stat.bind(StringName(stat[1])))
		row.add_child(button)
	if progression.points_invested > 0:
		menu._add_button("Redistribuir pontos de atributo", func() -> void:
			progression.reset_points()
			player.apply_progression_stats()
			world.reference_campaign.queue_save()
			menu._show_page(menu.Page.CHARACTER))
	line(menu, "DERIVADOS", true)
	line(menu, "PV %d/%d · Fôlego %.0f/%.0f\nDano bônus %d · Defesa %d · Crítico %.0f%%\nAparo %.0f ms · Regeneração %.1f/s · Proteção arcana %.0f%%\nTônico: base do item + %d PV de inteligência" % [player.health.current_hp, player.health.max_hp, player.stamina.current_stamina, player.stamina.max_stamina, progression.get_damage_bonus() + int(equipment.damage), int(equipment.defense), float(equipment.crit) * 100, player.effective_parry_window() * 1000, player.stamina.regen_rate, float(equipment.ward) * 100, progression.intelligence * 2])
	line(menu, "Ataque: %.1f FO · Esquiva: %.1f FO · Bloqueio base: %.1f FO" % [maxf(7.0, player.primary_attack.stamina_cost - progression.dex * 0.12), maxf(8.0, player.dodge_stamina_cost - float(equipment.dodge_stamina) - progression.dex * 0.4), maxf(8.0, 18.0 - progression.vig * 0.3 - float(equipment.block))])
	line(menu, "GRÜNWALD", true)
	line(menu, "Confiança local: %d · Konrad %s" % [world.village_reputation(), world.konrad_status()])
	var residents: Array = ReferenceCampaign.IDS.keys() if world.reference_campaign.active() else VillageCommunity.FAVOR.keys()
	var relations: PackedStringArray = []
	for id: String in residents: relations.append("%s: %d/10" % [id.capitalize(), world.community.relation(id)])
	line(menu, " · ".join(relations))
	menu._add_button("Voltar ao inventário", func() -> void: menu._show_page(menu.Page.INVENTORY))


static func line(menu: CanvasLayer, value: String, heading: bool = false) -> void:
	var label := Label.new()
	label.text = value
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if heading: label.add_theme_color_override("font_color", menu.GOLD)
	menu._content.add_child(label)
