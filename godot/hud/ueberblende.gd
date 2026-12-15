class_name Ueberblende
extends ColorRect
## Kurzes Überblenden beim Sprung (Ausgang, Boss-Raum, Wegstein, Teleport): Netz._versetzen leert den Helden (Spielzustand.held_geaendert mit leerem Helden), dann tritt er neu ein.
## Beim Leeren wird sofort schwarz (kurzes Einblenden), sobald der Held wieder da ist, blendet es in 0,5 s auf; Sicherung: nach 8 s von selbst. Keine Netz-Änderung nötig. Besitzer: HUD.
const EIN := 0.15
const AUS := 0.5
const SICHERUNG := 8.0
var _tween: Tween
var _aktiv := false
var _hatte_held := false

func _init() -> void:
	color = Color.BLACK
	modulate.a = 0.0
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	z_index = 100
	set_anchors_preset(Control.PRESET_FULL_RECT)

func _ready() -> void:
	Spielzustand.held_geaendert.connect(_held)
	_hatte_held = not Spielzustand.held.is_empty()

func _held() -> void:
	var leer: bool = Spielzustand.held.is_empty()
	if leer and _hatte_held and Spielzustand.verbindung == "im_spiel" and not _aktiv:
		_aktiv = true
		_neu_tween()
		_tween.tween_property(self, "modulate:a", 1.0, EIN)
		_tween.tween_interval(SICHERUNG)
		_tween.tween_callback(_aus)
	elif not leer and _aktiv:
		_aus()
	_hatte_held = not leer

func _aus() -> void:
	_aktiv = false
	_neu_tween()
	_tween.tween_property(self, "modulate:a", 0.0, AUS)

func _neu_tween() -> void:
	if _tween and _tween.is_valid():
		_tween.kill()
	_tween = create_tween()
