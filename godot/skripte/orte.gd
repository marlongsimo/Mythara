extends Node3D
## Orte der Welt mit Funktion: Banken (Bankmitarbeiter und Schalter, shared/bank.ts), Schilder, Wegweiser, Steine und Eingänge zum Lesen
## (Interaktionen der Weltdaten, daten/welt/interaktionen.json). Tipp = hingehen und Bank öffnen bzw. Text im Chat lesen.

var _radius := clampf(Werte.zahl("weltbild.orte_radius", 80.0), 35, 120)
var _halten := maxf(_radius + 1.0, clampf(Werte.zahl("weltbild.orte_halten", 100.0), 40, 150))

var haupt: Node
var gel
var bank := {"bankiers": [], "schalter": [], "kisten": []}
var interaktionen: Array = []
var bankier_da := {}   # Index -> Figur
var bankmodell_da := {}   # "s<i>" (Schalter) / "k<i>" (Kiste) -> Modell (bankschalter.glb, bankkiste.glb)
var _bank_gesperrt := false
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
	_zeit += dt
	if _zeit < 0.5:
		return
	_zeit = 0.0
	_bankmodelle(pos)
	_haefen_sync(pos)
	var liste: Array = bank["bankiers"]
	for i in liste.size():
		var b: Dictionary = liste[i]
		var d := Vector2(float(b["x"]) - pos.x, float(b["z"]) - pos.z).length()
		if d < _radius and not bankier_da.has(i) and haupt.FIG.has(String(b["modell"])):
			var fg: Dictionary = haupt._figur_bauen(String(b["modell"]))
			var w: Node3D = fg["wurzel"]
			add_child(w)
			w.position = Vector3(b["x"], gel.steh_hoehe(b["x"], b["z"]), b["z"])
			var bl: Array = b["blick"]
			w.rotation.y = atan2(float(bl[0]), float(bl[1]))
			haupt._anim(fg, "ruhe")
			bankier_da[i] = fg
		elif d > _halten and bankier_da.has(i):
			(bankier_da[i]["wurzel"] as Node).queue_free()
			bankier_da.erase(i)

func _haefen_sync(pos: Vector3) -> void:
	var liste: Array = schiffe["haefen"]
	for i in liste.size():
		var h: Dictionary = liste[i]
		var k: Dictionary = h["kapitaen"]
		var d := Vector2(float(k["x"]) - pos.x, float(k["z"]) - pos.z).length()
		if d < _radius and not kapitaen_da.has(i) and haupt.FIG.has("npc_kapitaen"):
			var fg: Dictionary = haupt._figur_bauen("npc_kapitaen")
			var w: Node3D = fg["wurzel"]
			add_child(w)
			w.position = Vector3(k["x"], gel.steh_hoehe(k["x"], k["z"]), k["z"])
			var bl: Array = k["blick"]
			w.rotation.y = atan2(float(bl[0]), float(bl[1]))
			haupt._anim(fg, "ruhe")
			kapitaen_da[i] = fg
		elif d > _halten and kapitaen_da.has(i):
			(kapitaen_da[i]["wurzel"] as Node).queue_free()
			kapitaen_da.erase(i)
		var sc: Dictionary = h["schiff"]
		var ds := Vector2(float(sc["x"]) - pos.x, float(sc["z"]) - pos.z).length()
		if ds < _radius + 20.0 and not schiff_da.has(i) and ResourceLoader.exists("res://modelle/skilling/segelschiff.glb"):
			var ps = load("res://modelle/skilling/segelschiff.glb")
			if ps is PackedScene:
				var sn: Node3D = (ps as PackedScene).instantiate()
				add_child(sn)
				var wy: float = gel.wasser_punkt(int(floor(float(sc["x"]) - gel.x0)), int(floor(float(sc["z"]) - gel.z0)))
				sn.position = Vector3(sc["x"], wy, sc["z"])
				var r := float(sc["dreh"]) * PI / 180.0
				sn.rotation.y = atan2(sin(r), -cos(r))   # Bug-Richtung wie schiffe3d.ts kurs()
				schiff_da[i] = sn
		elif ds > _halten + 40.0 and schiff_da.has(i):
			(schiff_da[i] as Node).queue_free()
			schiff_da.erase(i)

func _frei(x: float, z: float) -> bool:
	return not gel.gesperrt(int(floor(x - gel.x0)), int(floor(z - gel.z0)))

## Freie Sichtlinie von c zum Ort (Gehraster): keine Wand dazwischen. Die Felder des Ortes selbst (Schalter, Kiste: bis 1,0 Feld) zählen nicht.
func _sicht(c: Vector2, ort: Vector2) -> bool:
	var d := c.distance_to(ort)
	var n := maxi(1, int(ceil(d / 0.25)))
	for i in range(1, n):
		var q := c.lerp(ort, float(i) / float(n))
		if q.distance_to(ort) < 1.0:
			break
		if not _frei(q.x, q.y):
			return false
	return true

