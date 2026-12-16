extends Node
## Test (godot --headless --path godot res://ci/kontor_test.tscn): Handelskontor (server/src/markt.ts Nachrichten → Godot, Fenster, Tresen in der Welt)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _knoepfe(f: Node, meta: String) -> Array:
	return f.find_children("*", "Button", true, false).filter(func(b): return b.has_meta(meta))

func _ready() -> void:
	var F = load("res://hud/fenster_kontor.gd")
	_pruef(F.zahl(48000) == "48.000" and F.zahl(1234567) == "1.234.567" and F.zahl(35) == "35", "Zahlen mit Tausenderpunkt")
	# Nachrichten des Servers
	Netz._nachricht(JSON.stringify({"t": "markt", "tat": "stand", "kontor": {"id": "sandwaage", "name": "Sandwaage"}, "plaetze": 6, "auftraege": [{"id": 1, "art": "verkauf", "g": "stamm_eibe", "menge": 200, "rest": 140, "preis": 38}], "ablage": [{"g": "erz_kupfer", "n": 120}]}))
	_pruef(String(Spielzustand.markt.kontor.name) == "Sandwaage" and (Spielzustand.markt.auftraege as Array).size() == 1, "Stand übernommen")
	Netz._nachricht(JSON.stringify({"t": "markt", "tat": "buch", "g": "erz_eisen", "verkauf": [{"preis": 22, "menge": 50}], "kauf": [], "richtpreis": 21, "verlauf": []}))
	_pruef(int(Spielzustand.markt_buch.erz_eisen.richtpreis) == 21, "Orderbuch je Gegenstand")
	# Fenster mit Testdaten
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	hud.size = Vector2(1997, 923)
	add_child(hud)
	var f = F.new()
	f.daten = F.testdaten("")
	hud.add_child(f)
	await get_tree().process_frame
	_pruef(_knoepfe(f, "auftrag").size() == 3, "Drei eigene Aufträge als Karten")
	_pruef(_knoepfe(f, "ablage").size() == 2, "Ablage: zwei Einträge")
	_pruef(not _knoepfe(f, "einstellen")[0].disabled, "Einstellen frei (Gegenstand, Menge, Preis da)")
	_knoepfe(f, "minus5")[0].pressed.emit()
	await get_tree().process_frame
	_pruef(f._preis == 33, "−5 % rundet ab (35 → 33)")
	_knoepfe(f, "richtpreis")[0].pressed.emit()
	_knoepfe(f, "plus5")[0].pressed.emit()
	await get_tree().process_frame
	_pruef(f._preis == 37, "Richtpreis, dann +5 % (35 → 37)")
	_knoepfe(f, "art_kauf")[0].pressed.emit()
	await get_tree().process_frame
	_pruef(f._art == "kauf", "Umschalten auf Kauf")
	_knoepfe(f, "auftrag")[0].pressed.emit()
	var akt: Array = hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", [])
	_pruef(akt.size() == 1 and String(akt[0].text).begins_with("Zurückziehen"), "Auftrag antippen → Zurückziehen")
	_knoepfe(f, "ablage")[0].pressed.emit()
	akt = hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", [])
	_pruef(akt.size() == 2 and String(akt[1].text) == "In die Bank", "Ablage antippen → Rucksack oder Bank")
	f.daten = {"ohne_netz": true}
	# Tresen in der Welt: nur mit Etappe 1
	Netz._kontore = {"weit": 3.5, "kontore": [{"id": "sandwaage", "name": "Sandwaage", "x": 10.0, "y": 20.0}]}
	var o = load("res://skripte/orte.gd").new()
	Spielzustand.etappen = []
	_pruef(o.kontor_bei(Vector3(10.5, 0, 20.5)).is_empty(), "ohne Etappe 1: kein Kontor")
	Spielzustand.etappen = [1]
	_pruef(String(o.kontor_bei(Vector3(10.5, 0, 20.5)).get("id", "")) == "sandwaage" and o.kontor_bei(Vector3(14, 0, 20)).is_empty(), "mit Etappe 1: Tresen getroffen, daneben nicht")
	o.free()
	# Chat: Markt-Meldung in Gold
	_pruef(FileAccess.get_file_as_string("res://hud/chat.gd").contains("\"markt\""), "Chat kennt den Kanal „markt“")
	print("KONTOR: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
