extends Control
## „Welt wechseln“ (hud.ts weltenFenster, in der Einstellungen-Tafel): die verfügbaren Welten, die aktuelle ist markiert („aktuell“), die anderen bieten „Wechseln“.
## Die Liste kommt wie im Willkommen vom Server (Welten.laden → /konto/welten; Admins sehen zusätzlich „Riftmere Admin“). Wechseln = Welt merken, die Weltverbindung
## verlassen und zurück ins Willkommen (angemeldet bleiben): dort wartet „Ins Spiel“ mit der gewählten Welt. Braucht Netz.verlassen() (offen: Netz-Rolle).
## Öffnen: hud.fenster_oeffnen("welt", "welt"). Zurück (‹), Esc oder Tippen daneben öffnet wieder die Einstellungen. Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Welt wechseln"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 440.2
const ZEILE := 28.4
var _wurzel: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	Welten.lesen()
	RTafel.abdunkeln(self, RTafel.DUNKEL, _zurueck)
	_bauen()
	if await Welten.laden() and is_inside_tree():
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

func _hinweis() -> String:
	if Welten.wahl == "admin":
		return Tx.t("Filmstudio – nur Admins, nichts zählt (keine Beute, XP, Handel, Bank).")
	if Welten.liste.size() == 1:
		return Tx.t("Weitere Welten folgen. Dein Konto, Held, Inventar und Quests gelten in jeder Welt.")
	return Tx.t("Dein Konto, Held, Inventar und Quests gelten in jeder Welt.")

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var n: int = Welten.liste.size()
	var h := 37.9 + n * ZEILE + (n - 1) * 5.7 + 7.1 + 11.8 + 9.5
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, h), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("FensterTitel", Tx.t("Welt wechseln").to_upper(), Vector2(10.9, 6.6)))
	RTafel.zierlinie(inh, 10.9, 31.6, 418.3)
	var z := RTafel.knopf("SetZu", Rect2(409.4, 9.6, 21.3, 21.3), 3.0)
	z.text = "‹"
	z.pressed.connect(_zurueck)
	inh.add_child(z)
	var y := 37.9
	for w in Welten.liste:
		var id := String(w.get("id", ""))
		var an := id == Welten.wahl
		var b := RTafel.knopf("SvWeltAn" if an else "SvWeltAus", Rect2(10.9, y, 418.3, ZEILE), 6.0)
		b.pressed.connect(func(): _wechseln(id))
		inh.add_child(b)
		b.add_child(RTafel.panel("SvPunktAn" if an else "SvPunktAus", Rect2(6.0 + 7.2, 6.0 + 9.7, 9.0, 9.0), 4.0))
		var nl := RTafel.label("SvWeltName", String(w.get("name", id)), Vector2(6.0 + 22.0, 6.0), 330.0)
		nl.size.y = ZEILE * P
		nl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		nl.clip_text = true
		b.add_child(nl)
		var pw := 38.8 if an else 51.9          # Pille rechtsbündig (rechte Kante bei 409,8)
		b.add_child(RTafel.panel("SvPilleAn" if an else "SvPilleAus", Rect2(6.0 + 409.8 - pw, 6.0 + 7.1, pw, 14.3), 5.0))
		var pl := RTafel.label("SvPilleText", Tx.t("aktuell") if an else Tx.t("Wechseln"), Vector2(6.0 + 409.8 - pw, 6.0 + 7.1), pw, HORIZONTAL_ALIGNMENT_CENTER)
		pl.size.y = 14.3 * P
		pl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		b.add_child(pl)
		y += ZEILE + 5.7
	var hl := RTafel.label("FmKlein", _hinweis(), Vector2(10.9, y - 5.7 + 7.1), 418.3, HORIZONTAL_ALIGNMENT_CENTER)
	inh.add_child(hl)

func _wechseln(id: String) -> void:
	if id == Welten.wahl:
		return
	Welten.waehlen(id)
	if Netz.has_method("verlassen"):
		schliessen.emit()
		Engine.set_meta("welt_wechsel", true)   # Nutzer 17.12.: nach dem Wechsel direkt in der neuen Welt landen (start.gd), nicht im Willkommen
		Netz.call("verlassen")
	else:
		Spielzustand.melden("Weltwechsel noch nicht möglich (Netz.verlassen fehlt). Die Welt ist gemerkt. | World change not possible yet (Netz.verlassen missing). The world is saved.", "fehler")
		_bauen()

static func testdaten(_art: String) -> Dictionary:
	return {}
