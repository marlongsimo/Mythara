extends RFenster
## Ausrüstung im Theme-Look (Original rahmen.ts tabZeichnen „ausruestung“, index.html .kreuz/.ifeld): Kopf oben, Waffe – Brust – Nebenhand in der Mitte,
## Beine unten; leere Felder zeigen das blasse Platzsymbol. Oben links der Knopf „i“ (Werte der Ausrüstung).
## Kurz antippen eines belegten Feldes legt sofort ab (Netz.inventar_ausziehen, ohne Rückfrage, doku/steuerung.md: kurz = erste Aktion);
## lange drücken oder Rechtsklick öffnet das Aktionsmenü. Liest Spielzustand.inventar.ausgeruestet.
## Nur Theme (hud/riftmere.tres). Besitzer: HUD.
static func themed() -> bool: return true
static func titel() -> String: return "Ausrüstung"
## Ausrüstungskreuz 3 × 5 wie im Web (client/src/rahmen.ts KREUZ, Nutzer 02.12.): Reihen ohne sichtbaren Platz fallen weg.
## Hals und Ring erst mit Etappe 1, Hände und Füße mit Etappe 2 (Etappen-Schalter der Welt; shared/gegenstaende.ts PLAETZE).
const KREUZ := [[".", "kopf", "."], ["umhang", "hals", "."], ["waffe", "brust", "nebenhand"], ["haende", "beine", "ring"], [".", "fuesse", "."]]
const PLATZ_NAME := {"kopf": "Kopf", "waffe": "Waffe", "brust": "Brust", "nebenhand": "Nebenhand", "beine": "Beine", "hals": "Hals", "ring": "Ring", "haende": "Hände", "fuesse": "Füße"}
static var test_etappen: Array = []   # nur Tests/Bilder: Etappen ohne Server
static func plaetze_offen() -> Array:
	var da := ["kopf", "waffe", "brust", "nebenhand", "beine"]
	var et: Array = test_etappen if not test_etappen.is_empty() else Spielzustand.etappen
	if 1 in et:
		da.append_array(["hals", "ring"])
	if 2 in et:
		da.append_array(["haende", "fuesse"])
	return da
## [Platz, Spalte, Zeile] der sichtbaren Plätze (Zeilen ohne Platz fallen weg)
static func plaetze() -> Array:
	var da := plaetze_offen()
	var aus: Array = []
	var zeile := 0
	for r in KREUZ:
		var hat := false
		for sp in 3:
			if String(r[sp]) in da:
				aus.append([String(r[sp]), sp, zeile])
				hat = true
		if hat:
			zeile += 1
	return aus
static func zeilen() -> int:
	var z := 0
	for p in plaetze():
		z = maxi(z, int(p[2]) + 1)
	return z
const PLATZBILD := {
	"kopf": '<path d="M5 14c0-5 3-9 7-9s7 4 7 9v5h-4l-1-5h-4l-1 5H5z"/><path d="M9 10h6"/>',
	"beine": '<path d="M7 3h10l1 7-2 11h-3l-1-9-1 9H8L6 10z"/>',
	"waffe": '<path d="M5 19 15.5 8.5M14 5l5 5M12.5 6.5l5 5M6.5 15.5l2 2M4 20l2-2"/>',
	"brust": '<path d="M8 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4-3c-1 1.5-2.4 2-4 2s-3-.5-4-2z"/>',
	"nebenhand": '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
	"hals": '<path d="M6 4c0 6 3 9 6 9s6-3 6-9"/><circle cx="12" cy="16.5" r="3"/>',
	"ring": '<circle cx="12" cy="14" r="5.5"/><path d="M10 6.5 12 4l2 2.5"/>',
	"haende": '<path d="M8 20v-8l-2-3 1-2 3 3V5h2v6h1V4h2v7h1V6h2v9l-2 5z"/>',
	"fuesse": '<path d="M8 4h4v9l6 3v3H6z"/>',
}
const SLOT := 48.1       ## CSS-Punkte
const LUECKE := 4.2
var _wurzel: Control

func _init() -> void:
	elem = Vector2(177.0, 232.5 + maxi(0, zeilen() - 3) * (SLOT + LUECKE))   # je Zeile über drei ein Feld höher

