extends Node3D
## Flugkamera der Werkstatt: dreht um einen Mittelpunkt am Boden.
## Maus: rechte Taste ziehen = drehen, mittlere Taste (oder Leertaste + linke) ziehen = verschieben, Rad = zoomen.
## Trackpad (Mac): zwei Finger schieben = verschieben, mit ⌘/Ctrl = drehen, zwei Finger spreizen = zoomen.
## Tasten: W A S D / Pfeile = verschieben, Q E = drehen, + − = zoomen, F = auf Auswahl.

var cam: Camera3D
var mitte := Vector3.ZERO
var yaw := 0.6
var pitch := 55.0           ## Grad (von oben 90)
var dist := 40.0
var hoehe_bei: Callable      ## (x, z) -> Bodenhöhe
var _drehen := false
var _schieben := false
var leertaste := false

func _ready() -> void:
	cam = Camera3D.new()
	cam.fov = 45.0
	cam.near = 0.3
	cam.far = 1500.0
	add_child(cam)
	cam.current = true
	_setzen()

func zu(p: Vector3, neuer_abstand := -1.0) -> void:
	mitte = p
	if neuer_abstand > 0.0:
		dist = neuer_abstand
	_setzen()

func _setzen() -> void:
	pitch = clampf(pitch, 15.0, 89.0)
	dist = clampf(dist, 4.0, 600.0)
	if hoehe_bei.is_valid():
		mitte.y = lerpf(mitte.y, float(hoehe_bei.call(mitte.x, mitte.z)), 0.5)
	position = mitte
	rotation = Vector3(-deg_to_rad(pitch), yaw, 0)
	cam.position = Vector3(0, 0, dist)
	cam.far = maxf(600.0, dist * 4.0)

func _schiebe(dx: float, dz: float) -> void:
	var f := dist * 0.0016
	var rechts := Vector3(cos(yaw), 0, -sin(yaw))
	var vor := Vector3(-sin(yaw), 0, -cos(yaw))
	mitte += (-rechts * dx + vor * dz) * f
	_setzen()

## Gibt true zurück, wenn die Kamera das Ereignis verbraucht hat
func eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseButton:
		var mb := ev as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_RIGHT:
			_drehen = mb.pressed
			return true
		if mb.button_index == MOUSE_BUTTON_MIDDLE or (mb.button_index == MOUSE_BUTTON_LEFT and leertaste):
			_schieben = mb.pressed
			return true
		if mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			dist *= 0.9
			_setzen()
			return true
		if mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			dist /= 0.9
			_setzen()
			return true
	elif ev is InputEventMouseMotion:
		var mm := ev as InputEventMouseMotion
		if _drehen:
			yaw -= mm.relative.x * 0.006
			pitch += mm.relative.y * 0.25
			_setzen()
			return true
		if _schieben:
			_schiebe(mm.relative.x, mm.relative.y)
			return true
	elif ev is InputEventPanGesture:
		var pg := ev as InputEventPanGesture
		if pg.ctrl_pressed or pg.meta_pressed:
			yaw -= pg.delta.x * 0.05
			pitch += pg.delta.y * 2.0
			_setzen()
		else:
			_schiebe(-pg.delta.x * 12.0, -pg.delta.y * 12.0)
		return true
	elif ev is InputEventMagnifyGesture:
		dist /= maxf(0.2, (ev as InputEventMagnifyGesture).factor)
		_setzen()
		return true
	return false

func _process(dt: float) -> void:
	if get_viewport().gui_get_focus_owner() is LineEdit:
		return
	var dx := 0.0
	var dz := 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): dx += 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): dx -= 1.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): dz += 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): dz -= 1.0
	if dx != 0.0 or dz != 0.0:
		_schiebe(dx * dt * 600.0, dz * dt * 600.0)
	if Input.is_key_pressed(KEY_Q): yaw += dt * 1.5; _setzen()
	if Input.is_key_pressed(KEY_E): yaw -= dt * 1.5; _setzen()
	if Input.is_key_pressed(KEY_EQUAL) or Input.is_key_pressed(KEY_KP_ADD): dist *= 1.0 - dt * 1.5; _setzen()
	if Input.is_key_pressed(KEY_MINUS) or Input.is_key_pressed(KEY_KP_SUBTRACT): dist *= 1.0 + dt * 1.5; _setzen()

## Strahl vom Bildpunkt in die Welt
func strahl(px: Vector2) -> Array:
	return [cam.project_ray_origin(px), cam.project_ray_normal(px)]
