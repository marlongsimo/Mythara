extends Node
## Darsteller-Empfänger (Rolle C, Schnittstelle: webansicht/darsteller.ts).
## Die Spiellogik läuft als JS in der WebView; sie schickt gebündelte Nachrichten {b:[…]} (siehe PROTOKOLL in darsteller.ts).
## Dieser Knoten baut daraus Figuren, Stellen, Beute, Geschosse und Marken in der Godot-Welt und meldet Kamera und Treffer zurück.
## Godot bewegt nichts selbst: Stellen kommen von JS, hier wird nur weich nachgezogen (Regel 4).
## Offline testbar: nimm(…) mit einer Nachrichtenliste aufrufen; `an_seite` ist ein Signal, das die WebView-Brücke (WebAnsicht.js) abonniert.
## Start: main.gd mit Argument `darsteller` (Netz.gd/HUD bleiben als Ausweichlösung unberührt).

const Aussehen := preload("res://figuren/aussehen.gd")

signal an_seite(js_code: String)
signal karte_an(nachricht: Dictionary)

var haupt: Node            # main.gd
var vorspann: Node         # skripte/vorspann.gd (Kamerafahrt hinter Anmeldung/Willkommen)
var figuren := {}          # id (String) -> {fg, art_key, ziel: Vector2, hoch: float, blick: float, zustand, sichtbar}
var stellen := {}          # id -> Node3D (Baum, Erz, Werkstatt, Questding)
var beute := {}            # id -> Node3D
var marke_knoten: Node3D
var css := Callable()       # Godot-Bildpunkt -> CSS-Pixel der Seite (setzt die Brücke)
var seite_gross := Vector2.ZERO   # web.groesse_punkte()
var _bild_zaehler := 0
var _diag_t := 0.0
var _lauflog_an := false
var _lauflog: Array = []   # Test: [Zeit, x] je Bild
const NACHZIEHEN := 14.0   # je Sekunde; Server tickt 0,5 s, Figuren laufen ~3 Felder/s
const KAMERA_JEDE := 1     # Kamera-Paket je n-tes Bild

func starten(h: Node) -> void:
	haupt = h
	process_priority = -100   # vor main.gd: erst Figuren bewegen, dann folgt die Kamera (kein Bild Verzug)

# ───────────────────────── Seite → Godot ─────────────────────────
func nimm_text(text: String) -> void:
	var j = JSON.parse_string(text)
	if j is Dictionary and (j as Dictionary).has("b"):
		nimm(j["b"])

func nimm(liste: Array) -> void:
	for m in liste:
		if m is Dictionary:
			_eine(m)

func _eine(m: Dictionary) -> void:
	match String(m.get("t", "")):
		"start", "springen", "mitte":
			if String(m.get("t", "")) == "start" and vorspann != null:
				vorspann.warte_an = false
				vorspann.an(false)   # Spiel beginnt: Kamerafahrt aus, Tageslicht zurück
			_mitte(m)
		"vorspann":
			if vorspann != null:
				vorspann.an(bool(m.get("an", true)))
		"stimmung": pass   # Oberwelt/Untergrund: noch nicht umgesetzt (Untergrund fehlt in den Weltdaten)
		"dach": Einstellungen.daecher_aus = bool(m.get("an", false))
		"ausbau": pass
		"fig": _fig_ein(m)
		"fs": _fs_ein(m)
		"fb": _fb_ein(m)
		"fz": _fz_ein(m)
		"fa": _fa(m)
		"fsicht": _fsicht_ein(m)
		"fweg": _fweg_ein(String(m.get("id", "")))
		"st": _st_ein(m)
		"stz": _stz(m)
		"stweg": _stweg_ein(String(m.get("id", "")))
		"bd": _bd(m)
		"bdweg": _bdweg(str(m.get("id", "")))
		"marke": _marke(m)
		"gesch": _gesch(m)
		"fx": _fx(m)       # Lichtsäule (Teleport) und Treffer; weitere Effekte folgen
		"wackeln": pass
		"wetter": pass
		"karte": karte_an.emit(m)   # Minikarte im Rechteck (hud/webkarte.gd, über die Brücke)

func _mitte(m: Dictionary) -> void:
	if haupt == null or haupt.kamera == null:
		return
	var p := Vector2(float(m.get("x", 0.0)) - 6400.0, float(m.get("y", 0.0)) - 6400.0)
	mitte_pos = p
	if figuren.has("ich"):
		return   # der eigene Held liegt als Figur „ich“ vor; die Kamera folgt ihr
	haupt.set("darsteller_mitte", p)

# ───────────────────────── Streaming: nur der Umkreis wird gebaut ─────────────────────────
## Die Seite schickt beim Start ALLE Figuren (~230) und Stellen (~1000). Gebaut wird nur, was nah am Helden liegt (höchstens
## BUDGET_FIG / BUDGET_ST je Bild); weit Entferntes wartet als Nachricht und wird beim Näherkommen gebaut bzw. wieder abgebaut.
const NAH_FIG := 60.0
const WEIT_FIG := 100.0
const NAH_ST := 55.0
const WEIT_ST := 90.0
const BUDGET_FIG := 3
const BUDGET_ST := 10
var fig_wartend := {}   # id -> {"m": fig-Nachricht, "pos": Vector2?, "z": String?, "blick": Vector2?}
var st_wartend := {}    # id -> st-Nachricht
var mitte_pos := Vector2.ZERO

func _fig_nah(p: Vector2) -> bool:
	return p.distance_to(mitte_pos) < NAH_FIG

func _fig_ein(m: Dictionary) -> void:
	var id := String(m.get("id", ""))
	if figuren.has(id):
		_fig_bauen(m)   # Aussehen/Ausrüstung kann sich ändern
		return
	var alt: Dictionary = fig_wartend.get(id, {})
	fig_wartend[id] = {"m": m, "pos": alt.get("pos", null), "z": alt.get("z", null), "blick": alt.get("blick", null)}
	if id == "ich":
		_aufbauen(id)

func _aufbauen(id: String) -> void:
	var w: Dictionary = fig_wartend.get(id, {})
	if w.is_empty():
		return
	fig_wartend.erase(id)
	_fig_bauen(w["m"])
	if not figuren.has(id):
		return
	if w["pos"] != null:
		var p: Vector2 = w["pos"]
		_fs({"id": id, "x": p.x + 6400.0, "y": p.y + 6400.0})
	if w["z"] != null:
		_fz({"id": id, "z": w["z"]})
	if w["blick"] != null:
		var b: Vector2 = w["blick"]
		_fb({"id": id, "wx": b.x, "wz": b.y})

func _fs_ein(m: Dictionary) -> void:
	var id := String(m.get("id", ""))
	if figuren.has(id):
		_fs(m)
	elif fig_wartend.has(id):
		fig_wartend[id]["pos"] = Vector2(float(m.get("x", 0.0)) - 6400.0, float(m.get("y", 0.0)) - 6400.0)

func _fb_ein(m: Dictionary) -> void:
	var id := String(m.get("id", ""))
	if figuren.has(id):
		_fb(m)
	elif fig_wartend.has(id):
		fig_wartend[id]["blick"] = Vector2(float(m.get("wx", 0.0)), float(m.get("wz", 0.0)))   # Richtung, roh

func _fz_ein(m: Dictionary) -> void:
	var id := String(m.get("id", ""))
	if figuren.has(id):
		_fz(m)
	elif fig_wartend.has(id):
		fig_wartend[id]["z"] = String(m.get("z", "ruhe"))

func _fsicht_ein(m: Dictionary) -> void:
	if figuren.has(String(m.get("id", ""))):
		_fsicht(m)

func _fweg_ein(id: String) -> void:
	fig_wartend.erase(id)
	_fweg(id)

func _st_ein(m: Dictionary) -> void:
	var id := String(m.get("id", ""))
	st_wartend[id] = m
	if stellen.has(id):
		_stweg(id)

func _stweg_ein(id: String) -> void:
	st_wartend.erase(id)
	_stweg(id)

## Je Bild: Wartende im Umkreis bauen (mit Budget), Entfernte abbauen
func _streamen() -> void:
	var n := 0
	for id in fig_wartend.keys():
		var w: Dictionary = fig_wartend[id]
		var p = w["pos"]
		if p != null and _fig_nah(p):
			_aufbauen(id)
			n += 1
			if n >= BUDGET_FIG:
				break
	n = 0
	for id in st_wartend.keys():
		if stellen.has(id):
			continue
		var m: Dictionary = st_wartend[id]
		var p := Vector2(float(m.get("x", 0.0)) - 6400.0, float(m.get("y", 0.0)) - 6400.0)
		if p.distance_to(mitte_pos) < NAH_ST:
			_st_bauen(m)
			n += 1
			if n >= BUDGET_ST:
				break
	for id in figuren.keys():
		if id == "ich":
			continue
		var f: Dictionary = figuren[id]
		var w: Node3D = f["fg"]["wurzel"]
		if Vector2(w.position.x, w.position.z).distance_to(mitte_pos) > WEIT_FIG:
			fig_wartend[id] = {"m": {"t": "fig", "id": id, "a": f["a"], "h": 1.8}, "pos": f["ziel"], "z": f["zustand"], "blick": null}
			_fweg(id)
	for id in stellen.keys():
		var sn: Node3D = stellen[id]
		if Vector2(sn.position.x, sn.position.z).distance_to(mitte_pos) > WEIT_ST:
			_stweg(id)

# ───────────────────────── Figuren ─────────────────────────
const TIER_RUHE := {"ziege3d": "fressen", "schaf3d": "fressen", "murmeltier3d": "maennchen"}   # Ruhe-Animation der Weidetiere (wie tiere.gd)
var _unbekannt := {}

## Modell zu einem Namen finden und in FIG anmelden („kuh“, „kuh3d“, „npc.fischer“ …); leer, wenn es keins gibt
func _modell_fuer(name: String) -> String:
	if name == "":
		return ""
	var v: String = haupt.figuren_verwalter._art_fuer(name, "")   # bekannte Arten, Alias, npc*-Modelle
	if v != "":
		return v
	for kand in [name.replace(".", "_"), name.replace(".", "_") + "3d"]:
		if haupt.FIG.has(kand):
			return kand
		var pfad := "res://modelle/figuren/%s.glb" % kand
		if ResourceLoader.exists(pfad):
			haupt.FIG[kand] = {"pfad": pfad, "h": 1.8, "tempo": 2.0, "ruhe": TIER_RUHE.get(kand, "ruhe"), "lauf": "gehen"}
			return kand
	return ""

## Unbekannte Art: NIE auf Bandit/Gegner zurückfallen, sondern neutrale Dorf-Figur + Meldung (Log und Konsole der Seite)
func _neutral_modell(art: String, name: String) -> String:
	var key := art + ":" + name
	if not _unbekannt.has(key):
		_unbekannt[key] = true
		push_warning("unbekannte Art: " + key)
		print("DARSTELLER unbekannte Art: ", key)
		an_seite.emit("console.warn(%s)" % JSON.stringify("Godot: unbekannte Art " + key))
	var n := _modell_fuer("npc_agnes")
	return n if n != "" else String(haupt.FIG.keys()[0])

