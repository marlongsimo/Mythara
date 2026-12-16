extends Node
## Test (godot --headless --path godot res://ci/heimteleport_test.tscn): Heim-Teleport – Antworten des Servers (#590: erst 15 s nach dem Kampf)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var chat := [""]
	Spielzustand.chat_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	Netz._heimteleport_antwort({"t": "teleport", "ok": false, "rest": 9000, "kampf": true, "text": "Du bist noch im Kampf – in 9 s geht es."})
	_pruef(chat[0] == "Du bist noch im Kampf – in 9 s geht es.", "Kampf mit Servertext: Text im Chat")
	Netz._heimteleport_antwort({"t": "teleport", "ok": false, "rest": 4200, "kampf": true})
	_pruef(chat[0].begins_with("Du bist noch im Kampf – in 5 s geht es."), "Kampf ohne Text: eigene Zeile mit Sekunden (%s)" % chat[0])
	Netz._heimteleport_antwort({"t": "teleport", "ok": false, "rest": 125000})
	_pruef(chat[0].begins_with("Der Teleport sammelt noch Kraft – noch 2:05 Minuten"), "5-Minuten-Pause unverändert")
	print("HEIMTELEPORT: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
