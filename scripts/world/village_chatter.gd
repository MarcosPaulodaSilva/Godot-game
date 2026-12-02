extends Node

const TALKS: Array = [
	[["brunna", "O ferro esfriou cedo hoje."], ["gerda", "O campo também sentiu o vento."], ["brunna", "Amanhã melhora. Sempre melhora."]],
	[["otto", "A estalagem ficou cheia ontem."], ["elsbeth", "Melhor cheia que silenciosa."], ["otto", "Nisso eu concordo."]],
	[["elsbeth", "Você dormiu alguma coisa?"], ["brunna", "O bastante para levantar o martelo."], ["elsbeth", "Isso não foi uma resposta."]],
]
var world: MainWorld
var _timer: float = 0.0
var _conversation: Array = []
var _line: int = 0
var _bubble: PanelContainer
var _speaker: VillagerNPC


func _process(delta: float) -> void:
	_timer -= delta
	if _timer > 0:
		if is_instance_valid(_bubble): _bubble.visible = world.player.global_position.distance_to(_speaker.global_position) < 180
		return
	var hour: float = float(world.get_node(^"/root/GameClock").get("current_hour"))
	if world.in_dungeon or not world.capital_zone.is_empty() or hour < 18.55 or hour >= 20.0:
		_clear()
		_timer = 0.5
		return
	if _conversation.is_empty():
		_timer = 0.5
		if world.story_flags.get("html_chatter_day", 0) == world.community.day() or world.atmosphere.weather() == "rain": return
		for offset: int in TALKS.size():
			var talk: Array = TALKS[(world.community.day() + offset) % TALKS.size()]
			var a: VillagerNPC = _resident(talk[0][0])
			var b: VillagerNPC = _resident(talk[1][0])
			if a.can_interact() and b.can_interact() and a.global_position.distance_to(b.global_position) < 110:
				_conversation = talk
				_line = 0
				world.story_flags["html_chatter_day"] = world.community.day()
				break
		if _conversation.is_empty(): return
	if _line >= _conversation.size():
		_clear()
		return
	if is_instance_valid(_bubble): _bubble.queue_free()
	_speaker = _resident(_conversation[_line][0])
	_bubble = PanelContainer.new()
	_bubble.position = Vector2(-85, -118)
	_bubble.z_index = 70
	_bubble.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var label := Label.new()
	label.text = _conversation[_line][1]
	label.custom_minimum_size = Vector2(170, 0)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_font_size_override("font_size", 14)
	_bubble.add_child(label)
	_speaker.add_child(_bubble)
	_line += 1
	_timer = 3.4


func _resident(id: String) -> VillagerNPC:
	return world.entities.get_node(NodePath(id.capitalize())) as VillagerNPC


func _clear() -> void:
	if is_instance_valid(_bubble): _bubble.queue_free()
	_bubble = null
	_conversation = []
