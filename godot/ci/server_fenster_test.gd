extends Node
## Test (xvfb-run godot --path godot res://ci/server_fenster_test.tscn): Server-Fenster aus Bausteinen (17.12.). Öffnen über {t:"fenster"},
## Knöpfe/Liste/Eingabe aus den Teilen, Knopfwahl mit Werten zurück, Schließen durch Spieler und Server. BILD=pfad speichert ein Entwurfsbild.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var z = load("res://hud/test/fenster_zeigen.tscn").instantiate()
	add_child(z)
	await get_tree().create_timer(0.5).timeout
	var hud = z._hud
	var F = load("res://hud/fenster_server.gd")
	Netz._nachricht(JSON.stringify(dict_mit_t(F.testdaten(""))))
	await get_tree().process_frame
	await get_tree().process_frame
	var w = hud._fenster_rf
	_pruef(w != null and String(hud._offen) == "server:probe", "{t:fenster} öffnet das Server-Fenster")
	var knoepfe := []
	for b in w.find_children("*", "Button", true, false): knoepfe.append((b as Button).text)
	_pruef("ABLEGEN" in knoepfe and "LIEBER NICHT" in knoepfe and knoepfe.any(func(t): return t.begins_with("Kielmund")), "Knöpfe und Liste aus den Teilen (%d Knöpfe)" % knoepfe.size())
	var bild := OS.get_environment("BILD")
	if bild != "":
		await get_tree().create_timer(0.3).timeout
		get_viewport().get_texture().get_image().save_png(bild)
	var raus: Array = []
	w._senden = func(m): raus.append(m)
	w._wahl["ziel"] = "kielmund"
	(w._eingaben["anzahl"]["feld"] as LineEdit).text = "9"
	w.knopf("los", false)
	var m: Dictionary = raus[-1] if raus.size() else {}
	_pruef(m.get("t") == "fenster" and m.get("id") == "probe" and m.get("knopf") == "los" and m.get("werte", {}).get("ziel") == "kielmund" and float(m.get("werte", {}).get("anzahl", 0)) == 4.0, "Knopf schickt id, knopf und Werte (Liste, Zahl auf max 4 begrenzt): %s" % str(m))
	w._zu(true)
	await get_tree().process_frame
	_pruef(raus[-1].get("zu") == true and String(hud._offen) == "", "Schließen durch den Spieler meldet zu:true und schließt")
	Netz._nachricht(JSON.stringify(dict_mit_t(F.testdaten(""))))
	await get_tree().process_frame
	Netz._nachricht(JSON.stringify({"t": "fenster", "id": "probe", "zu": true}))
	await get_tree().process_frame
	_pruef(String(hud._offen) == "", "Server schließt mit {t:fenster, zu:true}")
	Netz._nachricht(JSON.stringify({"t": "fenster", "id": "x", "titel": "T", "teile": [{"art": "gibtsnochnicht"}, {"art": "text", "text": "ok"}]}))
	await get_tree().process_frame
	_pruef(String(hud._offen) == "server:x", "unbekannter Baustein wird ausgelassen, Fenster geht trotzdem auf")
	print("SERVER_FENSTER: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)

func dict_mit_t(d: Dictionary) -> Dictionary:
	var e := d.duplicate(true)
	e["t"] = "fenster"
	return e
