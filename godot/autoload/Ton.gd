extends Node
## Ton und Musik (wie im Web: realtime/client/src/musik.ts und js/klang.js). Besitzer: Godot-Bugs/Ton; abgestimmt mit dem Lead.
## Drei Busse: „Musik“, „Effekte“, „Umgebung“ – getrennt einstellbar (Einstellungen: lautstaerke = Musik, effekte_an, umgebung_an).
## Die Tondateien liegen NICHT im Basis-Build, sondern im Nachlade-Paket „ton“ (ci/pakete.json, godot/ton/**); fehlt das Paket, bleibt alles still.
## Musik: „Sanctuary of the Ancient“ (ton/heiligtum.mp3) in Dauerschleife, Lautstärke 0,35, nur im Spiel, Pause wenn die App im Hintergrund ist.
## Effekte: dieselben fünf Klänge wie das Web (Würfel, Hieb, Zauber, Heilung, Schild) mit Grundlautstärke und Mindestabstand wie js/klang.js.
## Umgebung: Bus und Schalter sind da; das Web hat (noch) keine Umgebungsgeräusche, darum spielt dort nichts.

const MUSIK_DATEI := "res://ton/heiligtum.mp3"
const MUSIK_LAUT := 0.35           # musik.ts LAUT
const MUSIK_BUS := "Musik"
const EFFEKT_BUS := "Effekte"
const UMGEBUNG_BUS := "Umgebung"
const ORDNER := "res://ton/fx/"
## Name -> {d: Dateien (abwechselnd), l: Grundlautstärke, ab: Mindestabstand in ms} (js/klang.js KLANG)
const KLANG := {
	"wuerfel": {"d": ["wuerfel1", "wuerfel2", "wuerfel3", "wuerfel4"], "l": 0.75, "ab": 350},
	"hieb": {"d": ["hieb"], "l": 0.7, "ab": 90},
	"zauber": {"d": ["zauber"], "l": 0.6, "ab": 220},
	"heil": {"d": ["heil"], "l": 0.8, "ab": 400},
	"schild": {"d": ["schild"], "l": 0.7, "ab": 400},
	# CC0-Töne (ton/cc0, Quellen ton/cc0/QUELLEN.md); die Dateien sind schon leise abgemischt
	"schritt_gras": {"d": ["cc0/schritt_gras_1", "cc0/schritt_gras_2", "cc0/schritt_gras_3", "cc0/schritt_gras_4"], "l": 0.55, "ab": 120},
	"schritt_stein": {"d": ["cc0/schritt_stein_1", "cc0/schritt_stein_2", "cc0/schritt_stein_3", "cc0/schritt_stein_4"], "l": 0.55, "ab": 120},
	"schritt_holz": {"d": ["cc0/schritt_holz_1", "cc0/schritt_holz_2", "cc0/schritt_holz_3", "cc0/schritt_holz_4"], "l": 0.55, "ab": 120},
	"klick": {"d": ["cc0/klick_1", "cc0/klick_2"], "l": 0.5, "ab": 60},
	"fenster_auf": {"d": ["cc0/fenster_auf"], "l": 0.6, "ab": 150},
	"fenster_zu": {"d": ["cc0/fenster_zu"], "l": 0.6, "ab": 150},
	"beil_hieb": {"d": ["cc0/beil_hieb"], "l": 0.75, "ab": 300},
	"baum_faellt": {"d": ["cc0/baum_faellt"], "l": 0.8, "ab": 1500},
	"spitzhacke": {"d": ["cc0/spitzhacke"], "l": 0.75, "ab": 300},
	"erz": {"d": ["cc0/erz"], "l": 0.7, "ab": 500},
	"angel_aus": {"d": ["cc0/angel_aus"], "l": 0.7, "ab": 800},
	"fang": {"d": ["cc0/fang"], "l": 0.7, "ab": 800},
	"kraeuter": {"d": ["cc0/kraeuter"], "l": 0.7, "ab": 300},
	"stufenaufstieg": {"d": ["cc0/stufenaufstieg"], "l": 0.8, "ab": 1000},
	"quest_fertig": {"d": ["cc0/quest_fertig"], "l": 0.8, "ab": 1500},
	"beute": {"d": ["cc0/beute"], "l": 0.7, "ab": 200},
	"muenzen": {"d": ["cc0/muenzen"], "l": 0.7, "ab": 300},
	"teleport": {"d": ["cc0/teleport"], "l": 0.8, "ab": 1000},
	"boss_ansage": {"d": ["cc0/boss_ansage"], "l": 0.9, "ab": 1500},
	"spezial_warnung": {"d": ["cc0/spezial_warnung"], "l": 0.8, "ab": 800},
}
## Umgebung: vier nahtlose Schleifen auf dem Bus „Umgebung“, je nach Boden unter dem Helden ein- und ausgeblendet (sehr leise)
const UMGEBUNG := {"wald": "cc0/umgebung_wald", "wind": "cc0/umgebung_wind", "wasser": "cc0/umgebung_wasser", "dorf": "cc0/umgebung_dorf"}
const UMGEBUNG_LAUT := 0.6          # größter Anteil einer Schicht
## Bodenart (Zeichen der Geländekarte, realtime/welt/bibliothek/gelaende.json) -> Schrittklang
const STEIN := "kpFhgIi"            # Steinweg, Pflaster, Fels, Höhlenboden, Geröll, Eis
const HOLZ := "d"                   # Holzboden (dazu Stege)
const WALD := "f"                   # Waldboden
const WEG := "ekpd"                 # Erde, Steinweg, Pflaster, Holzboden (Dorf)
const WASSER_ZEICHEN := "~woM"
const STIMMEN := 8                  # gleichzeitige Effekte

