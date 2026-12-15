extends Control
## Testszene: Aktionsmenü einer Figur (Langdruck) mit erfundenen Daten – Argument über foto.sh-Vorbereitung „menue:<npc|spieler|gegner>“.
class FalschHaupt extends Node:
	var held := {"wurzel": Node3D.new()}
	func _npc_stand(ort: Vector2, _h: Vector2) -> Vector2: return ort + Vector2(1, 0)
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
	var art := was.trim_prefix("menue:") if was.begins_with("menue:") else was
	Spielzustand.npcs["jori"] = {"name": "Wachtmann Jori", "pos": Vector2(100, 100), "laden": "marktfrau", "quest": ""}
	Spielzustand.spieler[7] = {"name": "Mira"}
	Spielzustand.gegner[3] = {"art": "wolf", "lp": 10, "lp_max": 10}
	var fh := FalschHaupt.new()
	add_child(fh)
	if art == "leer":
		_hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": 1000.0, "y": 420.0, "gruppen": [{"kopf": "", "aktionen": [{"text": Tx.t("Hierhin laufen"), "sym": "👣", "tat": func(): pass}]}]})
		return
	var id: String = {"npc": "jori", "spieler": "7", "gegner": "3"}[art]
	var g := FigurenMenue._gruppe(fh, _hud, art, id)
	print("GRUPPE ", art, " ", g.get("kopf", "LEER"), " ", (g.get("aktionen", []) as Array).map(func(a): return a["text"]))
	_hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": 1000.0, "y": 420.0, "gruppen": [g]})