func _stand(ort: Vector2, held: Vector2, r: float, sicht := false) -> Vector2:
	var best := Vector2.INF
	var ri := int(ceil(r))
	for pass_ in 2:
		for dx in range(-ri, ri + 1):
			for dz in range(-ri, ri + 1):
				var c := Vector2(floor(ort.x) + 0.5 + dx, floor(ort.y) + 0.5 + dz)
				if c.distance_to(ort) > r or not _frei(c.x, c.y):
					continue
				if sicht and pass_ == 0 and not _sicht(c, ort):
					continue   # Bank/Schalter nicht durch die Wand (Fehlerliste B3)
				if best == Vector2.INF or c.distance_to(held) < best.distance_to(held):
					best = c
		if best != Vector2.INF or not sicht:
			break
	return best

## Bankier hinter dem Tresen: die Bank öffnet an seinem Schalter (Stehplatz des Kunden), wie der Server (nahAnBank: S || b)
func bankier_ort(b: Dictionary) -> Vector2:
	for sc in bank["schalter"]:
		if String(sc["id"]) == String(b.get("schalter", "")):
			return Vector2(float(sc["x"]), float(sc["z"]))
	return Vector2(float(b["x"]), float(b["z"]))

func _bank_oeffnen(ort: Vector2, held: Vector2, kiste := false) -> void:
	# Schalter: ort IST der Stehplatz des Kunden (Stationsdaten) – genau dorthin laufen; die Wegsuche des Servers führt durch die Tür hinein,
	# auch wenn man von außen oder hinten tippt (Wunsch des Nutzers). Kiste: ort ist das Feld der Kiste, Stehplatz frei daneben mit Sicht.
	var stand := ort if not kiste else _stand(ort, held, 2.4, true)
	var einloesen: bool = Netz.has_method("schein_gewaehlt") and Netz.schein_gewaehlt()
	Spielzustand.tat_zeigen(Tx.t("Lagerschein einlösen") if einloesen else (Tx.t("Ablegen/Abheben") if kiste else Tx.t("Bank öffnen")))   # Anzeige oben wie „Eiche fällen“ (Wunsch des Nutzers)
	if haupt.hud_node != null and Spielzustand.verbindung == "im_spiel":
		var hn: Control = haupt.hud_node
		Netz.hingehen(stand, func():
			# Netz meldet „angekommen“ auch, wenn der Held bis 2,5 Felder vor dem Stehplatz stehen bleibt (der Server führt ihn, Position nur vom Server).
			# Dann nur öffnen, wenn er nah genug UND ohne Wand dazwischen am Schalter steht – sonst ging die Bank durch die Wand auf (Befund Build 112).
			if not am_schalter(Spielzustand.held.get("pos", Vector2.INF), ort):   # gleiche Regel wie der Server
				_chat("Geh bis an den Schalter, um die Bank zu öffnen. | Walk up to the counter to open the bank.")
				return
			var sf := Netz.schein_nehmen() if Netz.has_method("schein_nehmen") else -1
			if sf >= 0:   # Lagerschein „benutzen auf“ die Bank: einlösen statt das Bankfenster zu öffnen
				for p in Spielzustand.inventar.get("plaetze", []):
					if int(p.get("platz", -1)) == sf and bool(p.get("schein", false)):
						load("res://hud/fenster_inventar.gd").einloesen_fragen(sf, String(p.get("id", "")), int(p.get("anzahl", 1)))
						return
				_chat("Das ist kein Lagerschein. | That is not a storage ticket.")
				return
			hn.fenster_oeffnen("bank", "bank", {"kiste": true} if kiste else {}))
	else:
		_chat("Die Bank ist nur mit Anmeldung nutzbar. | The bank needs a login.")

## Steht der Held (Godot-Felder) an der Bank? Genau wie der Server (shared/bank.ts nahAnBank → shared/handwerk.ts werkstattErreichbar, seit #572 auch freie Sicht):
## höchstens BANK_WEIT Felder Luftlinie UND vom Feld des Helden in höchstens WERKSTATT_SCHRITTE Schritten über freie Felder (8 Richtungen,
## keine Ecke durch eine Wand schneiden) bis neben das Feld der Stelle – durch eine Mauer geht das nicht. Godot-Felder = Weltfelder − 6400 (ganzzahlig, gleiche Felder).
const BANK_WEIT := 3.5
const WERKSTATT_SCHRITTE := 4
func am_schalter(held: Vector2, ort: Vector2) -> bool:
	if held == Vector2.INF or held.distance_to(ort) > BANK_WEIT:
		return false
	return gel.erreichbar(held, ort, WERKSTATT_SCHRITTE) and _sicht(held, ort)   # + freie Sicht wie der Server seit #572

