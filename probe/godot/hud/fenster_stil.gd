extends Control
## Kampfstil im Leder-Look des Live-Spiels (rahmen.ts tabZeichnen „stil“, index.html .tab-stil/.stil/.kipp/.spezial, body.hud-rechts):
## Kopf mit Waffe, Kampflevel und Waffenname, die Stile als abgeschrägte Felder mit den Skill-Symbolen, „Spezialangriff“ (noch grau)
## und der Schalter „Autoangriff“. Stil und Autoangriff merkt sich das Fenster in user://hud_kampf.cfg und meldet sie dem Netz,
## sobald es Netz.stil_setzen(art, index) / Netz.autoangriff_setzen(an) gibt. Liest Spielzustand.held.skills und inventar.ausgeruestet. Besitzer: HUD.

static func titel() -> String: return ""
static func groesse() -> Vector2: return LederFenster.STANDARD
static func position(hud: Vector2) -> Vector2: return Vector2(hud.x - 481.7, 233.0)

const DATEI := "user://hud_kampf.cfg"
## STILE in shared/kampfwerte.ts: [Name, [Skills der XP]]; die Lebenspunkte steigen immer mit (Symbol am Ende)
const STILE := {
	"nah": [["Akkurat", ["geschick"]], ["Ausgewogen", ["geschick", "staerke", "defense"]], ["Aggressiv", ["staerke"]], ["Verteidigung", ["defense"]]],
	"fern": [["Akkurat", ["fernkampf"]], ["Schnell", ["fernkampf"]], ["Fern", ["fernkampf", "defense"]]],
	"magie": [["Akkurat", ["magie"]], ["Schnell", ["magie"]], ["Defensiv", ["magie", "defense"]]],
}
const ART_NAME := {"nah": "Nahkampf", "fern": "Fernkampf", "magie": "Magie"}
const BX := 25.5
const BW := 142.25
const BGAP := 6.5
const BY := 125.0
const BH := 57.5
var _wurzel: Control

## Kampfart der angelegten Waffe (kampfartJetzt in skills.ts): ohne Waffe Nahkampf mit den Fäusten
static func kampfart_von(waffe_id: String) -> String:
	if waffe_id == "":
		return "nah"
	var g = Netz.gegenstand(waffe_id)
	var art := String(g.get("art", "")) if g is Dictionary else ""
	if art in ["Bogen", "Kurzbogen", "Schildbogen", "Armbrust"]:
		return "fern"
	if art in ["Stab", "Zauberbuch"]:
		return "magie"
	return "nah"

static func stil_lesen(art: String) -> int:
	var cf := ConfigFile.new()
	var n: int = STILE[art].size()
	if cf.load(DATEI) == OK:
		var i := int(cf.get_value("stil", art, 1))
		if i >= 0 and i < n:
			return i
	return 1

static func stil_speichern(art: String, i: int) -> void:
	var cf := ConfigFile.new()
	cf.load(DATEI)
	cf.set_value("stil", art, i)
	cf.save(DATEI)
	if Netz.has_method("stil_setzen"):
		Netz.call("stil_setzen", art, i)

static func auto_lesen() -> bool:
	var cf := ConfigFile.new()
	if cf.load(DATEI) == OK:
		return bool(cf.get_value("kampf", "auto", true))
	return true

static func auto_speichern(an: bool) -> void:
	var cf := ConfigFile.new()
	cf.load(DATEI)
	cf.set_value("kampf", "auto", an)
	cf.save(DATEI)
	if Netz.has_method("autoangriff_setzen"):
		Netz.call("autoangriff_setzen", an)

## abgeschrägtes Feld mit Name und Skill-Symbolen
class StilFeld extends GhBau.Schraeg:
	var aktiv := false
	signal geklickt
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
		f = 7.6
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			geklickt.emit()

## Schalter mit grünem Gleiter (.kipp i): 57 × 31, Knopf 24
class Schalter extends Control:
	var an := true
	func _draw() -> void:
		var rect := Rect2(Vector2(1.0, 1.0), size - Vector2(2, 2))
		if an:
			GhBau.stadion(self, rect, Color("5fa045"), Color("2f6a22"), Color("9ed070"), 1.5)
		else:
			GhBau.stadion(self, rect, Color("4a3a28"), Color("4a3a28"), Color("7a6040"), 1.5)
		var kr := 11.9
		var kx := size.x - 2.0 - kr - 1.5 if an else 2.0 + kr + 1.5
		draw_circle(Vector2(kx, size.y * 0.5), kr, Color.WHITE if an else Color("cdb98a"))
		if an:
			var ch := Vector2(kx, size.y * 0.5)
			draw_polyline(PackedVector2Array([ch + Vector2(-4.6, 0.2), ch + Vector2(-1.4, 3.6), ch + Vector2(4.6, -3.4)]), Color("2f6a22"), 2.4, true)

