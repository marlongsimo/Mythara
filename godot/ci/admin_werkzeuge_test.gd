extends Node
## Test (xvfb-run godot --path godot res://ci/admin_werkzeuge_test.tscn): Reiter „Werkzeuge“ im Admin-Fenster zeigt die Server-Liste
## (admin_aktionen) nach Kategorie, je Werkzeug ein Knopf mit Hinweis; nichts davon steht fest im Code. Speichert ein Bild für den Entwurf.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var z = load("res://hud/test/fenster_zeigen.tscn").instantiate()
	add_child(z)
	await get_tree().create_timer(0.5).timeout
	Spielzustand.admin_aktionen = [{"id": "ladungen_auffuellen", "name": "Ladungen auffüllen", "kategorie": "Inventar", "text": "Lädt alle Waffen mit Spezialangriff voll."},
		{"id": "probe_b", "name": "Probe-Werkzeug", "kategorie": "Kampf"}]
	z._hud.fenster_oeffnen("admin", "admin")
	await get_tree().process_frame
	var w = z._hud._fenster_rf
	w._reiter = "werkzeuge"
	w._bauen()
	await get_tree().process_frame
	await get_tree().process_frame
	var knoepfe := []
	var texte := []
	for b in w.find_children("*", "Button", true, false):
		knoepfe.append((b as Button).text.to_lower())
	for l in w.find_children("*", "Label", true, false):
		texte.append((l as Label).text)
	_pruef("werkzeuge" in knoepfe, "Reiter „Werkzeuge“ vorhanden")
	_pruef("ladungen auffüllen" in knoepfe and "probe-werkzeug" in knoepfe, "Knöpfe aus der Server-Liste")
	_pruef("Inventar" in texte and "Kampf" in texte and "Lädt alle Waffen mit Spezialangriff voll." in texte, "nach Kategorie gruppiert, Hinweis darunter")
	var bild := OS.get_environment("BILD")
	if bild != "":
		get_viewport().get_texture().get_image().save_png(bild)
	print("ADMIN_WERKZEUGE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
