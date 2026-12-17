extends Control
## Lebensbalken und Trefferzahlen über Figuren. Liest Spielzustand (gegner, spieler, kampf_ereignis); die Figuren-Knoten
## ("Gegner_<id>", "Spieler_<id>", "Held") werden nur gelesen (Position). Erwartetes Ereignis: {ziel_id, art: "schaden"|"heilung"|"verfehlt"|"kritisch", wert}.
## Besitzer: HUD.

const HOEHE := 2.3          ## Rückfall (Meter über dem Fußpunkt), wenn die Modellhöhe nicht messbar ist
const UEBER_KOPF := 0.25    ## Leiste so viele Meter über dem höchsten Punkt des Modells (Kopf), wie live
const MAX_ENTFERNUNG := 60.0
## Größe wächst mit dem Zoom (Nutzer 15.12., Build 106: „klein und starr, beim Hineinzoomen aus dem Bild“): Maßstab = HUD-Punkte je Meter an der Figur / BEZUG,
## begrenzt auf [GROESSE_MIN, GROESSE_MAX]. Beim Startabstand 16 ergibt das etwa 1,25 (vorher fest 1,0).
const BEZUG := 60.0
const GROESSE_MIN := 1.1
const GROESSE_MAX := 2.6
const RAND := 8.0           ## Abstand zum Bildrand: Leiste und Zahl bleiben immer im Bild
## Gegnername/Stufe stehen NICHT über der Figur (wie live): Stufe in Gefahrenfarbe kommt in die Tat-Pille oben (hud.gegner_aktion) bzw. ins Untersuchen.
var _markiert := ""
var _markiert_bis := 0
func markieren(id, sek := 5.0) -> void:
	_markiert = str(id)
	_markiert_bis = Time.get_ticks_msec() + int(sek * 1000.0)
var _zahlen: Array = []     ## {ziel, text, farbe, alter, versatz}
var _knoten: Dictionary = {}

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	add_to_group("dauer")
	Spielzustand.kampf_ereignis.connect(_ereignis)

## Hitsplat wie live (kampf3d.ts splat, index.html .ez-splat): Zackenfleck 34 px, ROT (#b0121a) mit dem Schaden, BLAU (#2f5fc4) mit 0
## (verfehlt/geblockt), schwarzer Rand, weiße Zahl (Inter 800, 15 px, schwarzer Schatten). Bleibt ~1,1 s an der Figur (über der Lebensleiste, Wunsch des Nutzers; live: Höhe 0,62),
## kein Aufsteigen; die letzten 25 % blenden aus; mehrere zugleich stapeln sich nach oben, Held und Gegner seitlich getrennt (_zahlen_lagen).
const SPLAT_PUNKTE := [[32,3],[38,15],[50,8],[47,22],[61,24],[50,33],[60,44],[46,44],[48,58],[36,50],[28,61],[25,48],[11,55],[16,41],[3,36],[15,29],[6,17],[20,18],[19,5]]
const SPLAT_DAUER := 1.1
func _ereignis(e: Dictionary) -> void:
	var art := String(e.get("art", "schaden"))
	var id = e.get("ziel_id", "")
	# Schriftzüge wie im Web (kampf.ts zahl): Heilung „+n“ grün, Server-Text (Spezialname, „Giftklinge“ …) gold – ohne Fleck (Kampfprüfung 17.12.)
	# Splitter-Fund wie im Web (main.ts): „◈ +n“ an der Fundstelle (Punkt statt Figur)
	if art == "splitter" and e.get("ort_g") is Vector2:
		_zahlen.append({"ziel": "", "ort": e["ort_g"], "n": 0, "alter": 0.0, "slot": 0, "text": String(Werte.wert("ueberkopf.text_splitter", "◈ +{n}")).replace("{n}", str(int(e.get("wert", 0)))),
			"farbe": Color.from_string(String(Werte.wert("ueberkopf.farbe_splitter", "#8fd8ff")), Color.WHITE)})
		return
	if art == "heilung" or art == "text":
		var roh := String(e.get("t", ""))
		if art == "text" and not text_erlaubt(roh):
			return   # Nutzer 17.12.: nur Texte aus der Erlaubt-Liste (alte Würfelspiel-Texte wie „Giftklinge“, „Jägermal“ … nicht)
		var t := ("+%d" % int(e.get("wert", 0))) if art == "heilung" else Tx.t(roh)
		if t.strip_edges() != "" and t != "+0":
			_zahlen.append({"ziel": id, "n": 0, "alter": 0.0, "slot": 0, "text": t,
				"farbe": Color.from_string(Werte.wert("ueberkopf.farbe_heil" if art == "heilung" else "ueberkopf.farbe_text", "#7dff9a" if art == "heilung" else "#ffd98a"), Color.WHITE)})
		return
	if art not in ["schaden", "kritisch", "verfehlt"]:
		return   # nur Treffer bekommen einen Fleck. Build 118: „hieb“, „spezial“, „ansage“ … malten eine blaue 0
	var n := 0 if art == "verfehlt" else int(e.get("wert", 0))
	var gleich := 0
	for z in _zahlen:
		if str(z["ziel"]) == str(id) and z["alter"] < 1.0:
			gleich += 1
	_zahlen.append({"ziel": id, "n": n, "alter": 0.0, "slot": gleich % 3})
	if _zahlen.size() > 40:
		_zahlen.pop_front()

