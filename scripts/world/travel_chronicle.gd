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


func state() -> Dictionary:
	if not world.story_flags.get("chronicle") is Dictionary:
		world.story_flags["chronicle"] = {"places": {}, "kills": {}, "memories": {}, "titles": {}, "active_title": ""}
	return world.story_flags["chronicle"]


func validate() -> void:
	for key: String in ["places", "kills", "memories", "titles"]:
		if not state().get(key) is Dictionary: state()[key] = {}
	for id: String in (state().memories as Dictionary).keys():
		if not MEMORIES.has(id): state().memories.erase(id)
	for id: String in (state().titles as Dictionary).keys():
		if not TITLES.has(id): state().titles.erase(id)
	if not state().get("active_title", "") in TITLES.values(): state()["active_title"] = ""


func discover(id: String, label: String) -> void:
	var places: Dictionary = state().get("places", {})
	if places.has(id): return
	places[id] = label
	state()["places"] = places
	# Observation is recorded without extra XP inflation in the two existing chapters.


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


func record_kill(kind: String) -> void:
	var kills: Dictionary = state().get("kills", {})
	kills[kind] = int(kills.get(kind, 0)) + 1
	state()["kills"] = kills
	world.community.record_kill(kind)


func hear(id: String) -> bool:
	if not MEMORIES.has(id) or not world.story_flags.get(MEMORIES[id][0], false): return false
	var memories: Dictionary = state().get("memories", {})
	if memories.has(id): return false
	memories[id] = true
	state()["memories"] = memories
	world.community.befriend(id)
	return true


func compile_notes() -> bool:
	if state().get("compiled", false) or (state().get("memories", {}) as Dictionary).size() < 6: return false
	state()["compiled"] = true
	world.player.inventory.coins += 35
	world.player.progression.gain_xp(45)
	return true
