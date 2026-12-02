extends VBoxContainer

func configure(world: MainWorld, saves: Node) -> void:
	if int(saves.get("active_slot")) != 0:
		return
	_text("LABORATÓRIO  ·  As jornadas normais usam outros arquivos.")
	var clock: Node = get_node(^"/root/GameClock")
	var hour := SpinBox.new()
	hour.max_value = 23.75
	hour.step = 0.25
	hour.value = float(clock.get("current_hour"))
	hour.suffix = " h"
	hour.value_changed.connect(func(value: float) -> void: clock.call("set_hour", value))
	add_child(hour)
	var freeze := CheckButton.new()
	freeze.text = "Pausar relógio"
	freeze.button_pressed = bool(clock.get("paused"))
	freeze.toggled.connect(func(value: bool) -> void: clock.set("paused", value))
	add_child(freeze)
	var weather := OptionButton.new()
	for label: String in ["Clima automático", "Céu aberto", "Névoa", "Chuva"]: weather.add_item(label)
	weather.selected = ["auto", "clear", "mist", "rain"].find(world.atmosphere.forced)
	weather.item_selected.connect(func(index: int) -> void: world.atmosphere.forced = ["auto", "clear", "mist", "rain"][index])
	add_child(weather)

	var places := OptionButton.new()
	for label in ["Praça", "Acampamento", "Marco Partido", "Entrada da cripta"]:
		places.add_item(label)
	add_child(places)
	_button("Mover para o ponto indicado", func() -> void: _move_to(world, places.selected))
	var coords := HBoxContainer.new()
	for axis in ["X", "Y"]:
		var n := SpinBox.new()
		n.prefix = axis + " "
		n.min_value = -1200
		n.max_value = 1200
		n.value = world.player.global_position.x if axis == "X" else world.player.global_position.y
		n.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		coords.add_child(n)
	add_child(coords)
	_button("Mover para X / Y", func() -> void:
		var x: SpinBox = coords.get_child(0) as SpinBox
		var y: SpinBox = coords.get_child(1) as SpinBox
		_position_player(world, Vector2(x.value, y.value)))
	_button("Restaurar vida e stamina", func() -> void:
		world.player.health.heal(world.player.health.max_hp)
		world.player.stamina.restore(world.player.stamina.max_stamina))
	_button("Adicionar 100 coroas", func() -> void: world.player.inventory.coins += 100)
	_button("Alternar recrutamento de Konrad", func() -> void:
		world.set_konrad_recruited(not bool(world.story_flags.get("konrad_recruited", false))))
	var items := OptionButton.new()
	for item in world.player.inventory.catalog:
		items.add_icon_item(ItemArt.icon(item), item.display_name)
	items.fit_to_longest_item = false
	add_child(items)
	_button("Dar item selecionado", func() -> void:
		if items.selected >= 0:
			var item: ItemData = world.player.inventory.catalog[items.selected]
			world.player.inventory.add_item(item.id)
			_text("Inventário atualizado · %s" % item.display_name))


func _move_to(world: MainWorld, index: int) -> void:
	if world.in_dungeon:
		world.exit_crypt()
	if index == 3:
		world.enter_crypt(world.crypt_seed)
	else:
		_position_player(world, [Vector2(0, 50), Vector2(456, 73), (world.test_arena.get_node(^"CryptEntrance") as Node2D).global_position + Vector2(0, 18)][index])


func _position_player(world: MainWorld, point: Vector2) -> void:
	var player: Player = world.player
	var shape_node: CollisionShape2D = player.get_node(^"CollisionShape2D") as CollisionShape2D
	var query := PhysicsShapeQueryParameters2D.new()
	query.shape = shape_node.shape
	query.transform = Transform2D(0.0, point + shape_node.position)
	query.collision_mask = 1
	query.exclude = [player.get_rid()]
	if not world.in_dungeon and (absf(point.x) > 623.0 or absf(point.y) > 343.0):
		_text("Posição fora da vila.")
		return
	if world.in_dungeon:
		var crypt: CryptDungeon = world.get_node(^"CryptDungeon") as CryptDungeon
		if not crypt.layout.occupied.has(Vector2i((point / CryptDungeon.ROOM_SIZE).round())):
			_text("Posição fora das salas.")
			return
	if not world.get_world_2d().direct_space_state.intersect_shape(query, 1).is_empty():
		_text("Posição bloqueada.")
		return
	player.global_position = point
	player.reset_combat_state()
	(world.get_node(^"Camera2D") as FollowCamera).frame_player(3.0 if world.in_dungeon else 2.2)


func _text(value: String) -> void:
	var label := Label.new()
	label.text = value
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(label)


func _button(value: String, action: Callable) -> void:
	var button := Button.new()
	button.text = value
	button.custom_minimum_size.y = 44.0
	button.pressed.connect(action)
	add_child(button)
