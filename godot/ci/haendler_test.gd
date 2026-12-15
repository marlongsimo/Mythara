extends Node
## Test „Sprechen“ mit Händlern (godot --headless --path godot res://ci/haendler_test.tscn): lokale Rede statt Server-„rede“; Exit 1 bei Fehlern.
var fehler := 0
var aufrufe: Array = []   # [datei, schluessel, daten]

func pruefe(ok: bool, text: String) -> void:
	print(("HAENDLER ok     " if ok else "HAENDLER FEHLER ") + text)
	if not ok:
		fehler += 1

## Attrappe des HUD: merkt sich die geöffneten Fenster
func fenster_oeffnen(datei: String, schluessel := "", daten = null) -> void:
	aufrufe.append([datei, schluessel, daten])

func _ready() -> void:
	var npcs = JSON.parse_string(FileAccess.get_file_as_string("res://netz/npcs.json"))
	var laeden: Array = []
	for k in npcs:
		if String(npcs[k].get("laden", "")) != "":
			laeden.append(String(npcs[k]["laden"]))
	pruefe(laeden.size() > 100, "%d Laden-Figuren in netz/npcs.json" % laeden.size())
	var ohne: Array = []
	for l in laeden:
		if Haendlerrede.daten(l).is_empty() or String(Haendlerrede.daten(l).get("gruss", "")) == "":
			ohne.append(l)
	pruefe(ohne.is_empty(), "jede Laden-Figur hat Gruß und Abschied (ohne: %s)" % str(ohne))
	# Reden mit „waffen“ (Brann Hackebeil)
	Haendlerrede.sprechen(self, "waffen")
	pruefe(aufrufe.size() == 1 and aufrufe[0][0] == "dialog", "Sprechen öffnet das Gesprächsfenster (kein Server-„rede“)")
	var dd: Dictionary = aufrufe[0][2]
	pruefe(String(dd["npc"]).begins_with("lokal:") and (dd["zeilen"] as Array).size() == 1 and String(dd["zeilen"][0]["text"]) != "", "lokale Kennung und ein Satz")
	pruefe((dd["antworten"] as Array).size() == 2 and dd["antworten"][1]["id"] == "laden", "Antworten: Nein danke / Laden ansehen")
	var r = (dd["bei_wahl"] as Callable).call("nein")
	pruefe(r is Array and String(r[0]["text"]) != "", "„Nein danke“ → Abschiedssatz")
	var z = (dd["bei_wahl"] as Callable).call("laden")
	pruefe(z is String and z == "zu", "„Laden ansehen“ beendet das Gespräch")
	await get_tree().process_frame
	pruefe(aufrufe.size() == 2 and aufrufe[1][0] == "laden" and aufrufe[1][2]["id"] == "waffen", "danach öffnet sich der Laden (nach dem Schließen)")
	# Bewohner ohne Laden (nurReden), falls es einen gibt
	var nur := ""
	for l in laeden:
		if bool(Haendlerrede.daten(l).get("nurReden", false)):
			nur = l
			break
	if nur != "":
		aufrufe.clear()
		Haendlerrede.sprechen(self, nur)
		var d2: Dictionary = aufrufe[0][2]
		pruefe((d2["antworten"] as Array).size() == 1, "Bewohner ohne Laden: nur „Auf Wiedersehen.“")
	print("HAENDLER Ergebnis: Fehler ", fehler)
	get_tree().quit(1 if fehler > 0 else 0)