func _art_key(a: Dictionary) -> String:
	var art := String(a.get("art", ""))
	match art:
		"held":
			var teile: Array = a.get("teile", []) if a.get("teile", []) is Array else []
			var asp: Dictionary = a.get("aussehen", {}) if a.get("aussehen", {}) is Dictionary else {}
			var ausr: Dictionary = Aussehen.ausr_aus_teilen(String(asp.get("g", "mann")), teile)   # die Seite schickt Teile-Namen, keine Gegenstände
			return Aussehen.art_fuer(haupt.FIG, asp, String(a.get("waffe", "schwert")), ausr)
		"gegner":
			var typ := String(a.get("typ", ""))
			var v := _modell_fuer(typ)
			return v if v != "" else _neutral_modell(art, typ)
		"npc":
			var d := String(a.get("datei", ""))
			var v2 := _modell_fuer(d)
			return v2 if v2 != "" else _neutral_modell(art, d)
		"tier":
			var d2 := String(a.get("datei", ""))
			var v3 := _modell_fuer(d2)
			return v3 if v3 != "" else _neutral_modell(art, d2)
		"pet":
			var pid := String(a.get("id", ""))
			var v4 := _modell_fuer(pid)
			return v4 if v4 != "" else _neutral_modell(art, pid)
	return _neutral_modell(art, "?")

func _fig_bauen(m: Dictionary) -> void:
	if haupt == null:
		return
	var id := String(m.get("id", ""))
	var key := _art_key(m.get("a", {}) if m.get("a", {}) is Dictionary else {})
	if figuren.has(id):
		if figuren[id]["art_key"] == key:
			return
		_fweg(id)   # Aussehen/Ausrüstung geändert: neu aufbauen
	var fg: Dictionary = haupt._figur_bauen(key)
	if fg.is_empty():
		return
	(fg["wurzel"] as Node3D).name = "Darsteller_" + id.replace(":", "_")
	haupt.add_child(fg["wurzel"])
	var _dauer := {}
	if fg.get("ap") != null:
		for an in (fg["ap"] as AnimationPlayer).get_animation_list():
			_dauer[an] = int((fg["ap"] as AnimationPlayer).get_animation(an).length * 1000.0)
	an_seite.emit("__darsteller.fertig(%s)" % JSON.stringify({"id": id, "dauer": _dauer}))
	if id == "ich":
		var alt: Dictionary = haupt.held
		haupt.held = fg   # Kamera und Chunk-Streaming folgen jetzt der Figur der Seite
		if alt != null and not alt.is_empty() and alt.has("wurzel"):
			(alt["wurzel"] as Node3D).queue_free()
	figuren[id] = {"fg": fg, "art_key": key, "art": String((m.get("a", {}) as Dictionary).get("art", "")), "a": m.get("a", {}), "ziel": Vector2.ZERO, "blick": (fg["wurzel"] as Node3D).rotation.y, "zustand": "ruhe", "neu": true, "bewegt": false}

func _fs(m: Dictionary) -> void:
	var f: Dictionary = figuren.get(String(m.get("id", "")), {})
	if f.is_empty():
		return
	var p := Vector2(float(m.get("x", 0.0)) - 6400.0, float(m.get("y", 0.0)) - 6400.0)
	# Ankunftsrate der Stellen: häufig und klein = die Seite glättet schon (direkt übernehmen); selten = Serverschritte (gleichmäßig nachziehen)
	var jetzt := Time.get_ticks_msec()
	var vorher: int = int(f.get("fs_t", 0))
	if vorher > 0:
		var dtm := clampf(float(jetzt - vorher) / 1000.0, 0.004, 1.0)
		f["fs_dt"] = lerpf(float(f.get("fs_dt", dtm)), dtm, 0.25)
		var schritt: float = p.distance_to(f["ziel"] as Vector2)
		f["fs_schritt"] = lerpf(float(f.get("fs_schritt", schritt)), schritt, 0.25)
	f["fs_t"] = jetzt
	f["fs_n"] = int(f.get("fs_n", 0)) + 1
	f["ziel"] = p
	if f["neu"]:
		f["neu"] = false
		var w: Node3D = f["fg"]["wurzel"]
		w.position = Vector3(p.x, haupt.gelaende_obj.steh_hoehe(p.x, p.y), p.y)

## Blick: (wx, wz) ist eine RICHTUNG (Blickvektor, wie Held3D.blick im Web), kein Weltpunkt. Fälschlich als Punkt gelesen zeigte jede Figur nach Nordwest.
func _fb(m: Dictionary) -> void:
	var f: Dictionary = figuren.get(String(m.get("id", "")), {})
	if f.is_empty():
		return
	var d := Vector2(float(m.get("wx", 0.0)), float(m.get("wz", 0.0)))
	if d.length() > 0.001:
		f["blick"] = atan2(d.x, d.y)

func _fz(m: Dictionary) -> void:
	var f: Dictionary = figuren.get(String(m.get("id", "")), {})
	if not f.is_empty():
		f["zustand"] = String(m.get("z", "ruhe"))

func _fsicht(m: Dictionary) -> void:
	var f: Dictionary = figuren.get(String(m.get("id", "")), {})
	if not f.is_empty():
		(f["fg"]["wurzel"] as Node3D).visible = bool(m.get("an", true))

func _fweg(id: String) -> void:
	var f: Dictionary = figuren.get(id, {})
	if f.is_empty():
		return
	(f["fg"]["wurzel"] as Node3D).queue_free()
	figuren.erase(id)

## Waffenart der angelegten Waffe aus den Teile-Namen („waffe.eidschwert.mythisch“): bestimmt Angriffsbewegung und Lauf-/Ruhehaltung wie im Web (ANGRIFF_JE_ART)
func _waffe_klasse(f: Dictionary) -> String:
	var a: Dictionary = f.get("a", {}) if f.get("a", {}) is Dictionary else {}
	for t in (a.get("teile", []) if a.get("teile", []) is Array else []):
		var n := String(t)
		if not n.begins_with("waffe."):
			continue
		if "zweihaender" in n:
			return "zweihand"
		if "armbrust" in n:
			return "armbrust"
		if "bogen" in n:
			return "bogen"
		if "stab" in n:
			return "stab"
		if "arkanum" in n or "buch" in n:
			return "buch"
		if "kolben" in n or "brecher" in n or "keule" in n:
			return "kolben"
		if "speer" in n or "lanze" in n:
			return "speer"
		if "dolch" in n:
			return "dolch"
		if "beil" in n or "hacke" in n:
			return "werkzeug"
		return "schwert"
	match String(a.get("waffe", "schwert")):   # Startwaffe (keine angelegte Waffe)
		"bogen": return "bogen"
		"stab": return "stab"
	return "schwert"

const ANGRIFF_KLASSE := {"schwert": "hieb1h", "zweihand": "hieb2h", "dolch": "stich", "speer": "stich2h", "kolben": "hieb_kolben", "bogen": "bogen",
	"armbrust": "armbrust1h", "stab": "zauber_stab", "buch": "zauber_buch", "werkzeug": "angriff"}
const ANGRIFF_ERSATZ := {"hieb1h": "stich", "hieb_kolben": "angriff", "zauber_buch": "zauber_stab"}
const HALTUNG := {"zweihand": "_2h", "speer": "_2h", "stab": "_2h", "bogen": "_bogen", "buch": "_buch"}   # Stab: senkrecht wie zweihändig (Build 114)   # Lauf-/Ruhe-Varianten der Heldenmodelle

## Werkzeug in der rechten Hand (Beil, Spitzhacke, Rute, Hammer …): url der Seite -> modelle/utensilien/<datei>.glb; Waffe und Schild sind solange weg (wie im Web)
func _skelett(fg: Dictionary) -> Skeleton3D:
	var stapel: Array = [fg["wurzel"]]
	while not stapel.is_empty():
		var c: Node = stapel.pop_back()
		if c is Skeleton3D:
			return c
		stapel.append_array(c.get_children())
	return null

func _werkzeug_an(f: Dictionary, url: String) -> void:
	var fg: Dictionary = f["fg"]
	var datei := url.get_file()
	var wz: Dictionary = f.get("werkzeug", {})
	if not wz.is_empty() and String(wz.get("datei", "")) == datei:
		wz["bis"] = Time.get_ticks_msec() + 2600      # Wiederholung: Werkzeug bleibt in der Hand
		return
	_werkzeug_weg(f)
	var pfad := "res://modelle/utensilien/" + datei
	if not ResourceLoader.exists(pfad):
		return
	var sk := _skelett(fg)
	if sk == null or sk.find_bone("RightHand") < 0:
		return
	var ba := BoneAttachment3D.new()
	ba.bone_name = "RightHand"
	sk.add_child(ba)
	var m: Node3D = (load(pfad) as PackedScene).instantiate()
	ba.add_child(m)
	var kasten := _kasten_von(m)
	var gross := maxf(maxf(kasten.size.x, kasten.size.y), maxf(kasten.size.z, 0.001))
	m.scale = Vector3.ONE * (0.55 / gross)            # etwa armlang
	m.position = Vector3(0, 0.05, 0)
	m.rotation_degrees = WERKZEUG_DREHUNG
	# Waffe und Schild verbergen
	var weg: Array = []
	for c in sk.get_children():
		if c is BoneAttachment3D and c != ba:
			for k in c.get_children():
				if String(k.name).begins_with("waffe") or String(k.name).begins_with("schild"):
					if (k as Node3D).visible:
						(k as Node3D).visible = false
						weg.append(k)
	f["werkzeug"] = {"datei": datei, "ba": ba, "weg": weg, "bis": Time.get_ticks_msec() + 2600}

func _arbeit_ende(f: Dictionary) -> void:
	f.erase("arbeit")
	_werkzeug_weg(f)
	var fg: Dictionary = f["fg"]
	fg["ueber_bis"] = 0
	fg.erase("ueber")

## Arbeit in Schleife: erst wenn die Figur am Standplatz steht (kommt die Meldung beim Anlaufen, wartet sie); danach beendet jede Bewegung die Arbeit
func _arbeit_takt(f: Dictionary, bewegt: bool, lauf_nach: bool) -> void:
	var a: Dictionary = f["arbeit"]
	var fg: Dictionary = f["fg"]
	if bewegt or lauf_nach:
		if bool(a["aktiv"]):
			_arbeit_ende(f)
		return
	if not bool(a["aktiv"]):
		a["aktiv"] = true
		if String(a["url"]) != "":
			_werkzeug_an(f, String(a["url"]))
		var wz: Dictionary = f.get("werkzeug", {})
		if not wz.is_empty():
			wz["bis"] = 9000000000000     # bleibt in der Hand, bis die Arbeit endet
	var name := _clip_wahl(fg, [String(a["clip"]), "hieb1h", "hieb", "angriff"] if String(a["art"]) != "angeln" else [String(a["clip"]), "angeln_warten", "angeln"])
	if name != "":
		fg["ueber"] = name
		fg["ueber_bis"] = Time.get_ticks_msec() + 400

func _werkzeug_weg(f: Dictionary) -> void:
	var wz: Dictionary = f.get("werkzeug", {})
	if wz.is_empty():
		return
	if is_instance_valid(wz["ba"]):
		(wz["ba"] as Node).queue_free()
	for k in wz["weg"]:
		if is_instance_valid(k):
			(k as Node3D).visible = true
	f.erase("werkzeug")

