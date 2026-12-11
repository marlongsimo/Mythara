extends Control
## Skills im Leder-Look des Live-Spiels (rahmen.ts tabZeichnen „skills“, index.html .sraster/.skachel/.sfuss, body.hud-rechts):
## 3 Spalten Kacheln (Symbol links, Level rechts, XP-Balken unten), zuerst die Kampf-Skills, dann die Berufe; unten „Gesamtlevel“
## bzw. die XP-Leiste des angetippten Skills. Liest nur Spielzustand (held.skills / held.berufe = XP), keine Aktion.
## Fenstermaße und Lage wie im Live-Spiel (2000×923: x 1518,3, y 233, 344×686 samt Ringen). Besitzer: HUD.

static func titel() -> String: return "Skills"
static func groesse() -> Vector2: return LederFenster.STANDARD
static func position(hud: Vector2) -> Vector2: return Vector2(hud.x - 481.7, 233.0)

const ORIGIN := Vector2(25, 62)   # linke obere Ecke der ersten Kachel (Fenster-Koordinaten)
const KW := 94.0
const KH := 55.0
const LUECKE := 5.0
var _wahl := ""
var _kacheln := {}
var _fuss: Control

class Kachel extends Control:
	var skill := ""
	var level := 1
	var anteil := 0
	var bild: Texture2D
	var _box := GhBau.feld_box(7.0)
	signal geklickt(k: String)
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			geklickt.emit(skill)
	func _draw() -> void:
		draw_style_box(_box, Rect2(Vector2.ZERO, size))
		# Symbol (82 % der Höhe) und Level (min. 1,4 em, 16 px) nebeneinander, mittig; unten 3 px Luft
		var ik := (size.y - 3.0) * 0.82
		var gap := size.x * 0.04
		var zahl := str(level)
		var f := GhBau.inter_fett()
		var zb := maxf(f.get_string_size(zahl, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x, 22.4)
		var gesamt := ik + gap + zb
		var innen := size.x * 0.9
		var x0 := size.x * 0.05 + (innen - gesamt) * 0.5
		var cy := (size.y - 3.0) * 0.5
		if bild:
			draw_texture_rect(bild, Rect2(Vector2(x0, cy - ik * 0.5), Vector2(ik, ik)), false)
		var tw := f.get_string_size(zahl, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x
		var tx := x0 + ik + gap + (zb - tw) * 0.5
		var ty := cy + (f.get_ascent(16) - f.get_descent(16)) * 0.5
		draw_string(f, Vector2(tx, ty + 1), zahl, HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(0, 0, 0, 0.9))
		draw_string(f, Vector2(tx, ty), zahl, HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color("fff3cf"))
		# XP-Balken: 6 px Rand, 3 px hoch, 2 px über dem Boden
		var br := size.x - 12.0
		draw_rect(Rect2(Vector2(6, size.y - 5), Vector2(br, 3)), Color("3a2e1c"))
		if anteil > 0:
			draw_rect(Rect2(Vector2(6, size.y - 5), Vector2(br * anteil / 100.0, 3)), Color("e9b949"))

func _ready() -> void:
	# Koordinaten gelten ab der Fensterecke, nicht ab dem Inhaltsbereich
	var inh := get_parent()
	if inh is Control:
		set_position(-(inh as Control).position + Vector2(1.7, 3.0))   # Koordinaten wie bei Fenster (1520, 236)
	size = groesse()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	GhBau.lf_aufraeumen(self)
	GhBau.kopflinie(self, 53.3).set_meta("fest", true)
	if Spielzustand.has_signal("held_geaendert"):
		Spielzustand.held_geaendert.connect(_zeichnen)
	_zeichnen()

func _zeichnen() -> void:
	for k in get_children():
		if not k.has_meta("fest"):
			k.queue_free()
	_kacheln.clear()
	var x := GhBau.skill_xp()
	var be := GhBau.berufe_xp()
	var alle: Array = []
	for k in GhBau.SKILLS:
		alle.append(k)
	for k in GhBau.BERUFE:
		alle.append(k)
	var summe := 0
	for i in alle.size():
		var k: String = alle[i]
		var kampf: bool = GhBau.SKILLS.has(k)
		var st := GhBau.skill_stand(float(x.get(k, 0)) if kampf else float(be.get(k, 0)), k if kampf else "")
		summe += int(st.L)
		var t := Kachel.new()
		t.skill = k
		t.level = int(st.L)
		t.anteil = int(st.anteil)
		t.bild = GhBau.zeichen(k)
		t.set_position(ORIGIN + Vector2((i % 3) * (KW + LUECKE), (i / 3) * (KH + LUECKE)))
		t.size = Vector2(KW, KH)
		t.tooltip_text = "%s: %s" % [Tx.t(_name(k)), Tx.t("Level {1}", [st.L])]
		t.geklickt.connect(func(s): _wahl = "" if _wahl == s else s; _fuss_bauen(summe_neu()))
		add_child(t)
		_kacheln[k] = t
	_gesamt = summe
	_fuss_bauen(summe)

var _gesamt := 0
func summe_neu() -> int:
	return _gesamt

static func _name(k: String) -> String:
	return GhBau.SKILL_NAME[k] if GhBau.SKILLS.has(k) else GhBau.BERUF_NAME[k]

## unten: Linie, dann „Gesamtlevel n“ + Hinweis – oder, nach Antippen, Name+Level, XP-Balken, „x / y XP bis Level n“
func _fuss_bauen(summe: int) -> void:
	if _fuss and is_instance_valid(_fuss):
		_fuss.queue_free()
	_fuss = Control.new()
	_fuss.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_fuss)
	var rx := 29.0
	var br := size.x - 2.0 * rx
	# Linie oben (gradient transparent → #8a6a3a → transparent)
	var ln := Control.new()
	ln.position = Vector2(25, 609)
	ln.size = Vector2(290, 1)
	ln.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ln.draw.connect(func():
		var n := 29
		for i in n:
			var a := 1.0 - absf((i + 0.5) / n * 2.0 - 1.0)
			ln.draw_rect(Rect2(Vector2(i * 10.0, 0), Vector2(10, 1)), Color(0.541, 0.416, 0.227, clampf(a * 1.6, 0.0, 1.0))))
	_fuss.add_child(ln)
	if _wahl == "":
		GhBau.lbl_m(_fuss, Tx.t("Gesamtlevel {1}", [summe]), rx, 625.0, GhBau.cinzel(), 13, GhBau.TEXT_HELL)
		GhBau.lbl_m(_fuss, Tx.t("Antippen zeigt die XP eines Skills"), rx, 645.5, GhBau.serif(), 12, GhBau.TEXT_LEISE)
		return
	var kampf: bool = GhBau.SKILLS.has(_wahl)
	var xp := float(GhBau.skill_xp().get(_wahl, 0)) if kampf else float(GhBau.berufe_xp().get(_wahl, 0))
	var st := GhBau.skill_stand(xp, _wahl if kampf else "")
	var kopf := GhBau.lbl_m(_fuss, "%s %d" % [Tx.t(_name(_wahl)), st.L], rx, 625.0, GhBau.cinzel(), 13, GhBau.TEXT_HELL)
	var bx := rx + kopf.get_minimum_size().x + 10.0
	var bar := Control.new()
	bar.position = Vector2(bx, 621)
	bar.size = Vector2(rx + br - bx, 8)
	bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("1a140d")
		sb.border_color = Color("5a4528")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(4)
		bar.draw_style_box(sb, Rect2(Vector2.ZERO, bar.size))
		var w := (bar.size.x - 2.0) * float(st.anteil) / 100.0
		if w > 0.0:
			var gt := GhBau.verlauf_tex(Color("c89b52"), Color("ffe08a"), false, 48)
			bar.draw_texture_rect(gt, Rect2(Vector2(1, 1), Vector2(w, bar.size.y - 2.0)), false))
	_fuss.add_child(bar)
	var txt := Tx.t("{1} / {2} XP bis Level {3}", [st.im, st.bis, int(st.L) + 1]) if int(st.L) < GhBau.SKILL_MAX else Tx.t("höchstes Level")
	GhBau.lbl_m(_fuss, txt, rx, 645.5, GhBau.serif(), 12, GhBau.TEXT_LEISE, br, HORIZONTAL_ALIGNMENT_RIGHT)
