extends ActorArt

const GRIPS: Script = preload("res://assets/vadronia/player_grips.gd")
const ART: String = "res://assets/vadronia/combat/"
const IDLE: int = 0
const WALK: int = 1
const RUN: int = 5
const DASH: int = 9
const GUARD: int = 10
const WINDUP: int = 11
const STRIKE: int = 12
const RECOVER: int = 13
const BOW: int = 14
const RELEASE: int = 15
const HURT: int = 16
const BLADE_GRIP: Vector2 = Vector2(-4, -6)
const REST_ANGLES: Array[float] = [-0.64, -0.49, -2.43, -2.65]

@onready var weapon: Sprite2D = $Weapon
@onready var shield: Sprite2D = $Shield
@onready var trail: Node2D = $SwingTrail

var _player: Player
var _stride_phase: float = 0.0
var _weapon_kind: ItemData.WeaponType = ItemData.WeaponType.NONE
var _blade_length: float = 16.0
var _swing_progress: float = 0.0
var _impact_at: Vector2
var _impact_left: float = 0.0


func _ready() -> void:
	super._ready()
	texture = load("res://assets/vadronia/actors/player_motion.png") as Texture2D
	vframes = GRIPS.POINTS.size()
	_player = get_parent() as Player
	shield.texture = load(ART + "shield.png") as Texture2D
	shield.offset = Vector2(-7, -9)
	trail.draw.connect(_draw_slash)
	var inventory: InventoryComponent = _player.get_node(^"InventoryComponent") as InventoryComponent
	var hitbox: Hitbox = _player.get_node(^"HitboxPivot/Hitbox") as Hitbox
	inventory.weapon_equipped.connect(_equip_visual)
	hitbox.hit_landed.connect(_show_impact)
	_equip_visual(inventory.get_equipped_weapon())


func _equip_visual(item: ItemData) -> void:
	_weapon_kind = item.weapon_type if item != null else ItemData.WeaponType.NONE
	var sprite: String = ""
	weapon.offset = BLADE_GRIP
	match _weapon_kind:
		ItemData.WeaponType.SWORD:
			sprite = "sword"
			_blade_length = 16.0
		ItemData.WeaponType.GREATSWORD:
			sprite = "greatsword"
			_blade_length = 21.0
		ItemData.WeaponType.DAGGER:
			sprite = "dagger"
			_blade_length = 10.0
		ItemData.WeaponType.BOW:
			sprite = "bow"
			weapon.offset = Vector2(-12, -11)
	weapon.texture = load(ART + sprite + ".png") as Texture2D if not sprite.is_empty() else null


func _update_pose(travel: Vector2, delta: float) -> void:
	var pose: int = IDLE
	var moving: bool = travel.length_squared() > 0.025 and travel.length_squared() < 256.0
	var holding_bow: bool = _player.combat_permitted and _weapon_kind == ItemData.WeaponType.BOW
	var weapon_angle: float
	_swing_progress = 0.0
	_impact_left = maxf(0.0, _impact_left - delta)
	match _player.state:
		Player.State.ATTACK:
			face(_player.attack_direction)
			_swing_progress = _player.attack_pose_progress()
			match _player.attack_phase:
				Player.AttackPhase.STARTUP:
					pose = WINDUP
					weapon_angle = lerpf(-0.52, -1.08, _swing_progress)
				Player.AttackPhase.ACTIVE:
					pose = STRIKE
					weapon_angle = lerpf(-0.48, 0.64, _swing_progress)
				Player.AttackPhase.RECOVERY:
					pose = RECOVER
					weapon_angle = lerpf(0.64, 1.15, _swing_progress)
			if _weapon_kind == ItemData.WeaponType.DAGGER:
				weapon_angle *= 0.3
			weapon_angle += _player.attack_direction.angle()
			_stride_phase = 0.0
		Player.State.BLOCK:
			pose = GUARD
			face(_player.aim_direction)
		Player.State.DODGE:
			pose = DASH
			face(_player.dodge_pose_direction())
			_stride_phase = 0.0
		Player.State.STAGGER, Player.State.DEAD:
			pose = HURT
		Player.State.MOVE:
			if _player.shot_pose_left > 0.0 and holding_bow:
				pose = RELEASE
				face(_player.shot_direction)
			elif moving:
				super._update_pose(travel, delta)
				# Advance frames by distance so pressing into a wall cannot run in place.
				var step: float = 9.0 if _player.is_running else 7.0
				_stride_phase = fposmod(_stride_phase + travel.length() / step, 4.0)
				pose = (RUN if _player.is_running else WALK) + floori(_stride_phase)
			elif holding_bow:
				pose = BOW
				face(_player.aim_direction)
			else:
				_stride_phase = 0.0
	frame_coords.y = pose
	var view: int = frame_coords.x
	var anchors: Vector4i = GRIPS.POINTS[pose][view]
	var left := Vector2(anchors.x, anchors.y)
	var right := Vector2(anchors.z, anchors.w)
	weapon.position = right if holding_bow else left
	weapon.show_behind_parent = view == (3 if holding_bow else 1)
	if holding_bow:
		weapon_angle = _player.shot_direction.angle() if pose == RELEASE else _direction.angle()
	elif _player.state != Player.State.ATTACK:
		weapon_angle = REST_ANGLES[view]
	weapon.rotation = weapon_angle
	weapon.visible = _player.combat_permitted and weapon.texture != null and pose not in [HURT, DASH] and not (holding_bow and pose == GUARD)
	shield.position = right
	shield.visible = pose == GUARD
	shield.show_behind_parent = view == 3
	shield.rotation = -0.17 if view == 1 else (0.17 if view == 3 else 0.0)
	shield.self_modulate = Color(1.18, 1.25, 1.3) if shield.visible and _player.is_parry_pose() else Color.WHITE
	var active_swing: bool = pose == STRIKE and _player.hitbox.is_active
	trail.visible = _player.combat_permitted and (active_swing or _impact_left > 0.0)
	if trail.visible:
		trail.queue_redraw()


