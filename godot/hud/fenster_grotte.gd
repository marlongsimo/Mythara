extends Control
## Etappe 2, Lichtergrotte: Fenster bei Liam und an der Lichtkiste, und nach jedem Durchgang (Web: Fenster in client/src/grotte.ts; Server: server/src/grotte.ts).
##  - Ergebnis des letzten Durchgangs (Punkte, XP, Marken, Lichtfunke, Aufstieg) – nur direkt nach dem Ende
##  - Stand: Splitterbinden-Stufe, Lichtmarken, Lichtfunken
##  - Lichtkiste: „Öffnen“ ({tat:kiste}) und „Alles in die Bank“ ({tat:kiste, bank:true}); die Beute steht darunter
##  - Liams Laden: sechs Teile zu je 200 Lichtmarken ({tat:kaufen, id})
## Öffnen: Spielzustand.grotte_zeigen (Liam-Gespräch mit oeffne:"grotte", Lichtkiste in der Welt, Ende eines Durchgangs). Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Lichtergrotte"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const X0 := 18.0
const B := 340.0
const GRUEN := Color("9fe8c8")
var daten: Dictionary = {}
var _wurzel: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size if hud != null else get_viewport().get_visible_rect().size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	_bauen()
	Spielzustand.grotte_geaendert.connect(func(): if is_inside_tree(): _bauen())

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

func _text(inh: Control, variante: String, text: String, y: float, farbe := Color(), hoehe := 14.0) -> float:
	var l := RTafel.label(variante, text, Vector2(X0, y), B - 2.0 * X0, HORIZONTAL_ALIGNMENT_CENTER)
	if farbe != Color():
		l.add_theme_color_override("font_color", farbe)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size.y = hoehe * P
	inh.add_child(l)
	return y + hoehe

func _knopf(inh: Control, r: Rect2, text: String, rot: bool, aus: bool, tat: Callable) -> Button:
	var k := RTafel.knopf("BwJa" if rot else "BwNein", r, 3.0)
	k.text = text
	k.clip_text = true
	k.disabled = aus
	if aus:
		k.modulate = Color(1, 1, 1, 0.45)
	k.pressed.connect(tat)
	inh.add_child(k)
	return k

## Überschrift des Fensters: nach einem Durchgang dessen Ausgang, sonst der Name der Grotte
static func kopf(ende: Dictionary) -> String:
	if ende.is_empty():
		return Tx.t("Die Lichtergrotte")
	match String(ende.get("ende", "")):
		"erfolg": return Tx.t("Geschafft!")
		"verloren": return Tx.t("Alle Laternen sind erloschen")
	return Tx.t("Durchgang beendet")

## Zeilen zum Ergebnis eines Durchgangs
static func ergebnis(ende: Dictionary) -> Array:
	var z: Array = [Tx.t("Punkte %d · Sofort-XP %d") % [int(ende.get("punkte", 0)), int(ende.get("aktionsXp", 0))]]
	if String(ende.get("ende", "")) == "erfolg":
		z.append(Tx.t("Bonus-XP %d · %d Lichtmarken · %d Laternen brennen") % [int(ende.get("bonusXp", 0)), int(ende.get("marken", 0)), int(ende.get("laternen", 0))])
		if bool(ende.get("funke", false)):
			z.append(Tx.t("Du hast einen Lichtfunken gefunden!"))
	else:
		z.append(Tx.t("Kein Bonus, keine Marken."))
	if int(ende.get("aufstieg", 0)) > 0:
		z.append(Tx.t("Splitterbinden Stufe %d!") % int(ende.get("aufstieg", 0)))
	return z

