extends "res://hud/fenster_bank.gd"
## Testhilfe: merkt sich, was das Bankfenster senden würde
var gesendet: Array = []
func _senden(m: Dictionary) -> void:
	gesendet.append(m)