## Server-Text erlaubt? Liste kampf.texte_erlaubt (nachladbar); ein Eintrag passt auf den ganzen Text oder seinen Anfang („Eisenschuss“ → „Eisenschuss +4“)
const TEXTE_ERLAUBT := ["Wirbelwind", "Arkan-Siegel", "Eisenschuss", "Rankengriff", "Steinbruch", "Kämpft schon mit jemand anderem", "unerreichbar", "Nachhall", "Seelenzug", "Seelenbrand"]
static func text_erlaubt(t: String) -> bool:
	for w in Werte.liste("kampf.texte_erlaubt", TEXTE_ERLAUBT):
		var s := String(w)
		if s != "" and (t == s or t.begins_with(s + " ")):
			return true
	return false

func _figur(id) -> Node3D:
	var k = _knoten.get(id)
	if k and is_instance_valid(k):
		return k
	for n in ["Gegner_%s" % id, "Spieler_%s" % id, "Npc_%s" % id]:
		var f = get_tree().root.find_child(n, true, false)
		if f is Node3D:
			_knoten[id] = f
			return f
	if str(id) == str(Spielzustand.held.get("id", "#")):
		var h = get_tree().root.find_child("Held", true, false)
		if h is Node3D:
			_knoten[id] = h
			return h
	return null

## Höhe des Modells über dem Fußpunkt (höchster Punkt aller Netze = Kopf), je Figurknoten einmal gemessen; neu gebaute Figuren sind neue Knoten
func _kopf_hoehe(figur: Node3D) -> float:
	if figur.has_meta("kopf_h"):
		return float(figur.get_meta("kopf_h"))
	var oben := -INF
	for n in figur.find_children("*", "VisualInstance3D", true, false):
		var vi := n as VisualInstance3D
		if not vi.visible:
			continue
		var bx: AABB = vi.global_transform * vi.get_aabb()
		oben = maxf(oben, bx.end.y)
	var h := oben - figur.global_position.y if oben > -INF else HOEHE
	if h < 0.3 or h > 12.0:
		h = HOEHE
	figur.set_meta("kopf_h", h)
	return h

## Anker über dem Kopf: {"p": HUD-Punkt (im Bild gehalten), "k": Maßstab} oder null (hinter der Kamera/zu weit)
func _punkt(figur: Node3D, kam: Camera3D, extra := Vector3.ZERO) -> Variant:
	var w := figur.global_position + Vector3(0, _kopf_hoehe(figur) + UEBER_KOPF, 0) + extra
	if kam.is_position_behind(w) or kam.global_position.distance_to(w) > MAX_ENTFERNUNG:
		return null
	var inv := get_global_transform().affine_inverse()
	var p: Vector2 = inv * kam.unproject_position(w)
	var p2: Vector2 = inv * kam.unproject_position(w + kam.global_transform.basis.x)
	var k := clampf(p.distance_to(p2) / BEZUG, GROESSE_MIN, GROESSE_MAX)
	return {"p": p, "k": k}

