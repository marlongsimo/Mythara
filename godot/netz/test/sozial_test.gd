extends Node
## Headless-Test Freunde/Flüstern/Stil/Handel-Anfrage gegen den Server (nur Antworten prüfen, kein zweiter Spieler nötig).
var _t := 0.0
var _schritt := 0
var _fertig := false
var _system: Array = []
var _freunde := 0

func _ready() -> void:
	Spielzustand.chat_neu.connect(func(z): if z.kanal in ["system", "fluestern"]: _system.append(z.text); print(z.kanal, ": ", z.text))
	Spielzustand.freunde_geaendert.connect(func(): _freunde += 1)
	await Netz.anmelden(OS.get_environment("GT_NAME"), OS.get_environment("GT_PW"))
	Netz.beitreten()

func _process(dt: float) -> void:
	if _fertig: return
	_t += dt
	if Spielzustand.verbindung != "im_spiel" or Spielzustand.held.is_empty():
		if _t > 30.0: _ende(1)
		return
	_schritt += 1
	if _schritt == 30:
		Netz.stil_setzen("nah", 1); Netz.autoangriff_setzen(true)
		Netz.chat_senden("@NiemandHier123 hallo")
		Netz.handel_fragen("NiemandHier123")
		Netz.freund_anfragen("NiemandHier123")
	if _t > 20.0:
		print("Freunde geladen: ", Spielzustand.freunde_geladen, " (", _freunde, " Meldungen), Liste ", Spielzustand.freunde.size(), ", Anfragen ", Spielzustand.freunde_anfragen, " · skills ", Spielzustand.held.get("skills", {}).keys().size(), " · berufe ", Spielzustand.held.get("berufe", {}).keys().size())
		var ok := Spielzustand.freunde_geladen and _system.size() >= 2
		print(("✓ " if ok else "✗ ") + "Freunde geladen, Flüstern/Handel/Anfrage beantwortet (%d Systemzeilen)" % _system.size())
		_ende(0 if ok else 1)

func _ende(code: int) -> void:
	_fertig = true
	Netz._kanal({"t": "abreise", "tp": false})
	await get_tree().create_timer(0.5).timeout
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
