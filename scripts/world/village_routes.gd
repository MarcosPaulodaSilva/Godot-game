class_name VillageRoutes
extends RefCounted

const CELL: float = 8.0
const WALLS: int = 8
const BAKE_CELLS_PER_FRAME: int = 512

class Route:
	var goal: Vector2i
	var last_position: Vector2
	var points: PackedVector2Array
	var cursor: int = 0
	var shortcut_used: bool = false

var _grid := AStarGrid2D.new()
var _routes: Dictionary[int, Route] = {}
var _shape := CircleShape2D.new()
var _query := PhysicsShapeQueryParameters2D.new()
var _bake_cursor: int = 0
var _bake_frame: int = -1
var _grid_ready: bool = false


func _init() -> void:
	_shape.radius = 7.0
	_query.shape = _shape
	_query.collision_mask = WALLS


func direction(actor: CharacterBody2D, goal: Vector2) -> Vector2:
	var space: PhysicsDirectSpaceState2D = actor.get_world_2d().direct_space_state
	var query: PhysicsShapeQueryParameters2D = _query
	query.transform.origin = actor.global_position + Vector2(0, 2)
	query.motion = goal - actor.global_position
	var cast: PackedFloat32Array = space.cast_motion(query)
	if cast.size() == 2 and cast[0] >= 0.99:
		var previous: Route = _routes.get(actor.get_instance_id())
		if previous != null: previous.shortcut_used = true
		return query.motion.normalized()
	if not _grid_ready:
		_build_grid(space, query)
		if not _grid_ready:
			return Vector2.ZERO
	var destination: Vector2i = _open_cell(goal)
	var id: int = actor.get_instance_id()
	var route: Route = _routes.get(id)
	# A shortcut can leave the cached path behind a corner. Replan from the actor.
	if route == null or route.shortcut_used or route.goal != destination or route.last_position.distance_squared_to(actor.global_position) > 96.0 * 96.0:
		if route == null:
			actor.tree_exiting.connect(_forget.bind(id), CONNECT_ONE_SHOT)
		route = Route.new()
		route.goal = destination
		route.cursor = 0
		route.points = PackedVector2Array()
		var origin: Vector2i = _open_cell(actor.global_position)
		if _grid.is_in_boundsv(origin) and _grid.is_in_boundsv(destination):
			route.points = _grid.get_point_path(origin, destination)
		_routes[id] = route
	route.last_position = actor.global_position
	while route.cursor < route.points.size():
		var step: Vector2 = route.points[route.cursor] - actor.global_position
		if step.length_squared() > 16.0:
			return step.normalized()
		route.cursor += 1
	return Vector2.ZERO


func _build_grid(space: PhysicsDirectSpaceState2D, query: PhysicsShapeQueryParameters2D) -> void:
	# A shared per-frame budget prevents every blocked NPC baking a grid at once.
	var frame: int = Engine.get_physics_frames()
	if _bake_frame == frame:
		return
	_bake_frame = frame
	if _grid.region.size == Vector2i.ZERO:
		_grid.region = Rect2i(-89, -49, 179, 99)
		_grid.cell_size = Vector2.ONE * CELL
		_grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
		_grid.update()
	query.motion = Vector2.ZERO
	var end: int = mini(_bake_cursor + BAKE_CELLS_PER_FRAME, _grid.region.size.x * _grid.region.size.y)
	while _bake_cursor < end:
		var cell := _grid.region.position + Vector2i(_bake_cursor % _grid.region.size.x, _bake_cursor / _grid.region.size.x)
		query.transform.origin = Vector2(cell) * CELL + Vector2(0, 2)
		if not space.intersect_shape(query, 1).is_empty():
			_grid.set_point_solid(cell)
		_bake_cursor += 1
	_grid_ready = _bake_cursor == _grid.region.size.x * _grid.region.size.y


func _open_cell(point: Vector2) -> Vector2i:
	var center := Vector2i((point / CELL).round())
	if _grid.is_in_boundsv(center) and not _grid.is_point_solid(center):
		return center
	var nearest: Vector2i = center
	var best: float = INF
	for y: int in range(center.y - 3, center.y + 4):
		for x: int in range(center.x - 3, center.x + 4):
			var cell := Vector2i(x, y)
			if not _grid.is_in_boundsv(cell) or _grid.is_point_solid(cell):
				continue
			var distance: float = point.distance_squared_to(Vector2(cell) * CELL)
			if distance < best:
				best = distance
				nearest = cell
	return nearest


func _forget(id: int) -> void:
	_routes.erase(id)
