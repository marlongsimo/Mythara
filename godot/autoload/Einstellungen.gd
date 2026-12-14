extends Node
## Einstellungen der App (user://einstellungen.cfg). Besitzer: Lead. Siehe ARCHITEKTUR.md.

signal geaendert(name: String)

const DATEI := "user://einstellungen.cfg"
## Debug-Oberfläche (FPS, Draw Calls, Chunks …): im Prüf-Build aus
var debug_hud := true:
	set(v):
		debug_hud = v
		_aendern("debug_hud")
## Debug: volle Baumdichte auch ohne Server (Schalter im Debug-HUD)
var dichte_voll := false
var daecher_aus := false:
	set(v):
		daecher_aus = v
		_aendern("daecher_aus")
var lautstaerke := 0.8:
	set(v):
		lautstaerke = v
		_aendern("lautstaerke")
var sprache := "de":
	set(v):
		sprache = v
		_aendern("sprache")
var _laden := false

func _ready() -> void:
	var cf := ConfigFile.new()
	_laden = true
	if cf.load(DATEI) == OK:
		debug_hud = bool(cf.get_value("app", "debug_hud", debug_hud))
		daecher_aus = bool(cf.get_value("anzeige", "daecher_aus", daecher_aus))
		lautstaerke = float(cf.get_value("app", "lautstaerke", lautstaerke))
		sprache = String(cf.get_value("app", "sprache", sprache))
	_laden = false
	if OS.has_feature("pruefbuild"):   # Export-Merkmal „pruefbuild“ (Apple-Prüf-Build): kein Debug-HUD
		debug_hud = false

func _aendern(name: String) -> void:
	if _laden:
		return
	var cf := ConfigFile.new()
	cf.load(DATEI)
	cf.set_value("app", "debug_hud", debug_hud)
	cf.set_value("anzeige", "daecher_aus", daecher_aus)
	cf.set_value("app", "lautstaerke", lautstaerke)
	cf.set_value("app", "sprache", sprache)
	cf.save(DATEI)
	geaendert.emit(name)
