class_name MoriganChapter
extends Node

const TITLE: String = "Capítulo 2 · A estrada entre dois mundos"
const PROVISION_STOCK: Dictionary = {&"healing_tonic": 10, &"stamina_tonic": 8, &"shortbow": 36}
const ARMORER_STOCK: Dictionary = {&"village_blade": 58, &"ash_greatsword": 76, &"rusted_dual_blades": 66, &"iron_helm": 42, &"guard_legs": 31}
const CLOTH_STOCK: Dictionary = {&"linen_gloves": 11, &"leather_boots": 18, &"padded_tunic": 27, &"traveler_legs": 14}
const OPTIONS: Array[String] = ["Destacar uma escolta nos dias de feira", "Publicar os registros e reunir as cargas", "Testar escolta e registros juntos"]
const STANCES: Array[String] = ["escorta", "registros", "ensaio"]

var world: MainWorld


static func objective(flags: Dictionary, zone: StringName) -> String:
	if flags.get("chapter_two_complete", false):
		return "Capítulo concluído. A primeira remessa chegou a Grünwald."
	if flags.get("morigan_order", false):
		if flags.get("morigan_order_delivered", false):
			return "Confira a remessa recém-chegada junto à banca da praça de Grünwald."
		if not flags.get("morigan_cargo_dispatched", false):
			return "Mostre o despacho a Rikard, no pátio de cargas da capital, para liberar a primeira remessa."
		return "Leve o despacho de Beatrice a Brunna, em Grünwald."
	if flags.get("morigan_audience", false):
		return "Fale com Nicasia na Sala dos Relatórios, pela porta leste do salão."
	if not flags.get("capital_arrived", false):
		return "Apresente seu convite em Vadronia. A Estrada Real sai pelo leste da praça de Grünwald."
	if not flags.get("capital_registered", false):
		return "Registre o convite com Signe na Guilda, a oeste da avenida."
	if not flags.get("capital_flour", false) or not flags.get("capital_caravan", false):
		return "Ouça Mathilde no mercado oeste e Rikard no pátio de cargas a leste."
	return "Fale com Beatrice no salão." if zone == &"hall" else "Apresente o registro no portão norte do Castelo Morigan."


static func chronicle(flags: Dictionary) -> Array[Dictionary]:
	var pages: Array[Dictionary] = []
	if flags.get("capital_arrived", false):
		pages.append({"title": "O vale de Vadronia", "text": "Você seguiu pela Estrada Real até a capital. O Castelo Morigan domina o vale. Nas ruas abaixo, comerciantes e condutores mantêm a cidade abastecida."})
	if flags.get("capital_flour", false) and flags.get("capital_caravan", false):
		pages.append({"title": "O que falta nas carroças", "text": "Mathilde registrou viagens de farinha perdidas. Rikard explicou por que os condutores temem o caminho de volta. A Guilda reuniu as duas versões para a audiência."})
	if flags.get("morigan_audience", false):
		pages.append({"title": "A mesa dos Morigan", "text": "Beatrice ouviu seu relato, Henry discutiu como conferir as entregas e Julian defendeu os trabalhadores da estrada. Sua proposta foi aceita para a primeira remessa: " + policy(flags) + "."})
	if flags.get("morigan_order", false):
		pages.append({"title": "O despacho de Beatrice", "text": "Nicasia separou os relatos da estrada das hipóteses sobre a ruína. Você recebeu o despacho para Grünwald e o selo de hóspede dos Morigan."})
	if flags.get("morigan_cargo_dispatched", false):
		pages.append({"title": "A primeira carroça", "text": "Rikard conferiu o despacho e liberou a carga. A primeira remessa seguiu pela Estrada Real de acordo com a proposta aceita na audiência."})
	if flags.get("chapter_two_complete", false):
		pages.append({"title": "Capítulo 2 concluído · A primeira remessa", "text": "Brunna registrou o despacho e a vila recebeu sua primeira remessa. A Coroa poderá acompanhar os resultados pelos próximos relatos. O que acontece no Marco Partido continua em aberto."})
	return pages