## Anker an einem Weltpunkt (wie _punkt, ohne Figur)
func _punkt_welt(w: Vector3, kam: Camera3D) -> Variant:
	if kam.is_position_behind(w) or kam.global_position.distance_to(w) > MAX_ENTFERNUNG:
		return null
	var inv := get_global_transform().affine_inverse()
	var p: Vector2 = inv * kam.unproject_position(w)
	var p2: Vector2 = inv * kam.unproject_position(w + kam.global_transform.basis.x)
	return {"p": p, "k": clampf(p.distance_to(p2) / BEZUG, GROESSE_MIN, GROESSE_MAX)}

## Bodenhöhe an einem Godot-Feld (Hauptszene _h), sonst 0
func _boden_h(o: Vector2) -> float:
	var m = get_tree().current_scene
	return float(m.call("_h", o.x, o.y)) if m != null and m.has_method("_h") else 0.0

## Im Bild halten: oben Platz für Leiste und Zahl, seitlich halbe Breite
func _im_bild(p: Vector2, k: float, oben: float) -> Vector2:
	var sz := size if size.x > 1.0 else get_viewport_rect().size
	return Vector2(clampf(p.x, RAND + 40.0 * k, sz.x - RAND - 40.0 * k), clampf(p.y, RAND + oben * k, sz.y - RAND))

## Trefferzahlen räumlich trennen (Nutzer 17.12.): jede Zahl über dem getroffenen Körper; mehrere an derselben Figur stapeln sich nach oben
## (ueberkopf.stapel), der eigene Held und Gegner bekommen einen festen seitlichen Versatz (ueberkopf.held_versatz / gegner_versatz), und Zahlen
## verschiedener Figuren, die sich im Bild trotzdem überdecken, werden auseinandergeschoben (Mindestabstand ueberkopf.abstand). Werte nachladbar.
func _zahlen_lagen(kam: Camera3D) -> Array:
	var aus: Array = []
	var held_id := str(Spielzustand.held.get("id", "#"))
	for z in _zahlen:
		if z.get("ort") is Vector2:   # Punkt in der Welt (Splitter-Fund)
			var o: Vector2 = z["ort"]
			var zo = _punkt_welt(Vector3(o.x, _boden_h(o) + 1.0, o.y), kam)
			if zo != null:
				aus.append({"z": z, "k": zo["k"], "p": _im_bild(zo["p"], zo["k"], 14.0), "wer": "ort"})
			continue
		var f := _figur(z["ziel"])
		if f == null:
			continue
		var za = _punkt(f, kam)
		if za == null:
			continue
		var k: float = za["k"]
		var held := str(z["ziel"]) == held_id
		var v: Array = Werte.liste("ueberkopf.held_versatz" if held else "ueberkopf.gegner_versatz", [-26.0, 0.0] if held else [26.0, 0.0])
		var p: Vector2 = _im_bild(za["p"], k, 14.0) + Vector2(0, -34.0 * k)   # Wunsch des Nutzers: über der Lebensleiste, mit ihr verankert
		p += Vector2(float(v[0]), float(v[1])) * k + Vector2(0, -Werte.zahl("ueberkopf.stapel", 26.0) * k * int(z["slot"]))
		aus.append({"z": z, "k": k, "p": p, "wer": str(z["ziel"])})
	return aus

## Zahlen verschiedener Figuren, die näher als ueberkopf.abstand (× Maßstab) beieinander stehen, seitlich auseinanderschieben (einige Durchgänge)
static func trefferlagen(lagen: Array) -> Array:
	var ab := Werte.zahl("ueberkopf.abstand", 34.0)
	for _i in 4:
		for a in lagen.size():
			for b in range(a + 1, lagen.size()):
				var A: Dictionary = lagen[a]
				var B: Dictionary = lagen[b]
				if A["wer"] == B["wer"]:
					continue
				var d: Vector2 = (B["p"] as Vector2) - (A["p"] as Vector2)
				var min_ab: float = ab * maxf(float(A["k"]), float(B["k"]))
				if d.length() >= min_ab:
					continue
				var richtung := signf(d.x) if absf(d.x) > 0.01 else 1.0
				var schub := (min_ab - d.length()) * 0.5 + 0.5
				A["p"] = (A["p"] as Vector2) - Vector2(schub * richtung, 0)
				B["p"] = (B["p"] as Vector2) + Vector2(schub * richtung, 0)
	return lagen

