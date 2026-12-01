class_name CapitalDistrict
extends Node2D

signal interacted(id: StringName, speaker: String, line: String)

const NPC: PackedScene = preload("res://scenes/npcs/villager_npc.tscn")
const POINT: PackedScene = preload("res://scenes/world/story_point.tscn")
const ART: String = "res://assets/vadronia/"
const CUTOUT: Material = preload("res://assets/vadronia/world/cutout.tres")
const GATE: Vector2 = Vector2(0, 298)
const CASTLE_GATE: Vector2 = Vector2(0, -163)
const HALL_ENTRY: Vector2 = Vector2(0, 137)
const ARCHIVE_ENTRY: Vector2 = Vector2(0, 137)

var zone: StringName
var stops: Dictionary[StringName, Node2D] = {}
var _markers: Dictionary[Node2D, Label] = {}
var _routes := VillageRoutes.new()
var _street: Node2D
var _lamp_texture: GradientTexture2D


func build(place: StringName) -> void:
	zone = place
	y_sort_enabled = true
	z_as_relative = false
	var floor_art: String = "cidade" if zone == &"city" else ("salao" if zone == &"hall" else "arquivo")
	_sprite(self, "capital/" + floor_art, Vector2.ZERO, 1280.0, true)
	$Floor.z_index = -5
	_street = Node2D.new()
	_street.name = "Street"
	_street.y_sort_enabled = true
	add_child(_street)
	if zone == &"city":
		_build_city()
	else:
		_build_palace()


