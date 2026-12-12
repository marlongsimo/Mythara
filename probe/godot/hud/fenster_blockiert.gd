class_name FensterBlockiert
extends Control
## „Blockierte Spieler“ (hud.ts blockiertFenster, in der Einstellungen-Tafel): Liste der blockierten Namen mit „Aufheben“, darunter der Hinweis, wie man blockiert.
## Daten (Netz, Stand Darsteller 12.12.): Netz.blockierte() = Array[String] (Namen), Netz.blockieren(name, an) – Aufheben = blockieren(name, false).
## Fehlt Netz.blockierte noch, bleibt die Liste leer. Besitzer: HUD.
## Öffnen: hud.fenster_oeffnen("blockiert", "blockiert"). Zurück (‹), Esc oder Tippen daneben öffnet wieder die Einstellungen.
signal schliessen
static func titel() -> String: return "Blockierte Spieler"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 440.2
const ZEILE := 38.7
const MAXZEILEN := 4
var _wurzel: Control

static var testnamen: Array = []   # nur für Bildschirmfotos (Testszenen)

static func namen() -> Array:
	if not testnamen.is_empty():
		return testnamen
	if Netz.has_method("blockierte"):
		return Netz.call("blockierte")
	var a = Spielzustand.get("blockiert")
	return a if a is Array else []

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	RTafel.abdunkeln(self, RTafel.DUNKEL, _zurueck)
	if Spielzustand.has_signal("blockiert_geaendert"):
		Spielzustand.connect("blockiert_geaendert", func(): if is_inside_tree(): _bauen())
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_zurueck()

func _zurueck() -> void:
	var hud := GhHilfe.hud_von(self)
	schliessen.emit()
	if hud != null:
		hud.fenster_oeffnen.call_deferred("einstellungen", "einstellungen")

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var liste := namen()
	var n := liste.size()
	var sichtbar := mini(n, MAXZEILEN)
	var hl := 0.0 if n == 0 else sichtbar * ZEILE + (sichtbar - 1) * 4.2 + 7.0
	var notizen := 2 if n == 0 else 1
	var h := 36.5 + hl + notizen * 11.8 + (notizen - 1) * 2.9 + 9.5
	if n == 0:
		h += 0.0
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, h), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("FensterTitel", Tx.t("Blockierte Spieler").to_upper(), Vector2(10.9, 6.6)))
	RTafel.zierlinie(inh, 10.9, 31.6, 418.3)
	var z := RTafel.knopf("SetZu", Rect2(409.4, 9.6, 21.3, 21.3), 3.0)
	z.text = "‹"
	z.pressed.connect(_zurueck)
	inh.add_child(z)
	var y := 36.5
	if n > 0:
		var sc := ScrollContainer.new()
		sc.position = Vector2(106.5 - 6.0, y - 6.0) * P
		sc.size = Vector2(227.2 + 12.0, sichtbar * ZEILE + (sichtbar - 1) * 4.2 + 12.0) * P
		sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
		inh.add_child(sc)
		var fl := Control.new()
		fl.custom_minimum_size = Vector2(227.2 + 12.0, n * ZEILE + (n - 1) * 4.2 + 12.0) * P
		fl.mouse_filter = Control.MOUSE_FILTER_PASS
		sc.add_child(fl)
		for i in n:
			var name := String(liste[i])
			var yy := 6.0 + i * (ZEILE + 4.2)
			fl.add_child(RTafel.panel("SvBlockZeile", Rect2(6.0, yy, 227.2, ZEILE), 6.0))
			var nl := RTafel.label("SvBlockName", name, Vector2(6.0 + 8.1, yy), 130.0)
			nl.size.y = ZEILE * P
			nl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			nl.clip_text = true
			nl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			fl.add_child(nl)
			var b := RTafel.knopf("SvAufheben", Rect2(6.0 + 149.3, yy + 5.2, 69.8, 28.2), 6.0)
			var bt := RTafel.label("SvAufhebenText", Tx.t("Aufheben"), Vector2(6.0, 6.0), 69.8, HORIZONTAL_ALIGNMENT_CENTER)
			bt.size.y = 28.2 * P
			bt.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			b.add_child(bt)
			b.pressed.connect(func(): _aufheben(name))
			fl.add_child(b)
		y += hl
	else:
		inh.add_child(RTafel.label("FmKlein", Tx.t("Du hast niemanden blockiert."), Vector2(10.9, y), 418.3, HORIZONTAL_ALIGNMENT_CENTER))
		y += 11.8 + 2.9
	inh.add_child(RTafel.label("FmKlein", Tx.t("Blockieren oder melden: den Namen im Chat oder einen Spieler in der Welt antippen."), Vector2(10.9, y), 418.3, HORIZONTAL_ALIGNMENT_CENTER))

func _aufheben(name: String) -> void:
	if Netz.has_method("blockieren"):
		Netz.call("blockieren", name, false)
	if not Spielzustand.has_signal("blockiert_geaendert"):
		_bauen.call_deferred()

static func testdaten(_art: String) -> Dictionary:
	return {}
