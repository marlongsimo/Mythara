extends Control
## Teleport/Wegstein im Live-Spiel: kein Fenster, sondern das Aktionsmenü (Pergament) mit den Reisezielen in der Bildschirmmitte
## (rahmen.ts wegsteinMenue: Kopf „Wegstein · n Ladungen“ bzw. „Reisekarte · einmal am Tag frei“, je Ziel eine Zeile mit Kompass).
## Daten tolerant aus Spielzustand: wegziele = [{id, name}], wegstein_ladungen (int), reisekarte (bool). Fehlt wegziele, gelten die Ziele aus shared/wegstein.ts.
## Aktion nur über Netz.wegstein_reiben(id), falls vorhanden. Besitzer: Godot-HUD, Rolle Teleport.
signal zaehler(text: String)
signal schliessen
static func titel() -> String: return "Teleport"
static func groesse() -> Vector2: return Vector2(4, 4)
static func position(_hud: Vector2) -> Vector2: return Vector2(-50, -50)

const ZIELE := [["weidenhain_linde", "Weidenhain – die Linde"], ["osthof_muehle", "Osthof – die Windmühle"], ["kielmund", "Kielmund – der Wegstein"], ["steinhag", "Steinhag – der Markt"], ["ostufer_turm", "Ostufer – der Turm"]]
var _wurzel: Control

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var lf := get_parent().get_parent() as Control
	for c in lf.get_children():
		if c != get_parent():
			c.visible = false
	var hud := GhHilfe.hud_von(self)
	if hud == null:
		return
	_wurzel = Control.new()
	_wurzel.size = hud.size
	_wurzel.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed:
			schliessen.emit())
	hud.add_child(_wurzel)
	var ziele = GhHilfe.zustand("wegziele")
	var liste: Array = []
	if ziele is Array:
		for z in ziele:
			liste.append([String(z.get("id", "")), String(z.get("name", ""))])
	else:
		liste = ZIELE
	var l = GhHilfe.zustand("wegstein_ladungen")
	var ladungen := int(l) if l != null else 0
	var karte: bool = GhHilfe.zustand("reisekarte") == true
	var kopf := Tx.t("Reisekarte · einmal am Tag frei") if karte else (Tx.t("Wegstein · {1} Ladung", [ladungen]) if ladungen == 1 else Tx.t("Wegstein · {1} Ladungen", [ladungen]))
	var eintraege: Array = []
	for z in liste:
		var id: String = z[0]
		eintraege.append([Tx.t(String(z[1])), "karte" if karte else "kompass", func():
			if Netz.has_method("wegstein_reiben"):
				Netz.call("wegstein_reiben", id)])
	if liste.is_empty():
		eintraege.append([Tx.t("Der Stein bleibt kalt – er kennt noch keinen Ort. Agnes an der Linde in Weidenhain weiß mehr."), "funken", func(): pass])
	var m := GhHilfe.aktionsmenue(kopf, Color("ffd86a") if false else Color("5fcf6a"), eintraege, func(): schliessen.emit())
	m.position = Vector2(roundf((hud.size.x - m.size.x) * 0.5), roundf((hud.size.y - m.size.y) * 0.5))
	_wurzel.add_child(m)

func _exit_tree() -> void:
	if _wurzel != null and is_instance_valid(_wurzel):
		_wurzel.queue_free()
