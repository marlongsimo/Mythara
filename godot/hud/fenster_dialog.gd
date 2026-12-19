extends Control
## Gesprächsfenster mit NPCs, Nachbau von #ez-gespraech (index.html, body.leder) und dialog.ts.
## Festes Fenster an der Stelle und in der Größe des Chat-Kastens im Live-Spiel (Leder 566×205 ab 14/14; mit Ringen 580×219 ab 7/7); langer Text in Seiten mit „Weiter“, nichts scrollbar,
## Antworten in Seiten mit „Mehr“. Klick/Leertaste/Enter = weiter, 1–9 = Antwort, Esc = beenden.
## Öffnen: hud.fenster_oeffnen("dialog", "dialog", daten). `daten` (Dictionary, alles optional):
##   npc: String            Kennung des Sprechers (für Netz.dialog_antwort)
##   zeilen: Array          [{wer: "Jori", text: "…"}, …] – eine Aussage nach der anderen; wer == "Du" = eigener Held (Bildnis rechts)
##   antworten: Array       [{id: "a", text: "…"}, …] – erscheinen nach der letzten Aussage
##   bild: Texture2D|String Kopfbild der Figur (res://-Pfad oder Name unter hud/bilder); bild_du: Kopfbild des eigenen Helden
##   bilder: Dictionary     Sprecher → Kopfbild (hat Vorrang vor bild)
##   Ohne diese Angaben: Kopfbild aus hud/bilder/kopf/<art>.png (Köpfe der 3D-Figuren wie kopfbild.ts; erzeugt mit hud/test/kopfbilder.gd).
##   Zuordnung wie im Live-Spiel: Sprechername (wer) → Figur in netz/npcs.json → Modell (art); sonst über npc (Kennung); „Du“ = Heldenfigur nach Geschlecht.
##   bei_wahl: Callable     (id) -> Array von Zeilen | "zu" – Gespräch ohne Server (Händler); sonst geht die Wahl an den Server
## Server-Nachrichten {npc, dialog?: {zeilen, antworten}, zeilen?, ende?} nimmt nachricht(m) entgegen (= dialog.ts aufnehmen()).
## Aktionen über Netz.dialog_antwort(npc, id) und Netz.dialog_zu() (nur wenn vorhanden); außerdem Signale antwort(npc, id) und schliessen.
## Liest sonst Spielzustand.dialog (Dictionary im selben Format), falls vorhanden. Besitzer: HUD (Fenster dialog).
signal schliessen
signal antwort(npc: String, id: String)
static func titel() -> String: return "Gespräch"
## Größe in CSS-Punkten: mehr Platz (Nutzer 16.12.), nachladbar (netz/einstellungen.json „dialog.groesse“)
static func groesse() -> Vector2:
	var g: Array = Werte.liste("dialog.groesse", [420, 172])
	return Vector2(float(g[0]), float(g[1])) if g.size() >= 2 else Vector2(420, 172)
static func direkt() -> bool: return true                      # kein Leder-Fensterrahmen: das HUD setzt das Gespräch an die Stelle des Chats (hud.gd _direkt_oeffnen)
## Hinweis: eine Funktion „position“ ginge in einem Control-Skript nicht (Name der Eigenschaft); das Fenster setzt seinen Platz selbst (_ready).
static func fenster_position(_hud: Vector2) -> Vector2: return Vector2(7, 7)

const RAND := 3.0                 # Abstand Abschnitt → Kasten (CSS-Punkte)
var PAD_O := clampf(Werte.zahl("dialog.pad_o", 10.0), 4.0, 16.0)               # .kasten padding: oben/unten 10, links 12, rechts 40
var PAD_L := clampf(Werte.zahl("dialog.pad_l", 12.0), 6.0, 24.0)
var PAD_R := clampf(Werte.zahl("dialog.pad_r", 34.0), 30.0, 54.0)
const F := 7.0                    # --f der Bildnisrahmen
var BILD := clampf(Werte.zahl("dialog.bild", 84.0), 50.0, 96.0)
var GAP := clampf(Werte.zahl("dialog.gap", 12.0), 4.0, 20.0)
## Schrift (Nutzer 16.12.: kleiner, auf dem iPhone noch gut lesbar – 12 CSS-Punkte, Zeilenhöhe 1,35)
## Schrift und Bildnis nachladbar (netz/einstellungen.json „dialog.*“); Standard: Schrift 12, Zeilenhöhe 1,35, ohne Bildnis (Nutzer 16.12.)
var FS := Werte.ganz("dialog.schrift", 12)
var LH := float(Werte.ganz("dialog.schrift", 12)) * Werte.zahl("dialog.zeilenhoehe", 1.35)
var MIT_BILD := Werte.an("dialog.npc_bild", false)
const C_TEXT := Color("f3e3b5")
const C_NAME := Color("ffd36a")
const C_ICH := Color("cdb98a")
const C_SEITEN := Color("a9946a")
const C_GOLD := Color("c99a3c")
static var _merk: Dictionary = {}   # überlebt den Neuaufbau des HUD (Größenänderung)

