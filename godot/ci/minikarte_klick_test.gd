extends Node
## Minikarte: Klick → Weltpunkt (Mitte = Held, Drehung/Zoom zurückgerechnet), außerhalb des Kreises = kein Ziel.
var fehler := 0

func _ok(b: bool, t: String) -> void:
	print(("ok   " if b else "FEHLT ") + t)
	if not b:
		fehler += 1

func _ready() -> void:
	var k := Control.new()
	k.set_script(load("res://hud/minikarte.gd"))
	k.size = Vector2(200, 200)
	add_child(k)
	Spielzustand.held = {"pos": Vector2(60, 40)}
	k._hat = true
	k._angezeigt = Vector2(60, 40) + Vector2(6400, 6400)
	k.rot = 0.0
	var m: Vector2 = k.karte_zu_welt(Vector2(100, 100))
	_ok(m.distance_to(Vector2(60, 40)) < 0.01, "Mitte = Held (%s)" % m)
	var z: float = k.ZOOM[k._z]
	var r: Vector2 = k.karte_zu_welt(Vector2(100 + z * 10.0, 100))
	_ok(r.distance_to(Vector2(70, 40)) < 0.01, "10 Felder rechts (%s)" % r)
	k.rot = PI * 0.5   # Karte um 90° gedreht: „rechts“ auf dem Bild ist dann Nord/Süd in der Welt
	var d: Vector2 = k.karte_zu_welt(Vector2(100 + z * 10.0, 100))
	_ok(absf(d.x - 60.0) < 0.01 and absf(absf(d.y - 40.0) - 10.0) < 0.01, "gedreht (%s)" % d)
	_ok(k.karte_zu_welt(Vector2(0, 0)) == Vector2.INF, "außerhalb des Kreises: kein Ziel")
	print("FEHLER: %d" % fehler)
	get_tree().quit(fehler)