static func policy(flags: Dictionary) -> String:
	match String(flags.get("morigan_stance", "")):
		"escorta": return "escolta nos dias de feira"
		"registros": return "cargas reunidas com registro público"
		_: return "teste de escolta com registro público"


static func caravan_stock(flags: Dictionary) -> Dictionary:
	match String(flags.get("morigan_stance", "")):
		"escorta": return {&"healing_tonic": 10, &"stamina_tonic": 8, &"road_charm": 30}
		"registros": return {&"healing_tonic": 8, &"stamina_tonic": 7, &"linen_gloves": 9}
		_: return {&"healing_tonic": 9, &"stamina_tonic": 7, &"leather_boots": 16}


func interact(id: StringName, speaker: String, line: String) -> void:
	var flags: Dictionary = world.story_flags
	var clock: Node = get_node("/root/GameClock")
	match id:
		&"royal_road_travel":
			if flags.get("morigan_invitation_received", false):
				clock.call("advance_hours", 3.0)
				flags["capital_arrived"] = true
				world.set_capital_zone(&"city", CapitalDistrict.GATE)
				return
			line = "As carroças seguem para Vadronia. O correio real recebe testemunhas no posto ao lado da praça."
		&"city_exit":
			clock.call("advance_hours", 3.0)
			world.set_capital_zone(&"", Vector2(212, 29))
			return
		&"capital_wait":
			clock.call("set_hour", 7.0)
			world.player.health.heal(world.player.health.max_hp)
			line = "Você esperou na sala comum até as 7h."
		&"signe":
			flags["capital_registered"] = true
			line = "Registrei seu convite. Antes de subir, procure Mathilde na feira de alimentos e Rikard no pátio de cargas. Quero que seus depoimentos cheguem juntos à audiência."
			if flags.get("capital_flour", false) and flags.get("capital_caravan", false):
				line = "As duas contas estão anexadas ao registro. A guarda do castelo já pode recebê-lo."
		&"mathilde":
			if flags.get("capital_registered", false) and not flags.get("capital_flour", false):
				flags["capital_flour"] = true
				line = "Aqui está minha conta. Perdi duas entregas de farinha de Grünwald. Se as carroças voltarem em segurança, posso reabrir o segundo forno."
			else:
				world.get_node(^"PauseMenu").open_shop("PROVISÕES DE MATHILDE", PROVISION_STOCK)
				return
		&"rikard":
			if flags.get("morigan_order", false) and not flags.get("morigan_cargo_dispatched", false):
				flags["morigan_cargo_dispatched"] = true
				line = "O selo confere. Vou soltar a primeira carroça com " + policy(flags) + ". Encontre Brunna na vila para fechar o registro."
			elif flags.get("morigan_cargo_dispatched", false):
				line = "A remessa já seguiu. Brunna vai receber a carga em Grünwald."
			elif flags.get("capital_registered", false):
				flags["capital_caravan"] = true
				line = "Anotei as viagens interrompidas. Os condutores querem uma hora certa de saída e garantia de que alguém se dará conta se não voltarem."
		&"wolfram":
			world.get_node(^"PauseMenu").open_shop("OFICINA DE WOLFRAM", ARMORER_STOCK)
			return
		&"ilmara":
			world.get_node(^"PauseMenu").open_shop("TÔNICOS DE ILMARA", {&"healing_tonic": 11, &"stamina_tonic": 7})
			return
		&"otto_urbano":
			world.get_node(^"PauseMenu").open_shop("TECIDOS DE OSKAR", CLOTH_STOCK)
			return
		&"castle_gate":
			var hour: float = float(clock.get("current_hour"))
			if hour < 6.0 or hour >= 20.0:
				line = "O castelo recebe visitas das 6h às 20h. Você pode esperar na Estalagem da Ponte, no lado oeste."
			elif flags.get("morigan_audience", false) or (flags.get("capital_registered", false) and flags.get("capital_flour", false) and flags.get("capital_caravan", false)):
				world.set_capital_zone(&"hall", CapitalDistrict.HALL_ENTRY)
				return
			else:
				line = "Um convite abre o caminho até a capital. Para a audiência, traga o registro de Signe e os dois depoimentos do mercado."
		&"palace_exit":
			if world.capital_zone == &"hall":
				world.set_capital_zone(&"city", CapitalDistrict.CASTLE_GATE + Vector2(-8,23))
			else:
				world.set_capital_zone(&"hall", Vector2(247,-72))
			return
		&"archives_door":
			if flags.get("morigan_audience", false):
				world.set_capital_zone(&"archives", CapitalDistrict.ARCHIVE_ENTRY)
				return
			line = "Nicasia aguarda a audiência antes de recolher o relato para o arquivo."
		&"beatrice":
			if not flags.get("morigan_audience", false):
				world.get_node(^"PauseMenu").open_audience(OPTIONS, _agree)
				return
			line = "O acordo é " + policy(flags) + ". Nicasia fará chegar a Grünwald uma cópia selada."
		&"henry":
			if flags.get("morigan_audience", false):
				line = "Anotarei a hora de saída e a de chegada. Se a farinha voltar a circular, teremos algo concreto para mostrar ao conselho."
				if flags.get("morigan_stance") == "escorta":
					line = "Julian terá sua escolta. Peço apenas que ninguém esqueça de anotar quando as carroças voltarem."
		&"julian":
			if flags.get("morigan_audience", false):
				line = "Vou conferir o caminho com os guardas. Uma patrulha deve conhecer os condutores pelo nome."
				if flags.get("morigan_stance") == "registros":
					line = "Henry quer reunir as cargas. Se o livro acusar outra viagem perdida, vou cobrar guarda para a estrada."
		&"kian":
			if not flags.get("kian_bridge", false):
				flags["kian_bridge"] = true
				line = "Leve este desenho. Se colocarem uma lanterna onde marquei, quem voltar tarde vai enxergar o caminho até Grünwald."
			else:
				line = "Quando passar pela estrada, repare em quanto do vale se vê daquele ponto."
		&"nicasia":
			if flags.get("morigan_audience", false):
				flags["morigan_order"] = true
				line = "Aqui estão o selo de hóspede e o despacho de Beatrice. Rikard pode liberar a carga com esse selo. Depois, leve a via de Grünwald a Brunna. O mistério da ruína fica em outro relato."
		&"grunwald_delivery":
			if flags.get("morigan_order_delivered", false) and not flags.get("chapter_two_complete", false):
				flags["chapter_two_complete"] = true
				world.player.inventory.coins += 35
				world.player.inventory.add_item(&"healing_tonic")
				world.hud.dismiss_dialogue()
				world.get_node(^"PauseMenu").open_latest_history()
				return
			line = "A primeira remessa chegou. O despacho consumado está registrado no caderno."
		&"grunwald_capital_stall":
			if flags.get("chapter_two_complete", false):
				world.get_node(^"PauseMenu").open_shop("BANCA DAS CARROÇAS", caravan_stock(flags))
				return
	var portrait_key: StringName = &""
	if world.district != null and world.district.stops.get(id) is VillagerNPC:
		portrait_key = (world.district.stops[id] as VillagerNPC).sprite_key
	world.hud._on_dialogue_requested(speaker, line, portrait_key)


func _agree(choice: int) -> void:
	if world.story_flags.get("morigan_audience", false):
		return
	world.story_flags["morigan_audience"] = true
	world.story_flags["morigan_stance"] = STANCES[choice]
	world.hud._on_dialogue_requested("Beatrice Morigan", "Vamos testar a medida na próxima feira. Nicasia pode entregar o despacho na Sala dos Relatórios.")
