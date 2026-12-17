class_name FensterAdmin
extends Control
## Admin-Menü (adminmenue.ts „Spielstand (Admin-Welt)“ + filmmodus.ts „Teleport (Admin-Welt)“): Entwicklerwerkzeug, nur in der Admin-Welt (Netz.get_meta("welt_id") == "admin"; der Server prüft Admin und Welt).
## Reiter „Spielstand“: Voreinstellung (Frisch/Mittel/Max), Skill/Beruf auf Level, Splitter, Gegenstand in die Bank, Quests fertig/zurück. Reiter „Teleport“: Ort oder Boss suchen und hinspringen.
## Netz (Darsteller zu liefern): Netz.admin_befehl(m: Dictionary) → sendet {t:"admin_stand", …m}; Spielzustand.admin_stand = {ok, text, stand} + Signal admin_stand_geaendert;
## Netz.admin_ziele() → [{id, name, kategorie, region, stufe}] (Spielzustand.admin_ziele_geaendert) und Netz.admin_teleport(id). Fehlt etwas davon, zeigt das Fenster „Netz-Funktion fehlt“. Besitzer: HUD.
## Öffnen: hud.fenster_oeffnen("admin", "admin") – das HUD zeigt dafür in der Admin-Welt eine kleine Taste „ADMIN“.
signal schliessen
static func titel() -> String: return "Admin"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 440.0
const H := 340.0
const KAMPF := [["geschick", "Geschick"], ["staerke", "Stärke"], ["fernkampf", "Fernkampf"], ["magie", "Magie"], ["lp", "Leben"], ["defense", "Verteidigung"]]
const BERUFE := [["bergbau", "Bergbau"], ["fischen", "Fischen"], ["holzfaellerei", "Holzfällerei"], ["holzkunst", "Holzkunst"], ["kochen", "Kochen"], ["kraeuterkunde", "Kräuterkunde"], ["schmieden", "Schmieden"], ["schneiderei", "Schneiderei"], ["splitterbinden", "Splitterbinden"]]
const KATEGORIEN := [["stadt", "Städte"], ["region", "Regionen"], ["boss", "Bosse"], ["ort", "Orte"]]
const SELTEN := ["anfaenger", "gewoehnlich", "ungewoehnlich", "selten", "episch", "legendaer"]

var _reiter := "stand"
var _wurzel: Control
var _liste: VBoxContainer
var _stand_text: Label
var _skill := "geschick"
var _quest := ""
var _gegenstand := ""
var _eingaben := {}   # Name -> LineEdit (bleiben beim Neuzeichnen der Listen erhalten)
var _gsuche := ""
var _qsuche := ""
var _tsuche := ""

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	if Spielzustand.has_signal("admin_stand_geaendert"):
		Spielzustand.connect("admin_stand_geaendert", func(): if is_inside_tree(): _stand_zeigen())
	if Spielzustand.has_signal("admin_ziele_geaendert"):
		Spielzustand.connect("admin_ziele_geaendert", func(): if is_inside_tree() and _reiter == "teleport": _bauen())
	if Spielzustand.has_signal("admin_aktionen_geaendert"):
		Spielzustand.connect("admin_aktionen_geaendert", func(): if is_inside_tree() and _reiter == "werkzeuge": _bauen())
	if Netz.has_method("admin_befehl") and _reiter == "stand":
		Netz.admin_befehl({"tat": "lesen"})
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

func _befehl(m: Dictionary) -> void:
	if Netz.has_method("admin_befehl"):
		_stand_setzen(Tx.t("Wird gesetzt …"))
		Netz.admin_befehl(m)
	else:
		_stand_setzen(Tx.t("Netz-Funktion fehlt"))

func _stand_setzen(t: String) -> void:
	if _stand_text and is_instance_valid(_stand_text):
		_stand_text.text = t

func _stand_zeigen() -> void:
	var a = Spielzustand.get("admin_stand")
	if not (a is Dictionary):
		return
	var S: Dictionary = a.get("stand", {}) if a.get("stand") is Dictionary else {}
	var teile: Array = []
	if S.has("voreinstellung") and String(S["voreinstellung"]) != "":
		teile.append("%s: %s" % [Tx.t("Voreinstellung"), S["voreinstellung"]])
	if S.has("splitter"):
		teile.append("%s: %d" % [Tx.t("Splitter"), int(S["splitter"])])
	if S.has("bank"):
		teile.append("%s: %d %s" % [Tx.t("Bank"), int(S["bank"]), Tx.t("Fächer")])
	if S.has("quests") and S["quests"] is Dictionary:
		teile.append("%s: %d/%d" % [Tx.t("Quests"), int(S["quests"].get("fertig", 0)), int(S["quests"].get("gesamt", 0))])
	var t := ("" if bool(a.get("ok", true)) else Tx.t("Fehler") + ": ") + String(a.get("text", ""))
	if not teile.is_empty():
		t += (" – " if String(a.get("text", "")) != "" else "") + " · ".join(teile)
	_stand_setzen(t if t != "" else Tx.t("Kein Stand."))

