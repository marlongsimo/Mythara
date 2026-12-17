extends Node
## Test (godot --headless --path godot res://ci/aktionen_test.tscn): Aktionsmenü vom Server (Merkmal „aktionen“).
## Ohne Merkmal sofort eigenes Menü; mit Merkmal Frage je Figur, Antwort ersetzt die eigenen Aktionen, Wahl geht als {t:"aktion"} zurück; ohne Antwort Rückfall nach aktionen.warten.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	Netz.gesendet = []
	var ergebnis = [null]
	# 1) ohne Merkmal: sofort, ohne Frage
	Netz._kann = {}
	Netz.aktionen_fragen([{"art": "figur", "id": "odo"}], func(a): ergebnis[0] = a)
	_pruef(ergebnis[0] is Dictionary and (ergebnis[0] as Dictionary).is_empty() and Netz.gesendet.is_empty(), "ohne Merkmal: eigenes Menü sofort, keine Frage")
	# 2) mit Merkmal: Antwort kommt
	Netz._kann = {"aktionen": true}
	ergebnis[0] = null
	Netz.aktionen_fragen([{"art": "figur", "id": "odo"}, {"art": "gegner", "id": "7"}], func(a): ergebnis[0] = a)
	_pruef(Netz.gesendet.size() == 2 and Netz.gesendet[0].get("t") == "aktionen" and Netz.gesendet[0]["ziel"]["id"] == "odo", "fragt den Server je Figur")
	Netz._nachricht(JSON.stringify({"t": "aktionen", "ziel": {"art": "figur", "id": "odo"}, "kopf": "Odo | Odo", "liste": [{"id": "rede", "text": "Sprechen | Talk", "sym": "reden", "haupt": true}, {"id": "handeln", "text": "Handeln | Trade"}]}))
	_pruef(ergebnis[0] == null, "wartet, bis alle geantwortet haben")
	Netz._nachricht(JSON.stringify({"t": "aktionen", "ziel": {"art": "gegner", "id": "7"}, "liste": []}))
	_pruef(ergebnis[0] is Dictionary and (ergebnis[0] as Dictionary).size() == 2, "alle Antworten da: Menü sofort")
	var F = load("res://hud/figurenmenue.gd")
	var g: Dictionary = F.server_gruppe(ergebnis[0]["figur:odo"], {"kopf": "Odo", "farbe": Color.YELLOW, "aktionen": [{"text": "alt"}]})
	_pruef(g["aktionen"].size() == 2 and g["aktionen"][0]["text"] == "Sprechen" and g["aktionen"][0]["haupt"] == true and g["aktionen"][0]["sym"] == "💬" and g["farbe"] == Color.YELLOW, "Server-Liste ersetzt die eigenen Aktionen, Farbe bleibt")
	Netz.gesendet.clear()
	g["aktionen"][1]["tat"].call()
	_pruef(Netz.gesendet.size() == 1 and Netz.gesendet[0] == {"t": "aktion", "ziel": {"art": "figur", "id": "odo"}, "id": "handeln"}, "Wahl schickt {t:aktion, ziel, id}: %s" % str(Netz.gesendet))
	# 3) keine Antwort: Rückfall nach aktionen.warten
	ergebnis[0] = null
	Netz.aktionen_fragen([{"art": "npc", "id": "stumm"}], func(a): ergebnis[0] = a)
	_pruef(ergebnis[0] == null, "ohne Antwort noch kein Menü")
	await get_tree().create_timer(Werte.zahl("aktionen.warten", 0.6) + 0.15).timeout
	_pruef(ergebnis[0] is Dictionary and (ergebnis[0] as Dictionary).is_empty(), "nach %.1f s eigenes Menü als Rückfall" % Werte.zahl("aktionen.warten", 0.6))
	# späte Antwort stört nicht
	Netz._nachricht(JSON.stringify({"t": "aktionen", "ziel": {"art": "npc", "id": "stumm"}, "liste": [{"id": "x", "text": "x"}]}))
	_pruef(ergebnis[0].is_empty(), "späte Antwort wird ignoriert")
	Netz._nachricht(JSON.stringify({"t": "aktion", "ok": false, "text": "Das geht gerade nicht. | Not now."}))
	_pruef(String(Spielzustand.meldung.get("text", "")) == Tx.wahl("Das geht gerade nicht. | Not now."), "abgelehnte Wahl wird gemeldet")
	# 4) Reise-Schmuck (ding): Server-Einträge hinter den festen, Rückfall = eigene Liste
	Netz.gesendet.clear()
	var r2 = [null, ""]
	var F2 = load("res://hud/figurenmenue.gd")
	F2.ding_fragen("ausruestung", "ring", [{"text": "Ablegen"}], [{"text": "Ablegen"}, {"text": "Reiben: alt"}], func(a, k): r2[0] = a; r2[1] = k)
	_pruef(Netz.gesendet.size() == 1 and Netz.gesendet[0]["ziel"] == {"art": "ding", "platz": "ausruestung", "id": "ring"}, "Schmuck: fragt {art:ding, platz, id}")
	Netz._nachricht(JSON.stringify({"t": "aktionen", "ziel": {"art": "ding", "platz": "ausruestung", "id": "ring"}, "kopf": "Ring der Waage (3/5)", "liste": [{"id": "kielmund", "text": "Nach Kielmund reisen | Travel to Kielmund", "sym": "reise"}]}))
	_pruef(r2[0] is Array and r2[0].size() == 2 and r2[0][0]["text"] == "Ablegen" and r2[0][1]["sym"] == "🧭" and r2[1] == "Ring der Waage (3/5)", "Schmuck: Ablegen + Server-Ziel, Kopf mit Ladungen")
	Netz._kann = {}
	F2.ding_fragen("rucksack", "4", [], [{"text": "eigen"}], func(a, k): r2[0] = a)
	_pruef(r2[0].size() == 1 and r2[0][0]["text"] == "eigen", "Schmuck ohne Merkmal: eigene Einträge")
	print("AKTIONEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
