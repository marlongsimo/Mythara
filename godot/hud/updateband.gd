class_name Updateband
extends PanelContainer
## Countdown-Band vor einem Update (updateband.ts, #209): oben mittig „Update um 19:00 · 14:32“, darunter „Neu: …“ und ab 10 Minuten „Keine neuen Instanzen mehr bis zum Update“;
## in der letzten Minute rot. Antippen klappt „Neu: …“ auf/zu (nur Handy-Höhe). Erinnerungen bei 10/5/1 Minute lassen das Band kurz aufleuchten.
## Daten: Spielzustand.update = {stufe: "countdown"|"erinnerung"|"live"|"laeuft", um (Unix-ms), versatz (ms, Serveruhr − Geräteuhr), text, sperre, minuten} + Signal update_geaendert
## (wie UpdateStand in welt.ts; kommt von Netz, siehe server/src/update.ts). Ohne diese Felder bleibt das Band unsichtbar. Besitzer: HUD.

const P := 3.0
var _titel: Label
var _zeit: Label
var _neu: Label
var _sperre: Label
var _blitz := 0.0

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	visible = false

func _ready() -> void:
	theme = Riftmere.theme()
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 6)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(v)
	var z := HBoxContainer.new()
	z.alignment = BoxContainer.ALIGNMENT_CENTER
	z.add_theme_constant_override("separation", 24)
	z.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(z)
	var sym := Label.new()
	sym.theme_type_variation = "UbZeit"
	sym.text = "⟳"
	z.add_child(sym)
	_titel = Label.new()
	_titel.theme_type_variation = "UbTitel"
	z.add_child(_titel)
	_zeit = Label.new()
	_zeit.theme_type_variation = "UbZeit"
	_zeit.custom_minimum_size.x = 3.2 * 45.0 * 0.55
	_zeit.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	z.add_child(_zeit)
	_neu = Label.new()
	_neu.theme_type_variation = "UbNeu"
	_neu.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_neu.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_neu.custom_minimum_size.x = 120.0
	v.add_child(_neu)
	_sperre = Label.new()
	_sperre.theme_type_variation = "UbSperre"
	_sperre.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_sperre.text = Tx.t("Keine neuen Instanzen mehr bis zum Update")
	v.add_child(_sperre)
	if Spielzustand.has_signal("update_geaendert"):
		Spielzustand.connect("update_geaendert", _neu_stand)
	_aktualisieren()

var _letzte_stufe := ""
func _neu_stand() -> void:
	var u = Spielzustand.get("update")
	if u is Dictionary and String(u.get("stufe", "")) == "erinnerung" and _letzte_stufe != "erinnerung":
		_blitz = 3.3   # 3 × 1,1 s wie ub-blitz
	_letzte_stufe = String(u.get("stufe", "")) if u is Dictionary else ""
	_aktualisieren()

## Restzeit in Millisekunden nach der Uhr des Servers
static func rest_ms(u: Dictionary) -> int:
	var jetzt_server := Time.get_unix_time_from_system() * 1000.0 + float(u.get("versatz", 0))
	return maxi(0, int(float(u.get("um", 0)) - jetzt_server))

static func uhrzeit(um_ms: float) -> String:
	var d := Time.get_datetime_dict_from_unix_time(int(um_ms / 1000.0) + _berlin_versatz(um_ms))
	return "%02d:%02d" % [d["hour"], d["minute"]]

static func _berlin_versatz(um_ms: float) -> int:
	# Europa/Berlin: MEZ +1 h, MESZ +2 h (letzter Sonntag März bis letzter Sonntag Oktober, je 01:00 UTC)
	var t := int(um_ms / 1000.0)
	var jahr: int = Time.get_datetime_dict_from_unix_time(t)["year"]
	var m_ende := _letzter_sonntag_utc(jahr, 3)
	var o_ende := _letzter_sonntag_utc(jahr, 10)
	return 7200 if t >= m_ende and t < o_ende else 3600

static func _letzter_sonntag_utc(jahr: int, monat: int) -> int:
	var tag := 31
	while true:
		var t := Time.get_unix_time_from_datetime_dict({"year": jahr, "month": monat, "day": tag, "hour": 1, "minute": 0, "second": 0})
		if Time.get_datetime_dict_from_unix_time(t)["weekday"] == 0:
			return t
		tag -= 1
	return 0

static func rest_text(ms: int) -> String:
	var s := int(ceil(float(ms) / 1000.0))
	return "%d:%02d" % [s / 60, s % 60]

func _process(dt: float) -> void:
	if _blitz > 0.0:
		_blitz = maxf(0.0, _blitz - dt)
		modulate = Color.WHITE.lerp(Color(1.9, 1.7, 1.2), clampf(fmod(_blitz, 1.1) / 1.1, 0.0, 1.0))
	elif modulate != Color.WHITE:
		modulate = Color.WHITE
	_aktualisieren()

func _aktualisieren() -> void:
	var u = Spielzustand.get("update")
	if not (u is Dictionary) or u.is_empty() or String(u.get("stufe", "")) in ["live", "laeuft", ""]:
		visible = false
		return
	var rest := rest_ms(u)
	if rest <= 0:
		visible = false
		return
	visible = true
	var letzte := rest <= 60000
	theme_type_variation = "UbBandRot" if letzte else "UbBand"
	_zeit.theme_type_variation = "UbZeitRot" if letzte else "UbZeit"
	_titel.text = Tx.t("Update um %s") % uhrzeit(float(u.get("um", 0)))
	_zeit.text = rest_text(rest)
	var txt := String(u.get("text", ""))
	_neu.visible = txt != ""
	_neu.text = Tx.t("Neu: %s") % txt
	_sperre.visible = bool(u.get("sperre", false)) or rest <= 600000
	reset_size()
	# Original lage(): mittig in der Lücke zwischen Chat (oben links) und Lebensbalken/Minikarte (oben rechts)
	var hud := get_parent()
	var links := 0.0
	var rechts := get_parent_area_size().x
	if hud != null and hud.get("_chatbox") != null and is_instance_valid(hud._chatbox) and hud._chatbox.position.y < 140.0 * 923.0 / 393.0:
		links = hud._chatbox.position.x + hud._chatbox.size.x * hud._chatbox.scale.x
	if hud != null and hud.get("_kc_ref") != null and is_instance_valid(hud._kc_ref):
		var kc: Control = hud._kc_ref
		rechts = kc.position.x + (-113.9 - 0.5 * 1.09 * 156.0 - 62.0) * kc.scale.x   # links neben Lebensbalken/Ausdauer und Karte
	position.x = (links + rechts - size.x * scale.x) * 0.5

static func testdaten(rest_s: int, text := "Neue Quest in Weidenhain") -> Dictionary:
	return {"stufe": "countdown", "um": Time.get_unix_time_from_system() * 1000.0 + rest_s * 1000.0, "versatz": 0, "text": text, "sperre": rest_s <= 600}
