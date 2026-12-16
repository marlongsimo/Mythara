extends Skala
## Testhilfe: HUD-Ersatz, merkt sich das zuletzt geöffnete Aktionsmenü
var zuletzt: Dictionary = {}
func fenster_oeffnen(_datei: String, _sk := "", daten = null) -> void:
	zuletzt = daten if daten is Dictionary else {}