func _process(dt: float) -> void:
	for z in _zahlen:
		z["alter"] += dt
	_zahlen = _zahlen.filter(func(z): return z["alter"] < SPLAT_DAUER)
	queue_redraw()

func _draw() -> void:
	var kam := get_viewport().get_camera_3d()
	if kam == null:
		return
	var feind_ziel := str(Spielzustand.kampf.get("ziel_id", ""))
	for id in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[id]
		var lp := float(g.get("lp", 0)); var mx := float(g.get("lp_max", 0))
		if g.get("tot", false) or (mx > 0.0 and lp <= 0.0):
			continue
		var f := _figur(id)
		if f == null:
			continue
		var a = _punkt(f, kam)
		if a == null:
			continue
		var gezeigt: bool = str(id) == feind_ziel or (str(id) == _markiert and Time.get_ticks_msec() < _markiert_bis)
		if mx > 0.0 and (lp < mx or gezeigt):   # Leiste nur bei Schaden oder beim Ziel
			_balken(_im_bild(a["p"], a["k"], 14.0), lp / mx, Stil.LEBEN, 54.0, a["k"])
	# Eigener Held: Leiste bei Schaden (Wunsch des Nutzers: auch über dem Helden)
	var h: Dictionary = Spielzustand.held
	var hmx := float(h.get("lp_max", 0)); var hlp := float(h.get("lp", 0))
	if hmx > 0.0 and hlp > 0.0 and hlp < hmx and not h.get("tot", false):
		var hf := _figur(h.get("id", "#"))
		var ha = _punkt(hf, kam) if hf != null else null
		if ha != null:
			_balken(_im_bild(ha["p"], ha["k"], 14.0), hlp / hmx, Stil.LEBEN, 54.0, ha["k"])
	# Keine Namensschilder über Figuren (Entscheidung des Nutzers: weder NPCs noch Mitspieler)
	for e in trefferlagen(_zahlen_lagen(kam)):
		var z: Dictionary = e["z"]
		var k: float = e["k"]
		var p: Vector2 = e["p"]
		var a: float = float(z["alter"]) / SPLAT_DAUER
		var alpha := 1.0 if a < 0.75 else 1.0 - (a - 0.75) / 0.25
		if z.has("text"):   # Schriftzug (Heilung, Server-Text): steigt leicht auf, kein Fleck
			var fnt := Stil.schrift_fett()
			var grt := int(round(16.0 * k))
			var tst := fnt.get_string_size(String(z["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, grt)
			var tpt := p + Vector2(-tst.x * 0.5, -14.0 * k - a * 18.0 * k)
			var fb: Color = z["farbe"]
			fb.a = alpha
			draw_string_outline(fnt, tpt, String(z["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, grt, int(round(3.0 * k)), Color(0, 0, 0, alpha))
			draw_string(fnt, tpt, String(z["text"]), HORIZONTAL_ALIGNMENT_LEFT, -1, grt, fb)
			continue
		var n: int = z["n"]
		var fuell := Color("b0121a") if n > 0 else Color("2f5fc4")
		var pts := PackedVector2Array()
		for q in SPLAT_PUNKTE:
			pts.append(p + (Vector2(q[0], q[1]) - Vector2(32, 32)) * (34.0 * k / 64.0))
		fuell.a = alpha
		draw_colored_polygon(pts, fuell)
		var rand := pts.duplicate()
		rand.append(pts[0])
		draw_polyline(rand, Color(0, 0, 0, alpha), 1.6 * k, true)
		var fn := Stil.schrift_fett()
		var txt := str(n)
		var gr := int(round(15.0 * k))
		var ts := fn.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, gr)
		var tp := p + Vector2(-ts.x * 0.5, 6.0 * k)
		draw_string_outline(fn, tp, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, gr, int(round(3.0 * k)), Color(0, 0, 0, alpha))
		draw_string(fn, tp, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, gr, Color(1, 1, 1, alpha))

func _balken(p: Vector2, anteil: float, farbe: Color, breite: float, k := 1.0) -> void:
	var r := Rect2(p - Vector2(breite * k * 0.5, 12.0 * k), Vector2(breite * k, 7.0 * k))
	draw_rect(r.grow(1.5 * k), Color("120c08"))
	draw_rect(Rect2(r.position, Vector2(r.size.x * clampf(anteil, 0, 1), r.size.y)), farbe)