var daten: Dictionary = {}
var _npc := ""
var _schlange: Array = []
var _wahl = null                    # Array von Antworten oder null
var _wartet := false
var _seiten: Array = [""]
var _seite := 0
var _seiten_fuer = null
var _wseiten: Array = [[]]
var _wseite := 0
var _lf: Control
var _w: Control                     # Inhalt (wird bei jeder Aussage neu gebaut)
var _text_l: Label
var _seiten_l: Label
var _weiter_l: Control
var _hover := false
var _bei_wahl = null
var _bilder: Dictionary = {}
var _chat_teile: Array = []

## Womit das Fenster startet: übergebene Daten, sonst das laufende Gespräch (Spielzustand.dialog). Das gemerkte Gespräch (_merk, überlebt den
## Neuaufbau des HUD) gilt nur, wenn es zum selben NPC gehört – sonst kam nach Fenna beim Tipp auf Udo wieder Fennas Gespräch (Build 114, Osthof).
static func start_daten(gegeben: Dictionary, merk: Dictionary, laufend) -> Dictionary:
	if not gegeben.is_empty():
		return gegeben
	var lf: Dictionary = laufend if laufend is Dictionary else {}
	if lf.get("ende", false):
		lf = {}
	if not merk.is_empty() and (lf.is_empty() or String(lf.get("npc", "")) == String(merk.get("npc", ""))):
		return merk
	return lf

func npc() -> String:
	return _npc

func _exit_tree() -> void:
	# Fenster zu, ohne dass das HUD neu aufgebaut wird (Tipp in die Welt, anderes Fenster, Laufen): nichts mehr merken
	if not _hud_neu() and String(_merk.get("npc", "")) == _npc:   # ein schon geöffnetes neues Gespräch (anderer NPC) bleibt gemerkt
		_merk = {}

func _hud_neu() -> bool:
	var n := get_parent()
	while n != null:
		if "baut" in n:
			return bool(n.get("baut"))
		n = n.get_parent()
	return false

func _ready() -> void:
	theme = Riftmere.theme()
	size = groesse()
	clip_contents = false
	daten = start_daten(daten, _merk, Spielzustand.get("dialog"))
	if daten.get("dialog") is Dictionary:   # Serverformat {npc, dialog: {zeilen, antworten}} (oben stehen sie erst seit Hotfix #608)
		daten = daten.duplicate()
		for k in ["zeilen", "antworten"]:
			if not daten.has(k) and (daten["dialog"] as Dictionary).has(k):
				daten[k] = daten["dialog"][k]
	_merk = daten
	_npc = String(daten.get("npc", ""))
	_bilder = daten.get("bilder", {}).duplicate()
	if daten.has("bild"):
		_bilder["__npc"] = daten["bild"]
	if daten.has("bild_du"):
		_bilder["Du"] = daten["bild_du"]
	_bei_wahl = daten.get("bei_wahl", null)
	_schlange = daten.get("zeilen", []).duplicate()
	var a = daten.get("antworten", [])
	_wahl = a.duplicate() if a is Array and a.size() > 0 else null
	var px := Control.new()      # Bildpunkt-Ebene (3 × CSS-Punkt) für die Theme-Bilder aus dem Original
	px.scale = Vector2(1.0 / 3.0, 1.0 / 3.0)
	px.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(px)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "DlgKasten"
	rahmen.position = Vector2(RAND - 12.0, RAND - 12.0) * 3.0
	rahmen.size = Vector2(_kasten().size.x + 24.0, _kasten().size.y + 24.0) * 3.0
	rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	px.add_child(rahmen)
	_w = Control.new()
	_w.size = size
	_w.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_w)
	mouse_filter = Control.MOUSE_FILTER_STOP
	gui_input.connect(_klick)
	mouse_entered.connect(func(): _hover = true; _hover_neu())
	mouse_exited.connect(func(): _hover = false; _hover_neu())
	_zeichnen.call_deferred()