func _chat(text: String) -> void:
	Spielzustand.chat_hinzufuegen({"von": "", "text": text, "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})

## Bankschalter/-kiste unter dem Finger: das Modell ist hoch, der Bodenpunkt unter dem Tipp liegt dahinter – daher auch im Bild prüfen (Fehlerliste B2)
func _bank_im_bild(bild: Vector2, kamera: Camera3D) -> Dictionary:
	var best := {}
	var bd := Werte.zahl("tipp.bank", 70.0)
	for art in ["schalter", "kisten"]:
		for s in bank.get(art, []):
			var mz: float = float(s["z"]) - (SCHALTER_VOR if art == "schalter" else 0.0)   # Treffer am Modell, Ziel bleibt der Stehplatz
			var y: float = gel.steh_hoehe(float(s["x"]), mz) + 0.9
			var v := Vector3(float(s["x"]), y, mz)
			if kamera.is_position_behind(v):
				continue
			var d := kamera.unproject_position(v).distance_to(bild)
			if d < bd:
				bd = d
				best = {"ort": Vector2(s["x"], s["z"]), "kiste": art == "kisten"}
	return best

## Tipp: bild = Bildposition, p = Bodenpunkt unter dem Tipp. true = verarbeitet
func tipp(bild: Vector2, p: Vector3, kamera: Camera3D, held_pos: Vector3) -> bool:
	var held := Vector2(held_pos.x, held_pos.z)
	# Bankmitarbeiter im Bild
	for i in bankier_da:
		var sp := kamera.unproject_position((bankier_da[i]["wurzel"] as Node3D).position + Vector3(0, 1.0, 0))
		if sp.distance_to(bild) < Werte.zahl("tipp.figur", 60.0):
			var b: Dictionary = bank["bankiers"][i]
			_bank_oeffnen(bankier_ort(b), held)
			return true
	# Kapitän im Bild: hingehen und nach den Zielen fragen (Antwort kommt als Gespräch)
	for i in kapitaen_da:
		var sp2 := kamera.unproject_position((kapitaen_da[i]["wurzel"] as Node3D).position + Vector3(0, 1.0, 0))
		if sp2.distance_to(bild) < Werte.zahl("tipp.figur", 60.0):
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
	var bt := _bank_im_bild(bild, kamera)
	if not bt.is_empty():
		_bank_oeffnen(bt["ort"], held, bt["kiste"])
		return true
	# Bankschalter am Boden
	for s in bank["schalter"]:
		if Vector2(s["x"] - p.x, s["z"] - p.z).length() < 0.9 or Vector2(s["x"] - p.x, s["z"] - SCHALTER_VOR - p.z).length() < 0.9:   # Stehplatz oder Modell; steuerung.md: direkter Treffer (0,6 Felder), Handy-Toleranz 0,9
			_bank_oeffnen(Vector2(s["x"], s["z"]), held)
			return true
	# Bankkisten (Werkstatt): nur Ablegen und Abheben
	for k in bank.get("kisten", []):
		if Vector2(k["x"] - p.x, k["z"] - p.z).length() < 1.2:
			_bank_oeffnen(Vector2(k["x"], k["z"]), held, true)
			return true
	# Handelskontor (Tresen; Etappe 1): hingehen, dann das Kontor-Fenster
	var ko := kontor_bei(p)
	if not ko.is_empty():
		_kontor_oeffnen(ko, held)
		return true
	# Schilder, Wegweiser, Steine, Eingänge, Türen
	var best = _interaktion_bei(p)
	if best != null:
		var tuer: bool = best.size() > 6 and best[6] is Dictionary
		if String(regel(best).get("tipp", "text")) == "text":
			_chat(String(best[5]))   # Schild/Hausinschrift: Text zeigen, der Held läuft trotzdem dorthin (kein toter Tipp)
			return false
		_interaktion_tun(best, held)
		return true
	return false

## Handelskontor am Bodenpunkt p (Stehplatz am Tresen, Tippweite KONTOR_TIPP); {} = keins oder der Markt ist hier aus
const KONTOR_TIPP := 1.8
func kontor_bei(p: Vector3) -> Dictionary:
	if not Netz.has_method("markt_an") or not Netz.markt_an():
		return {}
	for k in Netz.kontore().get("kontore", []):
		if Vector2(float(k["x"]) - p.x, float(k["y"]) - p.z).length() < Werte.zahl("tipp.kontor_felder", KONTOR_TIPP):
			return k
	return {}

## Händler hinter dem Kontor-Tresen angetippt (netz/npcs.json „kontor“ = Schalter-Kennung, „vor“ = Kunden-Stehplatz): Spruch in den Chat;
## mit Markt hingehen und das Fenster öffnen wie am Schalter, ohne Markt (Etappe 1 aus) bleibt es beim Spruch
func kontor_haendler(e: Dictionary, held: Vector2) -> void:
	if String(e.get("spruch", "")) != "":
		_chat("%s: %s" % [String(e.get("name", "")), String(e["spruch"])])
	if not Netz.has_method("markt_an") or not Netz.markt_an():
		return
	var kid := String(e.get("kontor", ""))
	var k: Dictionary = {}
	for x in Netz.kontore().get("kontore", []):
		if String(x.get("id", "")) == kid:
			k = x
	if k.is_empty() and e.get("vor") is Array:
		k = {"id": kid, "name": Tx.t("Handelskontor"), "x": float(e["vor"][0]), "y": float(e["vor"][1])}
	if not k.is_empty():
		_kontor_oeffnen(k, held)

## Zum Tresen gehen (Abstand, Weg und Sicht wie an der Bank; der Server prüft dasselbe, shared/kontor.ts) und das Kontor-Fenster öffnen
func _kontor_oeffnen(k: Dictionary, held: Vector2) -> void:
	var ort := Vector2(float(k["x"]), float(k["y"]))
	Spielzustand.tat_zeigen(Tx.t("Handelskontor öffnen"))
	var tun := func():
		if haupt != null and haupt.hud_node != null:
			haupt.hud_node.fenster_oeffnen("kontor", "kontor", {})
	if am_schalter(held, ort):
		tun.call()
		return
	Netz.auftrag({"art": "kontor", "id": String(k.get("id", ""))}, null, tun, _stand(ort, held, minf(2.4, float(Netz.kontore().get("weit", 3.5)) - 0.6), true))

## Feste Figur mit Funktion (Laden, Quest, Salon, Kontor, Jagd) höchstens 3 Felder von p; "" = keine
func npc_bei(p: Vector2) -> String:
	var best := ""
	var bd := 3.0
	for id in Spielzustand.npcs:
		var e: Dictionary = Spielzustand.npcs[id]
		if String(e.get("laden", "")) == "" and String(e.get("quest", "")) == "" and String(e.get("salon", "")) == "" and String(e.get("kontor", "")) == "" and String(e.get("jagdtafel", "")) == "":
			continue
		var d := (e.get("pos", Vector2.INF) as Vector2).distance_to(p)
		if d < bd:
			bd = d
			best = String(id)
	return best

## Interaktion (Schild, Stein, Eingang, Tür) am Bodenpunkt p; null = keine
func _interaktion_bei(p: Vector3):
	var alle := _interaktionen_bei(p)
	return alle[0] if not alle.is_empty() else null

## ───── Klickflächen der Welt-Interaktionen aus den Daten (Grundsatz des Nutzers 18.12.: ohne Build lösbar) ─────
## interaktion.regeln (nachladbar, erste passende gilt): {wenn: {praefix?, art?, tuer?}, radius: "voll"|"eng"|Zahl, vorrang (Felder Vorsprung),
##   tipp: "handlung" (kurzer Tipp führt die Handlung aus) | "text" (zeigt nur den Text), name?: fester Anzeigename, modell?: "jagd" (Treffer auch
##   am Modell aus netz/jagd.json)}. „voll“ = Radius + tipp.schild_zusatz, „eng“ = höchstens tipp.schild_max (Lesetexte, Fehlerliste B1).
## Je Objekt: interaktion.versatz {id: [dx, dz]}, interaktion.radius {id: r}, interaktion.namen {id: "Name | Name"}.
## Fehler Build 2.2: die Jagdtafel in Weidenhain war nicht antippbar, der Tipp traf die Mühlentür daneben (Werte vorher fest im Code).
const REGELN := [
	{"wenn": {"praefix": "jagdtafel_"}, "radius": "voll", "vorrang": 0.5, "tipp": "handlung", "modell": "jagd"},
	{"wenn": {"praefix": "splitterstein_"}, "radius": "voll", "vorrang": 0.5, "tipp": "handlung"},
	{"wenn": {"praefix": "brunnen_"}, "radius": 2.2, "vorrang": 0.0, "tipp": "text"},
	{"wenn": {"praefix": "lichtergrotte_"}, "radius": "voll", "vorrang": 0.5, "tipp": "handlung"},
	{"wenn": {"tuer": true}, "radius": "voll", "vorrang": 0.0, "tipp": "handlung"},
	{"wenn": {"art": "eingang"}, "radius": "voll", "vorrang": 0.0, "tipp": "handlung"},
	{"wenn": {}, "radius": "eng", "vorrang": 0.0, "tipp": "text"},
]

## Regel für eine Interaktion [id, art, x, z, r, text, tuer?]
static func regel(ia: Array) -> Dictionary:
	var n := String(ia[0])
	var tuer: bool = ia.size() > 6 and ia[6] is Dictionary
	for r in Werte.liste("interaktion.regeln", REGELN):
		if not (r is Dictionary):
			continue
		var w: Dictionary = r.get("wenn", {}) if r.get("wenn") is Dictionary else {}
		if w.has("praefix") and not n.begins_with(String(w["praefix"])):
			continue
		if w.has("art") and (ia.size() < 2 or String(ia[1]) != String(w["art"])):
			continue
		if w.has("tuer") and bool(w["tuer"]) != tuer:
			continue
		return r
	return {"radius": "eng", "vorrang": 0.0, "tipp": "text"}

## kurzer Tipp führt die Handlung aus (nicht nur Text)
static func besonders(ia: Array) -> bool:
	return String(regel(ia).get("tipp", "text")) == "handlung" and not (ia.size() > 6 and ia[6] is Dictionary) and (ia.size() < 2 or String(ia[1]) != "eingang")

## Trefferradius (Felder) nach Regel und Einzelwert
static func treffer_radius(ia: Array) -> float:
	var eigen = (Werte.wert("interaktion.radius", {}) as Dictionary).get(String(ia[0])) if Werte.wert("interaktion.radius", {}) is Dictionary else null
	if eigen is float or eigen is int:
		return float(eigen)
	var r = regel(ia).get("radius", "eng")
	var zu := Werte.zahl("tipp.schild_zusatz", 0.4)
	if r is float or r is int:
		return float(r)
	if String(r) == "voll":
		return float(ia[4]) + zu
	return minf(float(ia[4]) + zu, Werte.zahl("tipp.schild_max", 1.0))

## Lage der Interaktion (Godot-Felder) mit Versatz je Objekt
static func lage(ia: Array) -> Vector2:
	var v = (Werte.wert("interaktion.versatz", {}) as Dictionary).get(String(ia[0])) if Werte.wert("interaktion.versatz", {}) is Dictionary else null
	var p := Vector2(float(ia[2]), float(ia[3]))
	if v is Array and (v as Array).size() == 2:
		p += Vector2(float(v[0]), float(v[1]))
	return p

## Alle Interaktionen unter dem Bodenpunkt, nach Abstand minus Vorrang der Regel
func _interaktionen_bei(p: Vector3) -> Array:
	var treffer: Array = []
	var tafeln := _tafel_orte()
	var q := Vector2(p.x, p.z)
	for ia in interaktionen:
		if String(ia[0]).contains("bankschalter"):
			continue   # die Bankschalter sind Stationen mit eigenem Treffer (tipp/ziele), kein Lesetext
		var r := regel(ia)
		var d := lage(ia).distance_to(q)
		if String(r.get("modell", "")) == "jagd" and tafeln.has(String(ia[0])):
			d = minf(d, (tafeln[String(ia[0])] as Vector2).distance_to(q))   # Treffer auch am Modell (Brett)
		if d <= treffer_radius(ia):
			treffer.append([d - float(r.get("vorrang", 0.0)), ia])
	treffer.sort_custom(func(a, b): return a[0] < b[0])
	return treffer.map(func(t): return t[1])

var _tafeln = null
## Lage der Jagdtafel-Modelle (netz/jagd.json, Godot-Felder): id → Vector2
func _tafel_orte() -> Dictionary:
	if _tafeln == null:
		_tafeln = {}
		var j = JSON.parse_string(FileAccess.get_file_as_string("res://netz/jagd.json")) if FileAccess.file_exists("res://netz/jagd.json") else null
		if j is Dictionary:
			for t in j.get("tafeln", []):
				_tafeln[String(t.get("id", ""))] = Vector2(float(t["x"]), float(t["y"]))
	return _tafeln

## Anzeigename: interaktion.namen je Objekt, sonst name der Regel, sonst erster Satz des Texts, sonst die Kennung lesbar
static func lese_name(ia: Array) -> String:
	var namen = Werte.wert("interaktion.namen", {})
	if namen is Dictionary and String((namen as Dictionary).get(String(ia[0]), "")) != "":
		return Tx.wahl(String(namen[String(ia[0])]))
	if String(regel(ia).get("name", "")) != "":
		return Tx.wahl(String(regel(ia)["name"]))
	var t := Tx.wahl(String(ia[5])) if ia.size() > 5 else ""
	var satz := t.get_slice(".", 0).strip_edges()
	if satz != "" and satz.length() <= 40:
		return satz
	return String(ia[0]).capitalize().replace("_", " ").replace("Tuer", "Tür").replace("Muehle", "Mühle")

## Text lesen bzw. bei Türen/Treppen/Höhleneingängen: erst hinlaufen, dann (bei Boss-Räumen: Wahlfenster) hineinspringen. Netz.hingehen verwirft die Ankunft bei neuem Ziel.
func _interaktion_tun(ia: Array, held: Vector2) -> void:
	if _stein_tun(ia, held):
		return
	if _tafel_tun(ia, held):
		return
	if _grotte_tun(ia, held):
		return
	var text := String(ia[5])
	var tuer: Dictionary = ia[6] if ia.size() > 6 and ia[6] is Dictionary else {}
	if tuer.is_empty():
		# Schild/Eingang an einer Figur (Händler vor der Schmiede, Bäckerin vor der Tür …): mit ihr reden statt nur den Text zu zeigen (Befund Build 114, Osthof)
		var npc := npc_bei(Vector2(float(ia[2]), float(ia[3])))
		if npc != "" and haupt != null and haupt.has_method("npc_sprechen") and haupt.npc_sprechen(npc):
			return
		_chat(text)
		return
	_chat(text)
	if not Netz.has_method("springen_welt") or Spielzustand.verbindung != "im_spiel":
		_chat("Dieser Zugang ist in der App noch nicht verfügbar. | This entrance is not available in the app yet.")
		return
	var tz: Array = tuer["ziel"]
	var ziel := Vector2(float(tz[0]), float(tz[1]))
	var ort := Vector2(float(ia[2]), float(ia[3]))
	var stand := _stand(ort, held, 2.4)
	var tun := func():
		var inst: Dictionary = Netz.boss_eingang(ziel) if Netz.has_method("boss_eingang") else {}
		if not inst.is_empty():
			if haupt.hud_node != null:
				haupt.hud_node.fenster_oeffnen("bosswahl", "bosswahl", {"instanz": inst, "ziel": ziel})   # Wahl: öffentlich oder eigene Instanz; das Fenster ruft Netz.boss_betreten
		else:
			Netz.springen_welt(ziel)
	Netz.hingehen(stand, tun)

## Etappe 1, Jagdtafel („jagdtafel_<ort>“): hingehen (≤ TAFEL_WEIT), dann {t:jagd, tat:tafel, id} – der Server schickt Angebote oder den Dialog. true = verarbeitet
func _tafel_tun(ia: Array, held: Vector2) -> bool:
	var n := String(ia[0])
	if not n.begins_with("jagdtafel_") or not Netz.has_method("jagd_an") or not Netz.jagd_an():
		return false
	Spielzustand.tat_zeigen(Tx.t("Jagdaufträge ansehen"))
	var stand := _stand(Vector2(float(ia[2]), float(ia[3])), held, 2.4, true)
	Netz.hingehen(stand, func(): Netz.jagd_senden({"tat": "tafel", "id": n}))
	return true

## Etappe 2, Lichtergrotte: Eingang am Grottenmund („lichtergrotte_eingang“) und die Lichtkiste davor. true = verarbeitet.
## Eingang: hingehen, dann {t:grotte, tat:start, welt:true} – der Server prüft Nähe, Quest und Eintritt und setzt den Helden in den Raum.
## Lichtkiste: hingehen, dann das Grotten-Fenster (Kiste, Liams Laden).
func _grotte_tun(ia: Array, held: Vector2) -> bool:
	var n := String(ia[0])
	if n != "lichtergrotte_eingang" and n != "lichtergrotte_lichtkiste":
		return false
	if not Netz.has_method("grotte_an") or not Netz.grotte_an():
		_chat("Die Lichtergrotte ist hier noch verschlossen. | The Glimmer Grotto is still sealed here.")
		return true
	var ort := Vector2(float(ia[2]), float(ia[3]))
	if n == "lichtergrotte_eingang":
		Spielzustand.tat_zeigen(Tx.t("Lichtergrotte betreten"))
		Netz.hingehen(_stand(ort, held, 1.6), func(): Netz.grotte_senden({"tat": "start", "welt": true}))
	else:
		Spielzustand.tat_zeigen(Tx.t("Lichtkiste"))
		Netz.hingehen(_stand(ort, held, 1.6, true), func():
			Netz.grotte_senden({"tat": "info"})
			Spielzustand.grotte_zeigen.emit())
	return true

## Jagdmeisterin angetippt (netz/npcs.json „jagdtafel“): Spruch in den Chat; mit Jagd (Etappe 1) zur Tafel gehen und den Laden öffnen
func jagdmeisterin(e: Dictionary, held: Vector2) -> void:
	if String(e.get("spruch", "")) != "":
		_chat("%s: %s" % [String(e.get("name", "")), String(e["spruch"])])
	if not Netz.has_method("jagd_an") or not Netz.jagd_an():
		return
	var t := String(e.get("jagdtafel", ""))
	for ia in interaktionen:
		if String(ia[0]) == t:
			jagdladen(ia, held)
			return
	# Tafel nicht in den Weltdaten: zum Stehplatz „vor“ (Tafel-Stehplatz), sonst an die Meisterin – der Server prüft die Nähe
	var p: Vector2 = Vector2(float(e["vor"][0]), float(e["vor"][1])) if e.get("vor") is Array else e.get("pos", Vector2.INF)
	Netz.hingehen(_stand(p, held, 1.6), func(): Netz.jagd_senden({"tat": "laden", "id": t}))

## Jagdmarken-Laden der Jagdmeisterin (Nutzer 16.12., Server #600): hingehen (Tafel + 2 Felder), dann {t:jagd, tat:laden, id}
func jagdladen(ia: Array, held: Vector2) -> void:
	var n := String(ia[0])
	Spielzustand.tat_zeigen(Tx.t("Handeln (Jagdmarken)"))
	Netz.hingehen(_stand(Vector2(float(ia[2]), float(ia[3])), held, 2.0, true), func(): Netz.jagd_senden({"tat": "laden", "id": n}))

## Etappe 1, Splitternetz: Interaktion „splitterstein_<id>“ → Stein aus netz/splitternetz.json (nur wenn das Netz an ist), sonst {}
func _stein_von(ia: Array) -> Dictionary:
	var n := String(ia[0])
	if not n.begins_with("splitterstein_") or not Netz.has_method("splitternetz_an") or not Netz.splitternetz_an():
		return {}
	return Netz.splitterstein(n.substr(14))

## Tipp auf einen Splitterstein: gebunden → Hinweis; sonst hingehen (≤ STEIN_WEIT) und binden. true = verarbeitet
func _stein_tun(ia: Array, held: Vector2) -> bool:
	var st := _stein_von(ia)
	if st.is_empty():
		return false
	var name := String(st.get("name", ""))
	if Netz.stein_frei(st):
		_chat("%s ist gebunden – dein Wegstein kennt diesen Ort. | %s is bound – your waystone knows this place." % [name, name])
		return true
	if st.get("quest") is Dictionary or st.has("spaeter"):
		_chat(String(st.get("spaeter", st.get("sperre", ""))))
		return true
	var ort := Vector2(float(ia[2]), float(ia[3]))
	Spielzustand.tat_zeigen(Tx.t("Splitterstein binden"))
	var stand := _stand(ort, held, minf(2.4, float(Netz.splitternetz().get("weit", 3)) - 0.4), true)
	var sid := String(st["id"])
	Netz.hingehen(stand, func(): Netz.stein_binden(sid))
	return true

## Langdruck-Menü: Einträge für das, was am Bodenpunkt p liegt (Bank, Schilder/Türen, Kapitän); Taten wie beim Tipp (erst hinlaufen)
func ziele(bild: Vector2, p: Vector3, kamera: Camera3D, held_pos: Vector3) -> Array:
	var aus: Array = []
	var held := Vector2(held_pos.x, held_pos.z)
	# Bankmitarbeiter: Block kommt aus FigurenMenue (finden_alle); hier nur Schalter und Kisten
	var bt := _bank_im_bild(bild, kamera)
	if not bt.is_empty():
		var bo: Vector2 = bt["ort"]
		var bk: bool = bt["kiste"]
		aus.append({"art": "bank", "name": Tx.t("Bankkiste") if bk else Tx.t("Bankschalter"), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("bankkiste" if bk else "bankschalter", "", bo), "aktionen": [{"text": Tx.t("Ablegen/Abheben") if bk else Tx.t("Bank öffnen"), "sym": "📦" if bk else "🏦", "haupt": true, "tat": func(): _bank_oeffnen(bo, held, bk)}]})
	for sch in bank["schalter"]:
		if not bt.is_empty():
			break
		if Vector2(sch["x"] - p.x, sch["z"] - p.z).length() < 0.9:
			var ort2 := Vector2(sch["x"], sch["z"])
			aus.append({"art": "bank", "name": Tx.t("Bankschalter"), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("bankschalter", "", ort2), "aktionen": [{"text": Tx.t("Bank öffnen"), "sym": "🏦", "haupt": true, "tat": func(): _bank_oeffnen(ort2, held)}]})
			break
	for k2 in bank.get("kisten", []):
		if not bt.is_empty():
			break
		if Vector2(k2["x"] - p.x, k2["z"] - p.z).length() < 1.2:
			var ko := Vector2(k2["x"], k2["z"])
			aus.append({"art": "bank", "name": Tx.t("Bankkiste"), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("bankkiste", "", ko), "aktionen": [{"text": Tx.t("Ablegen/Abheben"), "sym": "📦", "haupt": true, "tat": func(): _bank_oeffnen(ko, held, true)}]})
			break
	var ko := kontor_bei(p)
	if not ko.is_empty():
		aus.append({"art": "bank", "name": String(ko.get("name", Tx.t("Handelskontor"))), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("kontor", String(ko.get("id", "")), Vector2.INF), "aktionen": [{"text": Tx.t("Handelskontor öffnen"), "sym": "⚖", "haupt": true, "tat": func(): _kontor_oeffnen(ko, held)}]})
	for ia in _interaktionen_bei(p).slice(0, 3):
		if str(ia[0]).contains("wegstein"):
			continue
		var tuer: bool = ia.size() > 6 and ia[6] is Dictionary
		var knopf: String = String(ia[6].get("knopf", "")) if tuer else ""
		var iaa: Array = ia
		var st := _stein_von(ia)
		if str(ia[0]) == "lichtergrotte_eingang" or str(ia[0]) == "lichtergrotte_lichtkiste":   # Etappe 2: Lichtergrotte
			var ein: bool = str(ia[0]) == "lichtergrotte_eingang"
			aus.append({"art": "tuer" if ein else "schild", "name": Tx.t("Lichtergrotte") if ein else Tx.t("Lichtkiste"), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("grotte", str(ia[0]), Vector2.INF),
				"aktionen": [{"text": Tx.t("Hineingehen") if ein else Tx.t("Öffnen"), "sym": "🕯" if ein else "✨", "haupt": true, "tat": func(): _interaktion_tun(iaa, held)}]})
		elif str(ia[0]).begins_with("jagdtafel_") and Netz.has_method("jagd_an") and Netz.jagd_an():   # Etappe 1: Jagdtafel
			aus.append({"art": "schild", "name": Tx.t("Jagdtafel"), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("jagdtafel", str(ia[0]), Vector2.INF), "aktionen": [{"text": Tx.t("Jagdaufträge ansehen"), "sym": "🏹", "haupt": true, "tat": func(): _interaktion_tun(iaa, held)},
				{"text": Tx.t("Handeln (Jagdmarken)"), "sym": "✦", "tat": func(): jagdladen(iaa, held)}]})
		elif not st.is_empty():   # Etappe 1: Splitterstein binden (250 Splitter) bzw. schon gebunden
			var frei: bool = Netz.stein_frei(st)
			aus.append({"art": "schild", "name": String(st.get("name", "")), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("bindestein", str(ia[0]), Vector2.INF),
				"aktionen": [{"text": Tx.t("Gebunden") if frei else (Tx.t("Binden (%d Splitter)") % int(Netz.splitternetz().get("preis", 250))), "sym": "💎", "haupt": true, "tat": func(): _interaktion_tun(iaa, held)}]})
		else:
			aus.append({"art": "tuer" if tuer else "schild", "name": lese_name(ia), "farbe": "objekt", "server_ziel": FigurenMenue.objekt_ziel("tuer" if tuer else "schild", str(ia[0]), Vector2.INF),
				"aktionen": [{"text": knopf if knopf != "" else ("Eintreten" if tuer else "Lesen"), "sym": "🚪" if tuer else "📜", "haupt": true, "tat": func(): _interaktion_tun(iaa, held)}]})
	return aus

## Bankschalter und Bankkisten als Modelle (Stationen wie alle anderen, Wunsch des Nutzers 15.12.): bankschalter.glb / bankkiste.glb (bauen_skilling.py -> modelle/bank),
## Felder darunter gesperrt, Klick läuft über die Bankliste (tipp/ziele). Nur in der Nähe des Helden gebaut.
var _bank_radius := clampf(Werte.zahl("weltbild.orte_bank_radius", 60.0), 30, 110)
## bank.ts: x/y eines Schalters ist der Stehplatz des Kunden; das Modell steht 1 Feld dahinter (Punkt kunde = 0,0,+1 in stationen_modelle.json),
## zwischen Kunde und Bankier (Server & Systeme, #527). Vorher stand der Schalter auf dem Stehplatz.
const SCHALTER_VOR := 1.0
func _bankmodelle(pos: Vector3) -> void:
	if haupt.skilling_obj == null:
		return
	if not _bank_gesperrt:
		_bank_gesperrt = true
		for sch in bank.get("schalter", []):
			haupt.skilling_obj.station_sperren("bankschalter", float(sch["x"]), float(sch["z"]) - SCHALTER_VOR)
		for k in bank.get("kisten", []):
			haupt.skilling_obj.station_sperren("bankkiste", float(k["x"]), float(k["z"]))
	var quellen := [["s", bank.get("schalter", []), "res://modelle/bank/bankschalter.glb", 0.0], ["k", bank.get("kisten", []), "res://modelle/bank/bankkiste.glb", 0.0]]
	for q in quellen:
		var liste: Array = q[1]
		for i in liste.size():
			var key := "%s%d" % [q[0], i]
			var d := Vector2(float(liste[i]["x"]) - pos.x, float(liste[i]["z"]) - pos.z).length()
			if d < _bank_radius and not bankmodell_da.has(key):
				var m: Node3D = haupt.skilling_obj.modell_an(String(q[2]), float(q[3]), float(liste[i]["x"]), float(liste[i]["z"]) - (SCHALTER_VOR if q[0] == "s" else 0.0))
				bankmodell_da[key] = m if m != null else Node3D.new()
			elif d > _bank_radius + 20.0 and bankmodell_da.has(key):
				(bankmodell_da[key] as Node).queue_free()
				bankmodell_da.erase(key)
