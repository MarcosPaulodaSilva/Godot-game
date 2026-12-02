class_name VillageCommunity
extends RefCounted

# Persistent local consequences, adapted from the HTML 0.25.1–0.25.9.
const PROJECTS: Dictionary = {
	"palisade": {"name": "Paliçada da estrada", "npc": "konrad", "material": "recovered_iron", "need": [30, 55, 85]},
	"infirmary": {"name": "Posto de Elsbeth", "npc": "elsbeth", "material": "medicinal_leaf", "need": [28, 52, 80]},
	"storehouse": {"name": "Armazém comunal", "npc": "otto", "material": "wolf_pelt", "need": [26, 50, 76]},
}
const FAVOR: Dictionary = {"elsbeth": "leaves_quest_complete", "gerda": "landing_done", "henning": "ferro_quest_complete", "eliza": "harvest_done", "konrad": "road_quest_complete", "otto": "road_quest_complete"}
var world: MainWorld


func state() -> Dictionary:
	if not world.story_flags.get("community") is Dictionary:
		world.story_flags["community"] = {"security": 68, "supplies": 64, "medicine": 60, "morale": 66, "day": 1, "projects": {}, "relations": {}, "bonds": {}, "injuries": {}, "care": {}, "contributions": 0}
	return world.story_flags["community"]


func validate() -> void:
	for key: String in ["security", "supplies", "medicine", "morale"]:
		var value: float = float(state().get(key, 60))
		state()[key] = clampf(value, 0, 100) if is_finite(value) else 60.0
	for key: String in ["projects", "relations", "bonds", "injuries", "care"]:
		if not state().get(key) is Dictionary: state()[key] = {}
	state()["day"] = maxi(1, int(state().get("day", 1)))
	for id: String in PROJECTS:
		if not (state().projects as Dictionary).get(id) is Dictionary: state().projects[id] = {"level": 0, "progress": 0}
		project(id).level = clampi(int(project(id).get("level", 0)), 0, 3)
		project(id).progress = clampi(int(project(id).get("progress", 0)), 0, 100000)
	for key: String in ["daily", "need"]:
		# Recompute malformed optional records; older saves simply have no records.
		if state().has(key) and not state()[key] is Dictionary: state().erase(key)
	if state().has("daily"):
		var daily: Dictionary = state().daily
		if not daily.get("type", "") in ["roadwatch", "supplies", "medicine", "works"] or not daily.get("status", "") in ["available", "active", "done"]:
			state().erase("daily")
		else:
			for key: String in ["bandit", "wolf", "works"]: daily[key] = maxi(0, int(daily.get(key, 0)))
	if state().has("need"):
		var need: Dictionary = state().need
		if not need.get("type", "") in ["security", "supplies", "medicine", "morale"] or not need.get("status", "") in ["available", "active", "done", "none"]:
			state().erase("need")
		else: need["progress"] = maxi(0, int(need.get("progress", 0)))


func day() -> int:
	return int(state().get("day", 1))


func metric(key: String) -> float:
	return float(state().get(key, 60))


func change(key: String, amount: float) -> void:
	state()[key] = clampf(metric(key) + amount, 0.0, 100.0)


func relation(id: String) -> int:
	var earned: int = 2 if world.story_flags.get(FAVOR.get(id, ""), false) else 0
	if world.reference_campaign.active():
		var quest_id: String = ReferenceCampaign.IDS.get(id, "")
		earned = (3 if id == "elsbeth" else 2) if not quest_id.is_empty() and world.reference_campaign.quest(quest_id) == "done" else 0
	return mini(10, earned + int((state().get("relations", {}) as Dictionary).get(id, 0)))


func befriend(id: String) -> void:
	var relations: Dictionary = state().get("relations", {})
	relations[id] = mini(8, int(relations.get(id, 0)) + 1)
	state()["relations"] = relations


func project(id: String) -> Dictionary:
	var projects: Dictionary = state().get("projects", {})
	if not projects.has(id):
		projects[id] = {"level": 0, "progress": 0}
	state()["projects"] = projects
	return projects[id]


func contribute(id: String, material: bool) -> bool:
	if not PROJECTS.has(id) or int(project(id).level) >= 3:
		return false
	var inv: InventoryComponent = world.player.inventory
	if material:
		if not inv.remove_item(world.reference_campaign.item_alias(StringName(PROJECTS[id].material))):
			return false
	elif inv.coins < 12:
		return false
	else:
		inv.coins -= 12
	var p: Dictionary = project(id)
	p.progress = int(p.progress) + (10 if material else 12)
	while int(p.level) < 3 and int(p.progress) >= int(PROJECTS[id].need[int(p.level)]):
		p.level = int(p.level) + 1
		change("morale", 4)
		if world.reference_campaign.active(): world.reference_campaign.add_reputation(1)
		else: world.player.progression.gain_xp(10)
	state()["contributions"] = int(state().get("contributions", 0)) + 1
	change("morale", 0.5)
	var daily: Dictionary = request()
	if daily.status == "active":
		daily.works = int(daily.works) + (10 if material else 12)
	apply_floors()
	return true