func _build_city() -> void:
	_bounds(Vector2(596, 312), Vector2(0, 14))
	_prop("capital/castelo", Vector2(0, -190), 480, Vector2(430, 34))
	# The same human-scale façade kit as Grünwald leaves alleys between plots.
	for row: Array in [
		["hall",-487,-196,124], ["store",-319,-201,124], ["hall",305,-181,124],
		["guild",420,-196,120], ["store",538,-181,124],
		["inn",-471,-14,138], ["guild",-369,-61,126],
		["store",-225,-42,124], ["cottage",-111,-45,124],
		["store",207,-63,124], ["forge",371,-34,130], ["store",506,-32,124],
		["cottage",-534,129,124], ["cottage",-529,266,124],
		["store",-399,281,124], ["store",532,117,124],
		["inn",502,279,125], ["cottage",360,279,124],
	]:
		var facade: String = "guild" if row[0] == "hall" else row[0]
		_prop("world/" + facade, Vector2(row[1], row[2]), row[3], Vector2(row[3] * 0.69, 30.0))
	for row: Array in [
		[-360, 120, "stall"], [-260, 120, "stall"], [-160, 120, "stall"],
		[-360, 200, "stall"], [-260, 200, "stall"], [-160, 200, "stall"],
		[220, 81, "stall"], [330, 81, "stall_tools"],
		[220, 164, "stall_tools"], [330, 164, "stall_tools"],
		[220, 226, "stall_cloth"], [330, 226, "stall_cloth"],
	]:
		_prop("world/" + row[2], Vector2(row[0], row[1]), 66, Vector2(49, 16))
	_prop("world/fountain", Vector2(105, -112), 64, Vector2(31, 22))
	for row: Array in [
		["cart",-427,179,61], ["cart",451,185,57], ["produce",-311,147,26],
		["hay",-419,217,26], ["produce",-224,140,25], ["barrels",-317,210,25],
		["crate",426,106,24], ["chest",207,112,24], ["crate",281,238,27],
		["barrels",332,113,25], ["bench",-115,15,32], ["bench",104,14,32],
		["planter",-300,-150,33], ["planter",310,-132,33], ["flowers",-205,-150,27],
		["flowers",205,-150,28], ["brazier",404,-2,26], ["books",-371,-35,26],
		["planter",-242,25,35], ["planter",-185,25,35], ["planter",225,17,35],
		["shrubs",-210,14,35], ["shrubs",199,4,35], ["barrels",-468,118,28],
		["anvil",405,-9,34], ["woodpile",340,-17,32],
		["flowers",-506,-151,28], ["flowers",-460,-151,28],
		["flowers",310,-134,30], ["flowers",430,-143,28],
		["planter",-102,278,32], ["planter",101,278,32],
		["crate",462,223,27], ["barrels",487,210,27], ["hay",460,249,23],
		["oak",-520,-114,57], ["oak",536,-129,59], ["birch",-544,191,42],
		["pine",550,222,54], ["pine",-568,-239,53], ["rocks",545,-224,41],
	]:
		_prop("world/" + row[0], Vector2(row[1],row[2]), row[3])
	for position: Vector2 in [Vector2(-60,275), Vector2(60,275), Vector2(-115,100), Vector2(109,100), Vector2(-451,113), Vector2(447,114), Vector2(-389,-17), Vector2(403,-16), Vector2(-80,-150), Vector2(80,-150)]:
		_lantern(position)
	_point(&"city_exit", "Estrada Real · Grünwald", GATE + Vector2(0, 6), "Voltar a Grünwald pela Estrada Real.")
	_point(&"castle_gate", "Portão dos Morigan", CASTLE_GATE, "Apresentar o convite à guarda.")
	_point(&"capital_wait", "Estalagem da Ponte", Vector2(-466,35), "Esperar até as 7h.")
	_point(&"city_directions", "Mapa da capital", Vector2(36,248), "Mercado de alimentos a oeste. Oficinas e vendedores a leste. A Guilda fica a noroeste da avenida. O castelo fica no alto, ao norte.")
	_point(&"food_market", "Praça dos Fornos", Vector2(-138,112), "A feira recebe farinha e hortaliças da estrada sul. Mathilde tem a banca de provisões no meio da praça.")
	_point(&"makers_market", "Rua dos Ofícios", Vector2(135,57), "Siga a rua para a forja, a banca de tônicos e o pátio onde os condutores deixam as cargas.")
	_point(&"nobles_street", "Subida dos Morigan", Vector2(116,-143), "O pátio elevado dá acesso ao castelo. As casas da corte circundam os jardins.")
	_citizen(&"adal", "Adal", "Guarda do portão", Vector2(30,-143), Vector2(65,-129), Vector2(42,-131), Vector2(30,-143), "Os Morigan recebem visitas pelo portão norte. Tenha consigo o registro da Guilda.", true)
	_citizen(&"signe", "Signe", "Escrivã da Guilda", Vector2(-390,-34), Vector2(-372,-14), Vector2(-205,18), Vector2(-385,-42), "A Guilda registra quem chega com correspondência da Coroa.")
	_citizen(&"mathilde", "Mathilde", "Padeira do mercado oeste", Vector2(-250,151), Vector2(-219,152), Vector2(-141,158), Vector2(-350,242), "Hoje assamos menos. As carroças de farinha de Grünwald já perderam duas viagens.")
	_citizen(&"rikard", "Rikard", "Mestre das carroças", Vector2(354,194), Vector2(397,178), Vector2(133,159), Vector2(463,239), "De noite os condutores se recusam a voltar sem vigia. Mercadoria parada sai cara para os dois lados.")
	_citizen(&"wolfram", "Wolfram", "Armeiro", Vector2(330,113), Vector2(318,123), Vector2(149,91), Vector2(380,-5), "Faço bainhas e ajusto armaduras para quem sobe ao castelo.")
	_citizen(&"frida", "Frida", "Estalajadeira", Vector2(-446,31), Vector2(-446,64), Vector2(-216,20), Vector2(-466,22), "Você pode esperar pelo amanhecer na estalagem. Use a placa da entrada.")
	_citizen(&"ilmara", "Ilmara", "Erveira", Vector2(219,112), Vector2(239,116), Vector2(164,72), Vector2(262,-8), "No mercado leste vendo tônicos para quem viaja pela estrada.")
	_citizen(&"otto_urbano", "Oskar", "Mercador de tecidos", Vector2(282,245), Vector2(258,249), Vector2(168,158), Vector2(385,246), "O vento no vale muda antes da chuva. Guarde a lã nas caixas.")
	_citizen(&"oswin", "Oswin", "Aprendiz de forja", Vector2(391,24), Vector2(432,11), Vector2(186,78), Vector2(479,-6), "Busquei carvão no pátio. Wolfram começa cedo quando chegam encomendas da ronda.", false, &"lukas")
	_citizen(&"lenke", "Lenke", "Florista", Vector2(-146,155), Vector2(-122,168), Vector2(-179,75), Vector2(-160,-12), "Reservo as flores claras para as janelas altas na subida do castelo.", false, &"marta")
	_citizen(&"greta", "Greta", "Compradora da estalagem", Vector2(-344,153), Vector2(-310,179), Vector2(-158,61), Vector2(-469,222), "A estalagem serve o que chega da feira. Se a estrada fecha, o cardápio diminui.", false, &"gerda")
	_citizen(&"frederik", "Frederik", "Ronda do mercado", Vector2(-39,268), Vector2(-104,204), Vector2(-56,231), Vector2(-39,268), "Deixo a passagem central livre para as carroças e os viajantes.", true, &"adal")
	_citizen(&"hilde", "Hilde", "Carregadora", Vector2(424,159), Vector2(390,143), Vector2(138,198), Vector2(493,217), "Os caixotes para Grünwald ficam separados dos do castelo. Confiro cada um antes da viagem.", false, &"elsbeth")