const WERKZEUG_DREHUNG := Vector3(180, 0, 0)   # Griffrichtung in der Hand; bei Bedarf nach Sichtprüfung anpassen

## erster vorhandener Clip aus einer Liste („“ wird übersprungen)
func _clip_wahl(fg: Dictionary, wahl: Array) -> String:
	for c in wahl:
		var n := String(c)
		if n != "" and _ap_hat(fg, n):
			return n
	return ""

func _ap_hat(fg: Dictionary, name: String) -> bool:
	return fg.get("ap") != null and (fg["ap"] as AnimationPlayer).has_animation(name)

func _angriff_name(f: Dictionary) -> String:
	var fg: Dictionary = f["fg"]
	if String(f.get("art", "")) == "held":
		var n: String = ANGRIFF_KLASSE.get(_waffe_klasse(f), "stich")
		if not _ap_hat(fg, n):
			n = ANGRIFF_ERSATZ.get(n, "stich")
		return n if _ap_hat(fg, n) else "stich"
	return String(haupt.FIG.get(String(f["art_key"]), {}).get("angriff", "angriff"))

## Grundhaltung: Stehen/Gehen/Laufen mit Waffenhaltung (ruhe_2h, laufen_bogen …), sonst die Standard-Bewegung der Figur
func _grundanim(f: Dictionary, lauf: bool, rennen: bool, z: String) -> String:
	var fg: Dictionary = f["fg"]
	if String(f.get("art", "")) != "held":
		return String(fg["lauf"] if lauf else fg["ruhe"])
	if z == "block" and _ap_hat(fg, "block"):
		return "block"
	if z == "schild_laufen" and _ap_hat(fg, "schild_laufen"):
		return "schild_laufen"
	var suf: String = HALTUNG.get(_waffe_klasse(f), "")
	var basis := ("laufen" if rennen else "gehen") if lauf else "ruhe"
	if suf != "" and _ap_hat(fg, basis + suf):
		return basis + suf
	if _ap_hat(fg, basis):
		return basis
	return String(fg["lauf"] if lauf else fg["ruhe"])

## Einmal-Bewegungen: angriff, einmal, spezial, beil, werken, angeln, trinken, sterben, teleport, ankunft
const BEWEGUNG := {"angriff": "stich", "trinken": "trinken", "sterben": "tod", "teleport": "zauber_stab", "ankunft": "ruhe",
	"beil": "hieb", "werken": "hieb", "angeln": "angeln"}
func _fa(m: Dictionary) -> void:
	var f: Dictionary = figuren.get(String(m.get("id", "")), {})
	if f.is_empty():
		return
	var was := String(m.get("was", ""))
	# Arbeitszustand der Seite: {t:"fa", id, was:"arbeit", an:true|false, clip:"hieb1h", url:"…holzbeil.glb"} – an einer Sammelstelle läuft die Aktion in
	# SCHLEIFE (Werkzeug in der Hand), bis die Seite an:false schickt, die Stelle leer ist, die Figur geht, kämpft oder stirbt
	if was == "arbeit":
		if bool(m.get("an", true)):
			f["arbeit"] = {"clip": String(m.get("clip", "")), "url": String(m.get("url", "")), "aktiv": false, "art": String(m.get("art", "beil"))}
		else:
			_arbeit_ende(f)
		return
	if (was == "angriff" or was == "spezial" or was == "sterben" or was == "teleport") and f.has("arbeit"):
		_arbeit_ende(f)    # Kampf, Tod, Teleport beenden die Arbeit
	if was == "ausruesten":
		var a: Dictionary = f.get("a", {})
		a["teile"] = m.get("teile", [])
		var nm := {"t": "fig", "id": m.get("id", ""), "a": a, "h": 1.8}
		# Ändert sich am Aussehen nichts (jede Inventar-Änderung, z. B. ein Ertrag beim Sammeln, meldet „ausruesten“), die Figur NICHT neu bauen:
		# sonst bricht der laufende Hieb samt Werkzeug in der Hand ab (kein Hieb im ersten Ertrags-Takt)
		if _art_key(a) == String(f["art_key"]):
			return
		var ziel: Vector2 = f["ziel"]
		var z0: String = f["zustand"]
		_fweg(String(m.get("id", "")))
		_fig_bauen(nm)
		if figuren.has(String(m.get("id", ""))):
			figuren[String(m.get("id", ""))]["ziel"] = ziel
			figuren[String(m.get("id", ""))]["zustand"] = z0
			figuren[String(m.get("id", ""))]["neu"] = false
			var w2: Node3D = figuren[String(m.get("id", ""))]["fg"]["wurzel"]
			w2.position = Vector3(ziel.x, haupt.gelaende_obj.steh_hoehe(ziel.x, ziel.y), ziel.y)
		return
	if was == "richten":
		_fb({"id": m.get("id", ""), "wx": m.get("wx", 0.0), "wz": m.get("wz", 0.0)})   # Richtung wie fb
		return
	var fg: Dictionary = f["fg"]
	if was == "beilweg":
		_werkzeug_weg(f)      # Werkzeug weg, Waffe zurück
		fg["ueber_bis"] = 0   # Werkzeug-/Werk-Bewegung beenden
		fg["anim"] = ""
		return
	if was == "aufladen" or was == "flug":
		return   # kein passender Clip: später
	var name := String(m.get("name", BEWEGUNG.get(was, "")))
	var dauer := int(float(m.get("ms", 700.0)))
	# Hacken/Bergbau/Angeln/Werken erst am Standplatz und im Takt der Server-Hiebe: nicht beim Losgehen oder Anlaufen
	if (was == "beil" or was == "werken" or was == "angeln") and ((f["ziel"] as Vector2) - Vector2((f["fg"]["wurzel"] as Node3D).position.x, (f["fg"]["wurzel"] as Node3D).position.z)).length() > 0.35:
		f["beil_wartend"] = {"m": m, "bis": Time.get_ticks_msec() + 1500}   # beim Ankommen nachholen: sonst fehlt der erste Hieb, wenn der Ertrag schon im ersten Takt kommt
		return
	if (was == "beil" or was == "werken" or was == "angeln") and String(m.get("url", "")) != "":
		_werkzeug_an(f, String(m["url"]))
	match was:
		"angriff":
			if String(m.get("name", "")) == "":
				name = _angriff_name(f)   # Held: nach angelegter Waffe; Gegner: Angriff der Art
		"beil":     # Holz/Bergbau: Hieb (clip der Seite, sonst „hieb“, „angriff“, „hieb1h“)
			name = _clip_wahl(fg, [String(m.get("clip", "")), "hieb", "hieb1h", "angriff", "stich"])
			dauer = 900
		"werken":   # Werkbank, Schneidertisch, Esse, Amboss, Kochen, Bindestein: Clips der Seite (werk_hammer, werk_naehen …), läuft bis „beilweg“
			var wahl: Array = (m.get("wahl", []) if m.get("wahl", []) is Array else []).duplicate()
			wahl.append_array(["werk_hammer", "hieb1h", "angriff"])
			name = _clip_wahl(fg, wahl)
			dauer = 1400
		"angeln":
			name = _clip_wahl(fg, [{"auswerfen": "angeln", "warten": "angeln_warten", "einholen": "angeln_einholen"}.get(String(m.get("phase", "")), "angeln"), "angeln"])
			dauer = 2400
		"teleport":
			name = _clip_wahl(fg, ["teleport_weg", "zauber_stab"])
	if name == "" or not _ap_hat(fg, name):
		return
	fg["ueber"] = name
	fg["ueber_bis"] = Time.get_ticks_msec() + dauer
	fg["anim"] = ""
	if was == "sterben":
		f["zustand"] = "tot"

# ───────────────────────── Stellen, Beute, Marke, Geschosse ─────────────────────────
func _st_bauen(m: Dictionary) -> void:
	var id := String(m.get("id", ""))
	if stellen.has(id):
		_stweg(id)
	var x := float(m.get("x", 0.0)) - 6400.0
	var z := float(m.get("y", 0.0)) - 6400.0
	var kennung := String(m.get("m", ""))
	var n: Node3D = null
	if kennung.begins_with("quest:"):
		var o: Dictionary = m.get("o", m) if m.get("o", m) is Dictionary else m
		n = _quest_ding(String(o.get("form", kennung.get_slice(":", 1))), x, z, o)
		if n != null:
			n.rotation.y = float(o.get("dreh", m.get("dreh", 0.0)))
			stellen[id] = n
			if bool(m.get("leer", o.get("leer", false))):
				_leer_setzen(n, true)
		return   # unbekannte Quest-Modelle ohne Fehler überspringen
	if kennung.begins_with("deko:"):
		return   # Deko-glb liegen nicht im Paket; die statische Welt (Godot) hat ihre eigene Deko
	if kennung.begins_with("werkstatt:"):
		n = _werkstatt_bauen(kennung.get_slice(":", 1), x, z)
		if n != null:
			n.rotation.y = float(m.get("dreh", 0.0))
			stellen[id] = n
			an_seite.emit("__darsteller.stelle_bereit(%s)" % JSON.stringify({"id": id, "versatz": snappedf(_halbbreite(n), 0.05)}))
			return
	if n == null and haupt.skilling_obj != null and haupt.skilling_obj.has_method("stelle_bauen"):
		n = haupt.skilling_obj.stelle_bauen(kennung.get_slice(":", 1) if ":" in kennung else kennung, x, z, id)
	if n != null:
		n.rotation.y = float(m.get("dreh", 0.0))
		stellen[id] = n
		if bool(m.get("leer", false)):
			_leer_setzen(n, true)
		an_seite.emit("__darsteller.stelle_bereit(%s)" % JSON.stringify({"id": id, "versatz": snappedf(_halbbreite(n), 0.05)}))
		return
	var pfad := "res://modelle/" + kennung.get_file()
	var ps = load(pfad) if ResourceLoader.exists(pfad) else null
	if not (ps is PackedScene):
		return
	n = (ps as PackedScene).instantiate()
	n.position = Vector3(x, haupt.gelaende_obj.steh_hoehe(x, z), z)
	n.rotation.y = float(m.get("dreh", 0.0))
	haupt.add_child(n)
	stellen[id] = n
	# Abstand Stammmitte → Standplatz (Felder): halbe Breite des Modells, damit die Seite den Standplatz richtig setzt
	an_seite.emit("__darsteller.stelle_bereit(%s)" % JSON.stringify({"id": id, "versatz": snappedf(_halbbreite(n), 0.05)}))

## Weltbox eines Modells (alle Meshes zusammen)
func _kasten_von(n: Node3D) -> AABB:
	var kasten := AABB()
	var erster := true
	var stapel: Array = [n]
	while not stapel.is_empty():
		var c: Node = stapel.pop_back()
		stapel.append_array(c.get_children())
		if c is MeshInstance3D and (c as MeshInstance3D).visible:
			var b: AABB = (c as MeshInstance3D).global_transform * (c as MeshInstance3D).get_aabb()
			kasten = b if erster else kasten.merge(b)
			erster = false
	return kasten

