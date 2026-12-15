class_name FensterUntersuchen
extends Control
## Spielerkarte (welt.ts spielerKarte / namenKarte; im Aktionsmenü „Untersuchen“, im Chat der Name): Name, Stufe, Ausrüstung, Flüstern, Freund hinzufügen, Blockieren, Melden.
## Daten: Netz.spieler_karte(id|name) → {name, id, level, aussehen, waffe, ich, gast, freund, blockiert, fluestern, melden}; Ausrüstung aus Spielzustand.spieler[id].ausruestung/.waffe, Gegenstandsnamen Netz.gegenstand(id).
## Öffnen: hud.fenster_oeffnen("untersuchen", "untersuchen", {"id": spieler_id}) oder {"name": Name} (z. B. aus dem Chat; ist der Spieler nicht in Sichtweite: „nicht hier in der Nähe“).
## Abweichung: kein Heldenbild (in Godot gibt es keine 2D-Heldenbilder); „Melden“ zeigt die Gründe als Aktionsmenü statt eines Formulars (meldet mit „auch blockieren“). Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Spieler"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 333.7
const PLAETZE := [["kopf", "Kopf"], ["waffe", "Waffe"], ["brust", "Brust"], ["nebenhand", "Nebenhand"], ["beine", "Beine"]]
var daten: Dictionary = {}
var _wurzel: Control
static var test_konto := false   # nur Bildschirmfotos: so tun, als wäre ein Konto angemeldet

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	# Name/Level/Ausrüstung kommen mit der Namensliste, ggf. nach der Figur: beim Eintreffen neu zeichnen
	Spielzustand.spieler_geaendert.connect(func(i): if is_inside_tree() and str(i) == str(daten.get("id", "")): _bauen())
	if Spielzustand.has_signal("blockiert_geaendert"):
		Spielzustand.connect("blockiert_geaendert", func(): if is_inside_tree(): _bauen())
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

func _angemeldet() -> bool:
	return test_konto or Konto.angemeldet()

func _gegenstand_name(id: String) -> String:
	if id == "":
		return "–"
	var g: Dictionary = Netz.gegenstand(id)
	return String(g.get("name", id))

func _breite(text: String, variante: String) -> float:
	var f: Font = theme.get_font("font", variante)
	return f.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, theme.get_font_size("font_size", variante)).x / P

## Knopf in Zeile mit Mitte bei cx (Tafel-Punkte); Rückgabe: Breite
func _knopf(inh: Control, variante: String, textvar: String, text: String, x: float, y: float, h := 30.2) -> float:
	var w := _breite(text.to_upper(), textvar) + 25.4
	var b := RTafel.knopf(variante, Rect2(x, y, w, h), 0.0)
	var l := RTafel.label(textvar, text.to_upper(), Vector2(0, 0), w, HORIZONTAL_ALIGNMENT_CENTER)
	l.size.y = h * P
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	b.add_child(l)
	inh.add_child(b)
	return w

