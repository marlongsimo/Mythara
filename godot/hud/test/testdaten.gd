extends RefCounted
## Testdaten für Bildschirmfotos ohne Server.

static func fuellen(wurzel: Node, art: String) -> void:
	if art == "handelanfrage":
		wurzel.get_node("/root/Spielzustand").call_deferred("handel_setzen", {"anfrage_von": "Mira"})
	var sz = wurzel.get_node("/root/Spielzustand")
	sz.verbindung = "im_spiel"
	sz.held_setzen({"id": "h1", "name": "Torvald", "pos": Vector2(10, 12), "blick": 0.0, "lp": 212, "lp_max": 320, "ep": 340, "ausdauer": 70, "ausdauer_max": 100, "level": 7, "aussehen": {}, "anim": "idle"})
	sz.gegner_setzen("g1", {"art": "wolf", "pos": Vector2(16, 8), "blick": 0.0, "lp": 40, "lp_max": 60, "ziel_id": "", "anim": "idle"})
	sz.npc_setzen("n1", {"art": "haendler", "name": "Hanna", "pos": Vector2(6, 15), "blick": 0.0, "anim": "idle"})
	sz.chat_hinzufuegen({"von": "Mira", "text": "Hallo zusammen!", "zeit": 0, "kanal": "oeffentlich"})
	sz.chat_hinzufuegen({"von": "System", "text": "Du hast 12 Gold erhalten.", "zeit": 0, "kanal": "system"})
	sz.chat_hinzufuegen({"von": "Bram", "text": "Treffpunkt am Brunnen?", "zeit": 0, "kanal": "gruppe"})
	sz.inventar_setzen({"plaetze": [
		{"id": "eidschwert", "anzahl": 1, "platz": 0}, {"id": "atemtrank_schwach", "anzahl": 5, "platz": 1},
		{"id": "aalsuppe", "anzahl": 23, "platz": 2}, {"id": "eisenwachthelm_episch", "anzahl": 1, "platz": 5}], "ausgeruestet": {"waffe": "eidschwert"}})

## Vorbereitung „leer“ (Godot-HUD-Fenster): kein Gegenstand im Rucksack und nichts angelegt, wie das Film-Konto der Referenz
static func leeren(wurzel: Node) -> void:
	wurzel.get_node("/root/Spielzustand").inventar_setzen({"plaetze": [], "ausgeruestet": {}})
	wurzel.get_node("/root/Spielzustand").konto = {"id": "k1", "email": "testspieler@riftmere.test", "name": "testspieler"}

## Godot-HUD (Fenster quests/spieler/teleport/karte): Beispielwerte als Meta-Einträge des Spielzustands
static func fuellen_gh(wurzel: Node) -> void:
	var sz = wurzel.get_node("/root/Spielzustand")
	sz.set_meta("freunde_geladen", true)
	sz.set_meta("freunde", [{"n": "Mira", "online": true, "ort": "Kreuzwald", "kampf": false, "zuletzt": null}, {"n": "Bram", "online": true, "ort": "Rathaus", "kampf": true, "zuletzt": null}, {"n": "Hanna", "online": false, "ort": "", "kampf": false, "zuletzt": "2026-12-09T10:00:00Z"}])
	sz.set_meta("freunde_anfragen", ["Torge"])
	sz.set_meta("quests", {"die_gesperrte_strasse": "aktiv", "nordwald_waldsaebel": "verfolgt", "waldmark_sehnen_fuer_den_wachturm": "fertig"})
	sz.set_meta("questpunkte", 3)