# ── Zustand wie dialog.ts ──
func _zeigt_wahl() -> bool:
	return _wahl != null and _schlange.is_empty()

## Server-Nachricht aufnehmen: Aussagen hinten an die Schlange, danach die Antworten (oder Ende)
func nachricht(m: Dictionary) -> void:
	if m.has("dialog") and m["dialog"] is Dictionary:
		_npc = String(m.get("npc", _npc))
	if m.get("ende", false) and not m.has("zeilen"):
		if not _wartet:
			beenden(false)
			return
	var eigene: Array = _schlange.slice(0, 1) if _wartet else []
	_wartet = false
	var neu: Array = []
	if m.has("zeilen"):
		neu = m["zeilen"]
	elif m.has("dialog"):
		neu = m["dialog"].get("zeilen", [])
	_schlange = eigene + neu
	_wahl = m["dialog"].get("antworten", null) if (m.has("dialog") and not m.get("ende", false)) else null
	if _schlange.is_empty() and _wahl == null:
		beenden(false)
		return
	_zeichnen()

func beenden(melden := true) -> void:
	if melden and not _npc.begins_with("lokal:") and _npc != "":
		if Netz.has_method("dialog_zu"):
			Netz.call("dialog_zu")
	_merk = {}
	schliessen.emit()

func _weiter() -> void:
	if _wartet:
		return
	if _seite < _seiten.size() - 1:
		_seite += 1
		_seite_zeigen()
		return
	if _schlange.size() > 1 or (_schlange.size() == 1 and _wahl != null):
		_schlange.pop_front()
		_zeichnen()
		return
	beenden(false)

func _waehlen(id: String) -> void:
	var a = null
	for x in _wahl:
		if String(x.get("id", "")) == id:
			a = x
	if a == null:
		return
	var rx := RegEx.create_from_string("\\s*\\([^)]*\\)\\s*$")
	var eigener := rx.sub(String(a.get("text", "")), "")
	if _bei_wahl != null:
		var r = (_bei_wahl as Callable).call(id)
		if r is String:
			beenden(false)
			return
		_wahl = null
		_bei_wahl = null
		_schlange = [{"wer": "Du", "text": String(a.get("text", ""))}] + (r as Array)
		_zeichnen()
		return
	_wahl = null
	_wartet = true
	_schlange = [{"wer": "Du", "text": eigener}]
	_zeichnen()
	antwort.emit(_npc, id)
	if Netz.has_method("dialog_antwort"):
		Netz.call("dialog_antwort", _npc, id)

