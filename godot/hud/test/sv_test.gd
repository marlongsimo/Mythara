extends Control
## Testszene: Untersichten der Einstellungen (Welt wechseln, Blockierte Spieler) und Artikel im Vollbild. Umgebungsvariable FENSTER=welt|blockiert|artikel.
var _hud: Control

func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var f := OS.get_environment("FENSTER")
	if f == "artikel":
		var fi := FileAccess.open("res://hud/daten/neuigkeiten.json", FileAccess.READ)
		var d = JSON.parse_string(fi.get_as_text())
		var host := Skala.new()
		host.entwurf_hoehe = 923.0
		add_child(host)
		await get_tree().process_frame
		host.add_child(Artikel.neu(d["neuigkeiten"][0]))
		return
	Welten.liste = [{"id": "beta", "name": "Riftmere 1"}, {"id": "admin", "name": "Riftmere Admin"}]
	FensterBlockiert.testnamen = ["Mira", "Bram"] if OS.get_environment("ANZAHL") == "2" else ["Mira", "Bram", "Gerold"]
	_hud = load("res://hud/hud.tscn").instantiate()
	add_child(_hud)
	_hud.fenster_oeffnen(f, f)
