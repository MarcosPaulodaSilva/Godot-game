class_name TravelChronicle
extends RefCounted

const PLACES: Dictionary = {
	"village": ["Grünwald", Vector2.ZERO, 130.0],
	"lake": ["Ancoradouro do lago", Vector2(-440, -170), 115.0],
	"farm": ["Horta de Eliza", Vector2(300, 200), 100.0],
	"camp": ["Acampamento do bosque", Vector2(550, 160), 100.0],
	"gate": ["Ruína do Marco Partido", Vector2(524, -211), 90.0],
}
const MEMORIES: Dictionary = {
	"elsbeth": ["leaves_quest_complete", "Ervas que sustentam a vila", "Elsbeth reserva as folhas medicinais para quem não consegue viajar até a capital."],
	"gerda": ["landing_done", "O ancoradouro voltou", "Gerda lembra que o lago liga os moradores aos caminhos fora da estrada principal."],
	"eliza": ["harvest_done", "Da horta para a praça", "Eliza explica como a pequena colheita abastece a feira de Grünwald."],
	"henning": ["ferro_quest_complete", "Ferramentas recuperadas", "Henning transforma o ferro da estrada em ferramentas úteis para os moradores."],
	"konrad": ["road_quest_complete", "A ronda e os relatos", "Konrad conhece as trilhas, mas prefere confirmar os relatos antes de prometer segurança."],
	"brunna": ["crypt_cleared", "O relato da ruína", "Brunna preserva os depoimentos sem fingir que a Guilda já conhece a origem do Marco Partido."],
}
const TITLES: Dictionary = {"helper": "Amigo de Grünwald", "road": "Guardião da passagem", "explorer": "Cronista da fronteira", "bestiary": "Caçador prudente", "builder": "Benfeitor de Grünwald", "storyteller": "Guardião de histórias", "guardian": "Vencedor do Marco", "home": "Companheiro de Grünwald"}
var world: MainWorld
var _legacy_memories: Dictionary = {}


func state() -> Dictionary:
	if not world.story_flags.get("chronicle") is Dictionary:
		world.story_flags["chronicle"] = {"places": {}, "kills": {}, "memories": {}, "titles": {}, "active_title": ""}
	return world.story_flags["chronicle"]


func validate() -> void:
	for key: String in ["places", "kills", "memories", "titles"]:
		if not state().get(key) is Dictionary: state()[key] = {}
	for id: String in (state().memories as Dictionary).keys():
		if not memory_catalog().has(id): state().memories.erase(id)
	for id: String in (state().titles as Dictionary).keys():
		if not TITLES.has(id): state().titles.erase(id)
	if not state().get("active_title", "") in TITLES.values(): state()["active_title"] = ""


func discover(id: String, label: String) -> void:
	var places: Dictionary = state().get("places", {})
	if places.has(id): return
	places[id] = label
	state()["places"] = places
	if world.reference_campaign.active():
		world.player.progression.gain_xp(int({"lake": 8, "camp": 10, "old_stone": 12, "gate": 14, "crypt": 18, "warden": 25, "dawn": 10}.get(id, 0)))
		world.player.apply_progression_stats()