var _musik: AudioStreamPlayer
var _stimmen: Array = []
var _strom := {}                    # Dateiname -> AudioStream (oder null: fehlt)
var _zuletzt := {}                  # Name -> Zeit (ms) des letzten Starts
var _letzte := {}                   # Name -> zuletzt gespielte Fassung
var _app_pause := false
var gespielt: Array = []            # Diagnose: letzte Effekte [{name, datei, t}]
var haupt                           # main.gd (Gelände, Stege); setzt sich selbst
var _schritt_t := 0.0
var _umg := {}                      # Schicht -> AudioStreamPlayer
var _umg_ziel := {}                 # Schicht -> Zielanteil 0..1
var _umg_t := 0.0
var _qp := -1
var _inv_n := -1
var _fenster_frame := -1
var _baum_zuletzt := ""


# Regeln bleiben bei fehlenden Paketen optional. Nur vorhandene Ereignisse können neu belegt werden.
const REGELDATEI := "res://netz/klangregeln.json"
var _stand := ""
var _regeln := {}

func _tondatei(d: Variant) -> bool:
	if not d is String or d.length() > 128 or not d.get_extension() in ["mp3", "ogg"]:
		return false
	for teil in d.get_basename().split("/"):
		if teil.is_empty() or not teil.replace("-", "_").is_valid_ascii_identifier():
			return false
	return true

func _zahl(v: Variant, oben: float) -> bool:
	return (v is float or v is int) and v >= 0 and v <= oben

func _pruefen(daten: Variant) -> Dictionary:
	var regeln := {}
	if not daten is Dictionary or not _zahl(daten.get("format"), 1) or daten.format != 1:
		return regeln
	for gruppe in ["musik", "umgebung", "effekte"]:
		var tabelle: Variant = daten.get(gruppe)
		if not tabelle is Dictionary:
			continue
		if gruppe == "musik":
			tabelle = {"musik": tabelle}
		for k in tabelle:
			var r: Variant = tabelle[k]
			if not r is Dictionary or not _zahl(r.get("laut"), 1):
				continue
			if gruppe == "effekte":
				if not KLANG.has(k) or not _zahl(r.get("ab_ms"), 60000) or r.ab_ms != floorf(r.ab_ms):
					continue
				var liste: Variant = r.get("dateien")
				if not liste is Array or liste.is_empty() or liste.size() > 16 or not liste.all(_tondatei):
					continue
			elif not _tondatei(r.get("datei")) or (gruppe == "umgebung" and not UMGEBUNG.has(k)):
				continue
			regeln[k] = r
	return regeln

