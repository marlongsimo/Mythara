extends Control
## Teleport/Wegstein im Live-Spiel: kein eigenes Fenster, sondern das Aktionsmenü (Pergament, Theme „MenueRahmen“) mit den Reisezielen in der Bildschirmmitte
## (rahmen.ts wegsteinMenue: Kopf „Wegstein · n Ladungen“ bzw. „Reisekarte · einmal am Tag frei“, je Ziel eine Zeile mit Kompass).
## Dieses „Fenster“ öffnet das Aktionsmenü und schließt sich gleich wieder. Daten tolerant aus Spielzustand: wegziele = [{id, name}], wegstein_ladungen (int), reisekarte (bool);
## fehlt wegziele, gelten die Ziele aus shared/wegstein.ts. Aktion nur über Netz.wegstein_reiben(id), falls vorhanden. Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true
static func titel() -> String: return "Teleport"

const ZIELE := [["weidenhain_linde", "Weidenhain – die Linde"], ["osthof_muehle", "Osthof – die Windmühle"], ["kielmund", "Kielmund – der Wegstein"], ["steinhag", "Steinhag – der Markt"], ["ostufer_turm", "Ostufer – der Turm"]]

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_oeffnen.call_deferred()

func _oeffnen() -> void:
	var hud := GhHilfe.hud_von(self)
	if hud == null or not hud.has_method("fenster_oeffnen"):
		schliessen.emit()
		return
	var ziele = GhHilfe.zustand("wegziele")
	if ziele == null and Netz.has_method("wegziele") and not Netz.splitternetz().is_empty():
		ziele = Netz.wegziele()   # freie Ziele: Splitternetz (Etappe 1) bzw. die freigeschalteten alten Wegstein-Ziele
	var liste: Array = []
	if ziele is Array:
		for z in ziele:
			liste.append([String(z.get("id", "")), String(z.get("name", ""))])
	else:
		liste = ZIELE
	var l = GhHilfe.zustand("wegstein_ladungen")
	var ladungen := int(l) if l != null else 0
	var karte: bool = GhHilfe.zustand("reisekarte") == true
	var kopf := Tx.t("Reisekarte · einmal am Tag frei") if karte else (Tx.t("Wegstein · {1} Ladung", [ladungen]) if ladungen == 1 else Tx.t("Wegstein · {1} Ladungen", [ladungen]))
	var akt: Array = []
	for z in liste:
		var id: String = z[0]
		akt.append({"text": Tx.t(String(z[1])), "sym": "🗺️" if karte else "🧭", "tat": func():
			if Netz.has_method("wegstein_reiben"):
				Netz.call("wegstein_reiben", id)})
	if liste.is_empty():
		akt.append({"text": Tx.t("Der Stein bleibt kalt – er kennt noch keinen Ort. Agnes an der Linde in Weidenhain weiß mehr."), "sym": "✨", "tat": func(): pass})
	hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": hud.size.x * 0.5, "y": hud.size.y * 0.5, "gruppen": [{"kopf": kopf, "farbe": Color("5fcf6a"), "aktionen": akt}]})
	schliessen.emit()
