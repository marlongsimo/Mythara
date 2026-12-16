extends Node
## Test (godot --headless --path godot res://ci/reiseschmuck_test.tscn): Gedrückt-Halten auf angelegtem Reise-Schmuck zeigt die Reiseziele –
## am Hals (Amulett der Wacht) UND am Ring-Platz (Ring der Waage, 16.12.)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ziele(hud, pl: String) -> Array:
	var f: Control = load("res://hud/fenster_ausruestung.gd").new()
	hud.add_child(f)
	f._menue(pl)
	var aus: Array = []
	for g in hud.zuletzt.get("gruppen", []):
		for a in g.get("aktionen", []):
			aus.append(String(a.get("text", "")))
	f.queue_free()
	return aus

func _ready() -> void:
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	add_child(hud)
	Netz.reise_schmuck()
	Netz._schmuck["ring_waage"] = {"ladungen": 5, "ziele": [{"id": "sandwaage", "name": "Sandwaage"}, {"id": "steinhag", "name": "Steinhag"}]}   # bis der Server die Daten liefert
	Spielzustand.inventar = {"ausgeruestet": {"hals": "amulett_der_wacht", "ring": "ring_waage"}, "roh": {"angelegtD": {"hals": {"reise": 2}, "ring": {"frei": true}}}}   # geladen (seit 16.12. ist „ohne Merker“ leer)
	var hals := _ziele(hud, "hals")
	_pruef(hals.any(func(t): return t.begins_with("Reiben") or t.begins_with("Rub")), "Hals: Amulett der Wacht zeigt Reiseziele (%s)" % str(hals))
	var ring := _ziele(hud, "ring")
	_pruef(ring.size() >= 3 and ring.any(func(t): return t.contains("Sandwaage")) and ring.any(func(t): return t.contains("Steinhag")), "Ring: Ring der Waage zeigt Sandwaage und Steinhag (%s)" % str(ring))
	for id in ["ring_spaeherin", "ring_sternleser", "ring_waage"]:
		_pruef(ResourceLoader.exists("res://hud/bilder/ding/ding_%s.webp" % id), "Symbol %s vorhanden" % id)
	print("REISESCHMUCK: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
