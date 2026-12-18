extends Node
## Händler und Questfigur an derselben Stelle sind eine Figur (Fehlerliste F12, wie im Web „anStelle“).
var fehler := 0

func _ok(b: bool, t: String) -> void:
	print(("ok   " if b else "FEHLT ") + t)
	if not b:
		fehler += 1

func _ready() -> void:
	var roh = JSON.parse_string(FileAccess.get_file_as_string("res://netz/npcs.json"))
	Spielzustand.npcs = {}
	Netz._npcs_setzen()
	var n: Dictionary = Spielzustand.npcs
	_ok(n.size() < roh.size() and n.size() >= roh.size() - 25, "Figuren: %d von %d (doppelte zusammengefasst)" % [n.size(), roh.size()])
	_ok(n.has("mira") and String(n["mira"].laden) == "traenke" and String(n["mira"].quest) != "", "Mira: Questfigur mit Laden Tränke")
	_ok(not n.has("laden_traenke"), "kein zweites Männchen laden_traenke")
	_ok(n.has("laden_waffen") or n.has("laden_schmiede") or n.keys().any(func(k): return String(k).begins_with("laden_")), "reine Händler bleiben")
	var doppelt := 0
	for a in n:
		for b in n:
			if String(a) < String(b) and n[a].name == n[b].name and (n[a].pos as Vector2).distance_to(n[b].pos) < 0.6:
				doppelt += 1
	_ok(doppelt == 0, "keine zwei gleichnamigen Figuren auf derselben Stelle (%d)" % doppelt)
	print("FEHLER: %d" % fehler)
	get_tree().quit(fehler)
