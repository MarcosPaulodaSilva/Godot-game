extends RefCounted

const REQUEST_NAMES: Dictionary = {"roadwatch": "Vigília: 2 bandidos e 1 lobo", "medicine": "Reservas: 2 folhas medicinais", "supplies": "Armazém: 2 peles de lobo", "works": "Obras: contribua com 20 pontos"}
const CREATURES: Dictionary = {"bandit": "Bandido", "wolf": "Lobo", "husk": "Carcaça", "hound": "Cão das ruínas", "sentry": "Sentinela", "shade": "Sombra noturna", "guardian": "Guardião do Marco"}
const STATUS: Dictionary = {"available": "Disponível", "active": "Em andamento", "done": "Concluído", "none": "Sem urgência"}
const METRICS: Dictionary = {"security": "segurança", "supplies": "reservas", "medicine": "remédios", "morale": "ânimo"}


static func render(menu: CanvasLayer, world: MainWorld, npc: String, transcript: String, message: String) -> void:
	var c: VillageCommunity = world.community
	var notes: TravelChronicle = world.chronicle
	menu._title.text = "VIDA DE GRÜNWALD · DIA %d" % c.day()
	if not transcript.is_empty(): text(menu, transcript)
	if not message.is_empty(): text(menu, message)
	text(menu, "Segurança %.0f · Reservas %.0f · Remédios %.0f · Ânimo %.0f" % [c.metric("security"), c.metric("supplies"), c.metric("medicine"), c.metric("morale")])
	var local: bool = not world.in_dungeon and world.capital_zone.is_empty()
	if local:
		var r: Dictionary = c.request()
		var progress: String = ""
		if r.type == "roadwatch": progress = " · bandidos %d/2 · lobos %d/1" % [int(r.bandit), int(r.wolf)]
		if r.type == "works": progress = " · %d/20 pontos" % int(r.works)
		text(menu, "Pedido diário · " + REQUEST_NAMES[r.type] + "\n" + STATUS[r.status] + progress)
		if r.status != "done": action(menu, "Aceitar pedido" if r.status == "available" else "Entregar / concluir pedido", c.accept_request if r.status == "available" else c.complete_request)
		var need: Dictionary = c.urgent_need()
		if need.status != "none":
			text(menu, "Necessidade urgente · " + METRICS[need.type] + " · " + STATUS[need.status])
			if need.status != "done": action(menu, "Ajudar com a necessidade", c.help_urgent)
		for id: String in VillageCommunity.PROJECTS:
			var def: Dictionary = VillageCommunity.PROJECTS[id]
			if not npc.is_empty() and def.npc != npc: continue
			var p: Dictionary = c.project(id)
			text(menu, "%s · nível %d/3 · %d/%d pontos" % [def.name, int(p.level), int(p.progress), int(def.need[mini(2, int(p.level))])])
			if int(p.level) < 3:
				action(menu, "Financiar " + String(def.name) + " · 12 coroas", c.contribute.bind(id, false))
				var material: ItemData = world.player.inventory.find_item(StringName(def.material))
				action(menu, "Contribuir · 1 " + material.display_name, c.contribute.bind(id, true))
	if not npc.is_empty():
		text(menu, "Rumor local: " + ("As reservas médicas estão baixas; Elsbeth precisa de folhas." if c.metric("medicine") < 48 else ("A estrada precisa de uma ronda antes de escurecer." if c.metric("security") < 48 else "A praça se reúne ao entardecer; depois os moradores procuram abrigo.")))
		text(menu, "Laço com " + npc.capitalize() + ": %d/10" % c.relation(npc))
		if c.relation(npc) >= 2: action(menu, "Pedir favor de confiança · uma vez por dia", c.bond.bind(npc))
		if TravelChronicle.MEMORIES.has(npc) and world.story_flags.get(TravelChronicle.MEMORIES[npc][0], false):
			var memory: Array = TravelChronicle.MEMORIES[npc]
			if not (notes.state().get("memories", {}) as Dictionary).has(npc): action(menu, "Ouvir: " + String(memory[1]), notes.hear.bind(npc))
		if npc == "gerda": action(menu, "Organizar seis memórias · recompensa única", notes.compile_notes)
	var injuries: Dictionary = c.state().get("injuries", {})
	for id: String in injuries:
		if int(injuries[id]) <= 0: continue
		text(menu, "%s · %s" % [id.capitalize(), ["", "Abalado", "Ferido", "Muito ferido"][clampi(int(injuries[id]), 0, 3)]])
		if local:
			action(menu, "Cuidar de " + id.capitalize() + " · 1 folha", c.care.bind(id, true))
			action(menu, "Cuidar de " + id.capitalize() + " · %d coroas" % (8 + int(injuries[id]) * 4), c.care.bind(id, false))
	text(menu, "CRÔNICAS · LUGARES DESCOBERTOS")
	for place: String in notes.state().get("places", {}): text(menu, notes.state().places[place])
	text(menu, "BESTIÁRIO · DERROTAS REGISTRADAS")
	for kind: String in notes.state().get("kills", {}): text(menu, "%s · %d" % [CREATURES.get(kind, kind), int(notes.state().kills[kind])])
	text(menu, "MEMÓRIAS · converse com moradores depois de ajudá-los")
	for id: String in notes.state().get("memories", {}): text(menu, TravelChronicle.MEMORIES[id][1] + "\n" + TravelChronicle.MEMORIES[id][2])
	text(menu, "TÍTULOS · " + String(notes.state().get("active_title", "")))
	for id: String in notes.state().get("titles", {}):
		menu._add_button(TravelChronicle.TITLES[id], func() -> void:
			notes.state()["active_title"] = "" if notes.state().get("active_title", "") == TravelChronicle.TITLES[id] else TravelChronicle.TITLES[id]
			menu._show_page(menu.Page.COMMUNITY))
	menu._add_button("Voltar ao jogo", menu._close_menu)


static func text(menu: CanvasLayer, value: String) -> void:
	var label := Label.new()
	label.text = value
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	menu._content.add_child(label)


static func action(menu: CanvasLayer, label: String, callable: Callable) -> void:
	menu._add_button(label, func() -> void:
		var ok: bool = bool(callable.call())
		menu._community_message = "Registrado. Salve pelo menu para guardar a jornada." if ok else "Ainda não é possível: confira materiais, confiança, condição ou limite diário."
		menu._show_page(menu.Page.COMMUNITY))
