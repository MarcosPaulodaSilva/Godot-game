class_name CryptLayout
extends RefCounted

enum RoomType { ENTRANCE, COMBAT, MINI_BOSS, TREASURE, REST, BOSS }

class RoomNode:
	var id: int
	var grid_pos: Vector2i
	var type: RoomType
	var neighbors: Array[int] = []

	func _init(p_id: int, p_pos: Vector2i, p_type: RoomType) -> void:
		id = p_id
		grid_pos = p_pos
		type = p_type


var seed_used: int = 0
var rooms: Array[RoomNode] = []
var main_path: Array[int] = []
var occupied: Dictionary = {} # Vector2i -> int (room id)


static func generate(seed_value: int) -> CryptLayout:
	var attempt_seed: int = seed_value
	for _attempt in range(16):
		var layout := CryptLayout.new()
		layout.seed_used = seed_value
		if layout._build(attempt_seed) and layout.validate():
			return layout
		attempt_seed += 1
	return null


func _build(attempt_seed: int) -> bool:
	rooms.clear()
	main_path.clear()
	occupied.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = attempt_seed

	# A run exige dois encontros, miniboss, descanso, mais um encontro e chefe final.
	var sequence: Array[RoomType] = [
		RoomType.ENTRANCE,
		RoomType.COMBAT,
		RoomType.COMBAT,
		RoomType.MINI_BOSS,
		RoomType.REST,
		RoomType.COMBAT,
		RoomType.TREASURE,
		RoomType.BOSS,
	]

	var current_pos := Vector2i.ZERO
	var prev_id: int = -1
	var dirs: Array[Vector2i] = [Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT]

	for i in range(sequence.size()):
		var room_type: RoomType = sequence[i]
		if i > 0:
			var candidates: Array[Vector2i] = []
			for d in dirs:
				var p: Vector2i = current_pos + d
				if not occupied.has(p):
					candidates.append(p)
			if candidates.is_empty():
				return false
			current_pos = candidates[rng.randi_range(0, candidates.size() - 1)]

		var room := RoomNode.new(rooms.size(), current_pos, room_type)
		rooms.append(room)
		main_path.append(room.id)
		occupied[current_pos] = room.id
		if prev_id >= 0:
			_connect_rooms(prev_id, room.id)
		prev_id = room.id

	# Ramificacao opcional de tesouro conectada a uma sala de combate intermediaria
	for anchor_id in [2, 1, 0]:
		var anchor: RoomNode = rooms[anchor_id]
		var branch_candidates: Array[Vector2i] = []
		for d in dirs:
			var p: Vector2i = anchor.grid_pos + d
			if not occupied.has(p):
				branch_candidates.append(p)
		if not branch_candidates.is_empty():
			var b_pos: Vector2i = branch_candidates[rng.randi_range(0, branch_candidates.size() - 1)]
			var treasure := RoomNode.new(rooms.size(), b_pos, RoomType.TREASURE)
			rooms.append(treasure)
			occupied[b_pos] = treasure.id
			_connect_rooms(anchor_id, treasure.id)
			break

	return true


func _connect_rooms(a_id: int, b_id: int) -> void:
	if not rooms[a_id].neighbors.has(b_id):
		rooms[a_id].neighbors.append(b_id)
	if not rooms[b_id].neighbors.has(a_id):
		rooms[b_id].neighbors.append(a_id)


func validate() -> bool:
	if rooms.size() < 8 or main_path.size() != 8:
		return false
	if rooms[0].type != RoomType.ENTRANCE:
		return false
	var expected: Array[RoomType] = [RoomType.ENTRANCE, RoomType.COMBAT, RoomType.COMBAT, RoomType.MINI_BOSS, RoomType.REST, RoomType.COMBAT, RoomType.TREASURE, RoomType.BOSS]
	for index in range(expected.size()):
		if rooms[main_path[index]].type != expected[index]:
			return false

	var boss_id: int = -1
	var seen_positions: Dictionary = {}
	for r in rooms:
		if seen_positions.has(r.grid_pos):
			return false
		seen_positions[r.grid_pos] = true
		if r.type == RoomType.BOSS:
			boss_id = r.id

	if boss_id < 0:
		return false

	# BFS a partir de ENTRANCE garantindo que todas as salas (e o Boss) sao alcancaveis
	var visited: Dictionary = {0: true}
	var queue: Array[int] = [0]
	while not queue.is_empty():
		var cur: int = queue.pop_front()
		for nb in rooms[cur].neighbors:
			if not visited.has(nb):
				visited[nb] = true
				queue.append(nb)

	return visited.size() == rooms.size() and visited.has(boss_id)