func probe() -> void:
	if world.in_dungeon:
		discover("crypt", "Cripta do Marco Partido")
	elif not world.capital_zone.is_empty():
		discover(String(world.capital_zone), world.location_name())
	else:
		for id: String in PLACES:
			var position: Vector2 = PLACES[id][1]
			if id == "lake": position = world.test_arena.get_node(^"LandingRope").global_position
			if id == "farm": position = world.test_arena.get_node(^"HarvestCrate").global_position
			if world.player.global_position.distance_to(position) < float(PLACES[id][2]):
				discover(id, PLACES[id][0])
	var titles: Dictionary = state().get("titles", {})
	var previous: Array = titles.keys()
	if world.CHAPTER.favors(world.story_flags) >= 1: titles["helper"] = true
	if world.story_flags.get("road_quest_complete", false) and world.community.metric("security") >= 60: titles["road"] = true
	if (state().get("places", {}) as Dictionary).size() >= 6: titles["explorer"] = true
	if (state().get("kills", {}) as Dictionary).size() >= 4: titles["bestiary"] = true
	var levels: int = 0
	for id: String in VillageCommunity.PROJECTS: levels += int(world.community.project(id).level)
	if levels >= 5: titles["builder"] = true
	if state().get("compiled", false): titles["storyteller"] = true
	if world.story_flags.get("crypt_cleared", false): titles["guardian"] = true
	var bonds: int = 0
	for id: String in VillageCommunity.FAVOR:
		if world.community.relation(id) >= 2: bonds += 1
	if bonds >= 3: titles["home"] = true
	state()["titles"] = titles
	if world.reference_campaign.active():
		var earned: int = 0
		for id: String in titles:
			if not previous.has(id): earned += int({"helper": 15, "road": 20, "explorer": 20, "bestiary": 25, "builder": 30, "storyteller": 30, "home": 30, "guardian": 45}.get(id, 0))
		if earned > 0:
			world.player.progression.gain_xp(earned)
			world.player.apply_progression_stats()


func record_kill(kind: String) -> void:
	if world.reference_campaign.active(): world.reference_campaign.kill(kind)
	var kills: Dictionary = state().get("kills", {})
	kills[kind] = int(kills.get(kind, 0)) + 1
	state()["kills"] = kills
	world.community.record_kill(kind)


func hear(id: String) -> bool:
	if not memory_catalog().has(id) or not memory_eligible(id): return false
	var memories: Dictionary = state().get("memories", {})
	if memories.has(id): return false
	memories[id] = true
	state()["memories"] = memories
	world.community.befriend(memory_catalog()[id].speaker)
	if world.reference_campaign.active():
		world.player.progression.gain_xp(int(memory_catalog()[id].get("xp", 0)))
		world.player.apply_progression_stats()
		world.reference_campaign.queue_save()
	return true


func compile_notes() -> bool:
	if state().get("compiled", false) or (state().get("memories", {}) as Dictionary).size() < 6: return false
	state()["compiled"] = true
	world.player.inventory.coins += 35
	world.player.progression.gain_xp(45)
	if world.reference_campaign.active():
		world.reference_campaign.add_reputation(1)
		world.reference_campaign.queue_save()
	return true


func memory_catalog() -> Dictionary:
	if world.reference_campaign.active(): return world.reference_campaign.content.memories
	if _legacy_memories.is_empty():
		for id: String in MEMORIES: _legacy_memories[id] = {"speaker": id, "name": MEMORIES[id][1], "text": MEMORIES[id][2]}
	return _legacy_memories


func memory_eligible(id: String) -> bool:
	if not world.reference_campaign.active(): return MEMORIES.has(id) and world.story_flags.get(MEMORIES[id][0], false) == true
	var campaign: ReferenceCampaign = world.reference_campaign
	match id:
		"otto_village": return true
		"konrad_road": return campaign.quest("road") == "done" or (state().get("places", {}) as Dictionary).has("camp")
		"elsbeth_leaf": return campaign.quest("herbs") == "done" or world.player.inventory.get_quantity(&"html_silverleaf") > 0
		"brunna_iron": return campaign.quest("forge") == "done" or world.player.inventory.get_quantity(&"html_bandit_token") > 0
		"gerda_stone": return campaign.state().old_stone == true
		"ruins_echo": return world.story_flags.get("crypt_entered", false) == true
		"night_watch": return world.community.day() > 1
		"common_work":
			for project: String in VillageCommunity.PROJECTS:
				if int(world.community.project(project).level) > 0: return true
	return false


func show_notes() -> bool:
	if (state().get("places", {}) as Dictionary).size() < 4 or state().get("notes_reward", false): return false
	state()["notes_reward"] = true
	world.player.progression.gain_xp(30)
	world.community.befriend("gerda")
	return true
