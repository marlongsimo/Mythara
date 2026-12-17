extends RFenster
## Kampfstil im Theme-Look (Original rahmen.ts tabZeichnen „stil“, index.html .tab-stil/.stil/.kipp/.spezial): Kopf mit Waffe, Kampflevel und
## Waffenname, die Stile als abgeschrägte Felder mit den Skill-Symbolen, „Spezialangriff“ (noch grau) und der Schalter „Autoangriff“.
## Stil und Autoangriff merkt sich das Fenster in user://hud_kampf.cfg und meldet sie dem Netz (Netz.stil_setzen / autoangriff_setzen, falls vorhanden).
## Nur Theme (hud/riftmere.tres). Liest Spielzustand.held.skills und inventar.ausgeruestet. Besitzer: HUD.
static func themed() -> bool: return true
static func titel() -> String: return ""
const DATEI := "user://hud_kampf.cfg"
## STILE in shared/kampfwerte.ts: [Name, [Skills der XP]]; die Lebenspunkte steigen immer mit (Symbol am Ende)
const STILE := {
	"nah": [["Akkurat", ["geschick"]], ["Ausgewogen", ["geschick", "staerke", "defense"]], ["Aggressiv", ["staerke"]], ["Verteidigung", ["defense"]]],
	"fern": [["Akkurat", ["fernkampf"]], ["Schnell", ["fernkampf"]], ["Fern", ["fernkampf", "defense"]]],
	"magie": [["Akkurat", ["magie"]], ["Schnell", ["magie"]], ["Defensiv", ["magie", "defense"]]],
}
const ART_NAME := {"nah": "Nahkampf", "fern": "Fernkampf", "magie": "Magie"}
var _wurzel: Control
static var test_spezial := false   # nur Tests/Bilder: Etappe 1 ohne Server

func _init() -> void:
	elem = Vector2(Werte.zahl("fenster.stil.elem_b", 177.0), Werte.zahl("fenster.stil.elem_h", 232.5))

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

func _inhalt_bauen() -> void:
	for sig in ["inventar_geaendert", "held_geaendert"]:
		if Spielzustand.has_signal(sig):
			Spielzustand.connect(sig, _zeichnen)
	_zeichnen()