func _ready() -> void:
	var inh := get_parent()
	if inh is Control:
		set_position(-(inh as Control).position + Vector2(1.7, 3.0))   # Koordinaten wie bei Fenster (1520, 236)
	size = groesse()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	GhBau.lf_aufraeumen(self, true)
	for sig in ["inventar_geaendert", "held_geaendert"]:
		if Spielzustand.has_signal(sig):
			Spielzustand.connect(sig, _zeichnen)
	_zeichnen()

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.size = size
	add_child(_wurzel)
	var inv = Spielzustand.get("inventar")
	var waffe_id := ""
	if inv is Dictionary and inv.get("ausgeruestet") is Dictionary:
		waffe_id = String(inv["ausgeruestet"].get("waffe", ""))
	var art := kampfart_von(waffe_id)
	var jetzt := stil_lesen(art)
	var auto := auto_lesen()
	# ── Kopf: Waffenfeld, Kampflevel, Waffenname, Kampfart ──
	var wf := GhBau.Schraeg.new()
	wf.f = 6.5
	wf.rand = Color("b08a3c")
	wf.set_position(Vector2(26, 22.7))
	wf.size = Vector2(40.7, 40.7)
	wf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(wf)
	var wk := TextureRect.new()
	wk.texture = GhBau.svg_tex("platz_waffe", GhBau.strich_svg('<path d="M5 19 15.5 8.5M14 5l5 5M12.5 6.5l5 5M6.5 15.5l2 2M4 20l2-2"/>'), 22, Color("cdb98a"))
	wk.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	wk.stretch_mode = TextureRect.STRETCH_SCALE
	wk.size = Vector2(22.4, 22.4)
	wk.position = (wf.size - wk.size) * 0.5
	wk.modulate = Color(1, 1, 1, 0.4)
	wk.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wf.add_child(wk)
	var kl := GhBau.lbl_m(_wurzel, Tx.t("Kampflevel"), 79.0, 46.7, GhBau.cinzel_abstand(1), 14, GhBau.TEXT_LEISE)
	var hl := GhBau.heldenlevel(GhBau.skill_xp())
	var zahl_x := 79.0 + kl.get_minimum_size().x + 8.7
	_glanz_zahl(_wurzel, str(hl), zahl_x, 41.7)
	var gname := Tx.t("Fäuste") if waffe_id == "" else _gegenstandsname(waffe_id)
	var nm := GhBau.lbl_m(_wurzel, gname, 26.0, 81.7, GhBau.cinzel_abstand(1), 16, Color("f6e2b0"))
	nm.add_theme_color_override("font_shadow_color", Color("1c120a"))
	nm.add_theme_constant_override("shadow_offset_y", 2)
	GhBau.lbl_m(_wurzel, Tx.t(ART_NAME[art]), 26.0, 100.7, GhBau.serif(), 13, GhBau.TEXT_LEISE)
	GhBau.kopflinie(_wurzel, 115.3)
	# ── Stile ──
	var liste: Array = STILE[art]
	for i in liste.size():
		var st: Array = liste[i]
		var f := StilFeld.new()
		f.aktiv = (i == jetzt)
		# Nahkampf: 2 Spalten (2 Reihen); Fernkampf/Magie (n3): 3 Spalten in einer Reihe (.stile.n3)
		var w := BW
		var pos := Vector2(BX + (i % 2) * (BW + BGAP), BY + (i / 2) * (BH + BGAP))
		if liste.size() == 3:
			w = (2.0 * BW + BGAP - 2.0 * BGAP) / 3.0
			pos = Vector2(BX + i * (w + BGAP), BY)
		f.set_position(pos)
		f.size = Vector2(w, BH)
		if f.aktiv:
			f.rand = Color("ffd36a")
			f.innen = Color("4a3a1e")
			f.aussen = Color("241a0c")
		f.tooltip_text = Tx.t(st[0])
		var idx := i
		f.geklickt.connect(func(): stil_speichern(art, idx); _zeichnen())
		_wurzel.add_child(f)
		GhBau.lbl_m(f, Tx.t(st[0]), 0, 16.7, GhBau.cinzel(), 13, Color("ffe9a8") if f.aktiv else Color("e9d6a8"), w, HORIZONTAL_ALIGNMENT_CENTER)
		var skills: Array = st[1].duplicate()
		skills.append("lp")
		var ik := 18.4
		var gap := 1.1
		var br := skills.size() * ik + (skills.size() - 1) * gap
		for j in skills.size():
			var t := TextureRect.new()
			t.texture = GhBau.skill_bild(skills[j])
			t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			t.stretch_mode = TextureRect.STRETCH_SCALE
			t.size = Vector2(ik, ik)
			t.position = Vector2((w - br) * 0.5 + j * (ik + gap), 40.7 - ik * 0.5)
			t.mouse_filter = Control.MOUSE_FILTER_IGNORE
			f.add_child(t)
	# ── Spezialangriff (ausgegraut, 60 % Deckkraft) ──
	var hoch := 0.0 if liste.size() == 4 else -(BH + BGAP)
	var sp := Control.new()
	sp.set_position(Vector2(26, 256.7 + hoch))
	sp.size = Vector2(289, 34.7)
	sp.modulate = Color(1, 1, 1, 0.6)
	sp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sp.tooltip_text = Tx.t("Spezialangriff – kommt später")
	sp.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("15100b")
		sb.border_color = Color("4a3a28")
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(10)
		sp.draw_style_box(sb, Rect2(Vector2.ZERO, sp.size))
		var bs := StyleBoxFlat.new()
		bs.bg_color = Color("241b10")
		bs.border_color = Color("4a3a28")
		bs.set_border_width_all(1)
		bs.set_corner_radius_all(9)
		sp.draw_style_box(bs, Rect2(Vector2(135, 8.3), Vector2(143, 18))))
	_wurzel.add_child(sp)
	GhBau.lbl_m(sp, Tx.t("Spezialangriff"), 11.7, 16.6, GhBau.cinzel(), 14, Color("8a7a5c"))
	GhBau.lbl_m(sp, "0 %", 135.0, 17.3, GhBau.inter_fett(), 11, Color("8a7a5c"), 143.0, HORIZONTAL_ALIGNMENT_CENTER)
	# ── Autoangriff ──
	var kp := Control.new()
	kp.set_position(Vector2(26, 301.3 + hoch))
	kp.size = Vector2(289, 64.4)
	kp.mouse_filter = Control.MOUSE_FILTER_STOP
	kp.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("241c12")
		sb.border_color = Color("b8893a")
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(10)
		kp.draw_style_box(sb, Rect2(Vector2.ZERO, kp.size)))
	kp.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			auto_speichern(not auto)
			_zeichnen())
	_wurzel.add_child(kp)
	var sw := Schalter.new()
	sw.an = auto
	sw.position = Vector2(10, 16.0)
	sw.size = Vector2(56.5, 31.4)
	sw.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kp.add_child(sw)
	GhBau.lbl_m(kp, Tx.t("Autoangriff"), 78.0, 16.0, GhBau.cinzel(), 15, GhBau.TEXT_HELL)
	var d := Label.new()
	d.text = Tx.t("Greift dich ein Gegner an, schlägst du sofort zurück.") if auto else Tx.t("Aus: Gegner antippen, um sie anzugreifen.")
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d.position = Vector2(78, 26.0)
	d.size = Vector2(206, 36)
	d.add_theme_font_override("font", GhBau.serif())
	d.add_theme_font_size_override("font_size", 12)
	d.add_theme_color_override("font_color", GhBau.TEXT_LEISE)
	d.add_theme_constant_override("line_spacing", -1)
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kp.add_child(d)

## Kampflevel-Zahl: Cinzel 28, #ffd860, Schatten und Leuchten
static func _glanz_zahl(parent: Node, s: String, x: float, cy: float) -> void:
	var f := GhBau.cinzel_abstand(0, 0.6)
	for o in [Vector2(-2, 0), Vector2(2, 0), Vector2(0, -2), Vector2(0, 2)]:
		var g := GhBau.lbl_m(parent, s, x + o.x, cy + o.y, f, 28, Color(1, 0.78, 0.31, 0.16))
	var sh := GhBau.lbl_m(parent, s, x, cy + 2.0, f, 28, Color(0, 0, 0, 0.85))
	GhBau.lbl_m(parent, s, x, cy, f, 28, Color("ffd860"))

static func _gegenstandsname(id: String) -> String:
	var g = Netz.gegenstand(id)
	if g is Dictionary and g.has("name"):
		return String(g["name"])
	return id.replace("_", " ").capitalize()