func apply_floors() -> void:
	for row: Array in [["security", "palisade", 34], ["medicine", "infirmary", 30], ["supplies", "storehouse", 32]]:
		state()[row[0]] = maxf(metric(row[0]), float(row[2]) + int(project(row[1]).level) * 8)


func trade_multiplier() -> float:
	var supply: float = metric("supplies")
	var mult: float = 0.94 if supply >= 82 else (0.97 if supply >= 68 else (1.12 if supply < 34 else (1.06 if supply < 48 else 1.0)))
	return mult * (1.0 - int(project("storehouse").level) * 0.012)


func recover_health(seconds: float) -> void:
	var medicine: float = maxf(0, metric("medicine") - 55) / 45.0 + int(project("infirmary").level) * 0.035
	for npc: Node in world.get_tree().get_nodes_in_group(&"npc"):
		if not npc is VillagerNPC or npc.health.is_dead(): continue
		var id: String = String(npc.npc_id)
		var rates: Dictionary = state().get("recovery_fraction", {})
		var gain: float = medicine * seconds * (1.0 if npc.is_sheltered else 0.3)
		if npc.guard_duty: gain += int(project("palisade").level) * seconds * 0.12
		rates[id] = float(rates.get(id, 0.0)) + gain
		if float(rates[id]) >= 1.0:
			npc.health.heal(floori(float(rates[id])))
			rates[id] = fmod(float(rates[id]), 1.0)
		state()["recovery_fraction"] = rates


func request() -> Dictionary:
	if not state().get("daily") is Dictionary or int(state()["daily"].get("day", 0)) != day():
		state()["daily"] = {"day": day(), "type": ["roadwatch", "supplies", "medicine", "works"][(day() * 17 + 5) % 4], "status": "available", "bandit": 0, "wolf": 0, "works": 0}
	return state()["daily"]


func accept_request() -> bool:
	if world.reference_campaign.active() and world.reference_campaign.quest("road") != "done": return false
	if request().status != "available":
		return false
	request().status = "active"
	return true


func complete_request() -> bool:
	var r: Dictionary = request()
	if r.status != "active":
		return false
	match String(r.type):
		"roadwatch":
			if int(r.bandit) < 2 or int(r.wolf) < 1: return false
		"works":
			if int(r.works) < 20: return false
		"medicine", "supplies":
			if not world.player.inventory.remove_item(world.reference_campaign.item_alias(&"medicinal_leaf" if r.type == "medicine" else &"wolf_pelt"), 2): return false
			change("medicine" if r.type == "medicine" else "supplies", 7)
	r.status = "done"
	var reward: Array = {"roadwatch": [18, 24], "supplies": [15, 18], "medicine": [12, 20], "works": [20, 22]}.get(String(r.type), [15, 22]) if world.reference_campaign.active() else [15, 22]
	world.player.inventory.coins += int(reward[0])
	world.player.progression.gain_xp(int(reward[1]))
	world.reference_campaign.add_reputation(1)
	change("morale", 2)
	befriend("otto")
	return true


func record_kill(kind: String) -> void:
	var r: Dictionary = request()
	if r.status == "active" and kind in ["bandit", "wolf"]:
		r[kind] = int(r[kind]) + 1
	var need: Dictionary = urgent_need()
	if need.get("status", "") == "active" and need.get("type", "") == "security":
		need.progress = int(need.get("progress", 0)) + 1


func urgent_need() -> Dictionary:
	if not state().get("need") is Dictionary or int(state()["need"].get("day", 0)) != day():
		var lowest: String = "security"
		for key: String in ["supplies", "medicine", "morale"]:
			if metric(key) < metric(lowest): lowest = key
		state()["need"] = {"day": day(), "type": lowest, "status": "available" if metric(lowest) < 48 else "none", "progress": 0}
	return state()["need"]


func help_urgent() -> bool:
	if world.reference_campaign.active() and world.reference_campaign.quest("road") != "done": return false
	var need: Dictionary = urgent_need()
	if need.status == "available":
		need.status = "active"
		return true
	if need.status != "active": return false
	match String(need.type):
		"security":
			if int(need.progress) < 3: return false
		"medicine", "supplies":
			if not world.player.inventory.remove_item(world.reference_campaign.item_alias(&"medicinal_leaf" if need.type == "medicine" else &"wolf_pelt"), 2): return false
		"morale":
			if world.player.inventory.coins < 12: return false
			world.player.inventory.coins -= 12
	change(need.type, 12)
	change("morale", 2)
	need.status = "done"
	world.player.progression.gain_xp(20)
	world.reference_campaign.add_reputation(1)
	return true


