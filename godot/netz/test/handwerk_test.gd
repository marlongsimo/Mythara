extends Node
## Headless-Test Handwerk: Rezeptliste einer Station, hinlaufen, herstellen – Ereignisse mitschreiben.
## Start: GT_NAME=… GT_PW=… godot --headless --path . res://netz/test/handwerk_test.tscn -- --server=… --herstellen=<rezept>,<x>,<y>
var _t := 0.0
var _los := false
var _fertig := false
var _taten: Array = []

func _ready() -> void:
	Spielzustand.chat_neu.connect(func(z): if z.kanal == "system": print("system: ", z.text))
	Spielzustand.herstell_ereignis.connect(func(e): _taten.append(e.tat); print("handwerk: ", e))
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
		for x in OS.get_cmdline_user_args(): if x.begins_with("--herstellen="): a = x.substr(13)
		var t := a.split(",")
		var H := Netz.handwerk()
		print("Daten: ", H.stationen.size(), " Stationen, ", H.werkstaetten.size(), " Werkstätten, ", H.rezepte.size(), " Rezepte; Feuer: ", Netz.rezepte_fuer("feuer").map(func(r): return "%s(hat %d)" % [r.id, r.hat]))
		Netz.herstellen(t[0], 1, Vector2(float(t[1]), float(t[2])))
	if _t > 60.0:
		var ok := _taten.has("start") or _taten.has("nein")
		print(("✓ " if ok else "✗ ") + "Server hat auf das Herstellen geantwortet: ", _taten)
		_ende(0 if ok else 1)

func _ende(code: int) -> void:
	_fertig = true
	Netz.herstellen_stop()
	Netz._kanal({"t": "abreise", "tp": false})
	await get_tree().create_timer(0.5).timeout
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