## Beute der Lichtkiste als Zeile („3× Eisenerz, 12× Eichenstamm (Bank)“)
static func beute_text(kiste: Dictionary) -> String:
	var teile: Array = []
	for b in kiste.get("beute", []):
		var n := String(b.get("name", b.get("g", "")))
		var t := "%d× %s" % [int(b.get("n", 0)), Tx.t(n)]
		if int(b.get("bank", 0)) > 0:
			t += " " + Tx.t("(Bank)")
		teile.append(t)
	var w := int(kiste.get("wuerfe", 1))
	return (Tx.t("Lichtkiste (%d Wurf): ") if w == 1 else Tx.t("Lichtkiste (%d Würfe): ")) % w + ", ".join(teile)

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var g: Dictionary = Spielzustand.grotte
	var ende: Dictionary = g.get("ende", {}) if g.get("ende") is Dictionary else {}
	var info: Dictionary = g.get("info", {}) if g.get("info") is Dictionary else {}
	var kiste: Dictionary = g.get("kiste", {}) if g.get("kiste") is Dictionary else {}
	var laden: Array = info.get("laden", []) if info.get("laden") is Array else []
	var zeilen := ergebnis(ende) if not ende.is_empty() else []
	var h := 54.0 + zeilen.size() * 13.0 + 6.0 + (0.0 if zeilen.is_empty() else -30.0) + 30.0 + 16.0 + 4.0 + 28.0 + (26.0 if not kiste.is_empty() else 0.0) + 20.0 + laden.size() * 20.0 + 10.0
	if laden.is_empty():
		h += 30.0
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, h), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("BwTitel", kopf(ende), Vector2(X0, 16.6), B - 2.0 * X0, HORIZONTAL_ALIGNMENT_CENTER))
	RTafel.zierlinie(inh, B * 0.5 - 126.5, 44.3, 253.1)
	var z := RTafel.knopf("SetZu", Rect2(B - 31.0, 6.6, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	var y := 54.0
	for t in zeilen:
		y = _text(inh, "BwText", t, y, Color("fff3d2"), 13.0)
	if zeilen.is_empty():
		y = _text(inh, "BwText", Tx.t("Sammle die Lichter, binde sie am leuchtenden Stein und bring die Kristalle zu den Laternen. Nach zehn Minuten muss noch eine Laterne brennen."), y, Color("cdb98a"), 30.0)
	y += 6.0
	var funken := int(info.get("funken", 0))
	var marken := int(info.get("marken", 0))
	if info.is_empty():
		y = _text(inh, "BwText", Tx.t("Liam schaut nach …"), y, Color("b9a57c"), 16.0)
	else:
		y = _text(inh, "BwName", Tx.t("Stufe %d · ✦ %d Lichtmarken · ✧ %d Lichtfunken") % [int(info.get("level", 1)), marken, funken], y, GRUEN, 16.0)
	# Lichtkiste
	y += 4.0
	var kb := (B - 2.0 * X0 - 8.0) * 0.5
	_knopf(inh, Rect2(X0, y, kb, 24.0), Tx.t("Lichtkiste öffnen"), true, funken < 1, func(): Netz.grotte_senden({"tat": "kiste"}))
	_knopf(inh, Rect2(X0 + kb + 8.0, y, kb, 24.0), Tx.t("Alles in die Bank"), false, funken < 1, func(): Netz.grotte_senden({"tat": "kiste", "bank": true}))
	y += 28.0
	if not kiste.is_empty():
		y = _text(inh, "BwText", beute_text(kiste), y, Color("ffd36a"), 26.0)
	# Liams Laden
	y = _text(inh, "BwName", Tx.t("Liams Laden"), y + 2.0, Color("e8c987"), 18.0)
	if laden.is_empty():
		y = _text(inh, "BwText", Tx.t("Der Laden öffnet, sobald Liam dich kennt."), y, Color("b9a57c"), 16.0)
	for t in laden:
		var id := String(t.get("id", ""))
		var preis := int(t.get("preis", 200))
		inh.add_child(RTafel.panel("BwKarte", Rect2(X0, y, B - 2.0 * X0, 18.0), 0.0))
		var nm := RTafel.label("BwText", Tx.t(String(t.get("name", id))), Vector2(X0 + 6.0, y + 1.5), B - 2.0 * X0 - 150.0)
		nm.clip_text = true
		inh.add_child(nm)
		var pr := RTafel.label("BwText", "✦ %d" % preis, Vector2(B - X0 - 136.0, y + 1.5), 60.0, HORIZONTAL_ALIGNMENT_RIGHT)
		pr.add_theme_color_override("font_color", Color("ffcf6a"))
		inh.add_child(pr)
		var k := _knopf(inh, Rect2(B - X0 - 66.0, y + 1.5, 64.0, 15.0), Tx.t("Kaufen"), false, marken < preis, func(): Netz.grotte_senden({"tat": "kaufen", "id": id}))
		k.set_meta("grotte_kaufen", id)
		y += 20.0