func _klick(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		FZier.verbraucht()   # sonst landet der Tipp in der Welt
		if not _zeigt_wahl():
			_weiter()

func _input(e: InputEvent) -> void:
	if not is_visible_in_tree() or not (e is InputEventKey) or not e.pressed or e.echo:
		return
	var k := e as InputEventKey
	if k.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		beenden(true)
		return
	if _zeigt_wahl():
		var n := k.keycode - KEY_1
		if n >= 0 and n <= 8 and n < _wahl.size():
			get_viewport().set_input_as_handled()
			_waehlen(String(_wahl[n].get("id", "")))
		elif (k.keycode == KEY_SPACE or k.keycode == KEY_ENTER) and _wseiten.size() > 1:
			get_viewport().set_input_as_handled()
			_mehr()
		return
	if k.keycode == KEY_SPACE or k.keycode == KEY_ENTER:
		get_viewport().set_input_as_handled()
		_weiter()

# ── Zeichnen ──
## dunkle Füllung des Kastens (::before: inset 1.5, Verlauf #261d12 → #16100a, Ecken 14) und gestrichelte Naht (outline 2px, Abstand 8)
func _rahmen_zeichnen(c: Control) -> void:
	var K := _kasten().grow(-1.5)
	var r := 12.5
	var pts := PackedVector2Array()
	var farben := PackedColorArray()
	var oben := Color("261d12")
	var unten := Color("16100a")
	for ecke in 4:
		var mitte := Vector2(K.end.x - r, K.position.y + r)
		match ecke:
			1: mitte = Vector2(K.end.x - r, K.end.y - r)
			2: mitte = Vector2(K.position.x + r, K.end.y - r)
			3: mitte = Vector2(K.position.x + r, K.position.y + r)
		for i in 9:
			var w := (ecke * 90.0 + i * 10.0 - 90.0) * PI / 180.0
			var p := mitte + Vector2(cos(w), sin(w)) * r
			pts.append(p)
			farben.append(oben.lerp(unten, clampf((p.y - K.position.y) / K.size.y, 0.0, 1.0)))
	c.draw_polygon(pts, farben)
	# Naht
	var N := _kasten().grow(-7.0)
	var rn := 8.5
	var pfad := PackedVector2Array()
	var cs := [Vector2(N.end.x - rn, N.position.y + rn), Vector2(N.end.x - rn, N.end.y - rn), Vector2(N.position.x + rn, N.end.y - rn), Vector2(N.position.x + rn, N.position.y + rn)]
	for ecke in 4:
		for i in 7:
			var w := (ecke * 90.0 + i * 15.0 - 90.0) * PI / 180.0
			pfad.append(cs[ecke] + Vector2(cos(w), sin(w)) * rn)
	pfad.append(pfad[0])
	var s := 0.0
	var strich := PackedVector2Array()
	var naht := Color("ecd08e")
	for i in range(1, pfad.size()):
		var a := pfad[i - 1]
		var b := pfad[i]
		var l := a.distance_to(b)
		var n := maxi(1, int(ceil(l)))
		for k in n:
			var q := a.lerp(b, float(k) / n)
			var an := fmod(s + float(k) * l / n, 10.0) < 6.0
			if an:
				strich.append(q)
			elif strich.size() > 1:
				c.draw_polyline(strich, naht, 1.8, true)
				strich = PackedVector2Array()
			else:
				strich = PackedVector2Array()
		s += l
	if strich.size() > 1:
		c.draw_polyline(strich, naht, 1.8, true)

func _kasten() -> Rect2:
	return Rect2(RAND, RAND, size.x - 2 * RAND, size.y - 2 * RAND)

func _bildnis(wer: String) -> Texture2D:
	var v = _bilder.get(wer, _bilder.get("__npc", null) if wer != "Du" else null)
	var t := FZier.tex_aus(v)
	return t if t else kopf_fuer(wer, _npc)

static var _npcs: Dictionary = {}

## Kopfbild eines Sprechers: wer = Name im Gespräch („Du“ = eigener Held), npc = Kennung der Figur (z. B. „jori“, „laden_waffen“)
static func kopf_fuer(wer: String, npc := "") -> Texture2D:
	if _npcs.is_empty():
		var d = JSON.parse_string(FileAccess.get_file_as_string("res://netz/npcs.json"))
		_npcs = d if d is Dictionary else {"": {}}
	var art := ""
	if wer == "Du":
		var h = Spielzustand.get("held")
		var a = h.get("aussehen", {}) if h is Dictionary else {}
		art = "held5frau" if a is Dictionary and a.get("g", "mann") == "frau" else "held5mann"
	else:
		var id := npc.get_slice(":", 1) if ":" in npc else npc
		for k in _npcs:
			var n = _npcs[k]
			if n is Dictionary and wer != "" and (n.get("name", "") == wer or String(n.get("name", "")).ends_with(" " + wer) or String(n.get("name", "")).begins_with(wer + " ")):
				art = String(n.get("art", ""))
				break
		if art == "" and _npcs.has(id):
			art = String(_npcs[id].get("art", ""))
	if art == "":
		return null
	var p := "res://hud/bilder/kopf/%s.png" % art.replace(".", "_")
	return load(p) if ResourceLoader.exists(p) else null

func _zeichnen() -> void:
	for k in _w.get_children():
		_w.remove_child(k)
		k.queue_free()
	_text_l = null
	_seiten_l = null
	_weiter_l = null
	var K := _kasten()
	if _zeigt_wahl():
		_zeichne_wahl(K)
	else:
		if _schlange.is_empty():
			beenden(false)
			return
		_zeichne_aussage(K)
	_zu_knopf(K)

func _zu_knopf(K: Rect2) -> void:
	var px := Control.new()
	px.scale = Vector2(1.0 / 3.0, 1.0 / 3.0)
	px.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_w.add_child(px)
	var b := Button.new()
	b.theme_type_variation = "DlgZu"
	b.text = "✕"
	b.focus_mode = Control.FOCUS_NONE
	b.position = Vector2(K.end.x - 8.0 - 26.0 - 3.0, K.position.y + 8.0 - 3.0) * 3.0
	b.size = Vector2(32.0, 32.0) * 3.0
	b.pressed.connect(func(): beenden(true))
	b.tooltip_text = Tx.t("Gespräch beenden")
	px.add_child(b)

func _zeichne_aussage(K: Rect2) -> void:
	var z: Dictionary = _schlange[0]
	var wer := String(z.get("wer", ""))
	var ich := wer == "Du"
	var inn := Rect2(K.position.x + PAD_L, K.position.y + PAD_O, K.size.x - PAD_L - PAD_R, K.size.y - 2 * PAD_O)
	# Bildnis (84×84, Fase 7, Gold #8a6a3a, innen radial #3a2c16 → #120d08) – nur mit MIT_BILD
	var bild_b := BILD + GAP if MIT_BILD else 0.0
	var bx := inn.end.x - BILD if ich else inn.position.x
	var by := inn.position.y + (inn.size.y - BILD) * 0.5
	var pxb := Control.new()
	pxb.scale = Vector2(1.0 / 3.0, 1.0 / 3.0)
	pxb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pxb.visible = MIT_BILD
	_w.add_child(pxb)
	var bp := Panel.new()
	bp.theme_type_variation = "DlgBild"
	bp.position = Vector2(bx - 3.0, by - 3.0) * 3.0
	bp.size = Vector2(BILD + 6.0, BILD + 6.0) * 3.0
	bp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pxb.add_child(bp)
	var tex := _bildnis(wer) if MIT_BILD else null
	if tex:
		var r := TextureRect.new()
		r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		r.texture = tex
		r.position = Vector2(bx + 2.0, by + 2.0)
		r.size = Vector2(80, 80)
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_w.add_child(r)
	# Mitte: Name, Text, Fuß
	var mx := inn.position.x if ich else inn.position.x + bild_b
	var mb := inn.size.x - bild_b + 3.0   # 3 px Luft: der Browser lässt „Korn,“ noch in die Zeile
	var ausr := HORIZONTAL_ALIGNMENT_RIGHT if ich else HORIZONTAL_ALIGNMENT_LEFT
	var fsn := Werte.ganz("dialog.schrift_name", 13)
	var f_name := FZier.mit_abstand(FZier.cinzel(), fsn, 0.04)
	var nh := f_name.get_height(fsn)
	FZier.text(_w, Tx.t("Du") if ich else Tx.t(wer), Vector2(mx, inn.position.y), f_name, fsn, C_ICH if ich else C_NAME, mb, ausr).custom_minimum_size.x = mb
	var f_text := _f_text()
	var lh := LH
	var fuss_h := 14.0
	var ty := inn.position.y + nh + 2.0
	var th := inn.end.y - (fuss_h + 2.0) - 4.0 - ty
	_text_l = FZier.text(_w, "", Vector2(mx, ty), f_text, FS, C_TEXT, mb, ausr, lh)
	_text_l.size = Vector2(mb, th)
	_text_l.clip_text = false
	_text_l.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	var txt := Tx.t(String(z.get("text", "")))
	if _seiten_fuer != z:
		_seiten = _paginieren(txt, f_text, mb, th, lh)
		_seite = 0
		_seiten_fuer = z
	# Fuß: links „1/3“, rechts „Weiter ▸“
	var fy := inn.end.y - fuss_h
	_seiten_l = FZier.text(_w, "", Vector2(mx, fy + 1.0), FZier.inter_fett(), 11, C_SEITEN, mb)
	var f_weiter := FZier.mit_abstand(FZier.cinzel(), 11, 0.05)
	_weiter_l = Control.new()
	_weiter_l.position = Vector2(mx, fy)
	_weiter_l.size = Vector2(mb, fuss_h)
	_weiter_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_w.add_child(_weiter_l)
	var wt: String = "…" if _wartet else Tx.t("Weiter")
	_weiter_l.draw.connect(func():
		var farbe := Color("ffe08a") if _hover else C_GOLD
		var bw := f_weiter.get_string_size(wt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
		var tri := 6.0
		var gesamt := bw + 4.0 + tri
		var x0 := mb - gesamt
		_weiter_l.draw_string(f_weiter, Vector2(x0, f_weiter.get_ascent(11) + 1.0), wt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, farbe)
		FZier.dreieck_rechts(_weiter_l, x0 + bw + 4.0, fuss_h * 0.5 + 0.5, 7.0, farbe))
	_seite_zeigen()

func _hover_neu() -> void:
	if _weiter_l:
		_weiter_l.queue_redraw()

func _f_text() -> Font:
	return FZier.inter()

func _seite_zeigen() -> void:
	if _text_l:
		_text_l.text = String(_seiten[_seite]) if _seite < _seiten.size() else ""
	if _seiten_l:
		_seiten_l.text = "%d/%d" % [_seite + 1, _seiten.size()] if _seiten.size() > 1 else ""

## Langer Text: in Seiten teilen, an Satzgrenzen (passt ein Satz allein nicht, an Wortgrenzen); gemessen mit der echten Schrift
func _paginieren(text: String, f: Font, breite: float, hoehe: float, lh: float) -> Array:
	var passt := func(x: String) -> bool: return FZier.zeilen(x, f, FS, breite) * lh <= hoehe + 1.0
	if passt.call(text):
		return [text]
	var rx := RegEx.create_from_string("[^.!?…]+[.!?…]+[\"“”»«)]*\\s*|[^.!?…]+$")
	var saetze: Array = []
	for m in rx.search_all(text):
		var s := m.get_string().strip_edges()
		if s != "":
			saetze.append(s)
	if saetze.is_empty():
		saetze = [text]
	var aus: Array = []
	var cur := ""
	for satz in saetze:
		var cand: String = (cur + " " + satz) if cur != "" else satz
		if passt.call(cand):
			cur = cand
			continue
		if cur != "":
			aus.append(cur)
			cur = ""
		if passt.call(satz):
			cur = satz
			continue
		for w in String(satz).split(" ", false):
			var c2: String = (cur + " " + w) if cur != "" else w
			if passt.call(c2):
				cur = c2
				continue
			if cur != "":
				aus.append(cur)
			cur = w
	if cur != "":
		aus.append(cur)
	return aus if not aus.is_empty() else [text]

# ── Antworten ──
func _zeichne_wahl(K: Rect2) -> void:
	var inn := Rect2(K.position.x + PAD_L, K.position.y + PAD_O, K.size.x - PAD_L - PAD_R, K.size.y - 2 * PAD_O)
	var fuss_h := 16.0
	var liste_h := inn.size.y - fuss_h - 3.0
	var breite := inn.size.x
	# Höhen messen (Stufe 0 normal, 1 „eng“, 2 „enger“)
	var f_a := _f_text()
	var hoehen: Array = []
	var stufen: Array = []
	for a in _wahl.size():
		var s := _antwort_stufe(String(Tx.t(String(_wahl[a].get("text", "")))), a, breite, liste_h)
		stufen.append(s)
		hoehen.append(_antwort_hoehe(String(Tx.t(String(_wahl[a].get("text", "")))), a, breite, s))
	_wseiten = []
	var cur: Array = []
	var y := 0.0
	var top0 := 0.0
	for i in _wahl.size():
		var unten := y + float(hoehen[i])
		if not cur.is_empty() and unten - top0 > liste_h + 1.0:
			_wseiten.append(cur)
			cur = []
			y = 0.0
		if cur.is_empty():
			top0 = y
		cur.append(i)
		y += float(hoehen[i]) + 4.0
	if not cur.is_empty():
		_wseiten.append(cur)
	if _wseiten.is_empty():
		_wseiten = [[]]
	_wseite = clampi(_wseite, 0, _wseiten.size() - 1)
	var yy := inn.position.y
	for i in _wseiten[_wseite]:
		var h := float(hoehen[i])
		_antwort_knopf(Rect2(inn.position.x, yy, breite, h), i, int(stufen[i]))
		yy += h + 4.0
	# Fuß: Titel links, Seitenzahl, „Mehr ▸“
	var fy := inn.end.y - fuss_h
	var f_t := FZier.mit_abstand(FZier.cinzel(), 11, 0.05)
	FZier.text(_w, Tx.t("Wähle eine Antwort"), Vector2(inn.position.x, fy + 1.0), f_t, 11, C_NAME, inn.size.x, HORIZONTAL_ALIGNMENT_LEFT)   # Original: .wahl .fuss .titel links
	if _wseiten.size() > 1:
		var mehr := Control.new()
		mehr.position = Vector2(inn.end.x - 70.0, fy - 2.0)
		mehr.size = Vector2(70.0, fuss_h + 4.0)
		var f_m := FZier.mit_abstand(FZier.cinzel(), 11, 0.05)
		var mt := Tx.t("Mehr")
		var hv := [false]
		mehr.draw.connect(func():
			var farbe := Color("ffe08a") if hv[0] else C_GOLD
			var bw := f_m.get_string_size(mt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x
			var x0 := 70.0 - (bw + 4.0 + 6.0)
			mehr.draw_string(f_m, Vector2(x0, f_m.get_ascent(11) + 3.0), mt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11, farbe)
			FZier.dreieck_rechts(mehr, x0 + bw + 4.0, 10.0, 7.0, farbe))
		mehr.mouse_entered.connect(func(): hv[0] = true; mehr.queue_redraw())
		mehr.mouse_exited.connect(func(): hv[0] = false; mehr.queue_redraw())
		FZier.klickbar(mehr, _mehr)
		_w.add_child(mehr)
		var n := FZier.text(_w, "%d/%d" % [_wseite + 1, _wseiten.size()], Vector2(inn.end.x - 70.0 - 40.0, fy + 1.0), FZier.inter_fett(), 11, C_SEITEN, 36.0, HORIZONTAL_ALIGNMENT_RIGHT)
		n.size.x = 36.0

func _mehr() -> void:
	_wseite = (_wseite + 1) % _wseiten.size()
	_zeichnen()

func _antwort_masse(stufe: int) -> Dictionary:
	# normal: Padding 6/10, 14 px; eng: 3/8, 12 px, 1.2; enger: 2/6, 11 px, 1.15, Abstand 5
	match stufe:
		1: return {"py": 3.0, "px": 8.0, "fs": 12, "lh": 12.0 * 1.2, "gap": 8.0}
		2: return {"py": 2.0, "px": 6.0, "fs": 11, "lh": 11.0 * 1.15, "gap": 5.0}
		_: return {"py": Werte.zahl("dialog.antwort_rand", 3.5), "px": clampf(Werte.zahl("dialog.antwort_seite", 8.0), 3.0, 14.0), "fs": FS, "lh": float(FS) * 1.25, "gap": clampf(Werte.zahl("dialog.antwort_abstand", 6.0), 2.0, 10.0)}   # kompakte Liste (Nutzer 16.12.)

func _antwort_hoehe(t: String, i: int, breite: float, stufe: int) -> float:
	var m := _antwort_masse(stufe)
	var f := _f_text()
	var fs: int = m["fs"]
	var lh: float = m["lh"] if float(m["lh"]) > 0.0 else f.get_height(fs)
	var nummer_b: float = maxf(14.0, FZier.inter_fett().get_string_size("%d." % (i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x)
	var tb: float = breite - 2.0 * float(m["px"]) - nummer_b - float(m["gap"]) - 3.0
	return 2.0 * float(m["py"]) + FZier.zeilen(t, f, fs, tb) * lh

func _antwort_stufe(t: String, i: int, breite: float, liste_h: float) -> int:
	for s in 3:
		if _antwort_hoehe(t, i, breite, s) <= liste_h + 1.0:
			return s
	return 2

func _antwort_knopf(r: Rect2, i: int, stufe: int) -> void:
	var m := _antwort_masse(stufe)
	var fs: int = m["fs"]
	var f := _f_text()
	var host := Control.new()
	host.position = r.position
	host.size = r.size
	_w.add_child(host)
	var pxa := Control.new()
	pxa.scale = Vector2(1.0 / 3.0, 1.0 / 3.0)
	pxa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.add_child(pxa)
	var bild := Button.new()      # Theme „DlgAntwort“ (aus dem Original gebacken; hover = heller)
	bild.theme_type_variation = "DlgAntwort"
	bild.focus_mode = Control.FOCUS_NONE
	bild.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bild.position = Vector2(-4.0, -4.0) * 3.0
	bild.size = (r.size + Vector2(8.0, 8.0)) * 3.0
	pxa.add_child(bild)
	var nb: float = maxf(14.0, FZier.inter_fett().get_string_size("%d." % (i + 1), HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x)
	var lh: float = m["lh"] if float(m["lh"]) > 0.0 else f.get_height(fs)
	var f_n := FZier.inter_fett()
	FZier.text(host, "%d." % (i + 1), Vector2(m["px"], m["py"] + (lh - f_n.get_height(12)) * 0.5), f_n, 12, C_GOLD)
	var tl := FZier.text(host, Tx.t(String(_wahl[i].get("text", ""))), Vector2(float(m["px"]) + nb + float(m["gap"]), m["py"]), f, fs, C_TEXT, r.size.x - 2.0 * float(m["px"]) - nb - float(m["gap"]) - 3.0, HORIZONTAL_ALIGNMENT_LEFT, lh)
	host.mouse_filter = Control.MOUSE_FILTER_STOP
	host.mouse_entered.connect(func(): bild.theme_type_variation = "DlgAntwortHover"; tl.add_theme_color_override("font_color", Color("ffe7b0")))
	host.mouse_exited.connect(func(): bild.theme_type_variation = "DlgAntwort"; tl.add_theme_color_override("font_color", C_TEXT))
	var id := String(_wahl[i].get("id", ""))
	FZier.klickbar(host, func(): _waehlen(id))

## Testdaten für Bildschirmfotos (hud/test/dialog_test.gd): art = "npc" | "du" | "lang" | "wahl" | "wahl_lang"
static func testdaten(art: String) -> Dictionary:
	var lang := "Ihr seid also der Neue, von dem alle reden. Setzt Euch, setzt Euch, der Weg nach Weidenhain war weit und die Straße ist nicht mehr, was sie einmal war. Seit der Riss sich geöffnet hat, trauen sich nur noch wenige Händler hinaus, und die Wölfe sind frecher geworden. Wenn Ihr dem Dorf helfen wollt, dann beginnt bei der Mühle: Dort fehlt seit drei Tagen ein Sack Korn, und niemand will etwas gesehen haben. Fragt Hanne, sie kennt jeden Winkel. Und nehmt Euch vor dem Moor in Acht, dort geht es nicht mit rechten Dingen zu."
	var antworten := [{"id": "a", "text": "Wo bin ich hier?"}, {"id": "b", "text": "Hast du Arbeit für mich?"}, {"id": "c", "text": "Ich suche den Schmied, kannst du mir den Weg zeigen? Ich habe eine weite Reise hinter mir."}, {"id": "d", "text": "Nichts, auf Wiedersehen."}]
	match art:
		"du": return {"npc": "lokal:Jori", "zeilen": [{"wer": "Du", "text": "Ich komme von weit her."}], "bild": "dlg_kopf_jori.png", "bild_du": "dlg_kopf_du.png"}
		"lang": return {"npc": "lokal:Jori", "zeilen": [{"wer": "Jori", "text": lang}], "bild": "dlg_kopf_jori.png", "bild_du": "dlg_kopf_du.png"}
		"ohne": return {"npc": "raban", "zeilen": [{"wer": "Wachtmann Raban", "text": "Halt, Wanderer! Die Straße nach Norden ist gesperrt."}], "antworten": antworten}   # Köpfe aus hud/bilder/kopf
		"ohne_du": return {"npc": "jori", "zeilen": [{"wer": "Du", "text": "Ich komme von weit her."}]}
		"wahl": return {"npc": "lokal:Jori", "zeilen": [], "antworten": antworten}
		_: return {"npc": "lokal:Jori", "zeilen": [{"wer": "Jori", "text": "Sei gegrüßt, Wanderer. Der Wind hat dich zu uns getragen."}], "antworten": antworten, "bild": "dlg_kopf_jori.png", "bild_du": "dlg_kopf_du.png"}
