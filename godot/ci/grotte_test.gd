extends Node
## Test (godot --headless --path godot res://ci/grotte_test.tscn): Etappe 2 – Lichtergrotte (server/src/grotte.ts Nachrichten → Godot)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

const KARTE := {"welt": true, "ox": 12323.5, "oy": 9604.5, "b": 26, "h": 20, "laternen": [[2, 3], [23, 3], [2, 15], [23, 15], [13, 18]], "steine": [[13, 1], [5, 6], [20, 6], [12.5, 12]], "dauer": 1200, "tragen": 3}
static func stand() -> Dictionary:
	return {"t": "grotte", "tat": "stand", "welt": true, "s": 40, "held": {"x": 12, "y": 16, "l": ["irrlicht"], "k": ["irrlicht", "nebellicht"]},
		"lichter": [{"i": 1, "a": "irrlicht", "x": 6, "y": 5, "r": 30, "g": false}, {"i": 2, "a": "mondlicht", "x": 19, "y": 6, "r": 4, "g": true}],
		"laternen": [{"h": 90, "aus": false}, {"h": 40, "aus": false}, {"h": 0, "aus": true}, {"h": 70, "aus": false}, {"h": 100, "aus": false}],
		"stein": 1, "vorlauf": 2, "wische": [{"l": 3}], "punkte": 42, "xp": 17, "ev": ["laterne_aus"]}

