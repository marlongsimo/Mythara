extends Control
## XP-Drops wie im Live-Spiel (skills.ts xpDrops/berufDrop, #ez-xpdrops): nach jedem Zuwachs steigt „Symbol +N“ oben in der Mitte auf
## (1,8 s: einblenden mit 14 px Anstieg, dann 46 px aufsteigen und verblassen). Liest Spielzustand.held.skills / held.berufe (XP) und vergleicht
## mit dem vorigen Stand; der erste Stand (Laden/Anmeldung) zeigt nichts. Abschaltbar in den Einstellungen („XP-Drops anzeigen“). Besitzer: HUD.
const DAUER := 1.8
const CHAT_MASS := 1.5   # wie hud.gd
var _skills: Dictionary = {}
var _berufe: Dictionary = {}
var _hat := false
var _held_id := ""

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_to_group("dauer")
	Spielzustand.held_geaendert.connect(_geprueft)

func _an() -> bool:
	var cf := ConfigFile.new()
	if cf.load("user://hud_einstellungen.cfg") == OK:
		return bool(cf.get_value("anzeige", "drops", true))
	return true

func _geprueft() -> void:
	var h: Dictionary = Spielzustand.held
	if h.is_empty():
		return
	var id := str(h.get("id", ""))
	var s: Dictionary = h.get("skills", {}) if h.get("skills") is Dictionary else {}
	var b: Dictionary = h.get("berufe", {}) if h.get("berufe") is Dictionary else {}
	if not _hat or id != _held_id:   # erster Stand oder anderer Held: nur merken
		_hat = not (s.is_empty() and b.is_empty())   # Held ohne Skill-/Berufsstand (kommt erst mit der nächsten Meldung): noch keine Basis
		if not _hat:
			_held_id = id
			return
		_held_id = id
		_skills = s.duplicate()
		_berufe = b.duplicate()
		return
	var neu: Array = []   # [[schluessel, anzahl, ist_beruf]]
	for k in GhBau.SKILLS:
		if not _skills.has(k):
			continue   # Wert war noch nicht bekannt: erster Stand ist Basis, kein Zuwachs (Fehlerliste F-B)
		var d := float(s.get(k, 0)) - float(_skills.get(k, 0))
		if d > 0.0:
			neu.append([k, d, false])
	for k in GhBau.BERUFE:
		if not _berufe.has(k):
			continue
		var d := float(b.get(k, 0)) - float(_berufe.get(k, 0))
		if d > 0.0:
			neu.append([k, d, true])
	for k in s:
		_skills[k] = s[k]
	for k in b:
		_berufe[k] = b[k]
	if not neu.is_empty() and _an():
		_zeigen(neu)

func _zeigen(neu: Array) -> void:
	var hud := get_parent() as Skala
	var nb: Rect2 = hud.nutzbar() if hud else Rect2(Vector2.ZERO, size)
	var zeile := HBoxContainer.new()
	zeile.add_theme_constant_override("separation", 14)
	zeile.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for e in neu:
		var h := HBoxContainer.new()
		h.add_theme_constant_override("separation", 4)
		h.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var ic := TextureRect.new()
		ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ic.texture = GhBau.zeichen(String(e[0]))
		ic.custom_minimum_size = Vector2(26, 26)
		h.add_child(ic)
		var l := Label.new()
		l.text = "+%d" % int(round(e[1]))
		l.add_theme_font_override("font", GhBau.cinzel_fett())
		l.add_theme_font_size_override("font_size", 17)
		l.add_theme_color_override("font_color", Color("fff3c8"))
		l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
		l.add_theme_constant_override("outline_size", 4)
		h.add_child(l)
		zeile.add_child(h)
	add_child(zeile)
	var mass := 2.4
	zeile.scale = Vector2(mass, mass)
	var breite := zeile.get_combined_minimum_size().x * mass
	var x := nb.position.x + (nb.size.x - breite) * 0.5
	x = maxf(x, nb.position.x + 416.0 * 1.654 + 16.0)   # nie hinter dem Chat (oben links, 416 CSS-Einheiten × S_CSS breit)
	x = minf(x, nb.end.x - breite - 8.0)
	var y := nb.position.y + 64.0
	zeile.position = Vector2(x, y + 14.0)
	zeile.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(zeile, "modulate:a", 1.0, DAUER * 0.12)
	tw.parallel().tween_property(zeile, "position:y", y, DAUER * 0.12)
	tw.tween_property(zeile, "modulate:a", 0.0, DAUER * 0.88)
	tw.parallel().tween_property(zeile, "position:y", y - 46.0, DAUER * 0.88)
	tw.tween_callback(zeile.queue_free)