func _inhalt_bauen() -> void:
	# Knopf „i“ (Werte der Ausrüstung): 21,3 × 21,3 CSS-Punkte links im Kopf, Stil wie der Umschalter im Rucksack
	var info := Button.new()
	info.theme_type_variation = "Umschalter"
	info.text = "i"
	info.position = Vector2(15.3, 20.1)
	info.size = Vector2(63.4, 63.4)
	info.focus_mode = Control.FOCUS_NONE
	info.tooltip_text = Tx.t("Werte der Ausrüstung")
	info.pressed.connect(func():   # Werte der Ausrüstung mit dem Rucksack daneben (Wunsch des Nutzers 16.12.)
		var h := Bhl.hud_von(self)
		if h != null and h.has_method("fenster_oeffnen"):
			h.fenster_oeffnen("werte", "werte", {}))
	inhalt.add_child(info)
	if Spielzustand.has_signal("inventar_geaendert"):
		Spielzustand.inventar_geaendert.connect(_zeichnen)
	_zeichnen()

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(_wurzel)
	var aus: Dictionary = {}
	var inv = Spielzustand.get("inventar")
	if inv is Dictionary and inv.get("ausgeruestet") is Dictionary:
		aus = inv["ausgeruestet"]
	var C := 3.0
	var hoch := 0.0
	var ad: Dictionary = {}
	if inv is Dictionary and inv.get("roh") is Dictionary and inv["roh"].get("angelegtD") is Dictionary:
		ad = inv["roh"]["angelegtD"]
	for p in plaetze():
		var id := String(aus.get(p[0], ""))
		var f := Button.new()
		f.theme_type_variation = "Ifeld"
		f.focus_mode = Control.FOCUS_NONE
		var r := mit_rand(Rect2(Vector2(12.4 + p[1] * (SLOT + LUECKE), 50.4 + p[2] * (SLOT + LUECKE)) * C + Vector2(0, hoch), Vector2(SLOT, SLOT) * C))
		f.position = r.position
		f.size = r.size
		f.tooltip_text = _gegenstandsname(id) if id != "" else Tx.t(PLATZ_NAME[p[0]]) + " (" + Tx.t("leer") + ")"
		var pl: String = p[0]
		if id != "":
			f.button_down.connect(func(): _runter_zeit = Time.get_ticks_msec(); _lang_offen = false; _lang_pruefen(pl, _runter_zeit))
			f.button_up.connect(func(): _hoch(pl))
			f.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
					_menue(pl))
		_wurzel.add_child(f)
		var bild := TextureRect.new()
		bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		bild.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var k := SLOT * C * (0.84 if id != "" else 0.55)
		bild.size = Vector2(k, k)
		bild.position = (f.size - bild.size) * 0.5
		if id != "":
			bild.texture = Bhl.ding_tex(id)
		else:
			bild.texture = GhBau.svg_tex("platz_" + pl, GhBau.strich_svg(PLATZBILD.get(pl, "")), roundi(k), Color("cdb98a"))
			bild.modulate = Color(1, 1, 1, 0.35)
		f.add_child(bild)
		var rest := Netz.reise_rest(id, ad.get(pl)) if id != "" else -1
		if rest >= 0:   # Reise-Schmuck: übrige Ladungen oben links (wie die Menge im Rucksack)
			var m := Label.new()
			m.theme_type_variation = "Menge"
			m.text = str(rest)
			m.add_theme_color_override("font_color", Color("8fe3ff") if rest > 0 else Color("d06a5a"))
			m.position = Vector2(RAND + 15.0, RAND + 3.0)
			m.mouse_filter = Control.MOUSE_FILTER_IGNORE
			f.add_child(m)
			f.tooltip_text += "\n" + (Tx.t("Ladungen: %d") % rest)


## Kurz/lang wie im Rucksack: 0,5 s halten öffnet das Menü, sonst legt Loslassen ab
const LANG_MS := 500
var _runter_zeit := 0
var _lang_offen := false
func _lang_pruefen(pl: String, start: int) -> void:
	await get_tree().create_timer(LANG_MS / 1000.0).timeout
	if _runter_zeit == start and not _lang_offen and is_instance_valid(self):
		_lang_offen = true
		_menue(pl)

func _hoch(pl: String) -> void:
	var war_lang := _lang_offen or Time.get_ticks_msec() - _runter_zeit >= LANG_MS
	_runter_zeit = 0
	if war_lang:
		return
	Netz.inventar_ausziehen(pl)

func _menue(pl: String) -> void:
	_runter_zeit = 0
	_lang_offen = true
	var aus: Dictionary = Spielzustand.inventar.get("ausgeruestet", {}) if Spielzustand.inventar.get("ausgeruestet") is Dictionary else {}
	var id := String(aus.get(pl, ""))
	var h := Bhl.hud_von(self)
	if id == "" or h == null or not h.has_method("fenster_oeffnen"):
		return
	var akt: Array = []
	var R: Dictionary = Netz.reise_schmuck().get(id, {})
	var ad = Spielzustand.inventar.get("roh", {}).get("angelegtD", {}) if Spielzustand.inventar.get("roh") is Dictionary else {}
	if not R.is_empty() and Netz.reise_rest(id, ad.get(pl) if ad is Dictionary else null) <= 0:
		akt.append({"text": Tx.t("Leer – am Bindestein aufladen"), "sym": "🔋", "tat": func(): pass})
	else:
		for z in R.get("ziele", []):   # Reise-Schmuck (Amulett der Wacht): reiben → Ziel wählen (eine Ladung)
			var zid := String(z["id"])
			akt.append({"text": Tx.t("Reiben: %s") % String(z["name"]), "sym": "✨", "tat": func(): Netz.schmuck_reiben(zid, {"platz": pl})})
	var ablegen := {"text": Tx.t("Ablegen"), "sym": "⬇️", "tat": func(): Netz.inventar_ausziehen(pl), "haupt": true}
	akt.insert(0, ablegen)
	var p: Vector2 = h.get_local_mouse_position()
	var zeigen := func(a: Array, kopf: String):
		h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": kopf if kopf != "" else Bhl.name_von(id), "farbe": Bhl.name_farbe(Bhl.seltenheit(id)), "aktionen": a}]})
	if R.is_empty():
		FigurenMenue.ding_anhaengen("ausruestung", pl, akt, func(a: Array): zeigen.call(a, ""))   # Gegenstand-Info vom Server (#694)
	else:
		FigurenMenue.ding_fragen("ausruestung", pl, [ablegen], akt, zeigen)   # Reise-Schmuck: Ziele und Ladungen vom Server

static func _gegenstandsname(id: String) -> String:
	var g = Netz.gegenstand(id)
	if g is Dictionary and g.has("name"):
		return String(g["name"])
	return id.replace("_", " ").capitalize()