func _l(eltern: Control, v: String, text: String, pos: Vector2, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.theme_type_variation = v
	l.text = text
	l.position = pos
	if breite > 0.0:
		l.size = Vector2(breite, l.get_minimum_size().y)
		l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	eltern.add_child(l)
	return l

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.size = inhalt.size
	inhalt.add_child(_wurzel)
	var inv = Spielzustand.get("inventar")
	var waffe_id := ""
	if inv is Dictionary and inv.get("ausgeruestet") is Dictionary:
		waffe_id = String(inv["ausgeruestet"].get("waffe", ""))
	var art := kampfart_von(waffe_id)
	var jetzt := stil_lesen(art)
	var C := 3.0
	# ── Kopf: Waffenfeld (27 × 27), Kampflevel, Waffenname und -art ──
	var wf := Panel.new()
	wf.theme_type_variation = "SwaffeRahmen"
	var rw := mit_rand(Rect2(Vector2(12.4, 10.9) * C, Vector2(27, 27) * C)).grow(-3.0)
	wf.position = rw.position
	wf.size = rw.size
	wf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(wf)
	if waffe_id != "":
		var wk := TextureRect.new()
		wk.texture = Bhl.ding_tex(waffe_id)
		wk.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		wk.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		wk.position = Vector2(12.4, 10.9) * C + Vector2(4, 4)
		wk.size = Vector2(27, 27) * C - Vector2(8, 8)
		wk.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_wurzel.add_child(wk)
	var kl := _l(_wurzel, "KampfLevelText", Tx.t("Kampflevel"), Vector2(46.4, 15.0) * C)
	var hl := GhBau.heldenlevel(GhBau.skill_xp())
	_l(_wurzel, "KampfLevelZahl", str(hl), Vector2(46.4 * C + kl.get_minimum_size().x + 26.0, 10.5 * C))
	_l(_wurzel, "WaffenName", Tx.t("Fäuste") if waffe_id == "" else _gegenstandsname(waffe_id), Vector2(12.4, 40.3) * C)
	_l(_wurzel, "WaffenArt", Tx.t(ART_NAME[art]), Vector2(12.4, 55.0) * C)
	var zline := Panel.new()
	zline.theme_type_variation = "Zierlinie"
	zline.position = Vector2(12.4 * C, 71.5 * C)
	zline.size = Vector2(152.8 * C, 4.0)
	zline.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(zline)
	var raute := Control.new()
	raute.position = Vector2(88.8 * C - 12.0, 71.5 * C - 10.0)
	raute.size = Vector2(24, 24)
	raute.mouse_filter = Control.MOUSE_FILTER_IGNORE
	raute.draw.connect(func():
		raute.draw_colored_polygon(PackedVector2Array([Vector2(12, 0), Vector2(24, 12), Vector2(12, 24), Vector2(0, 12)]), Color("1c120a"))
		raute.draw_colored_polygon(PackedVector2Array([Vector2(12, 4), Vector2(20, 12), Vector2(12, 20), Vector2(4, 12)]), Riftmere.farbe("messing")))
	_wurzel.add_child(raute)
	# ── Stile: 2 Spalten (Nahkampf, 4 Felder) bzw. 3 Spalten (Fern/Magie) ──
	var liste: Array = STILE[art]
	for i in liste.size():
		var st: Array = liste[i]
		var w := Werte.zahl("fenster.stil.feld_b", 74.3)
		var pos := Vector2(Werte.zahl("fenster.stil.raster_x", 12.4) + (i % 2) * (w + Werte.zahl("fenster.stil.luecke_x", 4.2)), Werte.zahl("fenster.stil.raster_y", 76.8) + (i / 2) * (Werte.zahl("fenster.stil.feld_h", 36.5) + Werte.zahl("fenster.stil.luecke_y", 4.3)))
		if liste.size() == 3:
			w = (Werte.zahl("fenster.stil.feld_b", 74.3) * 2.0 + Werte.zahl("fenster.stil.luecke_x", 4.2) - 2.0 * Werte.zahl("fenster.stil.luecke_x", 4.2)) / 3.0
			pos = Vector2(12.4 + i * (w + 4.2), 76.8)
		var f := Button.new()
		var aktiv := i == jetzt
		f.theme_type_variation = "StilFeldAn" if aktiv else "StilFeld"
		f.focus_mode = Control.FOCUS_NONE
		var rf := mit_rand(Rect2(pos * C, Vector2(w, 36.5) * C))
		f.position = rf.position
		f.size = rf.size
		f.tooltip_text = Tx.t(st[0])
		var idx := i
		f.pressed.connect(func(): stil_speichern(art, idx); _zeichnen())
		_wurzel.add_child(f)
		var n := _l(f, "StilNameAn" if aktiv else "StilName", Tx.t(st[0]), Vector2(0, RAND + 4.0 * C), rf.size.x, HORIZONTAL_ALIGNMENT_CENTER)
		var skills: Array = st[1].duplicate()
		skills.append("lp")
		var ik := 12.1 * C
		var gap := 0.7 * C
		var br := skills.size() * ik + (skills.size() - 1) * gap
		for j in skills.size():
			var tx := TextureRect.new()
			tx.texture = GhBau.skill_bild(skills[j])
			tx.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tx.stretch_mode = TextureRect.STRETCH_SCALE
			tx.size = Vector2(ik, ik)
			tx.position = Vector2((rf.size.x - br) * 0.5 + j * (ik + gap), RAND + 19.5 * C)
			tx.mouse_filter = Control.MOUSE_FILTER_IGNORE
			f.add_child(tx)
	# ── Spezialangriff (Build 120, Nutzer 17.12.): ohne Spezial ausgeblendet, nicht bereit halb durchsichtig mit Füllring, bereit voll mit Aufleuchten.
	#    Gedrückt halten: Info-Blase (Name, Wirkung, Kosten, Ladungen, warum nicht). Werte und Texte nachladbar (einstellungen.json „spezial“). ──
	var hoch := 0.0 if liste.size() == 4 else -(36.5 + 4.3) * C
	var spz: Dictionary = Spielzustand.held.get("spezial", {}) if Spielzustand.held.get("spezial") is Dictionary else {}
	var spez_an: bool = (Netz.has_method("etappe_an") and Netz.etappe_an(1)) or test_spezial
	var Z := spezial_zustand(waffe_id, spz, spez_an, _ladungen(), str(Netz.get_meta("welt_id", "")) == "admin")
	_spez_zustand = Z
	_spez_rect = Rect2()
	if bool(Z["zeigen"]):
		var energie: float = Z["energie"]
		var markiert: bool = Z["markiert"]
		var bereit: bool = Z["bereit"]
		var halb := 1.0 if bereit else Werte.zahl("spezial.halb", 0.45)
		var sp := Panel.new()
		sp.theme_type_variation = "Spezial"
		var rs := mit_rand(Rect2(Vector2(12.4, 159.8) * C + Vector2(0, hoch), Vector2(152.8, 23.9) * C))
		sp.position = rs.position
		sp.size = rs.size
		sp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sp.modulate = Color(1, 1, 1, halb)
		if markiert:
			sp.modulate = Color(1.35, 1.2, 0.8)   # markiert: leuchtet golden
		_wurzel.add_child(sp)
		_spez_rect = Rect2(sp.position, sp.size)
		# Füllring mit dem Energiestand (links), voll und golden, wenn bereit
		var ring := Control.new()
		ring.name = "SpezialRing"
		var rd := 11.5 * C
		ring.position = Vector2(15.0 * C, sp.position.y + (sp.size.y - rd) * 0.5)
		ring.size = Vector2(rd, rd)
		ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ring.modulate = Color(1, 1, 1, 1.0 if bereit else maxf(halb + 0.25, 0.6))
		var anteil := clampf(energie / 100.0, 0.0, 1.0)
		ring.draw.connect(func():
			var m := ring.size * 0.5
			var r := ring.size.x * 0.5 - 5.0
			ring.draw_arc(m, r, 0.0, TAU, 48, Color(0.1, 0.07, 0.03, 0.85), 8.0, true)
			if anteil > 0.0:
				ring.draw_arc(m, r, -PI * 0.5, -PI * 0.5 + TAU * anteil, 48, Color("ffd36a") if bereit else Color("b08a4a"), 6.0, true))
		_wurzel.add_child(ring)
		var st := _l(_wurzel, "SpezialText", Tx.t("Spezialangriff"), Vector2(28.5 * C, 162.5 * C + hoch))
		st.modulate = Color(1, 1, 1, maxf(halb, 0.6))
		st.pivot_offset = Vector2(0, st.get_minimum_size().y * 0.5)
		st.scale = Vector2.ONE * Werte.zahl("spezial.text_mass", 0.86)   # Platz für den Füllring links
		if markiert:   # markiert: goldener Rahmen und goldene Schrift (der nächste Angriff ist der Spezialangriff)
			st.add_theme_color_override("font_color", Color("ffe08a"))
			var rahmen := Panel.new()
			var sbx := StyleBoxFlat.new()
			sbx.bg_color = Color(1.0, 0.85, 0.4, 0.12)
			sbx.border_color = Color("ffd36a")
			sbx.set_border_width_all(4)
			sbx.set_corner_radius_all(14)
			rahmen.add_theme_stylebox_override("panel", sbx)
			rahmen.position = sp.position + Vector2(RAND, RAND) * 0.5
			rahmen.size = sp.size - Vector2(RAND, RAND)
			rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
			rahmen.set_meta("spezial_markiert", true)
			_wurzel.add_child(rahmen)
		# Antippen: markieren bzw. zurücknehmen (Netz.spezial → {t:"spezial", an}); gedrückt halten öffnet die Info-Blase (_input)
		var kb := Button.new()
		kb.flat = true
		kb.focus_mode = Control.FOCUS_NONE
		kb.position = sp.position
		kb.size = sp.size
		kb.set_meta("spezial_knopf", true)
		kb.disabled = not bereit
		kb.pressed.connect(func():
			if not _blase_war:
				Netz.spezial(not markiert))
		_wurzel.add_child(kb)
		var sb := Panel.new()
		sb.theme_type_variation = "Sbalken"
		var rb := mit_rand(Rect2(Vector2(100.1, 166.1) * C + Vector2(0, hoch), Vector2(56.9, 11.4) * C)).grow(-3.0)
		sb.position = rb.position
		sb.size = rb.size
		sb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sb.modulate = Color(1, 1, 1, maxf(halb, 0.6))
		_wurzel.add_child(sb)
		if energie > 0.0:   # Füllung der Energie (0–100 %)
			var fill := ColorRect.new()
			fill.color = Color("ffb84a") if energie >= Werte.zahl("spezial.schwelle", 50.0) else Color("8a6a3a")
			fill.position = rb.position + Vector2(6, 6)
			fill.size = Vector2((rb.size.x - 12.0) * energie / 100.0, rb.size.y - 12.0)
			fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
			_wurzel.add_child(fill)
		var sz := _l(_wurzel, "SpezialZahl", "%d %%" % roundi(energie), Vector2(100.1 * C, 166.1 * C + hoch + 1.0), 56.9 * C, HORIZONTAL_ALIGNMENT_CENTER)
		if energie > 0.0:   # auf der Füllung hell mit dunklem Rand, sonst unlesbar
			sz.add_theme_color_override("font_color", Color("fff3d2"))
			sz.add_theme_color_override("font_outline_color", Color("2a1a08"))
			sz.add_theme_constant_override("outline_size", 6)
		# kurz aufleuchten, wenn er gerade bereit geworden ist
		if bereit and _war_bereit == 0 and not markiert:
			sp.modulate = Color(1.8, 1.6, 1.1)
			ring.modulate = Color(1.8, 1.6, 1.1)
			sp.set_meta("aufleuchten", true)
			var tw := sp.create_tween().set_parallel(true)
			tw.tween_property(sp, "modulate", Color(1, 1, 1), Werte.zahl("spezial.leuchten_s", 0.6))
			tw.tween_property(ring, "modulate", Color(1, 1, 1), Werte.zahl("spezial.leuchten_s", 0.6))
		_war_bereit = 1 if bereit else 0
	else:
		_war_bereit = -1
	if _blase != null and is_instance_valid(_blase):
		_blase_fuellen()
	var kipp := Button.new()
	kipp.theme_type_variation = "Kipp"
	kipp.toggle_mode = true
	kipp.button_pressed = auto_lesen()
	kipp.focus_mode = Control.FOCUS_NONE
	var rk := mit_rand(Rect2(Vector2(12.4, 189.4) * C + Vector2(0, hoch), Vector2(152.8, 29.0) * C))
	kipp.position = rk.position
	kipp.size = rk.size
	_wurzel.add_child(kipp)
	var sw := TextureRect.new()
	sw.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	sw.stretch_mode = TextureRect.STRETCH_SCALE
	sw.size = Vector2(36.9 * C + 18.0, 19.9 * C + 18.0)
	sw.position = Vector2(RAND, RAND) + Vector2(6.6 * C, 4.6 * C) - Vector2(9, 9)
	sw.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kipp.add_child(sw)
	var setze := func(an: bool):
		sw.texture = load("res://hud/theme/kipp_schalter.png" if an else "res://hud/theme/kipp_schalter_aus.png")
	setze.call(kipp.button_pressed)
	kipp.toggled.connect(func(an): auto_speichern(an); setze.call(an))
	var kt := _l(kipp, "KippText", Tx.t("Autoangriff"), Vector2(RAND + 50.6 * C, RAND + 7.5 * C))
	kt.mouse_filter = Control.MOUSE_FILTER_IGNORE

static func _gegenstandsname(id: String) -> String:
	var g = Netz.gegenstand(id)
	if g is Dictionary and g.has("name"):
		return String(g["name"])
	return id.replace("_", " ").capitalize()

# ───── Spezialangriff: Zustand und Info-Blase (Build 120) ─────
var _spez_zustand: Dictionary = {}
var _spez_rect := Rect2()
var _war_bereit := -2      ## -2 = noch nie gezeichnet (kein Aufleuchten beim Öffnen), -1 = kein Spezial, 0 = nicht bereit, 1 = bereit
var _halten_ab := -1
var _blase: PanelContainer
var _blase_war := false

## Ladungen der angelegten Waffe (Daten je Exemplar: inventar.angelegtD.waffe.ladungen)
func _ladungen() -> int:
	var roh = Spielzustand.inventar.get("roh", {}) if Spielzustand.inventar is Dictionary else {}
	var ad = roh.get("angelegtD", {}) if roh is Dictionary else {}
	var d = ad.get("waffe") if ad is Dictionary else null
	return int(d.get("ladungen", 0)) if d is Dictionary else 0

## Name und Wirkung aus dem Gegenstandstext („… Spezialangriff NAME: WIRKUNG“)
static func spezial_text(waffe_id: String) -> Dictionary:
	var g = Netz.gegenstand(waffe_id) if waffe_id != "" else {}
	if not (g is Dictionary) or String(g.get("spezial", "")) == "":
		return {}
	var t := String(g.get("text", ""))
	var name := String(g["spezial"]).capitalize()
	var wirkung := ""
	var i := t.find("Spezialangriff ")
	if i >= 0:
		var rest := t.substr(i + 15)
		var k := rest.find(":")
		if k > 0:
			name = rest.substr(0, k).strip_edges()
			wirkung = rest.substr(k + 1).strip_edges()
	return {"id": String(g["spezial"]), "name": name, "wirkung": wirkung}

## Zustand des Knopfs: {zeigen, bereit, energie, markiert, grund, name, wirkung, ladungen, admin}
static func spezial_zustand(waffe_id: String, spz: Dictionary, spez_an: bool, ladungen: int, admin: bool) -> Dictionary:
	var T := spezial_text(waffe_id)
	var energie: float = clampf(float(spz.get("energie", 0.0)), 0.0, 100.0)
	var kann := bool(spz.get("kann", false))
	var markiert := kann and bool(spz.get("markiert", false))
	var schwelle := Werte.zahl("spezial.schwelle", 50.0)
	var grund := ""
	if not kann:
		grund = _st("nicht_geladen") if ladungen <= 0 and not admin else _st("geht_nicht")
	elif energie < schwelle and not markiert:
		grund = _st("zu_wenig") % [roundi(energie), roundi(schwelle)]
	return {"zeigen": spez_an and not T.is_empty(), "bereit": kann and grund == "", "energie": energie, "markiert": markiert, "grund": grund,
		"name": T.get("name", ""), "wirkung": T.get("wirkung", ""), "ladungen": ladungen, "admin": admin}

## Texte der Blase (nachladbar „spezial.texte“, „Deutsch | English“)
const TEXTE := {"kosten": "Kosten: %d %% Energie | Cost: %d %% energy", "ladungen": "Ladungen der Waffe: %d | Weapon charges: %d",
	"admin": "Admin-Welt: geht ohne Ladung | Admin world: no charges needed", "nicht_geladen": "Waffe nicht geladen – am Bindestein aufladen | Weapon not charged – charge it at a binding stone",
	"geht_nicht": "Gerade nicht möglich | Not possible right now", "zu_wenig": "Zu wenig Energie (%d %% von %d %%) | Not enough energy (%d %% of %d %%)",
	"bereit": "Bereit – antippen für den nächsten Angriff | Ready – tap for your next attack"}
static func _st(k: String) -> String:
	var t: Dictionary = Werte.wert("spezial.texte", {}) if Werte.wert("spezial.texte", {}) is Dictionary else {}
	var s := Tx.wahl(String(t.get(k, TEXTE[k])))
	return s

func _input(ev: InputEvent) -> void:
	var gedrueckt := false
	var los := false
	var p := Vector2.ZERO
	if ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		gedrueckt = ev.pressed; los = not ev.pressed; p = ev.position
	elif ev is InputEventScreenTouch:
		gedrueckt = ev.pressed; los = not ev.pressed; p = ev.position
	else:
		return
	if gedrueckt:
		_blase_war = false
		if _spez_rect.size != Vector2.ZERO and _wurzel != null and is_instance_valid(_wurzel) and Rect2(_wurzel.get_global_transform() * _spez_rect.position, _spez_rect.size * _wurzel.get_global_transform().get_scale()).has_point(p):
			var ab := Time.get_ticks_msec()
			_halten_ab = ab
			await get_tree().create_timer(Werte.zahl("spezial.halten_s", 0.45)).timeout
			if _halten_ab == ab:
				blase_zeigen()
	elif los:
		_halten_ab = -1
		if _blase != null and is_instance_valid(_blase):
			_blase_war = true
			_blase.queue_free()
			_blase = null

func blase_zeigen() -> void:
	if _spez_zustand.is_empty() or not bool(_spez_zustand.get("zeigen", false)):
		return
	if _blase == null or not is_instance_valid(_blase):
		_blase = PanelContainer.new()
		_blase.name = "SpezialBlase"
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.09, 0.06, 0.03, 0.96)
		sb.border_color = Color("c9a45a")
		sb.set_border_width_all(3)
		sb.set_corner_radius_all(12)
		sb.set_content_margin_all(18)
		_blase.add_theme_stylebox_override("panel", sb)
		_blase.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_blase.z_index = 50
		add_child(_blase)
	_blase_fuellen()

