extends Control
## Etappe 2, Skilling-Bosse: Knopf unten in der Mitte, solange der Boss in einer Berufsphase unverwundbar ist (Ereignis „aufgabe“ {id, rest, beruf} aus der Simulation;
## im Web noch ohne eigenen Knopf). Ein Tipp = ein Schlag ({t:"arbeit", beruf} über den Kanal), ein zweiter Tipp schaltet Dauerschlagen ein (alle Werte.zahl("boss.arbeit_takt") s).
## Level und Werkzeug prüft der Server. Besitzer: HUD.
const NAMEN := {"holzfaellerei": "Rinde abschlagen", "bergbau": "Erz abbauen"}
var _knopf: Button
var _rest := 0
var _beruf := ""
var _dauer := false
var _zeit := 0.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_to_group("dauer")
	Spielzustand.kampf_ereignis.connect(_ereignis)

func _ereignis(e: Dictionary) -> void:
	if String(e.get("a", "")) != "aufgabe":
		return
	_rest = int(e.get("rest", 0))
	_beruf = String(e.get("beruf", ""))
	if String(e.get("text", "")) != "":
		Spielzustand.melden(Tx.t(String(e["text"])), "erfolg")
	if _rest <= 0:
		_dauer = false
	_zeigen()

## Text des Knopfs (für Tests)
func text() -> String:
	var t := Tx.t(NAMEN.get(_beruf, "Arbeiten")) + " (%d)" % _rest
	return ("⏵ " + t) if _dauer else t

func _zeigen() -> void:
	if _rest <= 0:
		if _knopf != null:
			_knopf.visible = false
		return
	if _knopf == null:
		_knopf = Button.new()
		_knopf.theme = Riftmere.theme()
		_knopf.theme_type_variation = "BwJa"
		_knopf.focus_mode = Control.FOCUS_NONE
		_knopf.add_theme_font_size_override("font_size", 40)
		_knopf.scale = Vector2(Riftmere.PX, Riftmere.PX)
		_knopf.pressed.connect(_tipp)
		add_child(_knopf)
	_knopf.visible = true
	_knopf.text = text()
	_knopf.size = Vector2(520, 110)
	var hud := get_parent() as Skala
	var nb: Rect2 = hud.nutzbar() if hud else Rect2(Vector2.ZERO, get_viewport_rect().size)
	_knopf.position = Vector2(nb.position.x + (nb.size.x - 520.0 * Riftmere.PX) * 0.5, nb.end.y - Werte.zahl("boss.arbeit_unten", 150.0) * Riftmere.PX - 110.0 * Riftmere.PX)

func _tipp() -> void:
	if _rest <= 0:
		return
	if _dauer:
		_dauer = false
	else:
		Netz.arbeiten(_beruf)
		_dauer = Werte.an("boss.arbeit_dauer", true)   # zweiter Tipp schaltet ab; Dauerschlagen nach dem ersten Schlag wie im Web
	_zeigen()

func _process(dt: float) -> void:
	if not _dauer or _rest <= 0:
		return
	_zeit += dt
	if _zeit >= Werte.zahl("boss.arbeit_takt", 1.5):
		_zeit = 0.0
		Netz.arbeiten(_beruf)
