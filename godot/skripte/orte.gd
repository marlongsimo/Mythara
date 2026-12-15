extends Node3D
## Orte der Welt mit Funktion: Banken (Bankmitarbeiter und Schalter, shared/bank.ts), Schilder, Wegweiser, Steine und Eingänge zum Lesen
## (Interaktionen der Weltdaten, daten/welt/interaktionen.json). Tipp = hingehen und Bank öffnen bzw. Text im Chat lesen.

const RADIUS := 80.0
const HALTEN := 100.0

var haupt: Node
var gel
var bank := {"bankiers": [], "schalter": []}
var interaktionen: Array = []
var _tuer_wartet := {}   # {ort, ziel, bis}: nach dem Tippen auf eine Tür: ankommen, dann springen
var bankier_da := {}   # Index -> Figur
var schiffe := {"haefen": [], "faehren": []}
var kapitaen_da := {}  # Index -> Figur
var schiff_da := {}    # Index -> Node3D
var _zeit := 0.0

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Orte"
	if FileAccess.file_exists("res://daten/welt/bank.json"):
		bank = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/bank.json"))
	if FileAccess.file_exists("res://daten/welt/interaktionen.json"):
		interaktionen = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json"))
	if FileAccess.file_exists("res://daten/untergrund/interaktionen.json"):   # Höhlen, Stollen, Gruften, Türme: Schilder und Ausgänge
		interaktionen.append_array(JSON.parse_string(FileAccess.get_file_as_string("res://daten/untergrund/interaktionen.json")))
	if FileAccess.file_exists("res://daten/welt/schiffe.json"):
		schiffe = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/schiffe.json"))
	if not haupt.FIG.has("npc_kapitaen") and ResourceLoader.exists("res://modelle/figuren/npc_kapitaen.glb"):
		haupt.FIG["npc_kapitaen"] = {"pfad": "res://modelle/figuren/npc_kapitaen.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"}
	for b in bank["bankiers"]:
		var art := String(b["modell"])
		if not haupt.FIG.has(art) and ResourceLoader.exists("res://modelle/figuren/%s.glb" % art):
			haupt.FIG[art] = {"pfad": "res://modelle/figuren/%s.glb" % art, "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"}

func aktualisieren(pos: Vector3, dt: float) -> void:
	if not _tuer_wartet.is_empty():
		var o: Vector2 = _tuer_wartet["ort"]
		if Vector2(pos.x, pos.z).distance_to(o) <= 2.8:
			var z: Vector2 = _tuer_wartet["ziel"]
			_tuer_wartet = {}
			Netz.springen_welt(z)
		elif Time.get_ticks_msec() > int(_tuer_wartet["bis"]):
			_tuer_wartet = {}
	_zeit += dt
	if _zeit < 0.5:
		return
	_zeit = 0.0
	_haefen_sync(pos)
	var liste: Array = bank["bankiers"]
	for i in liste.size():
		var b: Dictionary = liste[i]
		var d := Vector2(float(b["x"]) - pos.x, float(b["z"]) - pos.z).length()
		if d < RADIUS and not bankier_da.has(i) and haupt.FIG.has(String(b["modell"])):
			var fg: Dictionary = haupt._figur_bauen(String(b["modell"]))
			var w: Node3D = fg["wurzel"]
			add_child(w)
			w.position = Vector3(b["x"], gel.steh_hoehe(b["x"], b["z"]), b["z"])
			var bl: Array = b["blick"]
			w.rotation.y = atan2(float(bl[0]), float(bl[1]))
			haupt._anim(fg, "ruhe")
			bankier_da[i] = fg
		elif d > HALTEN and bankier_da.has(i):
			(bankier_da[i]["wurzel"] as Node).queue_free()
			bankier_da.erase(i)

func _haefen_sync(pos: Vector3) -> void:
	var liste: Array = schiffe["haefen"]
	for i in liste.size():
		var h: Dictionary = liste[i]
		var k: Dictionary = h["kapitaen"]
		var d := Vector2(float(k["x"]) - pos.x, float(k["z"]) - pos.z).length()
		if d < RADIUS and not kapitaen_da.has(i) and haupt.FIG.has("npc_kapitaen"):
			var fg: Dictionary = haupt._figur_bauen("npc_kapitaen")
			var w: Node3D = fg["wurzel"]
			add_child(w)
			w.position = Vector3(k["x"], gel.steh_hoehe(k["x"], k["z"]), k["z"])
			var bl: Array = k["blick"]
			w.rotation.y = atan2(float(bl[0]), float(bl[1]))
			haupt._anim(fg, "ruhe")
			kapitaen_da[i] = fg
		elif d > HALTEN and kapitaen_da.has(i):
			(kapitaen_da[i]["wurzel"] as Node).queue_free()
			kapitaen_da.erase(i)
		var sc: Dictionary = h["schiff"]
		var ds := Vector2(float(sc["x"]) - pos.x, float(sc["z"]) - pos.z).length()
		if ds < RADIUS + 20.0 and not schiff_da.has(i) and ResourceLoader.exists("res://modelle/skilling/segelschiff.glb"):
			var ps = load("res://modelle/skilling/segelschiff.glb")
			if ps is PackedScene:
				var sn: Node3D = (ps as PackedScene).instantiate()
				add_child(sn)
				var wy: float = gel.wasser_punkt(int(floor(float(sc["x"]) - gel.x0)), int(floor(float(sc["z"]) - gel.z0)))
				sn.position = Vector3(sc["x"], wy, sc["z"])
				var r := float(sc["dreh"]) * PI / 180.0
				sn.rotation.y = atan2(sin(r), -cos(r))   # Bug-Richtung wie schiffe3d.ts kurs()
				schiff_da[i] = sn
		elif ds > HALTEN + 40.0 and schiff_da.has(i):
			(schiff_da[i] as Node).queue_free()
			schiff_da.erase(i)