func _reihe(inh: Control, y: float, knoepfe: Array, h := 30.2) -> void:
	# knoepfe: [[variante, textvar, text, Callable], …] – zusammen mittig (Lücke 6,5)
	var breiten: Array = []
	var gesamt := 0.0
	for k in knoepfe:
		var w := _breite(String(k[2]).to_upper(), String(k[1])) + 25.4
		breiten.append(w)
		gesamt += w
	gesamt += 6.5 * (knoepfe.size() - 1)
	var x := 18.0 + (297.6 - gesamt) * 0.5
	for i in knoepfe.size():
		var k: Array = knoepfe[i]
		var b := RTafel.knopf(String(k[0]), Rect2(x, y, breiten[i], h), 0.0)
		var l := RTafel.label(String(k[1]), String(k[2]).to_upper(), Vector2(0, 0), breiten[i], HORIZONTAL_ALIGNMENT_CENTER)
		l.size.y = h * P
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		b.add_child(l)
		b.pressed.connect(k[3])
		inh.add_child(b)
		x += breiten[i] + 6.5

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var wer = daten.get("id", daten.get("name", -1))
	var karte: Dictionary = Netz.spieler_karte(wer)
	var id = karte.get("id", -1)
	var s: Dictionary = Spielzustand.spieler.get(id, Spielzustand.spieler.get(int(id) if str(id).is_valid_int() else id, {}))
	var name := String(karte.get("name", s.get("name", String(daten.get("name", "")))))
	var hier: bool = int(id) >= 0 if str(id).is_valid_int() else not s.is_empty()
	var gast: bool = bool(karte.get("gast", false))
	var ich: bool = bool(karte.get("ich", false))
	var darf: bool = _angemeldet() and not gast and not ich
	var zeilen: Array = []
	if hier:
		zeilen.append([Tx.t("Level"), str(int(karte.get("level", s.get("level", 1))))])
		var aus: Dictionary = s.get("ausruestung", {}) if s.get("ausruestung") is Dictionary else {}
		for p in PLAETZE:
			var gid := String(aus.get(p[0], ""))
			if p[0] == "waffe" and gid == "":
				gid = String(karte.get("waffe", s.get("waffe", "")))
			zeilen.append([Tx.t(p[1]), _gegenstand_name(gid)])
	var unter := ""
	if not hier:
		unter = Tx.t("nicht hier in der Nähe")
	elif gast:
		unter = Tx.t("Gast")
	# Höhe
	var h := 16.6 + 24.0 + 12.0 + 1.0                     # Kopf bis Zierlinie
	h += 10.0 + (zeilen.size() * 15.0 if not zeilen.is_empty() else 12.3)
	var aktionen := darf or (not gast and not ich and _angemeldet())
	h += 12.0 + (30.2 if darf else 12.3)
	var schutz: bool = _angemeldet() and not gast and not ich
	if schutz:
		h += 8.0 + 8.0 + 30.2
	h += 18.0
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, h), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("SkName", name, Vector2(18.0, 16.6), 260.0))
	if unter != "":
		inh.add_child(RTafel.label("SkKlein", unter, Vector2(18.0, 40.6), 260.0))
	var z := RTafel.knopf("SetZu", Rect2(B - 31.0, 9.6 - 3.0, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	var y := 16.6 + 24.0 + 12.0
	RTafel.zierlinie(inh, 62.6, y, 208.3)
	y += 1.0 + 10.0
	if not zeilen.is_empty():
		for r in zeilen:
			inh.add_child(RTafel.label("SkZeile", String(r[0]), Vector2(18.0, y), 90.0))
			inh.add_child(RTafel.label("SkWert", String(r[1]), Vector2(100.0, y), B - 118.0))
			y += 15.0
	else:
		y += 12.3
	y += 12.0
	if darf:
		_reihe(inh, y, [
			["SkHaupt", "SkBtnHaupt", Tx.t("Flüstern"), func(): _fluestern(name)],
			["SkKnopf", "SkBtn", Tx.t("Freund hinzufügen"), func(): Netz.freund_anfragen(name)]])
		y += 30.2
	elif gast:
		inh.add_child(RTafel.label("SkHinweis", Tx.t("Gäste können keine Nachrichten empfangen."), Vector2(18.0, y), 297.6, HORIZONTAL_ALIGNMENT_CENTER))
	elif not ich:
		inh.add_child(RTafel.label("SkHinweis", Tx.t("Zum Flüstern brauchst du ein Konto."), Vector2(18.0, y), 297.6, HORIZONTAL_ALIGNMENT_CENTER))
	if schutz:
		y += 8.0
		var tl := ColorRect.new()
		tl.color = Color(200.0 / 255.0, 155.0 / 255.0, 82.0 / 255.0, 0.25)
		tl.position = Vector2(18.0, y) * P
		tl.size = Vector2(297.6, 1.0) * P
		tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(tl)
		y += 8.0
		var blockiert: bool = bool(karte.get("blockiert", false))
		_reihe(inh, y, [
			["SkLeise", "SkBtnLeise", Tx.t("Nicht mehr blockieren") if blockiert else Tx.t("Blockieren"), func(): Netz.blockieren(name, not blockiert)],
			["SkWarn", "SkBtnWarn", Tx.t("Melden"), func(): _melden(name)]])

func _fluestern(name: String) -> void:
	var hud := GhHilfe.hud_von(self)
	schliessen.emit()
	if hud != null and hud.get("_chatbox") != null:
		hud._chatbox.fluestern(name)

func _melden(name: String) -> void:
	var hud := GhHilfe.hud_von(self)
	if hud == null:
		return
	var akt: Array = []
	for g in Netz.MELDE_GRUENDE:
		var grund: String = g
		akt.append({"text": Tx.t(grund), "sym": "⚠️", "tat": func():
			Netz.spieler_melden(name, grund, "", true)
			schliessen.emit()})
	hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": size.x * 0.5, "y": size.y * 0.35, "gruppen": [{"kopf": Tx.t("%s melden – warum?") % name, "farbe": Color("ff8a6a"), "aktionen": akt}]})

static func testdaten(variante: String) -> Dictionary:
	Spielzustand.spieler[7] = {"name": "Mira", "level": 12, "ausruestung": {"kopf": "lederhelm", "brust": "lederwams"}, "waffe": "ritterschwert"}
	test_konto = variante.begins_with("konto")
	if variante == "name":
		return {"name": "Fremder"}
	return {"id": 7}