func _halbbreite(n: Node3D) -> float:
	var kasten := AABB()
	var erster := true
	var stapel: Array = [n]
	while not stapel.is_empty():
		var k: Node = stapel.pop_back()
		stapel.append_array(k.get_children())
		if k is MeshInstance3D:
			var b: AABB = (k as MeshInstance3D).global_transform * (k as MeshInstance3D).get_aabb()
			kasten = b if erster else kasten.merge(b)
			erster = false
	return 0.5 * maxf(kasten.size.x, kasten.size.z) if not erster else 0.5

## Quest-Dinge als einfache Körper (Vorlagen des Webs: Sperrstamm r 0,32, Zaun kaputt/heil aus Pfählen, Rutenbündel, Leuchtring)
func _stoff(c: Color, leuchtet := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = 0.95
	if leuchtet:
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = 0.4
	return m

func _quest_ding(form: String, x: float, z: float, o: Dictionary) -> Node3D:
	var w := Node3D.new()
	haupt.add_child(w)
	w.position = Vector3(x, haupt.gelaende_obj.steh_hoehe(x, z), z)
	match form:
		"stamm":   # Sperrstamm: liegender Baumstamm, Länge mass (Felder), Radius 0,32
			var laenge := float(o.get("mass", 3.0))
			var mi := MeshInstance3D.new()
			var c := CylinderMesh.new()
			c.top_radius = 0.32
			c.bottom_radius = 0.34
			c.height = laenge
			c.radial_segments = 10
			mi.mesh = c
			mi.material_override = _stoff(Color("6b4a2c"))
			mi.rotation_degrees = Vector3(0, 0, 90)
			mi.position.y = 0.34
			w.add_child(mi)
		"zaun":    # Zaun: „normal“ = kaputt (schief, Lücke), „leer“ = geflickt/heil
			var kaputt := Node3D.new()
			var heil := Node3D.new()
			w.add_child(kaputt)
			w.add_child(heil)
			var holz := _stoff(Color("7a5a38"))
			for i in 5:
				var px := -1.2 + float(i) * 0.6
				for teil in [kaputt, heil]:
					if teil == kaputt and i == 2:
						continue   # Lücke
					var pf := MeshInstance3D.new()
					var b := BoxMesh.new()
					b.size = Vector3(0.12, 0.95, 0.12)
					pf.mesh = b
					pf.material_override = holz
					pf.position = Vector3(px, 0.47, 0)
					if teil == kaputt:
						pf.rotation_degrees = Vector3(0, 0, float(i % 2) * 14.0 - 7.0)
					teil.add_child(pf)
			for j in 2:
				var ri := MeshInstance3D.new()
				var rb := BoxMesh.new()
				rb.size = Vector3(2.5, 0.08, 0.06)
				ri.mesh = rb
				ri.material_override = holz
				ri.position = Vector3(0, 0.35 + float(j) * 0.4, 0.06)
				heil.add_child(ri)
			w.set_meta("normal", kaputt)
			w.set_meta("leer", heil)
			heil.visible = false
		"ruten":   # Rutenbündel
			for i in 6:
				var ru := MeshInstance3D.new()
				var rc := CylinderMesh.new()
				rc.top_radius = 0.025
				rc.bottom_radius = 0.04
				rc.height = 1.2
				ru.mesh = rc
				ru.material_override = _stoff(Color("9a8a3a"))
				ru.position = Vector3(float(i % 3) * 0.07 - 0.07, 0.55, float(i / 3) * 0.07)
				ru.rotation_degrees = Vector3(float(i) * 3.0 - 8.0, 0, float(i) * 4.0 - 10.0)
				w.add_child(ru)
		"ring":    # Leuchtring an vorhandener Kulisse
			var rg := MeshInstance3D.new()
			var t := TorusMesh.new()
			t.inner_radius = 0.9
			t.outer_radius = 1.05
			rg.mesh = t
			var gm := _stoff(Color(0.5, 0.85, 1.0), true)
			gm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			rg.material_override = gm
			rg.position.y = 0.08
			rg.scale = Vector3(1, 0.1, 1)
			w.add_child(rg)
			w.set_meta("glow", gm)
		_:
			w.queue_free()
			return null
	return w

## Zielpfeil am Fuß des Helden: fx „pfeil“ {an, winkel, abstand}
var _pfeil: Node3D
func _pfeil_setzen(o: Dictionary) -> void:
	if not bool(o.get("an", false)):
		if _pfeil != null:
			_pfeil.queue_free()
			_pfeil = null
		return
	if not figuren.has("ich"):
		return
	if _pfeil == null:
		_pfeil = Node3D.new()
		haupt.add_child(_pfeil)
		var k := MeshInstance3D.new()
		var c := CylinderMesh.new()
		c.top_radius = 0.0
		c.bottom_radius = 0.22
		c.height = 0.5
		k.mesh = c
		k.material_override = _stoff(Color(1.0, 0.85, 0.3), true)
		k.rotation_degrees = Vector3(90, 0, 0)    # Spitze zeigt nach +Z der Pfeil-Wurzel
		_pfeil.add_child(k)
	var hw: Node3D = figuren["ich"]["fg"]["wurzel"]
	var wi := float(o.get("winkel", 0.0))
	var ab := float(o.get("abstand", 1.2))
	_pfeil.position = hw.global_position + Vector3(sin(wi) * ab, 0.1, cos(wi) * ab)
	_pfeil.rotation.y = wi

## Leer-Zustand wie im Web: Baum → Stumpf, Erz → leeres Gestein (Meta „normal“/„leer“ der Skilling-Stelle); ohne Leer-Modell (Licht, Fang) ausblenden
## Werkstätten (handwerk.ts WeltStation + Kochstellen): Modelle wie im Web, sonst einfache Körper. Jede Art hat ein Modell oder einen Körper – pruefe_modelle.gd prüft es.
const WERKSTATT_MODELLE := {
	"werkbank": ["res://modelle/handwerk/werkbank.glb", 1.9], "schneidertisch": ["res://modelle/handwerk/schneidertisch.glb", 1.85],
	"herd": ["res://modelle/handwerk/herd.glb", 1.0], "kessel": ["res://modelle/handwerk/kessel.glb", 0.88],
	"raeucherhuette": ["res://modelle/handwerk/raeucherhuette.glb", 2.0], "backofen": ["res://modelle/handwerk/backofen.glb", 1.9], "brunnen": ["res://haus/brunnen_01_klar.glb", 3.0],
	"feuer": ["res://modelle/handwerk/lagerfeuer.glb", 0.93], "bindestein": ["res://modelle/handwerk/bindestein.glb", 1.0],
}
const WERKSTATT_KOERPER := ["esse", "amboss", "feuer", "bindestein"]   # einfache Körper (esse/amboss wie skilling.gd _werk_bauen); feuer/bindestein nur, falls das Modell fehlt

func _werkstatt_bauen(station: String, x: float, z: float) -> Node3D:
	var y: float = haupt.gelaende_obj.steh_hoehe(x, z)
	if station == "esse" or station == "amboss":
		return haupt.skilling_obj._werk_bauen(station, x, z)
	if WERKSTATT_MODELLE.has(station):
		var ps = load(String(WERKSTATT_MODELLE[station][0]))
		if ps is PackedScene:
			var m: Node3D = (ps as PackedScene).instantiate()
			var w := Node3D.new()
			w.add_child(m)
			var kasten := _kasten_von(m)
			var gross := maxf(maxf(kasten.size.x, kasten.size.z), 0.001)
			m.scale = Vector3.ONE * (float(WERKSTATT_MODELLE[station][1]) / gross)
			var k2 := _kasten_von(m)
			m.position.y = -k2.position.y                              # Boden unter das Modell
			haupt.add_child(w)
			w.position = Vector3(x, y, z)
			return w
	var w2 := Node3D.new()
	haupt.add_child(w2)
	w2.position = Vector3(x, y, z)
	var stein := StandardMaterial3D.new()
	stein.albedo_color = Color(0.30, 0.29, 0.30)
	stein.roughness = 1.0
	if station == "bindestein":
		var st := MeshInstance3D.new()
		var b := BoxMesh.new()
		b.size = Vector3(0.9, 2.2, 0.5)
		st.mesh = b
		st.material_override = stein
		st.position.y = 1.1
		w2.add_child(st)
		var rune := MeshInstance3D.new()
		var rb := BoxMesh.new()
		rb.size = Vector3(0.35, 0.7, 0.06)
		rune.mesh = rb
		var rm := StandardMaterial3D.new()
		rm.albedo_color = Color(0.4, 0.75, 1.0)
		rm.emission_enabled = true
		rm.emission = Color(0.3, 0.6, 1.0)
		rm.emission_energy_multiplier = 2.0
		rune.material_override = rm
		rune.position = Vector3(0, 1.3, 0.28)
		w2.add_child(rune)
	else:   # Lagerfeuer: Steinring, Holz, Glut
		for i in 7:
			var sn := MeshInstance3D.new()
			var sb := BoxMesh.new()
			sb.size = Vector3(0.28, 0.2, 0.28)
			sn.mesh = sb
			sn.material_override = stein
			sn.position = Vector3(cos(float(i) / 7.0 * TAU) * 0.55, 0.1, sin(float(i) / 7.0 * TAU) * 0.55)
			w2.add_child(sn)
		var gl := MeshInstance3D.new()
		var gb := BoxMesh.new()
		gb.size = Vector3(0.5, 0.18, 0.5)
		gl.mesh = gb
		var gm := StandardMaterial3D.new()
		gm.albedo_color = Color(0.9, 0.3, 0.06)
		gm.emission_enabled = true
		gm.emission = Color(1.0, 0.32, 0.04)
		gm.emission_energy_multiplier = 1.3
		gl.material_override = gm
		gl.position.y = 0.2
		w2.add_child(gl)
	return w2

func _leer_setzen(n: Node3D, leer: bool) -> void:
	if n.has_meta("leer"):
		(n.get_meta("normal") as Node3D).visible = not leer
		(n.get_meta("leer") as Node3D).visible = leer
	else:
		n.visible = not leer

func _stz(m: Dictionary) -> void:
	var n: Node3D = stellen.get(String(m.get("id", "")))
	if n != null and m.has("leer"):
		_leer_setzen(n, bool(m["leer"]))
		if bool(m["leer"]) and figuren.has("ich") and (figuren["ich"] as Dictionary).has("arbeit"):
			var wi: Node3D = figuren["ich"]["fg"]["wurzel"]
			if Vector2(n.position.x - wi.position.x, n.position.z - wi.position.z).length() < 4.5:
				_arbeit_ende(figuren["ich"])   # Stelle aufgebraucht: Arbeit endet
	if n != null and m.has("aktiv") and n.has_meta("glow"):
		var gm: StandardMaterial3D = n.get_meta("glow")
		gm.emission_energy_multiplier = 3.5 if bool(m["aktiv"]) else 0.4

func _stweg(id: String) -> void:
	if stellen.has(id):
		(stellen[id] as Node3D).queue_free()
		stellen.erase(id)

func _bd(m: Dictionary) -> void:
	var id := str(m.get("id", ""))
	var x := float(m.get("x", 0.0)) - 6400.0
	var z := float(m.get("y", 0.0)) - 6400.0
	# Gegenstands-Bild: Dateiname der Seite („…/ding_aalsuppe.webp“) -> Schlüssel „aalsuppe“ (res://hud/bilder/ding/ding_<g>.webp); kein Treffer: Kugel-Ersatz
	var g := String(m.get("bild", "")).get_file().get_basename()
	if g == "":
		g = String(m.get("modell", "")).get_file().get_basename()
	if g.begins_with("ding_"):
		g = g.substr(5)
	Spielzustand.boden[id] = {"g": g, "n": 1, "pos": Vector2(x, z)}

func _bdweg(id: String) -> void:
	Spielzustand.boden.erase(id)

func _fx(m: Dictionary) -> void:
	var art := String(m.get("art", ""))
	if art == "spaene":
		_spaene(m)
		return
	if art == "pfeil":
		_pfeil_setzen(m.get("o", m) if m.get("o", m) is Dictionary else m)
		return
	if art != "lichtsaeule" and art != "treffer":
		return
	var x := float(m.get("x", 0.0)) - 6400.0
	var z := float(m.get("y", 0.0)) - 6400.0
	var mi := MeshInstance3D.new()
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	var dauer := 0.9
	if art == "lichtsaeule":
		var c := CylinderMesh.new()
		c.top_radius = 0.45
		c.bottom_radius = 0.6
		c.height = 9.0
		mi.mesh = c
		mat.albedo_color = Color(0.7, 0.85, 1.0, 0.55)
		mi.position = Vector3(x, haupt.gelaende_obj.steh_hoehe(x, z) + 4.5, z)
		dauer = 1.6
	else:
		var sp := SphereMesh.new()
		sp.radius = 0.3
		sp.height = 0.6
		mi.mesh = sp
		mat.albedo_color = Color(1.0, 0.75, 0.3, 0.8)
		mi.position = Vector3(x, haupt.gelaende_obj.steh_hoehe(x, z) + 1.2, z)
		dauer = 0.35
	mi.material_override = mat
	haupt.add_child(mi)
	var tw := mi.create_tween().set_parallel(true)
	tw.tween_property(mat, "albedo_color:a", 0.0, dauer)
	tw.tween_property(mi, "scale", Vector3(0.4, 1.0, 0.4) if art == "lichtsaeule" else Vector3(2.2, 2.2, 2.2), dauer)
	tw.chain().tween_callback(mi.queue_free)

## Späne / Steinsplitter beim Schlag: ein paar kleine Würfel fliegen auseinander und verschwinden
func _spaene(m: Dictionary) -> void:
	var o: Dictionary = m.get("o", {}) if m.get("o", {}) is Dictionary else {}
	var x := float(m.get("x", 0.0)) - 6400.0
	var z := float(m.get("y", 0.0)) - 6400.0
	var hoch := float(o.get("hoch", 1.0))
	var farbe := Color(String(o.get("farbe", "#b08850"))) if String(o.get("farbe", "")).begins_with("#") else Color("b08850")
	var mat := StandardMaterial3D.new()
	mat.albedo_color = farbe
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for i in 7:
		var mi := MeshInstance3D.new()
		var bx := BoxMesh.new()
		bx.size = Vector3(0.07, 0.07, 0.07) * randf_range(0.7, 1.5)
		mi.mesh = bx
		mi.material_override = mat
		var y0: float = haupt.gelaende_obj.steh_hoehe(x, z) + hoch
		mi.position = Vector3(x, y0, z)
		haupt.add_child(mi)
		var ziel := mi.position + Vector3(randf_range(-0.6, 0.6), randf_range(0.2, 0.7) - 0.9, randf_range(-0.6, 0.6))
		var tw := mi.create_tween()
		tw.tween_property(mi, "position", ziel, 0.5).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.tween_callback(mi.queue_free)

func _marke(m: Dictionary) -> void:
	if marke_knoten != null:
		marke_knoten.queue_free()
		marke_knoten = null
	if m.get("x", null) == null:
		return
	var x := float(m["x"]) - 6400.0
	var z := float(m.get("y", 0.0)) - 6400.0
	var r := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = 0.28
	t.outer_radius = 0.38
	r.mesh = t
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("f4d36a")
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	r.material_override = mat
	r.position = Vector3(x, haupt.gelaende_obj.steh_hoehe(x, z) + 0.05, z)
	haupt.add_child(r)
	marke_knoten = r

func _gesch(m: Dictionary) -> void:
	var von: Node3D = _wurzel(String(m.get("von", "")))
	var nach: Node3D = _wurzel(String(m.get("nach", "")))
	if von == null or nach == null:
		return
	var id := "d_%d" % Time.get_ticks_msec()
	Spielzustand.geschosse[id] = {"art": String(m.get("art", "pfeil")), "von": Vector2(von.position.x, von.position.z),
		"nach": Vector2(nach.position.x, nach.position.z), "ms": int(m.get("ms", 400)), "t0": Time.get_ticks_msec()}

func _wurzel(id: String) -> Node3D:
	var f: Dictionary = figuren.get(id, {})
	return f["fg"]["wurzel"] if not f.is_empty() else null

# ───────────────────────── Takt: nachziehen und Kamera melden ─────────────────────────
func _process(dt: float) -> void:
	if haupt == null:
		return
	for id in figuren:
		var f: Dictionary = figuren[id]
		var fg: Dictionary = f["fg"]
		var w: Node3D = fg["wurzel"]
		var p := Vector2(w.position.x, w.position.z)
		var d: Vector2 = (f["ziel"] as Vector2) - p
		var bewegt := d.length() > 0.01
		var jetzt := Time.get_ticks_msec()
		if bewegt:
			var fs_dt: float = float(f.get("fs_dt", 0.5))
			var schritt: float
			if fs_dt < 0.08 and d.length() < 1.2:
				schritt = d.length()   # Seite schickt dicht und glatt: unverändert übernehmen (keine doppelte Glättung)
			else:
				# Serverschritte: gleichmäßige Geschwindigkeit, die das Ziel genau zum nächsten Eintreffen erreicht (kein Abbremsen vor dem Ziel)
				schritt = minf(d.length(), maxf(d.length() / maxf(fs_dt, 0.05), 1.0) * dt)
			p += d.normalized() * schritt
			f["lauf_bis"] = jetzt + 260   # Lauf-Animation läuft kurz nach, die Seite schickt Stellen in kleinen Schritten
			# Laufrichtung: gleitender Mittelwert der Schritte (an Wänden springt die Richtung der Seite in kleinen Schritten hin und her),
			# nur bei merklicher Bewegung; Drehtempo bildratenunabhängig
			var a_r := 1.0 - exp(-10.0 * dt)
			f["richt"] = (f.get("richt", Vector2.ZERO) as Vector2).lerp(d.normalized() * schritt, a_r)
			if (f["richt"] as Vector2).length() > 0.004:
				f["blick"] = atan2((f["richt"] as Vector2).x, (f["richt"] as Vector2).y)   # nach dem Ankommen bleibt die Figur so stehen
			w.rotation.y = lerp_angle(w.rotation.y, float(f["blick"]), 1.0 - exp(-12.0 * dt))
		else:
			f["richt"] = Vector2.ZERO
			w.rotation.y = lerp_angle(w.rotation.y, float(f["blick"]), 1.0 - exp(-8.0 * dt))
		w.position = Vector3(p.x, haupt.gelaende_obj.steh_hoehe(p.x, p.y), p.y)
		if f.has("beil_wartend") and not bewegt:
			var wm: Dictionary = f["beil_wartend"]
			f.erase("beil_wartend")
			if Time.get_ticks_msec() <= int(wm["bis"]):
				_fa(wm["m"])   # angekommen: der zurückgestellte Hieb läuft jetzt
		if f.has("arbeit"):
			_arbeit_takt(f, bewegt, jetzt < int(f.get("lauf_bis", 0)))
		if f.has("werkzeug") and jetzt > int(f["werkzeug"]["bis"]):
			_werkzeug_weg(f)   # keine Wiederholung mehr: Werkzeug wieder weg
		var z := String(f["zustand"])
		if z == "tot" and (fg["ap"] as AnimationPlayer).has_animation("tod"):
			haupt._anim(fg, "tod")
		else:
			var lauf := bewegt or jetzt < int(f.get("lauf_bis", 0)) or z == "laufen" or z == "rennen"
			var grund := _grundanim(f, lauf, z == "rennen", z)
			# Solange die Seite die Figur bewegt, läuft die Geh-/Lauf-Animation durchgehend (keine Einmal-Bewegung darüber, sonst Gleiten)
			haupt._anim(fg, grund if (bewegt or jetzt < int(f.get("lauf_bis", 0))) else haupt.figuren_verwalter._ueber(fg, grund))
	if not _lauflog.is_empty() or figuren.has("ich") and _lauflog_an:
		_lauflog.append([Time.get_ticks_msec(), (figuren["ich"]["fg"]["wurzel"] as Node3D).position.x])
	_bild_zaehler += 1
	_diag_t += dt
	if _diag_t >= 3.0 and figuren.has("ich"):
		var fi: Dictionary = figuren["ich"]
		an_seite.emit("console.warn(%s)" % JSON.stringify("Godot fs ich: %.1f/s, Schritt Ø %.3f, Intervall Ø %.0f ms, FPS %d" % [float(int(fi.get("fs_n", 0))) / _diag_t, float(fi.get("fs_schritt", 0.0)), float(fi.get("fs_dt", 0.0)) * 1000.0, Engine.get_frames_per_second()]))
		fi["fs_n"] = 0
		_diag_t = 0.0
	if figuren.has("ich"):
		var wi: Node3D = figuren["ich"]["fg"]["wurzel"]
		mitte_pos = Vector2(wi.position.x, wi.position.z)
	_streamen()
	if _bild_zaehler % KAMERA_JEDE == 0 and haupt.kamera != null:
		an_seite.emit("__darsteller.bild(%s)" % JSON.stringify(_kamera_paket()))

## Kamera je Bild: gieren, neigen, abstand + 16 Zahlen der Sicht-Projektion (aufEbene() rechnet in JS)
func _kamera_paket() -> Dictionary:
	var k: Camera3D = haupt.kamera
	var vp := haupt.get_viewport().get_visible_rect().size
	var proj := Projection.create_perspective(k.fov, vp.x / vp.y, k.near, k.far) * Projection(k.global_transform.affine_inverse())
	var a: Array = []
	for c in 4:
		for r in 4:
			a.append(snappedf(proj[c][r], 0.00001))
	var hoehen := {}
	for fid in figuren:
		var fw: Node3D = figuren[fid]["fg"]["wurzel"]
		if Vector2(fw.position.x, fw.position.z).distance_to(mitte_pos) < 60.0 and hoehen.size() < 120:
			hoehen[fid] = snappedf(fw.position.y, 0.05)   # Godots Boden unter der Figur (Hof, Stege), nicht die Gelände-Höhe der Chunkdaten
	return {"fig": hoehen, "w": seite_gross.x, "h": seite_gross.y, "g": snappedf(haupt.get("yaw") if haupt.get("yaw") != null else 0.0, 0.001), "n": snappedf(haupt.get("pitch") if haupt.get("pitch") != null else 0.0, 0.001),
		"a": snappedf(haupt.get("dist") if haupt.get("dist") != null else 0.0, 0.001), "kam": a}

# ───────────────────────── Treffer-Paket (Tippen / langes Drücken) ─────────────────────────
## px,py in Godot-Bildschirmpixeln (die Brücke rechnet CSS → Godot). Antwort: Bodenpunkt in Weltfeldern + getroffene Figuren.
## Trefferfläche wie im Web: Säule am Fußpunkt (fuss), Höhe h Felder, Radius r Felder; Breite mindestens 20 CSS-Pixel, den Radius und faktor·Höhe; Ränder oben/unten in CSS-Pixel. Ergebnis in Godot-Bildpunkten, null = hinter der Kamera
func _saeule(k: Camera3D, fuss: Vector3, h: float, r: float, faktor: float, oben_css: float, unten_css: float) -> Variant:
	if k.is_position_behind(fuss) or k.is_position_behind(fuss + Vector3(0, h, 0)):
		return null
	var sc := (haupt.get_viewport().get_visible_rect().size.x / seite_gross.x) if seite_gross.x > 1.0 else 1.85   # Godot-Bildpunkte je CSS-Pixel
	var fu := k.unproject_position(fuss)
	var ko := k.unproject_position(fuss + Vector3(0, h, 0))
	var breit := maxf(20.0 * sc, absf(fu.y - ko.y) * faktor)
	if r > 0.0:
		breit = maxf(breit, absf(k.unproject_position(fuss + Vector3(r, 0, 0)).x - fu.x))
	var y0 := minf(fu.y, ko.y) - oben_css * sc
	var y1 := maxf(fu.y, ko.y) + unten_css * sc
	return Rect2(Vector2(fu.x - breit, y0), Vector2(2.0 * breit, y1 - y0))

var _letzte_rb := {}   # Diagnose: Rechteckgröße (Godot-Bildpunkte) der zuletzt getroffenen Figuren/Stellen

func treffer(pos: Vector2) -> Dictionary:
	var k: Camera3D = haupt.kamera
	var boden = null
	var o := k.project_ray_origin(pos)
	var n := k.project_ray_normal(pos)
	if absf(n.y) > 0.0001:
		var t := -o.y / n.y
		if t >= 0.0:
			var p := o + n * t
			for i in 3:
				p = o + n * ((haupt._h(p.x, p.z) - o.y) / n.y)
			boden = {"x": snappedf(p.x + 6400.0, 0.01), "z": snappedf(p.z + 6400.0, 0.01)}
	# Figuren: ganze Figur (Kopf bis Fuß) als Bildschirm-Rechteck; getroffen, wenn der Punkt darin (plus Rand) liegt. Reihenfolge: vorderste zuerst.
	var treffer_liste: Array = []
	for id in figuren:
		var w: Node3D = figuren[id]["fg"]["wurzel"]
		if not w.visible:
			continue
		var hoehe: float = clampf(float(haupt.FIG.get(String(figuren[id]["art_key"]), {}).get("h", 1.8)), 0.6, 4.0)
		var fuss := w.global_position
		# Trefferfläche wie im Web (kampf3d.amSchirm / spielwelt.stelleAmSchirm): Säule am Fußpunkt, NPCs 2,2 hoch/r 0,45 (Breite min. 0,35·Höhe), übrige Figuren Breite min. 0,4·Höhe
		var rahmen = _saeule(k, fuss, 2.2 if String(figuren[id].get("art", "")) == "npc" else hoehe, 0.45 if String(figuren[id].get("art", "")) == "npc" else 0.0, 0.35 if String(figuren[id].get("art", "")) == "npc" else 0.4, 8.0 if String(figuren[id].get("art", "")) == "npc" else 10.0, 12.0 if String(figuren[id].get("art", "")) == "npc" else 10.0)
		if rahmen != null and (rahmen as Rect2).has_point(pos):
			var rr: Rect2 = rahmen
			treffer_liste.append({"id": id, "art": figuren[id].get("art", ""), "tiefe": k.global_position.distance_to(fuss), "d": Vector2(rr.position.x + rr.size.x * 0.5, rr.position.y + rr.size.y * 0.5).distance_to(pos), "rb": rr.size})
	# Stellen (Bäume, Erze, Werkstätten …): Bildschirm-Rechteck der Modellbox (8 Ecken projiziert), Art „stelle“, id = st-id
	for sid in stellen:
		var sn: Node3D = stellen[sid]
		if not sn.visible:
			continue
		var kasten := _kasten_von(sn)
		if kasten.size.length() < 0.01:
			continue
		# Säule am Fußpunkt wie im Web: Höhe des Modells (höchstens 6), Radius 0,8 Felder, Breite min. 0,35·Höhe, unten +12, oben −8 (CSS-Pixel)
		var sr = _saeule(k, sn.global_position, clampf(kasten.size.y, 0.3, 6.0), 0.8, 0.35, 8.0, 12.0)
		if sr != null and (sr as Rect2).has_point(pos):
			var r2: Rect2 = sr
			treffer_liste.append({"id": sid, "art": "stelle", "tiefe": k.global_position.distance_to(sn.global_position), "d": Vector2(r2.position.x + r2.size.x * 0.5, r2.position.y + r2.size.y * 0.5).distance_to(pos), "rb": r2.size})
	treffer_liste.sort_custom(func(a, b): return a["tiefe"] < b["tiefe"] if absf(a["tiefe"] - b["tiefe"]) > 0.6 else a["d"] < b["d"])
	var ausgabe: Array = []
	for f in treffer_liste:
		ausgabe.append({"art": f["art"], "id": f["id"]})
		_letzte_rb[String(f["id"])] = f["rb"]
	var cp: Vector2 = css.call(pos) if css.is_valid() else pos
	return {"px": cp.x, "py": cp.y, "boden": boden, "fig": ausgabe}

func tipp(pos: Vector2, lang := false) -> void:
	var paket := treffer(pos)
	an_seite.emit("__darsteller.%s(%s)" % ["lang" if lang else "tipp", JSON.stringify(paket)])
	var ids: Array = []
	for f in paket["fig"]:
		var fid := String(f["id"])
		if figuren.has(fid):
			var wp: Vector3 = (figuren[fid]["fg"]["wurzel"] as Node3D).position
			ids.append("%s@%.1f,%.1f[%s]" % [fid, wp.x + 6400.0, wp.z + 6400.0, str(_letzte_rb.get(fid, "")).replace(" ", "")])   # Ort der Figur in GODOT (Weltfelder), zum Vergleich mit der Seitenstelle im Treffer-Log
		else:
			ids.append("%s[%s]" % [fid, str(_letzte_rb.get(fid, "")).replace(" ", "")])   # Stelle: Rechteckgröße in Godot-Bildpunkten
	an_seite.emit("console.info(%s)" % JSON.stringify("Godot %s: Figuren %s, Boden %s | pos %s css %s vp %s fenster %s seite %s" % ["lang" if lang else "tipp", str(ids), str(paket["boden"]), str(pos), str(Vector2(paket["px"], paket["py"])), str(haupt.get_viewport().get_visible_rect().size), str(get_window().size), str(seite_gross)]))   # Diagnose: was kam an?

## Selbsttest ohne WebView: schickt dieselben Nachrichten wie die Seite und gibt die Antworten aus (Argument `darsteller dtest`).
func selbsttest() -> void:
	var x0 := 6400.0 + 50.0
	var y0 := 6400.0 + 36.0
	nimm([
		{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": []}, "h": 1.8},
		{"t": "fs", "id": "ich", "x": x0, "y": y0},
		{"t": "fig", "id": "g1", "a": {"art": "gegner", "typ": "wolf"}, "h": 1.0},
		{"t": "fs", "id": "g1", "x": x0 + 3.0, "y": y0},
		{"t": "fb", "id": "g1", "wx": x0, "wz": y0},
		{"t": "fig", "id": "n1", "a": {"art": "npc", "datei": "npc_agnes"}, "h": 1.8},
		{"t": "fs", "id": "n1", "x": x0 - 3.0, "y": y0 + 1.0},
		{"t": "marke", "x": x0 + 2.0, "y": y0 + 4.0},
		{"t": "fx", "art": "lichtsaeule", "x": x0 - 2.0, "y": y0 + 3.0},
		{"t": "fx", "art": "treffer", "x": x0 + 3.0, "y": y0},
		{"t": "fa", "id": "g1", "was": "angriff"},
		{"t": "fa", "id": "ich", "was": "beil", "url": "x", "clip": ""},
		{"t": "fa", "id": "ich", "was": "werken", "wahl": ["werk_naehen"], "url": "", "links": ""},
		{"t": "fa", "id": "ich", "was": "angeln", "url": "x", "phase": "warten"},
		{"t": "fa", "id": "ich", "was": "beilweg"},
		{"t": "fig", "id": "tier:1", "a": {"art": "tier", "datei": "ziege3d"}, "h": 1.0},
		{"t": "fs", "id": "tier:1", "x": x0 - 4.0, "y": y0 - 2.0},
		{"t": "fig", "id": "pet:1", "a": {"art": "pet", "id": "unbekanntes_tier"}, "h": 1.0},
		{"t": "fs", "id": "pet:1", "x": x0 - 5.0, "y": y0 + 2.0},
		{"t": "st", "id": "w0", "m": "werkstatt:esse", "x": x0 - 6.0 + 0 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w1", "m": "werkstatt:amboss", "x": x0 - 6.0 + 1 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w2", "m": "werkstatt:werkbank", "x": x0 - 6.0 + 2 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w3", "m": "werkstatt:schneidertisch", "x": x0 - 6.0 + 3 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w4", "m": "werkstatt:herd", "x": x0 - 6.0 + 4 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w5", "m": "werkstatt:kessel", "x": x0 - 6.0 + 5 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w6", "m": "werkstatt:feuer", "x": x0 - 6.0 + 6 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w7", "m": "werkstatt:bindestein", "x": x0 - 6.0 + 7 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w8", "m": "werkstatt:brunnen", "x": x0 - 6.0 + 8 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "w9", "m": "werkstatt:raeucherhuette", "x": x0 - 6.0 + 9 * 2.4, "y": y0 + 6.0},
		{"t": "st", "id": "sperre:q1:0", "m": "quest:stamm", "x": x0 + 6.0, "y": y0 - 5.0, "o": {"form": "stamm", "mass": 3.0, "dreh": 0.4}},
		{"t": "st", "id": "quest:zaun1", "m": "quest:zaun", "x": x0 + 8.0, "y": y0 - 5.0, "o": {"form": "zaun", "dreh": 0.0}},
		{"t": "st", "id": "quest:ring1", "m": "quest:ring", "x": x0 + 10.0, "y": y0 - 5.0, "o": {"form": "ring"}},
		{"t": "stz", "id": "quest:zaun1", "leer": true},
		{"t": "st", "id": "deko:x", "m": "deko:x", "x": x0, "y": y0, "o": {"url": "a.glb", "nativ": true}},
		{"t": "fx", "art": "pfeil", "x": x0, "y": y0, "o": {"an": true, "winkel": 1.0, "abstand": 1.2}},
		{"t": "st", "id": "eiche_t1", "m": "holz:eiche", "x": x0 + 4.0, "y": y0 - 3.0},
		{"t": "fx", "art": "spaene", "x": x0 + 4.0, "y": y0 - 3.0, "o": {"hoch": 1.0, "farbe": "#b08850"}},
		{"t": "fa", "id": "ich", "was": "ausruesten", "teile": []},
	])
	an_seite.connect(func(js: String): if js.begins_with("__darsteller.bild") and _bild_zaehler % 60 == 0: print("DARSTELLER ", js.substr(0, 150)))
	await get_tree().create_timer(1.0).timeout
	print("DARSTELLER lokale Godot-Gegner: ", haupt.gegner.size(), " (muss 0 sein) · Figuren der Seite: ", figuren.size())
	print("DARSTELLER Figuren ", figuren.size(), " ", figuren.keys(), " Treffer ", JSON.stringify(treffer(get_viewport().get_visible_rect().size / 2.0)))
	if stellen.has("eiche_t1"):
		var kb := _kasten_von(stellen["eiche_t1"])
		var sm: Vector2 = haupt.kamera.unproject_position(kb.get_center())
		print("DARSTELLER Stelle-Treffer ", JSON.stringify(treffer(sm)["fig"]))

## Belastungstest (Argument `dstress`): die Seite schickt beim Start alles auf einmal – es darf nur der Umkreis gebaut werden
func belastungstest() -> void:
	var liste: Array = []
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	liste.append({"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": []}, "h": 1.8})
	liste.append({"t": "fs", "id": "ich", "x": 6450.0, "y": 6436.0})
	for i in 230:
		liste.append({"t": "fig", "id": "gegner:%d" % i, "a": {"art": "gegner", "typ": "wolf"}, "h": 1.0})
		liste.append({"t": "fs", "id": "gegner:%d" % i, "x": 6400.0 + rng.randf_range(0, 250), "y": 6400.0 + rng.randf_range(0, 150)})
	for i in 994:
		liste.append({"t": "st", "id": "eiche_%d" % i, "m": "holz:eiche", "x": 6400.0 + rng.randf_range(0, 250), "y": 6400.0 + rng.randf_range(0, 150)})
	var t0 := Time.get_ticks_msec()
	nimm(liste)
	print("DSTRESS Nachrichten ", liste.size(), " in ", Time.get_ticks_msec() - t0, " ms angenommen; wartend Fig ", fig_wartend.size(), " St ", st_wartend.size())
	await get_tree().create_timer(3.0).timeout
	print("DSTRESS nach 3 s: gebaut Fig ", figuren.size(), " St ", stellen.size(), " | wartend Fig ", fig_wartend.size(), " St ", st_wartend.size() - stellen.size())

## Test: Held in voller Ausrüstung (Argument `dheld`) – alle Plätze in höchster Seltenheit, Kamera dreht langsam um die Figur
func heldentest() -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	var teile := ["kopf.helm.embersteel.mythisch", "ruestung.brust.embersteel.mythisch", "ruestung.beine.embersteel.mythisch", "schild.sternen.mythisch", "waffe.eidschwert.mythisch"]
	var aus := {"g": "mann", "haut": "mittel"}
	for a in OS.get_cmdline_user_args():
		if a == "training":
			teile = ["ruestung.brust.training", "ruestung.beine.trainingshose"]   # ohne Helm: Frisur, Haarfarbe und Brauen sichtbar
		if a.begins_with("ob="): aus["oberteil"] = a.substr(3)
		if a.begins_with("fr="): aus["frisur"] = a.substr(3)
		if a.begins_with("haar="): aus["haar"] = a.substr(5)
		if a == "frau": aus["g"] = "frau"
		if a == "nackt": teile = []
	nimm([
		{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": aus, "waffe": "schwert", "teile": teile}, "h": 1.8},
		{"t": "fs", "id": "ich", "x": 6400.0 + 48.0, "y": 6400.0 + 39.0},
		{"t": "fz", "id": "ich", "z": "ruhe"},
	])
	haupt.dist = 4.6
	haupt.pitch = 14.0
	haupt.kamera.fov = 32.0
	var tw := create_tween().set_loops()
	tw.tween_property(haupt, "yaw", haupt.yaw + TAU, 24.0).from(haupt.yaw)

## Blick-Prüfung (Argument `dblick`): Figuren im Kreis um den Helden bekommen fb (Blick) zum Helden; danach muss die Vorderseite (+Z der Figur) zu ihm zeigen.
## Ausgabe „BLICK <Art> <Skalarprodukt>“ (1,0 = schaut genau zum Helden, −1,0 = schaut weg). Prüfung für Gegner, NPCs und Held gleichermaßen.
func blicktest() -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	var arten := [
		{"art": "gegner", "typ": "mooshocker"}, {"art": "gegner", "typ": "kornsack"}, {"art": "gegner", "typ": "puppe_nah"},
		{"art": "gegner", "typ": "wolf"}, {"art": "gegner", "typ": "kuh"}, {"art": "gegner", "typ": "bandit_dolch"},
		{"art": "npc", "datei": "npc_agnes"}, {"art": "held", "ich": false, "aussehen": {"g": "frau"}, "waffe": "schwert", "teile": []},
	]
	var mx := 6400.0 + 48.0
	var mz := 6400.0 + 39.0
	nimm([
		{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": []}, "h": 1.8},
		{"t": "fs", "id": "ich", "x": mx, "y": mz},
	])
	for i in arten.size():
		var w := TAU * float(i) / float(arten.size())
		var id := "gegner:%d" % i
		nimm([
			{"t": "fig", "id": id, "a": arten[i], "h": 1.8},
			{"t": "fs", "id": id, "x": mx + cos(w) * 4.0, "y": mz + sin(w) * 4.0},
			{"t": "fb", "id": id, "wx": -cos(w), "wz": -sin(w)},   # Blickrichtung zum Helden (Vektor)
		])
	haupt.dist = 13.0
	haupt.pitch = 60.0
	await get_tree().create_timer(2.5).timeout
	var held: Node3D = figuren["ich"]["fg"]["wurzel"]
	for i in arten.size():
		var f: Dictionary = figuren.get("gegner:%d" % i, {})
		if f.is_empty():
			print("BLICK ", arten[i], " nicht gebaut")
			continue
		var w3: Node3D = f["fg"]["wurzel"]
		var richtung := (held.global_position - w3.global_position)
		richtung.y = 0.0
		richtung = richtung.normalized()
		print("BLICK ", arten[i].get("typ", arten[i].get("datei", arten[i].get("art"))), " ", snappedf(w3.global_transform.basis.z.dot(richtung), 0.01))

## Treffer-Prüfung über ALLE Gegnerarten (Argument `dtreff`): je Art eine Figur, auf ihre Bildschirmmitte „tippen“ -> sie muss im Treffer-Paket stehen.
func trefftest() -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	var gj = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	var typen: Array = (gj["typen"] as Dictionary).keys()
	typen.sort()
	var mx := 6400.0 + 48.0
	var mz := 6400.0 + 39.0
	nimm([{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": []}, "h": 1.8}, {"t": "fs", "id": "ich", "x": mx, "y": mz}])
	haupt.dist = 30.0
	haupt.pitch = 70.0
	var idx := 0
	for t in typen:
		var winkel := float(idx) * 2.399963     # Goldener Winkel: gleichmäßig verteilt, Abstand wächst
		var r := 2.5 + 1.15 * sqrt(float(idx))
		var id := "gegner:%d" % idx
		_fig_bauen({"t": "fig", "id": id, "a": {"art": "gegner", "typ": t}, "h": 1.8})
		_fs({"id": id, "x": mx + cos(winkel) * r, "y": mz + sin(winkel) * r})
		idx += 1
	await get_tree().create_timer(2.0).timeout
	var ok := 0
	var fehl: Array = []
	var k: Camera3D = haupt.kamera
	for i in typen.size():
		var id := "gegner:%d" % i
		if not figuren.has(id):
			fehl.append("%s (nicht gebaut)" % typen[i])
			continue
		var w: Node3D = figuren[id]["fg"]["wurzel"]
		var hoehe: float = float(haupt.FIG.get(String(figuren[id]["art_key"]), {}).get("h", 1.8))
		var mitte := k.unproject_position(w.global_position + Vector3(0, hoehe * 0.5, 0))
		var paket := treffer(mitte)
		var ids: Array = []
		for f in paket["fig"]:
			ids.append(f["id"])
		if ids.has(id):
			ok += 1
		else:
			fehl.append("%s (Treffer %s, Höhe %.2f)" % [typen[i], str(ids), hoehe])
	print("TREFF %d von %d Gegnerarten im Treffer-Paket, Fehler: %s" % [ok, typen.size(), str(fehl)])

## Flammen-Vorschau (Argument `dflamme`): Lagerfeuer, Herd, Esse, Kessel am Brunnenplatz im Abendlicht
func flammentest() -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	var mx := 48.0
	var mz := 41.0
	for e in [["feuer", mx, mz], ["herd", mx + 3.2, mz + 0.4], ["esse", mx - 3.2, mz + 0.2], ["kessel", mx, mz + 3.2]]:
		haupt.flammen_obj.liste.append({"x": e[1], "z": e[2], "art": e[0]})
		var n := _werkstatt_bauen(String(e[0]), float(e[1]), float(e[2]))
		if n != null:
			stellen["t_" + String(e[0])] = n
	nimm([{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": []}, "h": 1.8}, {"t": "fs", "id": "ich", "x": 6400.0 + mx, "y": 6400.0 + mz - 3.0}])
	if haupt.vorspann_obj != null:
		haupt.vorspann_obj._abend(true)   # Abendlicht für die Vorschau
	haupt.dist = 8.5
	haupt.pitch = 30.0
	haupt.yaw = PI + 0.3

## Lauf-Prüfung (Argument `dlauf`): die Seite schickt alle 500 ms einen Serverschritt (1,5 Felder) bzw. dicht und glatt; Ausgabe: Geschwindigkeit je Bild (Min/Max/Streuung)
func lauftest(dicht: bool) -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	var x0 := 6400.0 + 40.0
	var z0 := 6400.0 + 36.0
	nimm([{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": []}, "h": 1.8}, {"t": "fs", "id": "ich", "x": x0, "y": z0}])
	await get_tree().create_timer(1.0).timeout
	_lauflog_an = true
	_lauflog.clear()
	var x := x0
	if dicht:
		for i in 120:   # 60 Hz, 0,05 Felder je Schritt = 3 Felder/s
			x += 0.05
			_fs({"id": "ich", "x": x, "y": z0})
			await get_tree().create_timer(1.0 / 60.0).timeout
	else:
		for i in 8:     # alle 0,5 s ein Serverschritt von 1,5 Feldern
			x += 1.5
			_fs({"id": "ich", "x": x, "y": z0})
			await get_tree().create_timer(0.5).timeout
	_lauflog_an = false
	var v: Array = []
	for i in range(1, _lauflog.size()):
		var dt: float = float(_lauflog[i][0] - _lauflog[i - 1][0]) / 1000.0
		if dt > 0.001:
			v.append((float(_lauflog[i][1]) - float(_lauflog[i - 1][1])) / dt)
	var kern: Array = v.slice(int(v.size() * 0.25), int(v.size() * 0.95))   # Anlauf und Auslauf weglassen
	var mn := 1e9
	var mx := -1e9
	var sum := 0.0
	for q in kern:
		mn = minf(mn, q)
		mx = maxf(mx, q)
		sum += q
	var mw := sum / maxf(float(kern.size()), 1.0)
	var var_sum := 0.0
	for q in kern:
		var_sum += (q - mw) * (q - mw)
	print("LAUF %s: %d Bilder, Geschwindigkeit Ø %.2f, min %.2f, max %.2f, Streuung %.2f (Felder/s)" % ["dicht" if dicht else "Serverschritte", kern.size(), mw, mn, mx, sqrt(var_sum / maxf(float(kern.size()), 1.0))])

## Werkzeug-Test (Argument `dwerk`): die Befehle der Seite für Hacken (beil, clip ""), Bergbau (clip hieb2h), Angeln und Werken einspielen; nach 3 s Bildschirmfoto möglich
func werktest() -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	nimm([{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": ["waffe.eidschwert.mythisch", "schild.sternen.mythisch"]}, "h": 1.8},
		{"t": "fs", "id": "ich", "x": 6400.0 + 48.0, "y": 6400.0 + 39.0}])
	haupt.dist = 4.0
	haupt.pitch = 20.0
	haupt.yaw = 0.8
	await get_tree().create_timer(1.0).timeout
	for i in 4:
		nimm([{"t": "fa", "id": "ich", "was": "beil", "url": "img/objekte3d/skilling/utensilien/holzbeil.glb", "clip": ""}])
		await get_tree().create_timer(0.9).timeout
	var f: Dictionary = figuren["ich"]
	print("WERK Beil: Clip ", f["fg"].get("ueber", ""), ", Werkzeug in der Hand: ", f.has("werkzeug"), ", Waffen verborgen: ", (f["werkzeug"]["weg"] as Array).size() if f.has("werkzeug") else 0)
	nimm([{"t": "fa", "id": "ich", "was": "beilweg"}])
	print("WERK nach beilweg: Werkzeug ", f.has("werkzeug"), " (muss false sein)")
	nimm([{"t": "fa", "id": "ich", "was": "beil", "url": "img/objekte3d/skilling/utensilien/spitzhacke.glb", "clip": "hieb2h"}])
	print("WERK Spitzhacke: Clip ", f["fg"].get("ueber", ""), ", Werkzeug ", f.has("werkzeug"))
	nimm([{"t": "fa", "id": "ich", "was": "angeln", "url": "img/objekte3d/skilling/utensilien/angelrute.glb", "phase": "auswerfen"}])
	print("WERK Angeln: Clip ", f["fg"].get("ueber", ""), ", Werkzeug ", f.has("werkzeug"))
	nimm([{"t": "fa", "id": "ich", "was": "werken", "wahl": ["werk_hammer"], "url": "img/objekte3d/skilling/utensilien/hammer.glb", "links": ""}])
	print("WERK Werken: Clip ", f["fg"].get("ueber", ""), ", Werkzeug ", f.has("werkzeug"))
	nimm([{"t": "fa", "id": "ich", "was": "beil", "url": "img/objekte3d/skilling/utensilien/holzbeil.glb", "clip": ""}])

## Test der Fehlerliste (Argument `dfix`): Gleiten (Schleifen aller Geh-/Lauf-Clips je Waffenklasse und Vorrang beim Gehen), Hieb nur am Standplatz, Stumpfgröße
func fixtest() -> void:
	while haupt.kamera == null or not haupt.bereit:
		await get_tree().process_frame
	var x0 := 6400.0 + 48.0
	var y0 := 6400.0 + 39.0
	nimm([{"t": "fig", "id": "ich", "a": {"art": "held", "ich": true, "aussehen": {"g": "mann"}, "waffe": "schwert", "teile": ["waffe.eidschwert.mythisch"]}, "h": 1.8},
		{"t": "fs", "id": "ich", "x": x0, "y": y0}])
	await get_tree().create_timer(0.5).timeout
	var f: Dictionary = figuren["ich"]
	var fg: Dictionary = f["fg"]
	var ap: AnimationPlayer = fg["ap"]
	# 1) jede Geh-/Lauf-/Ruhe-Variante, die ein Held je spielen kann, muss in einer Schleife laufen
	var offen: Array = []
	for kl in ["", "_2h", "_bogen", "_buch"]:
		for b in ["gehen", "laufen", "ruhe"]:
			if _ap_hat(fg, b + kl):
				haupt._anim(fg, "")
				fg["anim"] = ""
				haupt._anim(fg, b + kl)
				if ap.get_animation(b + kl).loop_mode == Animation.LOOP_NONE:
					offen.append(b + kl)
	print("FIX Gleiten: Clips ohne Schleife nach _anim: ", offen if not offen.is_empty() else "keine (ok)")
	# 2) Während der Bewegung gewinnt die Geh-Animation, auch wenn eine Einmal-Bewegung überlagert ist
	f["ueber"] = "angriff"
	fg["ueber"] = "angriff"
	fg["ueber_bis"] = Time.get_ticks_msec() + 5000
	nimm([{"t": "fs", "id": "ich", "x": x0 + 14.0, "y": y0}])
	await get_tree().create_timer(0.4).timeout
	print("FIX Gleiten: während Gehen läuft Clip „", fg["anim"], "“ (muss gehen/laufen sein, nicht angriff)")
	# 3) Hieb nur am Standplatz: unterwegs wird beil ignoriert
	fg["ueber_bis"] = 0
	fg.erase("ueber")
	nimm([{"t": "fa", "id": "ich", "was": "beil", "clip": "hieb1h", "url": "img/objekte3d/skilling/utensilien/holzbeil.glb"}])
	print("FIX Hieb: beil unterwegs → Werkzeug in der Hand: ", f.has("werkzeug"), " (muss false sein)")
	f["ziel"] = Vector2((fg["wurzel"] as Node3D).position.x, (fg["wurzel"] as Node3D).position.z)
	nimm([{"t": "fa", "id": "ich", "was": "beil", "clip": "hieb1h", "url": "img/objekte3d/skilling/utensilien/holzbeil.glb"}])
	print("FIX Hieb: beil am Standplatz → Werkzeug in der Hand: ", f.has("werkzeug"), " (muss true sein)")
	# 3b) Arbeit in Schleife: Zustand an → am Standplatz läuft Hieb + Werkzeug dauerhaft; Gehen beendet; Stelle leer beendet
	_arbeit_ende(f)
	f["ziel"] = Vector2((fg["wurzel"] as Node3D).position.x, (fg["wurzel"] as Node3D).position.z)
	await get_tree().create_timer(0.5).timeout
	nimm([{"t": "st", "id": "baumA", "m": "holz:eiche", "x": x0 + 3.0, "y": y0 + 4.0}, {"t": "fa", "id": "ich", "was": "arbeit", "an": true, "clip": "hieb1h", "url": "img/objekte3d/skilling/utensilien/holzbeil.glb"}])
	await get_tree().create_timer(3.5).timeout   # länger als die 2,6 s eines Einzelhiebs
	print("FIX Arbeit: nach 3,5 s am Standplatz → Clip ", fg["anim"], ", Werkzeug ", f.has("werkzeug"), " (muss hieb1h, true sein)")
	var wz0: Vector3 = Vector3((fg["wurzel"] as Node3D).position)
	nimm([{"t": "fs", "id": "ich", "x": wz0.x + 6400.0 + 8.0, "y": wz0.z + 6400.0}])
	await get_tree().create_timer(0.5).timeout
	print("FIX Arbeit: nach Losgehen → Arbeit ", f.has("arbeit"), ", Werkzeug ", f.has("werkzeug"), " (muss false, false sein)")
	f["ziel"] = Vector2((fg["wurzel"] as Node3D).position.x, (fg["wurzel"] as Node3D).position.z)
	await get_tree().create_timer(0.6).timeout
	nimm([{"t": "fa", "id": "ich", "was": "arbeit", "an": true, "clip": "hieb1h", "url": "img/objekte3d/skilling/utensilien/holzbeil.glb"}])
	await get_tree().create_timer(0.6).timeout
	nimm([{"t": "stz", "id": "baumA", "leer": true}])
	var wi2: Node3D = fg["wurzel"]
	var stell: Node3D = stellen.get("baumA")
	if stell != null:
		stell.position = Vector3(wi2.position.x + 2.0, stell.position.y, wi2.position.z)   # Stelle neben den Held rücken (Nähe-Prüfung)
	nimm([{"t": "stz", "id": "baumA", "leer": true}])
	print("FIX Arbeit: Stelle leer → Arbeit ", f.has("arbeit"), " (muss false sein)")
	# 3c) Trefferfläche (Säule wie im Web): Tipp am Stamm trifft die Eiche, Tipp 2 Felder daneben nicht
	nimm([{"t": "st", "id": "baumT", "m": "holz:eiche", "x": x0 - 4.0, "y": y0 - 6.0}])
	await get_tree().create_timer(0.3).timeout
	var bt: Node3D = stellen.get("baumT")
	if bt != null:
		var kam: Camera3D = haupt.kamera
		var fuss := bt.global_position
		var am_stamm: Vector2 = kam.unproject_position(fuss + Vector3(0, 1.0, 0))
		var daneben: Vector2 = kam.unproject_position(fuss + kam.global_transform.basis.x.slide(Vector3.UP).normalized() * 2.0 + Vector3(0, 1.0, 0))
		var t1: Array = treffer(am_stamm)["fig"]
		var t2: Array = treffer(daneben)["fig"]
		var h1 := false
		var h2 := false
		for e in t1:
			if str(e.get("id", "")) == "baumT": h1 = true
		for e in t2:
			if str(e.get("id", "")) == "baumT": h2 = true
		print("FIX Treffer: Tipp am Stamm trifft Eiche: ", h1, " (muss true sein); Tipp 2 Felder daneben trifft Eiche: ", h2, " (muss false sein)")
	# 4) Stumpf nicht größer als der Baum
	nimm([{"t": "st", "id": "baum1", "m": "holz:eiche", "x": x0 + 3.0, "y": y0 + 4.0}])
	await get_tree().create_timer(0.3).timeout
	var n: Node3D = stellen.get("baum1")
	if n != null and n.has_meta("leer"):
		var hn := _hoehe_von(n.get_meta("normal") as Node3D)
		var hl := _hoehe_von(n.get_meta("leer") as Node3D)
		print("FIX Stumpf: Baum ", snappedf(hn, 0.01), " m, Stumpf ", snappedf(hl, 0.01), " m (Stumpf muss deutlich niedriger sein)")
	else:
		print("FIX Stumpf: Stelle ohne Leer-Modell (", n != null, ")")

func _hoehe_von(w: Node3D) -> float:
	var hoch := 0.0
	var stapel: Array = [w]
	while not stapel.is_empty():
		var c: Node = stapel.pop_back()
		if c is MeshInstance3D:
			var bb: AABB = (c as MeshInstance3D).global_transform * (c as MeshInstance3D).get_aabb()
			hoch = maxf(hoch, bb.end.y - bb.position.y)
		stapel.append_array(c.get_children())
	return hoch