func _regeln_laden() -> void:
	_stand = Inhalte.version
	var f := FileAccess.open(REGELDATEI, FileAccess.READ)
	var json := JSON.new()
	_regeln = {}
	if f != null and f.get_length() <= 65536 and json.parse(f.get_as_text()) == OK:
		_regeln = _pruefen(json.data)
	_strom.clear()
	_letzte.clear()
	_musik.stop()
	for u in _umg.values():
		u.stop()
	_lautstaerken()

func _schleife(name: String, ersatz: String) -> AudioStream:
	if _regeln.has(name):
		var s := _laden("res://ton/" + _regeln[name].datei, true)
		if s != null:
			return s
	return _laden(ersatz, true)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for b in [MUSIK_BUS, EFFEKT_BUS, UMGEBUNG_BUS]:
		_bus_sicherstellen(b)
	_musik = AudioStreamPlayer.new()
	_musik.bus = MUSIK_BUS
	add_child(_musik)
	for i in STIMMEN:
		var p := AudioStreamPlayer.new()
		p.bus = EFFEKT_BUS
		add_child(p)
		_stimmen.append(p)
	Einstellungen.geaendert.connect(func(_n): _lautstaerken())
	Spielzustand.kampf_ereignis.connect(_kampf)
	Spielzustand.sammel_ereignis.connect(_sammeln)
	Spielzustand.sammel_leer_geaendert.connect(_leer)
	Spielzustand.quests_geaendert.connect(_quests)
	Spielzustand.inventar_geaendert.connect(_inventar)
	get_tree().node_added.connect(_knoten)
	for k in UMGEBUNG:
		var u := AudioStreamPlayer.new()
		u.bus = UMGEBUNG_BUS
		u.volume_db = -80.0
		add_child(u)
		_umg[k] = u
		_umg_ziel[k] = 0.0
	var t := Timer.new()
	t.wait_time = 0.5
	t.autostart = true
	t.timeout.connect(_takt)
	add_child(t)
	_regeln_laden()

func _bus_sicherstellen(name: String) -> void:
	if AudioServer.get_bus_index(name) < 0:
		AudioServer.add_bus()
		var i := AudioServer.bus_count - 1
		AudioServer.set_bus_name(i, name)
		AudioServer.set_bus_send(i, "Master")

func _bus_laut(name: String, linear: float) -> void:
	var i := AudioServer.get_bus_index(name)
	if i >= 0:
		AudioServer.set_bus_volume_db(i, linear_to_db(maxf(linear, 0.0001)))
		AudioServer.set_bus_mute(i, linear <= 0.0005)

## Musik: bisheriger Schalter/Wert Einstellungen.lautstaerke (Standard 0,8 ≙ Web 0,35); Effekte und Umgebung: ein/aus
func _lautstaerken() -> void:
	_bus_laut(MUSIK_BUS, clampf(Einstellungen.lautstaerke, 0.0, 1.0) * (float(_regeln.get("musik", {}).get("laut", MUSIK_LAUT)) / 0.8))
	_bus_laut(EFFEKT_BUS, 1.0 if Einstellungen.effekte_an else 0.0)
	_bus_laut(UMGEBUNG_BUS, 1.0 if Einstellungen.umgebung_an else 0.0)

## Dateipfad: „cc0/…“ liegt unter ton/ (Ogg), die alten Kampfklänge unter ton/fx/ (MP3)
func _pfad(d: String) -> String:
	return "res://ton/" + d + ".ogg" if d.begins_with("cc0/") else ORDNER + d + ".mp3"

