extends Control
## Testszene: HUD mit einem Fenster aus hud/fenster_<name>.gd, Hintergrund wie das Dorf im Live-Spiel (grün).
## Aufruf über foto.sh mit Vorbereitung "hud:<fenster>_<variante>" – z. B. "hud:dialog_npc". Die Variante geht an die
## statische Funktion testdaten(variante) des Fensters. Endet die Variante auf "2", wird danach einmal weitergeblättert (_weiter).
var _hud: Control

func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	_hud = load("res://hud/hud.tscn").instantiate()
	add_child(_hud)

func _menue(was: String) -> void:
	var teile := was.split("_", true, 1)
	var datei := teile[0]
	var variante: String = teile[1] if teile.size() > 1 else ""
	var weiter := variante.ends_with("2") and variante != "2"
	if weiter:
		variante = variante.trim_suffix("2")
	var skript: GDScript = load("res://hud/fenster_%s.gd" % datei)
	var daten = skript.call("testdaten", variante) if skript.has_method("testdaten") else null
	_hud.fenster_oeffnen(datei, datei, daten)
	if weiter:
		await get_tree().create_timer(0.3).timeout
		var f = _hud._fenster.inhalt.get_child(0)
		f.call("_weiter")

func aufraeumen() -> void:
	_hud.fenster_schliessen()
	queue_free()
