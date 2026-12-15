extends Node
## Test (lokal, mit Paket-Server wie ci/INHALTE.md und leerem Zwischenspeicher): godot --headless --path godot res://ci/inhalte_frage_test.tscn -- inhalte
## 1) „Später“: nichts geladen, Stand bleibt, Inhalte.spaeter = true. 2) „Jetzt laden“: Pakete geladen und eingehängt.
func _ready() -> void:
	var fehler := 0
	var gefragt := [0]
	var v0 := Inhalte.version
	await Inhalte.aktualisieren(func(info: Dictionary) -> bool:
		gefragt[0] += 1
		print("FRAGE gesamt=%.1f MB pflicht=%s" % [float(info["gesamt"]) / 1048576.0, info["pflicht"]])
		return false)
	if gefragt[0] != 1 or not Inhalte.spaeter or Inhalte.version != v0:
		push_error("FRAGE: Später falsch (gefragt %d, später %s, Version %s)" % [gefragt[0], Inhalte.spaeter, Inhalte.version]); fehler += 1
	await Inhalte.aktualisieren(func(_info: Dictionary) -> bool: return true)
	if Inhalte.spaeter or Inhalte.version == v0 or Inhalte.letzter_fehler != "":
		push_error("FRAGE: Laden falsch (Version %s, Fehler %s)" % [Inhalte.version, Inhalte.letzter_fehler]); fehler += 1
	print("FRAGE: ", "ok" if fehler == 0 else "FEHLER", " · ", Inhalte.diag())
	get_tree().quit(fehler)
