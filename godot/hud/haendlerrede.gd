class_name Haendlerrede
## Mit einem Händler oder Bewohner sprechen – wie im Web (welt3d/haendler3d.ts haendlerReden): LOKAL, ohne Server (der Server kennt nur Questfiguren;
## „rede“ an einen Händler ergäbe „Hier ist niemand.“). Gruß oder eine weitere Zeile zufällig; Antworten „Nein danke.“ / „Laden ansehen“
## (Bewohner ohne Laden: „Auf Wiedersehen.“), danach der Abschiedssatz. Daten: netz/haendler.json (erzeugt von netz/werkzeug/haendler.mjs).

static var _daten: Dictionary = {}

static func daten(laden_id: String) -> Dictionary:
	if _daten.is_empty():
		var f := FileAccess.open("res://netz/haendler.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary:
				_daten = d
	return _daten.get(laden_id, {})

## Hingehen (stand) und reden; ohne Daten (unbekannter Laden) wird nur der Laden geöffnet
static func sprechen(hud: Node, laden_id: String, stand := Vector2.INF) -> void:
	var d := daten(laden_id)
	Netz.hingehen(stand, func():
		if d.is_empty():
			hud.fenster_oeffnen("laden", "laden", {"id": laden_id})
			return
		var wer := String(d.get("haendler", ""))
		var saetze: Array = [d.get("gruss", "")]
		saetze.append_array(d.get("zeilen", []))
		saetze = saetze.filter(func(s): return String(s) != "")
		var text := Tx.t(String(saetze[randi() % saetze.size()])) if not saetze.is_empty() else ""
		var nur: bool = bool(d.get("nurReden", false))
		var antworten: Array = [{"id": "nein", "text": Tx.t("Auf Wiedersehen." if nur else "Nein danke.")}]
		if not nur:
			antworten.append({"id": "laden", "text": Tx.t("Laden ansehen")})
		var tschuess := Tx.t(String(d.get("tschuess", "")))
		hud.fenster_oeffnen("dialog", "dialog", {"npc": "lokal:" + wer, "zeilen": [{"wer": wer, "text": text}], "antworten": antworten,
			"bei_wahl": func(id: String):
				if id == "laden":
					hud.fenster_oeffnen.call_deferred("laden", "laden", {"id": laden_id})   # nach dem Schließen des Gesprächs
					return "zu"
				return [{"wer": wer, "text": tschuess}]}))
