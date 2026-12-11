extends RefCounted
## Testdaten für Bildschirmfotos ohne Server.

static func fuellen(wurzel: Node, art: String) -> void:
	var sz = wurzel.get_node("/root/Spielzustand")
	sz.verbindung = "im_spiel"
	sz.held_setzen({"id": "h1", "name": "Torvald", "pos": Vector2(10, 12), "blick": 0.0, "lp": 212, "lp_max": 320, "ep": 340, "ausdauer": 70, "ausdauer_max": 100, "level": 7, "aussehen": {}, "anim": "idle"})
	sz.gegner_setzen("g1", {"art": "wolf", "pos": Vector2(16, 8), "blick": 0.0, "lp": 40, "lp_max": 60, "ziel_id": "", "anim": "idle"})
	sz.npc_setzen("n1", {"art": "haendler", "name": "Hanna", "pos": Vector2(6, 15), "blick": 0.0, "anim": "idle"})
	sz.chat_hinzufuegen({"von": "Mira", "text": "Hallo zusammen!", "zeit": 0, "kanal": "oeffentlich"})
	sz.chat_hinzufuegen({"von": "System", "text": "Du hast 12 Gold erhalten.", "zeit": 0, "kanal": "system"})
	sz.chat_hinzufuegen({"von": "Bram", "text": "Treffpunkt am Brunnen?", "zeit": 0, "kanal": "gruppe"})
	sz.inventar_setzen({"plaetze": [
		{"id": "eisenschwert", "anzahl": 1, "platz": 0}, {"id": "heiltrank", "anzahl": 5, "platz": 1},
		{"id": "holz", "anzahl": 23, "platz": 2}, {"id": "lederhelm", "anzahl": 1, "platz": 5}], "ausgeruestet": {"waffe": "eisenschwert"}})

## Vorbereitung „leer“ (Godot-HUD-Fenster): kein Gegenstand im Rucksack und nichts angelegt, wie das Film-Konto der Referenz
static func leeren(wurzel: Node) -> void:
	wurzel.get_node("/root/Spielzustand").inventar_setzen({"plaetze": [], "ausgeruestet": {}})
	wurzel.get_node("/root/Spielzustand").konto = {"id": "k1", "email": "marlongismo1@riftmere.test", "name": "marlongismo1"}
