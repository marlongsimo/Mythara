extends Node
## Test (godot --headless --path godot res://ci/nischenwaffen_test.tscn): Etappe 1 – Nischenwaffen am Helden v5
##  - die vier Waffen haben Teile (daten/ausruestung.json) und die Teile liegen als Modell vor
##  - Haltung: Wüstenwind/Mondsichel zweihändig, Arkanum mit Buch-Haltung, Schildbogen wie Bogen; Ritterschwert unverändert
##  - die Clips gibt es im Helden v5
const Aussehen := preload("res://figuren/aussehen.gd")
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _clips(pfad: String) -> Array:
	var b := FileAccess.get_file_as_bytes(pfad)
	if b.size() < 20:
		return []
	var n := b.decode_u32(12)
	var j = JSON.parse_string(b.slice(20, 20 + n).get_string_from_utf8())
	return (j.get("animations", []) as Array).map(func(a): return String(a.get("name", "")).trim_suffix("-loop")) if j is Dictionary else []

func _ready() -> void:
	var soll := {"wuestenwind": ["ruhe_2h", "laufen_2h", "stich2h"], "mondsichel": ["ruhe_2h", "laufen_2h", "hieb2h"], "arkanum": ["ruhe_buch", "laufen_buch", "zauber_buch"], "eisenwacht_schildbogen": ["ruhe_bogen", "laufen_bogen", "bogen"]}
	var clips := _clips("res://modelle/figuren/held5mann.glb")
	for gid in soll:
		var fig := {}
		var key: String = Aussehen.art_fuer(fig, {"g": "mann"}, "schwert", {"waffe": gid})
		var f: Dictionary = fig.get(key, {})
		var s: Array = soll[gid]
		_pruef(String(f.get("ruhe", "")) == s[0] and String(f.get("lauf", "")) == s[1] and String(f.get("angriff", "")) == s[2], "%s: Haltung %s/%s, Angriff %s" % [gid, f.get("ruhe"), f.get("lauf"), f.get("angriff")])
		_pruef((f.get("teile", []) as Array).size() > 0, "%s: Waffenteil %s" % [gid, str(f.get("teile"))])
		if not clips.is_empty():
			_pruef(s.all(func(c): return c in clips), "%s: Clips im Helden v5" % gid)
	var fig2 := {}
	var k2: String = Aussehen.art_fuer(fig2, {"g": "mann"}, "schwert", {"waffe": "ritterschwert"})
	_pruef(String(fig2[k2].ruhe) == "ruhe" and String(fig2[k2].get("angriff", "")) == "", "Ritterschwert: Haltung unverändert")
	# Stab senkrecht halten (Befund Build 114: mit „ruhe“ steckte die Spitze im Boden)
	var fig3 := {}
	var k3: String = Aussehen.art_fuer(fig3, {"g": "frau"}, "stab", {})
	_pruef(String(fig3[k3].ruhe) == "ruhe_2h" and String(fig3[k3].lauf) == "laufen_2h", "Startstab: Haltung senkrecht (ruhe_2h/laufen_2h)")
	var fig4 := {}
	var k4: String = Aussehen.art_fuer(fig4, {"g": "mann"}, "stab", {"waffe": "hirtenstab"})
	_pruef(String(fig4[k4].ruhe) == "ruhe_2h", "Hirtenstab angelegt: Haltung senkrecht")
	print("NISCHENWAFFEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