func _frei(x: float, z: float) -> bool:
	return not gel.gesperrt(int(floor(x - gel.x0)), int(floor(z - gel.z0)))

func _stand(ort: Vector2, held: Vector2, r: float) -> Vector2:
	var best := Vector2.INF
	var ri := int(ceil(r))
	for dx in range(-ri, ri + 1):
		for dz in range(-ri, ri + 1):
			var c := Vector2(floor(ort.x) + 0.5 + dx, floor(ort.y) + 0.5 + dz)
			if c.distance_to(ort) > r or not _frei(c.x, c.y):
				continue
			if best == Vector2.INF or c.distance_to(held) < best.distance_to(held):
				best = c
	return best

func _bank_oeffnen(ort: Vector2, held: Vector2) -> void:
	var stand := _stand(ort, held, 2.4)
	if haupt.hud_node != null and Spielzustand.verbindung == "im_spiel":
		var hn: Control = haupt.hud_node
		Netz.hingehen(stand, func(): hn.fenster_oeffnen("bank", "bank"))
	else:
		_chat("Die Bank ist nur mit Anmeldung nutzbar. | The bank needs a login.")

func _chat(text: String) -> void:
	Spielzustand.chat_hinzufuegen({"von": "", "text": text, "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})

## Tipp: bild = Bildposition, p = Bodenpunkt unter dem Tipp. true = verarbeitet
func tipp(bild: Vector2, p: Vector3, kamera: Camera3D, held_pos: Vector3) -> bool:
	var held := Vector2(held_pos.x, held_pos.z)
	# Bankmitarbeiter im Bild
	for i in bankier_da:
		var sp := kamera.unproject_position((bankier_da[i]["wurzel"] as Node3D).position + Vector3(0, 1.0, 0))
		if sp.distance_to(bild) < 60.0:
			var b: Dictionary = bank["bankiers"][i]
			_bank_oeffnen(Vector2(b["x"], b["z"]), held)
			return true
	# Kapitän im Bild: hingehen und nach den Zielen fragen (Antwort kommt als Gespräch)
	for i in kapitaen_da:
		var sp2 := kamera.unproject_position((kapitaen_da[i]["wurzel"] as Node3D).position + Vector3(0, 1.0, 0))
		if sp2.distance_to(bild) < 60.0:
			if Netz.has_method("schiff_ziele"):
				var k: Dictionary = schiffe["haefen"][i]["kapitaen"]
				Netz.schiff_ziele(_stand(Vector2(k["x"], k["z"]), held, 2.4))   # Netz läuft hin und fragt die Ziele (reise_ereignis)
			else:
				_chat("Die Überfahrt ist in dieser Fassung noch nicht verfügbar. | Crossing is not available in this version yet.")
			return true
	# Fähre am Anleger
	for f in schiffe["faehren"]:
		for seite in ["a", "b"]:
			var a: Dictionary = f[seite]
			if Vector2(a["x"] - p.x, a["z"] - p.z).length() < 1.8:
				var ziel_name := String(f["b" if seite == "a" else "a"]["name"])
				_chat("Übersetzen zum %s … | Crossing to the %s …" % [ziel_name, ziel_name])
				if Netz.has_method("faehre"):
					Netz.faehre(String(f["id"]), _stand(Vector2(a["x"], a["z"]), held, 2.4))
				return true
	# Bankschalter am Boden
	for s in bank["schalter"]:
		if Vector2(s["x"] - p.x, s["z"] - p.z).length() < 0.9:   # steuerung.md: direkter Treffer (0,6 Felder), Handy-Toleranz 0,9
			_bank_oeffnen(Vector2(s["x"], s["z"]), held)
			return true
	# Schilder, Wegweiser, Steine, Eingänge: Text im Chat
	var best = null
	var bd := 1e9
	for ia in interaktionen:
		var d := Vector2(float(ia[2]) - p.x, float(ia[3]) - p.z).length()
		if d <= float(ia[4]) + 0.4 and d < bd:
			bd = d
			best = ia
	if best != null:
		var text := String(best[5])
		var tuer: Dictionary = best[6] if best.size() > 6 and best[6] is Dictionary else {}
		if not tuer.is_empty():
			# Tür/Treppe/Höhleneingang: hingehen, dann an das Ziel springen (Netz.springen_welt; fehlt es in dieser Fassung, bleibt es beim Text)
			_chat(text)
			if Netz.has_method("springen_welt"):
				var tz: Array = tuer["ziel"]
				var ort := Vector2(float(best[2]), float(best[3]))
				var st := _stand(ort, held, 2.4)
				_tuer_wartet = {"ort": ort, "ziel": Vector2(float(tz[0]), float(tz[1])), "bis": Time.get_ticks_msec() + 20000}
				if st != Vector2.INF and haupt.has_method("_ziel_setzen"):
					haupt._ziel_setzen(st)
			else:
				_chat("Dieser Zugang ist in der App noch nicht verfügbar. | This entrance is not available in the app yet.")
			return true
		if String(best[1]) == "eingang":
			text += "  (Dieser Zugang ist in der App noch nicht verfügbar. | This entrance is not available in the app yet.)"
		_chat(text)
		return true
	return false