func _laden(datei: String, schleife := false) -> AudioStream:
	# Effekte und Schleifen dürfen dieselbe Datei unabhängig voneinander nutzen.
	var key := datei + "#loop" if schleife else datei
	if _strom.has(key):
		return _strom[key]
	var s: AudioStream = null
	if ResourceLoader.exists(datei):
		s = ResourceLoader.load(datei, "AudioStream", ResourceLoader.CACHE_MODE_IGNORE) as AudioStream
		if s is AudioStreamMP3 or s is AudioStreamOggVorbis:
			s.set("loop", schleife)
	_strom[key] = s
	return s

## Alle 0,5 s: Musik starten/anhalten (nur im Spiel, nicht im Hintergrund, nicht auf „aus“); Datei nachholen, sobald das Paket da ist
func _takt() -> void:
	if _stand != Inhalte.version:
		_regeln_laden()
	var soll := Spielzustand.verbindung == "im_spiel" and not _app_pause and Einstellungen.lautstaerke > 0.001
	if soll and not _musik.playing:
		var s := _schleife("musik", MUSIK_DATEI)
		if s == null:
			_strom.erase(MUSIK_DATEI + "#loop")   # Paket kann später kommen: beim nächsten Takt erneut versuchen
			return
		_musik.stream = s
		_musik.play()
	elif not soll and _musik.playing:
		_musik.stop()

func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_WM_WINDOW_FOCUS_OUT:
			_app_pause = true
			_takt()
		NOTIFICATION_APPLICATION_RESUMED, NOTIFICATION_APPLICATION_FOCUS_IN, NOTIFICATION_WM_WINDOW_FOCUS_IN:
			_app_pause = false
			_takt()

## Effekt spielen (laut: zusätzlich zur Grundlautstärke 0..1, verzug in Sekunden). Zurück: ob er gestartet wurde.
func effekt(name: String, laut := 1.0, verzug := 0.0) -> bool:
	if not KLANG.has(name) or not Einstellungen.effekte_an or _app_pause:
		return false
	var k: Dictionary = KLANG[name]
	var regel: Dictionary = _regeln.get(name, {})
	var basis := float(regel.get("laut", k.l))
	if basis <= 0.0:
		return false
	var dateien: Array = regel.get("dateien", k.d)
	var jetzt := Time.get_ticks_msec()
	if _zuletzt.has(name) and absf(float(jetzt - int(_zuletzt[name]))) < float(regel.get("ab_ms", k.ab)):
		return false
	var wahl: Array = dateien.filter(func(x): return x != _letzte.get(name, ""))   # nie zweimal dieselbe Fassung hintereinander
	if wahl.is_empty():
		wahl = dateien
	var d: String = wahl[randi() % wahl.size()]
	var s := _laden(_pfad(d) if regel.is_empty() else "res://ton/" + d)
	if s == null and not regel.is_empty():
		d = k.d.pick_random()
		s = _laden(_pfad(d))
	if s == null:
		return false   # Paket fehlt: still
	var p: AudioStreamPlayer = null
	for q in _stimmen:
		if not (q as AudioStreamPlayer).playing:
			p = q
			break
	if p == null:
		return false
	_zuletzt[name] = jetzt
	_letzte[name] = d
	p.stream = s
	p.volume_db = linear_to_db(maxf(basis * laut, 0.0001))
	p.pitch_scale = 0.94 + randf() * 0.12 if dateien.size() > 1 else 1.0   # Würfel klingen nie ganz gleich (und Schritte)
	if verzug > 0.0:
		get_tree().create_timer(verzug).timeout.connect(p.play)
	else:
		p.play()
	gespielt.append({"name": name, "datei": d, "t": jetzt})
	if gespielt.size() > 60:
		gespielt.pop_front()
	return true

## Kampfereignisse (Spielzustand.kampf_ereignis: schaden | kritisch | heilung | verfehlt) wie in js/kampf-fx.js: Treffer = Hieb (Kritischer lauter), Heilung = Heilklang
func _kampf(e: Dictionary) -> void:
	match String(e.get("art", "")):
		"schaden":
			effekt("hieb")
		"kritisch":
			effekt("hieb", 1.25)
		"heilung":
			effekt("heil")
		"stufe":
			if bool(e.get("ich", false)):
				effekt("stufenaufstieg")
		"splitter":
			if bool(e.get("ich", false)):
				effekt("muenzen")
		"ansage":
			effekt("spezial_warnung")   # Boss kündigt einen Spezialangriff an (rote Felder)
		"bossphase":
			effekt("boss_ansage")


