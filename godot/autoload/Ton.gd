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
}
const STIMMEN := 8                  # gleichzeitige Effekte

var _musik: AudioStreamPlayer
var _stimmen: Array = []
var _strom := {}                    # Dateiname -> AudioStream (oder null: fehlt)
var _zuletzt := {}                  # Name -> Zeit (ms) des letzten Starts
var _letzte := {}                   # Name -> zuletzt gespielte Fassung
var _app_pause := false
var gespielt: Array = []            # Diagnose: letzte Effekte [{name, datei, t}]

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
	var t := Timer.new()
	t.wait_time = 0.5
	t.autostart = true
	t.timeout.connect(_takt)
	add_child(t)
	_lautstaerken()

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
	_bus_laut(MUSIK_BUS, clampf(Einstellungen.lautstaerke, 0.0, 1.0) * (MUSIK_LAUT / 0.8))
	_bus_laut(EFFEKT_BUS, 1.0 if Einstellungen.effekte_an else 0.0)
	_bus_laut(UMGEBUNG_BUS, 1.0 if Einstellungen.umgebung_an else 0.0)

func _laden(datei: String) -> AudioStream:
	if _strom.has(datei):
		return _strom[datei]
	var s: AudioStream = null
	if ResourceLoader.exists(datei):
		s = load(datei) as AudioStream
	_strom[datei] = s
	return s

## Alle 0,5 s: Musik starten/anhalten (nur im Spiel, nicht im Hintergrund, nicht auf „aus“); Datei nachholen, sobald das Paket da ist
func _takt() -> void:
	var soll := Spielzustand.verbindung == "im_spiel" and not _app_pause and Einstellungen.lautstaerke > 0.001
	if soll and not _musik.playing:
		var s := _laden(MUSIK_DATEI)
		if s == null:
			_strom.erase(MUSIK_DATEI)   # Paket kann später kommen: beim nächsten Takt erneut versuchen
			return
		if s is AudioStreamMP3:
			(s as AudioStreamMP3).loop = true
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
	var jetzt := Time.get_ticks_msec()
	if _zuletzt.has(name) and absf(float(jetzt - int(_zuletzt[name]))) < float(k["ab"]):
		return false
	var wahl: Array = (k["d"] as Array).filter(func(x): return x != _letzte.get(name, ""))   # nie zweimal dieselbe Fassung hintereinander
	if wahl.is_empty():
		wahl = k["d"]
	var d: String = wahl[randi() % wahl.size()]
	var s := _laden(ORDNER + d + ".mp3")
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
	p.volume_db = linear_to_db(maxf(float(k["l"]) * laut, 0.0001))
	p.pitch_scale = 0.94 + randf() * 0.12 if (k["d"] as Array).size() > 1 else 1.0   # Würfel klingen nie ganz gleich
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