func _draw_slash() -> void:
	if _player.state == Player.State.ATTACK and _player.attack_phase == Player.AttackPhase.ACTIVE and _player.hitbox.is_active:
		var reach: float = _blade_length
		if _weapon_kind == ItemData.WeaponType.DAGGER:
			# Short blades leave a narrow thrust streak rather than a sword crescent.
			var tip: Vector2 = weapon.position + Vector2.from_angle(weapon.rotation) * reach
			var cross: Vector2 = Vector2.from_angle(weapon.rotation + PI * 0.5)
			var back: Vector2 = weapon.position.lerp(tip, 0.5)
			trail.draw_colored_polygon(PackedVector2Array([
				back - cross * 1.1, tip, back + cross * 1.1
			]), Color(0.8, 0.97, 0.91, 0.83))
		else:
			var outer := PackedVector2Array()
			var inner := PackedVector2Array()
			var edge := PackedVector2Array()
			for i in range(10):
				var t: float = i / 9.0
				var angle: float = weapon.rotation + lerpf(-0.75, 0.06, t)
				var direction: Vector2 = Vector2.from_angle(angle)
				var thickness: float = sin(t * PI) * 2.6
				outer.append(weapon.position + direction * (reach + thickness))
				if i > 0 and i < 9:
					inner.append(weapon.position + direction * reach)
				if i > 3:
					edge.append(outer[i])
			inner.reverse()
			outer.append_array(inner)
			var alpha: float = lerpf(0.92, 0.48, _swing_progress)
			trail.draw_colored_polygon(outer, Color(0.47, 0.78, 0.8, alpha))
			trail.draw_polyline(edge, Color(0.96, 0.98, 0.87, alpha), 1.1)
	if _impact_left > 0.0:
		var center: Vector2 = trail.to_local(_impact_at)
		var opacity: float = clampf(_impact_left / 0.13, 0.0, 1.0)
		for i in range(5):
			var axis: Vector2 = Vector2.from_angle(TAU * i / 5.0 + 0.38)
			var radius: float = lerpf(10.0, 3.5, opacity)
			trail.draw_line(center + axis * (radius - 2.5), center + axis * radius, Color(1, 0.87, 0.62, opacity), 1.1)


func _show_impact(target: Area2D) -> void:
	_impact_at = target.global_position + Vector2(0, -6)
	_impact_left = 0.13


func _update_tint() -> void:
	super._update_tint()
	if _player.state == Player.State.DODGE:
		self_modulate = Color(0.79, 0.90, 0.94, 0.83)
	elif _player.is_impact_flash() and not _player.health.is_dead():
		self_modulate = Color(1.28, 1.19, 1.13)
	else:
		# Sprites without a fallback silhouette keep the neutral tint after recovering.
		if not _player.health.is_dead():
			self_modulate = Color.WHITE