func _ready() -> void:
	Spielzustand.etappen = [2]
	var chat := [""]
	Spielzustand.chat_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	var gezeigt := [0]
	Spielzustand.grotte_zeigen.connect(func(): gezeigt[0] += 1)
	Netz._grotte({"t": "grotte", "tat": "start", "karte": KARTE, "erster": true, "level": 3})
	_pruef(Netz.grotte_laeuft() and bool(Spielzustand.grotte.welt) and chat[0].begins_with("Lichtergrotte: der erste Durchgang ist frei"), "Start: läuft, Raum in der Welt, Hinweis im Chat")
	Netz._grotte(stand())
	_pruef(int(Spielzustand.grotte.stand.punkte) == 42 and chat[0].begins_with("Eine Laterne ist erloschen"), "Stand übernommen, erloschene Laterne gemeldet")
	# Leiste oben
	var L = load("res://hud/grotte_leiste.gd")
	var t: String = L.text(Spielzustand.grotte)
	_pruef(t.contains("9:40") and t.contains("Lichter 1 · Kristalle 2") and t.contains("4/5") and t.contains("Punkte 42"), "Leiste: Zeit, Tragen, Laternen, Punkte (%s)" % t)
	# Raum: Lichter, Irrwisch, Stein
	var cam := Camera3D.new()
	add_child(cam)
	var R = load("res://skripte/grotte_raum.gd").new()
	add_child(R)
	R.starten(self)
	R._neu()
	var z: Dictionary = R.zaehlen()
	_pruef(z.lichter == 2 and z.wische == 1 and z.laternen == 5 and z.aus == 1 and z.stein and z.vorlauf, "Raum: 2 Lichter, 1 Irrwisch, 5 Laternen (1 aus), Stein und Vorlauf (%s)" % str(z))
	var p0: Vector3 = R.welt(13, 1)
	_pruef(is_equal_approx(p0.x, 13 + 12323.5 - 6400.0) and is_equal_approx(p0.z, 1 + 9604.5 - 6400.0), "Feld → Godot-Stelle (Ursprung 6400)")
	R._bewegen()
	var w: Node3D = R._wische[0]
	cam.position = w.position + Vector3(0, 2, 6)
	cam.look_at(w.position)
	await get_tree().process_frame
	_pruef(R.antippen(cam.unproject_position(w.global_position), cam), "Irrwisch antippen → verscheuchen")
	_pruef(not R.antippen(cam.unproject_position(w.global_position) + Vector2(300, 0), cam), "daneben → kein Irrwisch")
	Netz._grotte({"t": "grotte", "tat": "stand", "s": 41, "held": {"x": 12, "y": 16, "l": [], "k": []}, "lichter": [], "laternen": stand().laternen, "stein": 0, "vorlauf": -1, "wische": [], "punkte": 50, "xp": 20, "ev": []})
	z = R.zaehlen()
	_pruef(z.lichter == 0 and z.wische == 0 and not z.vorlauf, "Gesammelte Lichter und verscheuchte Irrwische verschwinden")
	# Ende → Fenster
	Netz._grotte({"t": "grotte", "tat": "ende", "ende": "erfolg", "grund": "ende", "punkte": 180, "aktionsXp": 900, "bonusXp": 2100, "marken": 48, "funke": true, "laternen": 4, "aufstieg": 12})
	_pruef(not Netz.grotte_laeuft() and gezeigt[0] == 1 and R.zaehlen().laternen == 0, "Ende: Raum abgebaut, Fenster gezeigt")
	var F = load("res://hud/fenster_grotte.gd")
	var e: Array = F.ergebnis(Spielzustand.grotte.ende)
	_pruef(F.kopf(Spielzustand.grotte.ende) == "Geschafft!" and e.size() == 4 and String(e[1]).contains("48 Lichtmarken"), "Ergebnis: Kopf und Zeilen")
	Netz._grotte({"t": "grotte", "tat": "info", "marken": 250, "funken": 2, "level": 12, "eintritt": 15, "frei": false, "laden": [{"id": "haende_staerke", "preis": 200, "name": "Handschuhe der Stärke"}, {"id": "fuesse_magie", "preis": 300, "name": "Stiefel der Magie"}]})
	Netz._grotte({"t": "grotte", "tat": "kiste", "wuerfe": 2, "beute": [{"g": "erz_eisen", "n": 3, "name": "Eisenerz"}, {"g": "stamm_eibe", "n": 40, "name": "Eibenstamm", "bank": 40}]})
	_pruef(F.beute_text(Spielzustand.grotte.kiste) == "Lichtkiste (2 Würfe): 3× Eisenerz, 40× Eibenstamm (Bank)", "Kiste: Beute mit Bank-Hinweis")
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	hud.size = Vector2(1997, 923)
	add_child(hud)
	var f = F.new()
	hud.add_child(f)
	await get_tree().process_frame
	var kn: Array = f.find_children("*", "Button", true, false)
	var kauf: Array = kn.filter(func(b): return b.has_meta("grotte_kaufen"))
	_pruef(kauf.size() == 2 and not kauf[0].disabled and kauf[1].disabled, "Laden: Kaufen nur mit genug Marken")
	var bank: Array = kn.filter(func(b): return b.text == "Alles in die Bank")
	_pruef(bank.size() == 1 and not bank[0].disabled, "Lichtkiste: „Alles in die Bank“ da")
	# Eingang in der Welt
	var o = load("res://skripte/orte.gd").new()
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	o.gel = gel
	var ia := ["lichtergrotte_eingang", "eingang", 6375.0 - 6400.0, 6728.4 - 6400.0, 2, "Die Lichtergrotte.", {"knopf": "Hineingehen", "ziel": [5936.0, 3221.0], "tat": "lichtergrotte_eingang"}]
	var anzeige := [""]
	Spielzustand.tat_gezeigt.connect(func(tx, _a = "", _b = null): anzeige[0] = String(tx))
	Spielzustand.held = {"pos": Vector2(ia[2] + 6.0, ia[3])}
	Netz._ankunft = {}
	o._interaktion_tun(ia, Spielzustand.held.pos)
	_pruef(anzeige[0] == "Lichtergrotte betreten" and not Netz._ankunft.is_empty(), "Eingang: hinlaufen statt springen")
	Netz._ankunft = {}
	Spielzustand.etappen = []
	o._interaktion_tun(ia, Spielzustand.held.pos)
	_pruef(Netz._ankunft.is_empty() and chat[0].begins_with("Die Lichtergrotte ist hier noch verschlossen"), "ohne Etappe 2: verschlossen, kein Sprung")
	o.free()
	print("GROTTE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
