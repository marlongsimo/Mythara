extends Node
## Prüfung Abmelde-Sperre: ohne Kampf 0 s; nach eigenem Treffer/erlittenem Schaden ~15 s; fremde Ereignisse zählen nicht (Aufruf: godot --headless res://hud/test/kampfzeit_pruefung.tscn)
func _ready() -> void:
	Kampfzeit.verbinden()
	print("KZ ohne Kampf: ", Kampfzeit.warten_s())
	Spielzustand.kampf_melden({"ziel_id": 99, "art": "schaden", "wert": 3})
	print("KZ fremdes Ereignis: ", Kampfzeit.warten_s())
	Spielzustand.kampf_melden({"ziel_id": 5, "art": "schaden", "wert": 3, "ich": true})
	print("KZ Schaden erlitten: ", Kampfzeit.warten_s())
	Kampfzeit.zuletzt_ms = -1000000
	Spielzustand.kampf["ziel_id"] = 7
	Spielzustand.kampf_melden({"ziel_id": 7, "art": "kritisch", "wert": 9})
	print("KZ eigener Treffer: ", Kampfzeit.warten_s())
	Kampfzeit.zuletzt_ms = Time.get_ticks_msec() - 16000
	Spielzustand.kampf["aktiv"] = false
	print("KZ nach 16 s: ", Kampfzeit.warten_s())
	Spielzustand.kampf["aktiv"] = true
	print("KZ Ziel aktiv: ", Kampfzeit.warten_s())
	get_tree().quit()