func _build_palace() -> void:
	_bounds(Vector2(317, 173), Vector2(0, -11))
	_point(&"palace_exit", "Saída para a capital" if zone == &"hall" else "Voltar ao salão", Vector2(0, 146), "Voltar.")
	if zone == &"hall":
		_prop("capital/alcova", Vector2(267,-111), 74, Vector2(51,12))
		_point(&"archives_door", "Sala dos Relatórios", Vector2(267,-89), "Entrar na Sala dos Relatórios.")
		for x: int in [-200,-82,78,194]:
			_prop("capital/janela", Vector2(x,-159), 80)
		for position: Vector2 in [Vector2(-145,-98), Vector2(150,-98), Vector2(-96,17), Vector2(96,17), Vector2(-87,116), Vector2(87,116)]:
			_prop("world/brazier",position,34,Vector2(19,13))
			_lantern(position, false)
		for position: Vector2 in [Vector2(-219,71),Vector2(216,71),Vector2(-213,-44),Vector2(212,-40)]:
			_prop("world/bench",position,52,Vector2(32,13))
		_citizen(&"beatrice", "Beatrice Morigan", "Regente de Vadronia", Vector2(0,-106), Vector2(30,-94), Vector2(0,-95), Vector2(-181,-58), "Ouvi o relato de Grünwald. Diga o que a vila precisa primeiro.")
		_citizen(&"henry", "Henry Morigan", "Príncipe", Vector2(-117,-75), Vector2(-145,-62), Vector2(-101,-34), Vector2(-293,110), "Prefiro uma medida cuja entrega se possa conferir nos registros.")
		_citizen(&"julian", "Julian Morigan", "Príncipe", Vector2(116,-74), Vector2(138,-59), Vector2(131,-32), Vector2(282,109), "O melhor livro de contas não protege um condutor no escuro.")
		_prop("capital/alcova", Vector2(-261,-115), 54, Vector2(35,11))
		_point(&"heinrich_memorial", "Memorial de Heinrich", Vector2(-261,-96), "O nome de Heinrich Morigan está gravado em prata. Em volta da coroa, uma montanha e uma estrela.")
	else:
		for x: int in [-249,-152,-54,55,151,250]:
			_prop("capital/arquivo_estante",Vector2(x,-110),73,Vector2(65,20))
		for x: int in [-180,-67,66,179]:
			_prop("capital/mesa",Vector2(x,37),69,Vector2(57,25))
			_lantern(Vector2(x+12,35), false)
		_citizen(&"nicasia", "Nicasia Morigan", "Organiza os relatos", Vector2(-167,-36), Vector2(-121,-58), Vector2(-109,66), Vector2(-297,120), "Prefiro ouvir quem percorre a estrada. Um relato deve distinguir o que vimos do que supomos.")
		_citizen(&"kian", "Kian Morigan", "Príncipe", Vector2(144,-26), Vector2(184,-44), Vector2(158,67), Vector2(298,102), "Desenhei a travessia. Tem um lugar bom para uma lanterna perto da saída da vila.")
		_prop("capital/mesa",Vector2(0,87),61,Vector2(48,16))
		_point(&"report_table", "Mesa dos relatos", Vector2(2,103), "Os relatos sobre as ruínas conservam as palavras das testemunhas. Os símbolos do Marco Partido continuam sem tradução.")


func _citizen(id: StringName, display: String, profession: String, work: Vector2, stop: Vector2, meeting: Vector2, home: Vector2, line: String, guard: bool = false, art: StringName = &"") -> void:
	var npc: VillagerNPC = NPC.instantiate() as VillagerNPC
	npc.name = String(id)
	npc.npc_id = id
	npc.display_name = display
	npc.profession = profession
	npc.position = work
	npc.work_position = work
	npc.work_stop = stop
	npc.meeting_position = meeting
	npc.home_position = home
	npc.sprite_key = id if art.is_empty() else art
	npc.day_line = line
	npc.dusk_line = line
	npc.routes = _routes
	npc.guard_duty = guard
	if guard:
		npc.patrol_points = [work, stop, meeting]
	npc.dialogue_requested.connect(func(speaker: String, text: String) -> void: interacted.emit(id, speaker, text))
	_street.add_child(npc)
	stops[id] = npc
	_marker(npc, -68.0)