func _blase_fuellen() -> void:
	for c in _blase.get_children():
		c.queue_free()
	var Z := _spez_zustand
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 6)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_blase.add_child(v)
	var zeile := func(t: String, farbe: Color, gr: int):
		var l := Label.new()
		l.text = t
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = 150.0 * 3.0
		l.add_theme_color_override("font_color", farbe)
		l.add_theme_font_size_override("font_size", gr)
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		v.add_child(l)
	zeile.call(String(Z["name"]), Color("ffd36a"), 34)
	if String(Z["wirkung"]) != "":
		zeile.call(String(Z["wirkung"]), Color("f1e3c2"), 26)
	var k := int(Werte.zahl("spezial.kosten", 50.0))
	zeile.call(_st("kosten").replace("%d", str(k)).replace("%%", "%"), Color("d9c49a"), 26)
	zeile.call(_st("admin") if bool(Z["admin"]) else _st("ladungen").replace("%d", str(int(Z["ladungen"]))), Color("d9c49a"), 26)
	if String(Z["grund"]) != "":
		zeile.call(String(Z["grund"]), Color("ff8a6a"), 26)
	else:
		zeile.call(_st("bereit"), Color("9fe08a"), 26)
	# über dem Spezial-Feld, im Fenster
	await get_tree().process_frame
	if _blase == null or not is_instance_valid(_blase) or _wurzel == null or not is_instance_valid(_wurzel):
		return
	_blase.size = _blase.get_combined_minimum_size()
	var oben: Vector2 = get_global_transform().affine_inverse() * (_wurzel.get_global_transform() * _spez_rect.position)
	_blase.position = Vector2(clampf(oben.x, 0.0, maxf(size.x - _blase.size.x, 0.0)), maxf(oben.y - _blase.size.y - 12.0, 0.0))