# ───────────────────────── Spielereignisse -> Töne ─────────────────────────
## Sammeln (Spielzustand.sammel_ereignis: beruf, tat = start | hieb | <Ertrag> | stop): Hieb, Fang, Ernte, Aufstieg
func _sammeln(e: Dictionary) -> void:
	var beruf := String(e.get("beruf", ""))
	var tat := String(e.get("tat", ""))
	var B: Dictionary = Netz.BERUFE.get(beruf, {})
	if tat == "start":
		if beruf == "fisch":
			effekt("angel_aus")
	elif tat == "hieb":
		match beruf:
			"holz":
				effekt("beil_hieb")
			"berg":
				effekt("spitzhacke")
	elif not B.is_empty() and tat == String(B.get("ertrag", "")):
		match beruf:
			"berg":
				effekt("erz")
			"fisch", "licht":
				effekt("fang")
			"kraut", "pflanze", "wurm":
				effekt("kraeuter")
			"holz":
				effekt("beute")
		if int(e.get("splitter", 0)) > 0:
			effekt("muenzen", 1.0, 0.25)
		if int(e.get("aufstieg", 0)) > 0:
			effekt("stufenaufstieg", 1.0, 0.4)

## Der Baum, an dem der Held gerade hackt, wird leer = er fällt
func _leer(beruf: String) -> void:
	if beruf != "holz" or String(Spielzustand.sammeln.get("beruf", "")) != "holz":
		return
	var id := String(Spielzustand.sammeln.get("id", ""))
	var l: Dictionary = Spielzustand.sammel_leer.get("holz", {})
	if id != "" and l.has(id) and id != _baum_zuletzt:
		_baum_zuletzt = id
		effekt("baum_faellt")
	elif id != "" and not l.has(id) and id == _baum_zuletzt:
		_baum_zuletzt = ""

## Questpunkte steigen = eine Quest wurde abgeschlossen
func _quests() -> void:
	var qp: int = Spielzustand.questpunkte
	if _qp >= 0 and qp > _qp:
		effekt("quest_fertig")
	_qp = qp

## Mehr Gegenstände im Rucksack (nicht während des Sammelns – dort spielt der Ertrag) = Beute aufgehoben
func _inventar() -> void:
	var n := 0
	for pl in Spielzustand.inventar.get("plaetze", []):
		n += int((pl as Dictionary).get("anzahl", 1))
	if _inv_n >= 0 and n > _inv_n and not bool(Spielzustand.sammeln.get("aktiv", false)):
		effekt("beute")
	_inv_n = n

## Jeder Knopf klickt leise; öffnet er ein Fenster, spielt stattdessen deren Klang (im selben Bild entschieden)
func _knoten(n: Node) -> void:
	if n is BaseButton and not (n as BaseButton).pressed.is_connected(_klick):
		(n as BaseButton).pressed.connect(_klick)

func _klick() -> void:
	await get_tree().process_frame
	if _fenster_frame != Engine.get_process_frames() - 1 and _fenster_frame != Engine.get_process_frames():
		effekt("klick")

## Aufruf aus dem HUD: Fenster auf/zu
func fenster(auf: bool) -> void:
	_fenster_frame = Engine.get_process_frames()
	effekt("fenster_auf" if auf else "fenster_zu")