func _point(id: StringName, label: String, position: Vector2, text: String) -> void:
	var point: StoryPoint = POINT.instantiate() as StoryPoint
	point.name = String(id)
	point.position = position
	point.point_id = id
	point.speaker = label
	point.text = text
	point.interact_radius = 33.0
	point.triggered.connect(func(_id: StringName, speaker: String, line: String) -> void: interacted.emit(id, speaker, line))
	_street.add_child(point)
	stops[id] = point
	_marker(point, -33.0)


func _marker(target: Node2D, height: float) -> void:
	var label := Label.new()
	label.position = Vector2(-5, height)
	label.text = "◆"
	label.add_theme_color_override("font_color", Color("#ffe496"))
	label.add_theme_color_override("font_outline_color", Color("#252632"))
	label.add_theme_constant_override("outline_size", 3)
	label.add_theme_font_size_override("font_size", 15)
	label.z_index = 8
	label.hide()
	target.add_child(label)
	_markers[target] = label


func show_objectives(goals: Array[Vector2], player_position: Vector2) -> void:
	for stop: Node2D in _markers:
		_markers[stop].visible = stop.global_position in goals and player_position.distance_squared_to(stop.global_position) < 210.0 * 210.0


func _prop(asset: String, at: Vector2, width: float, collision: Vector2 = Vector2.ZERO, color: Color = Color.WHITE) -> void:
	var prop := Node2D.new()
	prop.position = at
	_street.add_child(prop)
	_sprite(prop, asset, Vector2.ZERO, width).modulate = color
	if collision != Vector2.ZERO:
		_wall(prop, Vector2(0,-collision.y * 0.26), collision)


func _sprite(parent: Node2D, asset: String, at: Vector2, width: float, background: bool = false) -> Sprite2D:
	var sprite := Sprite2D.new()
	if background:
		sprite.name = "Floor"
	sprite.texture = load(ART + asset + ".png") as Texture2D
	if asset in ["world/oak", "world/birch", "world/pine", "world/shrubs", "world/fountain"]:
		sprite.material = CUTOUT
	sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	sprite.scale = Vector2.ONE * (width / sprite.texture.get_width())
	sprite.position = at if background else at - Vector2(0, sprite.texture.get_height() * sprite.scale.y * 0.36)
	parent.add_child(sprite)
	return sprite


func _lantern(at: Vector2, show_post: bool = true) -> void:
	if show_post:
		_prop("world/lantern", at, 20)
	var light := PointLight2D.new()
	light.position = at + Vector2(0,-15)
	if _lamp_texture == null:
		var glow := Gradient.new()
		glow.colors = PackedColorArray([Color(1.0,0.78,0.44,0.8), Color(1.0,0.78,0.44,0.0)])
		_lamp_texture = GradientTexture2D.new()
		_lamp_texture.gradient = glow
		_lamp_texture.fill = GradientTexture2D.FILL_RADIAL
		_lamp_texture.fill_from = Vector2(0.5,0.5)
		_lamp_texture.fill_to = Vector2(0.5,0)
	light.texture = _lamp_texture
	light.texture_scale = 1.9
	light.energy = 0.0 if zone == &"city" else 0.7
	if zone == &"city":
		light.add_to_group(&"night_light")
	add_child(light)


func _bounds(half: Vector2, center: Vector2) -> void:
	_wall(self, center + Vector2(0,-half.y), Vector2(half.x * 2.0 + 20,18))
	_wall(self, center + Vector2(0,half.y), Vector2(half.x * 2.0 + 20,18))
	_wall(self, center + Vector2(-half.x,0), Vector2(18,half.y * 2.0))
	_wall(self, center + Vector2(half.x,0), Vector2(18,half.y * 2.0))


func _wall(parent: Node2D, at: Vector2, dimensions: Vector2) -> void:
	var body := StaticBody2D.new()
	body.collision_layer = 9
	body.collision_mask = 0
	body.position = at
	var collider := CollisionShape2D.new()
	var rectangle := RectangleShape2D.new()
	rectangle.size = dimensions
	collider.shape = rectangle
	body.add_child(collider)
	parent.add_child(body)