# ── Bausteine ──
func _knopf(text: String, variante: String, tat: Callable) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.text = text.to_upper()
	b.focus_mode = Control.FOCUS_NONE
	b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	b.pressed.connect(tat)
	return b

func _kopf(text: String) -> void:
	var l := Label.new()
	l.theme_type_variation = "AdKopf"
	l.text = text
	_liste.add_child(l)

func _reihe(kinder: Array) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", int(6.0 * P))
	for k in kinder:
		h.add_child(k)
	_liste.add_child(h)
	return h

func _text(t: String, variante := "SkZeile", breit := false) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = t
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	if breit:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = (B - 46.0) * P
	return l

func _feld(name: String, vorgabe: String, platz := "", breite := 90.0) -> LineEdit:
	var le: LineEdit = _eingaben.get(name)
	if le == null or not is_instance_valid(le):
		le = LineEdit.new()
		le.theme_type_variation = "Eingabe"
		le.text = vorgabe
		_eingaben[name] = le
	else:
		if le.get_parent() != null:
			le.get_parent().remove_child(le)
	le.placeholder_text = platz
	le.custom_minimum_size = Vector2(breite, 26.0) * P
	return le

func _zahl(name: String, lo: int, hi: int) -> int:
	return clampi(int(roundf(float(String((_eingaben[name] as LineEdit).text).to_float()))), lo, hi)

func _waehlen(titel_text: String, optionen: Array, tat: Callable) -> void:
	var hud := GhHilfe.hud_von(self)
	var akt: Array = []
	for o in optionen:
		var id: String = o[0]
		akt.append({"text": String(o[1]), "sym": "▸", "tat": func(): tat.call(id)})
	hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": size.x * 0.5, "y": size.y * 0.3, "gruppen": [{"kopf": titel_text, "farbe": Color("c9a45a"), "aktionen": akt}]})