# ───────────────────────── Schritte und Umgebung (jedes Bild) ─────────────────────────
func _process(dt: float) -> void:
	if Spielzustand.verbindung != "im_spiel" or haupt == null or Spielzustand.held.is_empty():
		_umg_ausblenden(dt)
		return
	var h: Dictionary = Spielzustand.held
	# Schritte: solange der Held läuft, alle 0,45 s (Rennen 0,28 s), je nach Boden
	if Netz.laeuft(h):
		_schritt_t -= dt
		if _schritt_t <= 0.0:
			_schritt_t = 0.28 if bool(h.get("rennt", false)) else 0.45
			var art := _boden_art(h.get("pos", Vector2.ZERO))
			if art != "":
				effekt("schritt_" + art, 0.8 + randf() * 0.4)
	else:
		_schritt_t = 0.0
	# Umgebung: zweimal je Sekunde Ziele bestimmen, jedes Bild weich nachziehen
	_umg_t -= dt
	if _umg_t <= 0.0:
		_umg_t = 0.5
		_umgebung_ziele(h.get("pos", Vector2.ZERO))
	_umg_nachziehen(dt)

## Boden unter dem Helden: "gras" | "stein" | "holz" | "" (Wasser: kein Schritt)
func _boden_art(pos: Vector2) -> String:
	var g = haupt.get("gelaende_obj")
	if g == null:
		return "gras"
	for st in g.stege:   # begehbare Brücken [x0, z0, x1, z1, Höhe]
		if pos.x >= float(st[0]) and pos.x <= float(st[2]) and pos.y >= float(st[1]) and pos.y <= float(st[3]):
			return "holz"
	var z := _zeichen(g, pos)
	if z == "":
		return "gras"
	if WASSER_ZEICHEN.contains(z):
		return ""
	if STEIN.contains(z):
		return "stein"
	if HOLZ.contains(z):
		return "holz"
	return "gras"

func _zeichen(g, pos: Vector2) -> String:
	var fx := int(floor(pos.x - g.x0))
	var fz := int(floor(pos.y - g.z0))
	if fx < 0 or fz < 0 or fx >= g.b or fz >= g.h:
		return ""
	return String(g.art_zeichen(fx, fz))

## Schicht-Ziele: Wasser in der Nähe -> Wasser; Waldboden ringsum -> Wald; Weg/Pflaster (Dorf) -> Dorf; sonst leiser Wind
func _umgebung_ziele(pos: Vector2) -> void:
	var g = haupt.get("gelaende_obj")
	if g == null:
		return
	var wasser := 0
	var wald := 0
	var weg := 0
	var n := 0
	for dz in range(-4, 5, 2):
		for dx in range(-4, 5, 2):
			var z := _zeichen(g, pos + Vector2(dx, dz))
			if z == "":
				continue
			n += 1
			if WASSER_ZEICHEN.contains(z):
				wasser += 1
			elif WALD.contains(z):
				wald += 1
			elif WEG.contains(z):
				weg += 1
	n = maxi(n, 1)
	_umg_ziel["wasser"] = clampf(float(wasser) / float(n) * 3.0, 0.0, 1.0)
	_umg_ziel["wald"] = clampf(float(wald) / float(n) * 1.5, 0.0, 1.0)
	_umg_ziel["dorf"] = clampf(float(weg) / float(n) * 1.5, 0.0, 1.0) * (1.0 - _umg_ziel["wald"])
	_umg_ziel["wind"] = 0.5 * (1.0 - maxf(_umg_ziel["wald"], _umg_ziel["dorf"]))

func _umg_nachziehen(dt: float) -> void:
	for k in _umg:
		var u: AudioStreamPlayer = _umg[k]
		var soll: float = float(_umg_ziel.get(k, 0.0)) * float(_regeln.get(k, {}).get("laut", UMGEBUNG_LAUT))
		var jetzt := db_to_linear(u.volume_db) if u.playing else 0.0
		var neu := move_toward(jetzt, soll, dt * 0.25)   # etwa 4 s Ein-/Ausblenden
		if neu > 0.002:
			if not u.playing:
				var st := _schleife(k, _pfad(String(UMGEBUNG[k])))
				if st == null:
					continue
				u.stream = st
				u.play()
			u.volume_db = linear_to_db(neu)
		elif u.playing:
			u.stop()
			u.volume_db = -80.0

func _umg_ausblenden(dt: float) -> void:
	for k in _umg_ziel:
		_umg_ziel[k] = 0.0
	_umg_nachziehen(dt)
