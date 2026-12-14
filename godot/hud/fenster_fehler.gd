extends Control
## „Fehler melden“ wie im Live-Spiel (fehlermelden.ts, .tafel.melden.fehlermelden in index.html) im Theme-Look (Varianten „Fm…“).
## Leder-Tafel mittig auf abgedunkeltem Bild: Titel, Hinweis, Textfeld („Was ist passiert?“, höchstens 2000 Zeichen), Zähler, Senden/Abbrechen.
## Senden braucht mindestens 5 Zeichen; während des Sendens steht „Wird gesendet …“. Nach dem Senden schließt das Fenster und der Chat
## zeigt „Danke – deine Fehlermeldung ist eingegangen.“ (System). Fehler bleiben rot unter den Knöpfen stehen. Esc, ✕, Abbrechen oder Tippen daneben schließt.
## Öffnen: hud.fenster_oeffnen("fehler", "fehler"). Senden läuft über Netz.fehler_melden(text, rueckruf) (rueckruf(ok: bool, fehler: String)),
## solange das fehlt, wird nur das Signal `senden(text)` ausgegeben und sofort bestätigt. Besitzer: HUD (Fenster fehler).
signal schliessen
signal senden(text: String)
static func titel() -> String: return "Fehler melden"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const TAFEL := Vector2(331.0, 257.0)
const MIN := 5
const MAX := 2000
var _wurzel: Control
var _feld: TextEdit
var _zaehler: Label
var _status: Label
var _senden_knopf: Button
var _laeuft := false
static var _entwurf := ""

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	RTafel.abdunkeln(self, RTafel.DUNKEL, _zu)
	_bauen()

func _zu() -> void:
	if _feld:
		_entwurf = _feld.text
	schliessen.emit()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_zu()

func _bauen() -> void:
	var inh := RTafel.tafel(self, "FmRahmen", TAFEL, RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("FmTitel", Tx.t("Fehler melden").to_upper(), Vector2(17.9, 15.6), 295.2, HORIZONTAL_ALIGNMENT_CENTER))
	var zier := RTafel.panel("FmZier", Rect2(48.2, 30.1, 234.6, 29.0), 0.0)
	inh.add_child(zier)
	var kl := RTafel.label("FmKlein", Tx.t("Beschreib kurz, was passiert ist. Ort, Gerät und Spielversion schicken wir automatisch mit."), Vector2(17.9, 54.9), 295.2, HORIZONTAL_ALIGNMENT_CENTER)
	kl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inh.add_child(kl)
	var x := RTafel.knopf("SetZu", Rect2(300.4, 9.4, 21.1, 21.1))
	x.text = "✕"
	x.pressed.connect(_zu)
	inh.add_child(x)
	inh.add_child(RTafel.label("FmLabel", Tx.t("Was ist passiert?"), Vector2(38.8, 80.0)))
	inh.add_child(RTafel.panel("FmText", Rect2(38.8, 94.5, 253.5, 73.1)))
	_feld = TextEdit.new()
	_feld.theme_type_variation = "FmEingabe"
	_feld.placeholder_text = Tx.t("Zum Beispiel: Beim Öffnen der Bank bleibt das Fenster leer …")
	_feld.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	_feld.position = Vector2(38.8 + 4.5, 94.5 + 3.5) * P
	_feld.size = Vector2(253.5 - 9.0, 73.1 - 7.0) * P
	_feld.text = _entwurf
	_feld.text_changed.connect(_geaendert)
	inh.add_child(_feld)
	_zaehler = RTafel.label("FmZaehler", "", Vector2(38.8, 188.0), 253.5, HORIZONTAL_ALIGNMENT_RIGHT)
	inh.add_child(_zaehler)
	_senden_knopf = RTafel.knopf("FmHaupt", Rect2(98.0, 215.7, 57.4, 30.1))
	_senden_knopf.add_child(RTafel.label("FmKnopfText", Tx.t("Senden").to_upper(), Vector2(3.0, 3.0 + 6.0), 57.4, HORIZONTAL_ALIGNMENT_CENTER))
	_senden_knopf.pressed.connect(_abschicken)
	inh.add_child(_senden_knopf)
	var ab := RTafel.knopf("FmAbbr", Rect2(163.0, 215.7, 73.3, 30.1))
	ab.add_child(RTafel.label("FmAbbrText", Tx.t("Abbrechen").to_upper(), Vector2(3.0, 3.0 + 6.0), 73.3, HORIZONTAL_ALIGNMENT_CENTER))
	ab.pressed.connect(_zu)
	inh.add_child(ab)
	_status = RTafel.label("FmStatus", "", Vector2(38.8, 249.0), 253.5)
	inh.add_child(_status)
	_geaendert()

func _geaendert() -> void:
	if _feld.text.length() > MAX:
		_feld.text = _feld.text.substr(0, MAX)
	_zaehler.text = "%d / %d" % [_feld.text.length(), MAX]

func _abschicken() -> void:
	if _laeuft:
		return
	var text := _feld.text.strip_edges()
	if text.length() < MIN:
		_status.text = Tx.t("Bitte beschreib den Fehler mit mindestens {1} Zeichen.", [MIN])
		return
	_laeuft = true
	_senden_knopf.disabled = true
	_status.text = Tx.t("Wird gesendet …")
	senden.emit(text)
	if Netz.has_method("fehler_melden"):
		Netz.call("fehler_melden", text, Callable(self, "_fertig"))
	else:
		_fertig(true, "")

func _fertig(ok: bool, fehler: String) -> void:
	_laeuft = false
	if not is_inside_tree():
		return
	if ok:
		_entwurf = ""
		Spielzustand.chat_hinzufuegen({"von": "System", "zeit": 0, "kanal": "system", "text": Tx.t("Danke – deine Fehlermeldung ist eingegangen.")})
		schliessen.emit()
	else:
		_senden_knopf.disabled = false
		_status.text = fehler if fehler != "" else Tx.t("Senden hat nicht geklappt. Versuch es gleich noch einmal.")

static func testdaten(_art: String) -> Dictionary:
	return {}
