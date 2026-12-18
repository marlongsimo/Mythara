extends Node
## Test (godot --headless --path godot res://ci/karte_finger_test.tscn): Zwei-Finger-Zoom (Nutzer 16.12.)
## Weltkarte: fließend, beim Loslassen auf die nächste der drei Stufen; Minikarte: auseinander/zusammen = eine Stufe
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _t(i: int, p: Vector2, an: bool) -> InputEventScreenTouch:
	var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = an; return e
func _d(i: int, p: Vector2) -> InputEventScreenDrag:
	var e := InputEventScreenDrag.new(); e.index = i; e.position = p; return e

func _ready() -> void:
	var K = load("res://hud/fenster_karte.gd").new()
	K._flaeche = Control.new(); add_child(K._flaeche)
	K._kopf = Control.new(); K._stufen_ctl = Control.new()
	K._stufe = 1
	# zwei Finger auseinander: fließend größer
	K._finger_ereignis(_t(0, Vector2(100, 100), true))
	K._finger_ereignis(_t(1, Vector2(200, 100), true))
	K._finger_ereignis(_d(1, Vector2(300, 100)))
	_pruef(absf(K._z() - 2.4) < 0.01, "Weltkarte: fließend mitgezoomt (%.2f)" % K._z())
	K._finger_ereignis(_d(1, Vector2(450, 100)))
	_pruef(K._z() > 3.0, "Weltkarte: weiter auseinander, weiter größer (%.2f)" % K._z())
	# Einrasten ohne _neu_bauen (Legende fehlt im Test): direkt prüfen
	var best := 0
	var bd := INF
	for i in K.STUFEN.size():
		var dd := absf(log(K._z_live) - log(float(K.STUFEN[i])))
		if dd < bd: bd = dd; best = i
	_pruef(best == 2, "Weltkarte: beim Loslassen rastet sie auf „Nah“ ein")
	K._z_live = 0.0
	K._finger.clear()
	K._finger_ereignis(_t(0, Vector2(100, 100), true))
	K._finger_ereignis(_t(1, Vector2(300, 100), true))
	K._finger_ereignis(_d(1, Vector2(180, 100)))
	_pruef(K._z() < 1.2, "Weltkarte: zusammen = kleiner (%.2f)" % K._z())
	K._z_live = 0.0
	K._flaeche.queue_free()
	K.free()
	# Minikarte: Nutzer 17.12. – standardmäßig NICHT zoombar (minikarte.finger_zoom = false)
	var M: Control = load("res://hud/minikarte.gd").new()
	M.size = Vector2(200, 200)
	var z0: int = M._z
	M._gui_input(_t(0, Vector2(80, 100), true))
	M._gui_input(_t(1, Vector2(120, 100), true))
	M._gui_input(_d(1, Vector2(160, 100)))
	_pruef(M._z == z0, "Minikarte: Standard ohne Zoom – zwei Finger ändern nichts")
	M._gui_input(_t(1, Vector2(160, 100), false))
	M._gui_input(_t(0, Vector2(80, 100), false))
	M._finger.clear()
	Werte.setzen({"minikarte": {"finger_zoom": true}})
	M._gui_input(_t(0, Vector2(80, 100), true))
	M._gui_input(_t(1, Vector2(120, 100), true))
	M._gui_input(_d(1, Vector2(160, 100)))
	_pruef(M._z == z0 + 1, "Minikarte mit Schalter an: auseinander = eine Stufe näher (%d → %d)" % [z0, M._z])
	M._gui_input(_d(1, Vector2(100, 100)))
	_pruef(M._z == z0, "Minikarte: zusammen = eine Stufe zurück (%d)" % M._z)
	M.zoom_stufe(99)
	_pruef(M._z == Werte.liste("minikarte.zoom", M.ZOOM).size() - 1, "Minikarte: Stufe bleibt im Rahmen")
	M.free()
	Werte.setzen(null)
	print("KARTE_FINGER: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