func _bestaetigen(frage: String, ja: Callable) -> void:
	var hud := GhHilfe.hud_von(self)
	hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": size.x * 0.5, "y": size.y * 0.35, "gruppen": [{"kopf": frage, "farbe": Color("ff8a6a"), "aktionen": [
		{"text": Tx.t("Ja, setzen"), "sym": "✓", "haupt": true, "tat": ja}, {"text": Tx.t("Abbrechen"), "sym": "✕", "tat": func(): pass}]}]})

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, H), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("FensterTitel", Tx.t("Admin-Welt").to_upper(), Vector2(10.9, 6.6)))
	RTafel.zierlinie(inh, 10.9, 31.6, B - 21.8)
	var z := RTafel.knopf("SetZu", Rect2(B - 31.0, 9.6 - 3.0, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	# Reiter
	var rt := HBoxContainer.new()
	rt.position = Vector2(14.0, 36.0) * P
	rt.add_theme_constant_override("separation", int(6.0 * P))
	inh.add_child(rt)
	for r in [["stand", Tx.t("Spielstand")], ["teleport", Tx.t("Teleport")], ["werkzeuge", Tx.t("Werkzeuge")]]:
		var rid: String = r[0]
		rt.add_child(_knopf(String(r[1]), "AdBtnHaupt" if rid == _reiter else "AdBtn", func(): _reiter = rid; _bauen()))
	var sc := ScrollContainer.new()
	sc.position = Vector2(14.0, 70.0) * P
	sc.size = Vector2(B - 28.0, H - 70.0 - 12.0) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	inh.add_child(sc)
	_liste = VBoxContainer.new()
	_liste.add_theme_constant_override("separation", int(5.0 * P))
	_liste.custom_minimum_size.x = (B - 36.0) * P
	sc.add_child(_liste)
	if _reiter == "stand":
		_stand_bauen()
	elif _reiter == "werkzeuge":
		_werkzeuge_bauen()
	else:
		_teleport_bauen()

func _stand_bauen() -> void:
	_kopf(Tx.t("Messanzeige"))   # Netz-Messwerte oben links: standardmäßig aus (Fehlerliste F-C)
	_reihe([_knopf(Tx.t("Messanzeige an") if not Einstellungen.debug_hud else Tx.t("Messanzeige aus"), "AdBtn", func():
		Einstellungen.debug_hud = not Einstellungen.debug_hud
		_bauen())])
	_kopf(Tx.t("Voreinstellung"))
	_reihe([
		_knopf(Tx.t("Frisch"), "AdBtn", func(): _voreinstellung("frisch")),
		_knopf(Tx.t("Mittel"), "AdBtn", func(): _voreinstellung("mittel")),
		_knopf(Tx.t("Max"), "AdBtn", func(): _voreinstellung("max"))])
	_liste.add_child(_text(Tx.t("Frisch: wie eine neue Figur, Stufe 1, Start auf Ankerholm. Mittel: alles 40, Ausrüstung bis Selten in der Bank, 5.000 Splitter. Max: alles 100, alle Ausrüstung, 1.000.000 Splitter. Quests bleiben offen."), "SkHinweis", true))
	_kopf(Tx.t("Skill oder Beruf"))
	var namen := {}
	for k in KAMPF + BERUFE:
		namen[k[0]] = k[1]
	_reihe([_knopf(Tx.t(String(namen.get(_skill, _skill))), "AdBtn", func(): _waehlen(Tx.t("Skill oder Beruf"), KAMPF + BERUFE, func(id): _skill = id; _bauen())),
		_text(Tx.t("Level")), _feld("level", "40", "", 60.0),
		_knopf(Tx.t("Setzen"), "AdBtnHaupt", func(): _befehl({"tat": "skill", "skill": _skill, "level": _zahl("level", 1, 100)}))])
	_kopf(Tx.t("Splitter"))
	_reihe([_feld("splitter", "5000", "", 120.0), _knopf(Tx.t("Setzen"), "AdBtnHaupt", func(): _befehl({"tat": "splitter", "anzahl": _zahl("splitter", 0, 100000000)}))])
	_kopf(Tx.t("Gegenstand in die Bank"))
	var gs := _feld("gsuche", _gsuche, Tx.t("Gegenstand suchen …"), 200.0)
	gs.text_changed.connect(func(t): _gsuche = t; _gegenstand_liste_neu())
	_reihe([gs, _text(Tx.t("Anzahl")), _feld("ganzahl", "1", "", 50.0)])
	_gliste = VBoxContainer.new()
	_liste.add_child(_gliste)
	_gegenstand_liste_neu()
	_kopf(Tx.t("Quests"))
	_reihe([_knopf(Tx.t("Alle fertig"), "AdBtn", func(): _befehl({"tat": "alleQuests", "stand": "fertig"})),
		_knopf(Tx.t("Alle zurück"), "AdBtnWarn", func(): _befehl({"tat": "alleQuests", "stand": ""}))])
	var qs := _feld("qsuche", _qsuche, Tx.t("Quest suchen …"), 200.0)
	qs.text_changed.connect(func(t): _qsuche = t; _quest_liste_neu())
	_reihe([qs])
	_qliste = VBoxContainer.new()
	_liste.add_child(_qliste)
	_quest_liste_neu()
	_stand_text = _text("", "SkHinweis", true)
	_liste.add_child(_stand_text)
	_stand_zeigen()

var _gliste: VBoxContainer
var _qliste: VBoxContainer

func _voreinstellung(n: String) -> void:
	_bestaetigen(Tx.t("Spielstand der Admin-Welt auf „%s“ setzen? Der bisherige Stand dort geht verloren.") % n, func(): _befehl({"tat": "voreinstellung", "name": n}))

func _gegenstand_liste_neu() -> void:
	for k in _gliste.get_children():
		k.queue_free()
	var f := FileAccess.open("res://netz/gegenstaende.json", FileAccess.READ)
	if f == null:
		return
	var d = JSON.parse_string(f.get_as_text())
	if not (d is Dictionary):
		return
	var q := _gsuche.strip_edges().to_lower()
	var treffer: Array = []
	for id in d:
		var g: Dictionary = d[id]
		if q == "" or String(g.get("name", "")).to_lower().contains(q) or String(id).contains(q):
			treffer.append([String(id), String(g.get("name", id)), String(g.get("seltenheit", ""))])
	treffer.sort_custom(func(a, b): return SELTEN.find(a[2]) < SELTEN.find(b[2]) if SELTEN.find(a[2]) != SELTEN.find(b[2]) else String(a[1]) < String(b[1]))
	for t in treffer.slice(0, 6):
		var id: String = t[0]
		var b := _knopf("%s (%s)" % [t[1], t[2]], "AdBtn", func(): _befehl({"tat": "gegenstand", "id": id, "anzahl": _zahl("ganzahl", 1, 9999)}))
		_gliste.add_child(b)

func _quest_liste_neu() -> void:
	for k in _qliste.get_children():
		k.queue_free()
	var qt := QuestText.new_texte()
	var q := _qsuche.strip_edges().to_lower()
	var n := 0
	for id in qt:
		var titel := String(qt[id].get("titel", id))
		if q != "" and not titel.to_lower().contains(q):
			continue
		n += 1
		if n > 6:
			break
		var qid: String = id
		var zeile := HBoxContainer.new()
		zeile.add_theme_constant_override("separation", int(6.0 * P))
		var l := _text(titel)
		l.custom_minimum_size.x = 200.0 * P
		l.clip_text = true
		zeile.add_child(l)
		zeile.add_child(_knopf(Tx.t("Fertig"), "AdBtn", func(): _befehl({"tat": "quest", "id": qid, "stand": "fertig"})))
		zeile.add_child(_knopf(Tx.t("Zurück"), "AdBtnWarn", func(): _befehl({"tat": "quest", "id": qid, "stand": ""})))
		_qliste.add_child(zeile)

func _teleport_bauen() -> void:
	var ts := _feld("tsuche", _tsuche, Tx.t("Ort oder Boss suchen …"), 260.0)
	ts.text_changed.connect(func(t): _tsuche = t; _teleport_liste_neu())
	_reihe([ts])
	_tliste = VBoxContainer.new()
	_tliste.add_theme_constant_override("separation", int(4.0 * P))
	_liste.add_child(_tliste)
	if Netz.has_method("admin_ziele") and (Netz.admin_ziele() as Array).is_empty() and Netz.has_method("admin_ziele_laden"):
		Netz.admin_ziele_laden()
	_teleport_liste_neu()

var _tliste: VBoxContainer

func _teleport_liste_neu() -> void:
	for k in _tliste.get_children():
		k.queue_free()
	if not Netz.has_method("admin_ziele") or not Netz.has_method("admin_teleport"):
		_tliste.add_child(_text(Tx.t("Netz-Funktion fehlt"), "SkHinweis", true))
		return
	var ziele: Array = Netz.admin_ziele()
	if ziele.is_empty():
		_tliste.add_child(_text(Tx.t("Keine Ziele."), "SkHinweis", true))
		return
	var q := _tsuche.strip_edges().to_lower()
	var gesamt := 0
	for kat in KATEGORIEN:
		var L: Array = ziele.filter(func(z): return String(z.get("kategorie", "")) == kat[0] and (q == "" or (String(z.get("name", "")) + " " + String(z.get("region", ""))).to_lower().contains(q)))
		if L.is_empty():
			continue
		var k := Label.new()
		k.theme_type_variation = "AdKopf"
		k.text = "%s (%d)" % [Tx.t(String(kat[1])), L.size()]
		_tliste.add_child(k)
		for zz in L.slice(0, 40):
			var zid: String = zz.get("id", "")
			var zusatz := ""
			if int(zz.get("stufe", 0)) > 0:
				zusatz = "  Lv %d" % int(zz["stufe"])
			elif String(zz.get("region", "")) != "" and zz.get("kategorie", "") not in ["stadt", "region"]:
				zusatz = "  " + String(zz["region"])
			_tliste.add_child(_knopf(String(zz.get("name", zid)) + zusatz, "AdBtn", func():
				Netz.admin_teleport(zid)
				schliessen.emit()))
			gesamt += 1
	if gesamt == 0:
		_tliste.add_child(_text(Tx.t("Nichts gefunden."), "SkHinweis", true))

## Reiter „Werkzeuge“ (17.12., Server & Systeme #662): die Liste kommt vom Server ({t:"admin_aktionen"}), nach Kategorie gruppiert, je Werkzeug ein Knopf
## mit kleinem Hinweis darunter; Tipp sendet {t:"admin_aktion", id}, das Ergebnis erscheint als Meldung. Keine ids im Code – neue Werkzeuge ohne Build.
func _werkzeuge_bauen() -> void:
	if not Netz.has_method("admin_aktionen_laden"):
		_liste.add_child(_text(Tx.t("Netz-Funktion fehlt"), "SkHinweis", true))
		return
	var L: Array = Spielzustand.admin_aktionen
	if L.is_empty():
		Netz.admin_aktionen_laden()
		_liste.add_child(_text(Tx.t("Werkzeuge werden geladen …"), "SkHinweis", true))
		return
	var kats: Array = []
	for a in L:
		var k := String(a.get("kategorie", ""))
		if not k in kats:
			kats.append(k)
	for k in kats:
		_kopf(Tx.t(k) if k != "" else Tx.t("Allgemein"))
		for a in L.filter(func(x): return String(x.get("kategorie", "")) == k):
			var aid := String(a.get("id", ""))
			_reihe([_knopf(Tx.t(String(a.get("name", aid))), "AdBtnHaupt", func(): Netz.admin_aktion(aid))])
			if String(a.get("text", "")) != "":
				_liste.add_child(_text(Tx.t(String(a["text"])), "SkHinweis", true))
	_reihe([_knopf(Tx.t("Liste neu laden"), "AdBtn", func():
		Spielzustand.admin_aktionen = []
		_bauen())])

static func testdaten(_variante: String) -> Dictionary:
	return {}
