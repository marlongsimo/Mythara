extends Node
## Headless-Test Neuverbinden (Leitstelle 11.12., Apple-Prüfer wechseln oft die App):
## 1. Verbindung bricht weg → Held kommt von selbst zurück (Spielzustand.verbindung: im_spiel → verbindet → im_spiel)
## 2. App 4 s im Hintergrund, Verbindung noch da → Puls beantwortet, kein Neuverbinden
## 3. Token gilt als abgelaufen → wird beim Neuverbinden aufgefrischt, ohne neues Anmelden
## Start: GT_NAME=… GT_PW=… godot --headless --path . res://netz/test/wieder_test.tscn -- --server=ws://localhost:8787/r1 --bei=48.5,37.5

var _t := 0.0
var _schritt := 0
var _ab := 0.0
var _fehler := 0
var _fertig := false
var _wechsel: Array = []

func _ready() -> void:
	Spielzustand.verbindung_geaendert.connect(func(v): _wechsel.append(v); print("verbindung: ", v))
	Spielzustand.meldung_neu.connect(func(m): print("meldung: ", m.text))
	await Netz.anmelden(OS.get_environment("GT_NAME"), OS.get_environment("GT_PW"))
	if Spielzustand.helden.is_empty():
		print("✗ Testkonto ohne Helden"); _ende(1); return
	Netz.beitreten()

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _process(dt: float) -> void:
	if _fertig: return
	_t += dt
	if _t > 120.0: print("Zeitüberschreitung"); _ende(1); return
	var im := Spielzustand.verbindung == "im_spiel"
	match _schritt:
		0:
			if im: _schritt = 1; _ab = _t
		1:
			if _t - _ab > 3.0:
				print("— Verbindung bricht weg"); _wechsel.clear()
				Netz._neu_verbinden("Test: Netz weg"); _schritt = 2; _ab = _t
		2:
			if im:
				_pruef(_wechsel.has("verbindet"), "beim Verlust „verbindet“ gemeldet")
				_pruef(not Spielzustand.held.is_empty(), "Held wieder da nach %.1f s" % (_t - _ab))
				_schritt = 3; _ab = _t
			elif _t - _ab > 20.0: _pruef(false, "nicht neu verbunden"); _ende(_fehler)
		3:
			if _t - _ab > 2.0:
				print("— 4 s Hintergrund"); _wechsel.clear()
				Netz._notification(Node.NOTIFICATION_APPLICATION_PAUSED); _schritt = 4; _ab = _t
		4:
			if _t - _ab > 4.0:
				Netz._notification(Node.NOTIFICATION_APPLICATION_RESUMED); _schritt = 5; _ab = _t
		5:
			if _t - _ab > 3.0:
				_pruef(_wechsel.is_empty() and im, "nach dem Hintergrund ohne Neuverbinden weiter im Spiel")
				print("— Token abgelaufen + Verbindung weg"); _wechsel.clear()
				Konto.token_verwerfen(); Netz._neu_verbinden("Test: Token"); _schritt = 6; _ab = _t
		6:
			if im:
				_pruef(Konto.angemeldet(), "mit aufgefrischtem Token wieder im Spiel nach %.1f s, ohne neues Anmelden" % (_t - _ab))
				_ende(_fehler)
			elif _t - _ab > 20.0: _pruef(false, "mit abgelaufenem Token nicht zurück"); _ende(_fehler)

func _ende(code: int) -> void:
	_fertig = true
	Netz._kanal({"t": "abreise", "tp": false})
	await get_tree().create_timer(0.3).timeout
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
