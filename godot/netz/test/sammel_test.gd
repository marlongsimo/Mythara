extends Node
## Headless-Test Skilling: hinlaufen, sammeln, Ereignisse und leere Stellen mitschreiben.
## Start: GT_NAME=… GT_PW=… godot --headless --path . res://netz/test/sammel_test.tscn -- --server=… --sammeln=holz,ankerholm_kiefer_7,5843.5,3267.5
var _t := 0.0
var _los := false
var _fertig := false
var _ereignisse: Array = []
var _leer := {}

func _ready() -> void:
	Spielzustand.meldung_neu.connect(func(m): print("meldung: ", m.text))
	Spielzustand.chat_neu.connect(func(z): if z.kanal == "system": print("system: ", z.text))
	Spielzustand.sammel_ereignis.connect(func(e): _ereignisse.append(e.tat); print("sammeln: ", e))
	Spielzustand.sammel_leer_geaendert.connect(func(b): _leer[b] = Spielzustand.sammel_leer[b].size())
	Spielzustand.inventar_geaendert.connect(func(): print("inventar: ", Spielzustand.inventar.plaetze.map(func(p): return "%s×%d" % [p.id, p.anzahl])))
	await Netz.anmelden(OS.get_environment("GT_NAME"), OS.get_environment("GT_PW"))
	Netz.beitreten()

func _process(dt: float) -> void:
	if _fertig: return
	_t += dt
	if Spielzustand.verbindung != "im_spiel" or Spielzustand.held.is_empty(): 
		if _t > 30.0: _ende(1)
		return
	if not _los:
		_los = true
		var a := ""
		for x in OS.get_cmdline_user_args(): if x.begins_with("--sammeln="): a = x.substr(10)
		var t := a.split(",")
		print("held ", Spielzustand.held.pos, " → sammeln ", t[0], " ", t[1], " leere Stellen je Beruf: ", _leer)
		Netz.sammeln(t[0], t[1], Vector2(float(t[2]), float(t[3])))
	if _t > 75.0:
		print("Ereignisse: ", _ereignisse, " · Held ", Spielzustand.held.pos)
		var ok := _ereignisse.has("start") or _ereignisse.has("nein")
		print(("✓ " if ok else "✗ ") + "Server hat auf das Sammeln geantwortet")
		_ende(0 if ok else 1)

func _ende(code: int) -> void:
	_fertig = true
	Netz.sammeln_stop()
	Netz._kanal({"t": "abreise", "tp": false})
	await get_tree().create_timer(0.5).timeout
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