func assess(npc: VillagerNPC) -> void:
	var ratio: float = float(npc.health.current_hp) / npc.health.max_hp
	var severity: int = 3 if ratio <= 0.2 else (2 if ratio <= 0.45 else (1 if ratio <= 0.7 else 0))
	if severity == 0: return
	var injuries: Dictionary = state().get("injuries", {})
	injuries[String(npc.npc_id)] = maxi(severity, int(injuries.get(String(npc.npc_id), 0)))
	state()["injuries"] = injuries
	change("medicine", -1.8)
	change("security", -1.7)
	change("morale", -1.15)


func care(id: String, herb: bool) -> bool:
	var injuries: Dictionary = state().get("injuries", {})
	var cared: Dictionary = state().get("care", {})
	var severity: int = int(injuries.get(id, 0))
	if severity <= 0 or int(cared.get(id, 0)) == day(): return false
	if herb:
		if not world.player.inventory.remove_item(world.reference_campaign.item_alias(&"medicinal_leaf")): return false
	else:
		if world.player.inventory.coins < 8 + severity * 4: return false
		world.player.inventory.coins -= 8 + severity * 4
	injuries[id] = severity - 1
	cared[id] = day()
	state()["care"] = cared
	befriend(id)
	change("morale", 2)
	for npc: Node in world.get_tree().get_nodes_in_group(&"npc"):
		if npc is VillagerNPC and String(npc.npc_id) == id:
			npc.health.heal(ceili(npc.health.max_hp * 0.35))
	return true


func new_day() -> void:
	state()["day"] = day() + 1
	for key: String in ["security", "supplies", "medicine", "morale"]:
		change(key, 1.5)
	var injuries: Dictionary = state().get("injuries", {})
	for id: String in injuries:
		if metric("medicine") >= 45 and metric("supplies") >= 35:
			injuries[id] = maxi(0, int(injuries[id]) - 1)
	apply_floors()
	request()
	urgent_need()
	restore_residents()


func recovery_speed(id: String) -> float:
	return 1.0 - clampi(int((state().get("injuries", {}) as Dictionary).get(id, 0)), 0, 3) * 0.12


func restore_residents() -> void:
	for npc: Node in world.get_tree().get_nodes_in_group(&"npc"):
		if not npc is VillagerNPC: continue
		var severity: int = clampi(int((state().get("injuries", {}) as Dictionary).get(String(npc.npc_id), 0)), 0, 3)
		if severity > 0 and not npc.health.is_dead():
			npc.health.current_hp = mini(npc.health.current_hp, ceili(npc.health.max_hp * (0.75 - severity * 0.13)))


func bond(id: String) -> bool:
	var bonds: Dictionary = state().get("bonds", {})
	if relation(id) < 2 or int(bonds.get(id, 0)) == day(): return false
	if world.reference_campaign.active():
		var quest_id: String = ReferenceCampaign.IDS.get(id, "")
		if quest_id.is_empty() or world.reference_campaign.quest(quest_id) != "done": return false
	var player: Player = world.player
	match id:
		"konrad":
			change("security", 3)
			world.konrad.health.heal(20)
		"elsbeth":
			if player.health.current_hp == player.health.max_hp: return false
			player.health.heal(player.health.max_hp)
		"henning", "brunna":
			if not player.inventory.add_item(world.reference_campaign.item_alias(&"healing_tonic")): return false
		"gerda", "eliza":
			if not player.inventory.add_item(world.reference_campaign.item_alias(&"medicinal_leaf")): return false
		"otto":
			if player.health.current_hp == player.health.max_hp and player.stamina.current_stamina >= player.stamina.max_stamina: return false
			player.health.heal(ceili(player.health.max_hp * 0.3))
			player.stamina.restore(player.stamina.max_stamina)
		_: return false
	bonds[id] = day()
	state()["bonds"] = bonds
	return true


func support(kind: String) -> bool:
	var material: StringName = {"security": &"recovered_iron", "supplies": &"wolf_pelt", "medicine": &"medicinal_leaf"}.get(kind, &"")
	if material.is_empty(): return false
	if world.reference_campaign.active():
		var quest: String = {"security": "road", "supplies": "voices", "medicine": "herbs"}[kind]
		if world.reference_campaign.quest(quest) != "done": return false
	if not world.player.inventory.remove_item(world.reference_campaign.item_alias(material)): return false
	change(kind, float({"security": 7, "medicine": 9, "supplies": 6}[kind]))
	change("morale", 1)
	state()["contributions"] = int(state().get("contributions", 0)) + 1
	if int(state().contributions) % 4 == 0: world.reference_campaign.add_reputation(1)
	return true
