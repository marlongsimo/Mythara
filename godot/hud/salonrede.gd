class_name Salonrede
## Mit Nia sprechen (Nias Salon, shared/salon.ts · netz/salon.json). Wie Haendlerrede: LOKAL, ohne Server. Hingehen, Nias Gruß mit den Antworten
## „ja“ (Zeig mir den Spiegel.) / „nein“ (Ein andermal.) aus netz/salon.json; bei „ja“ öffnet sich das Salon-Fenster (Spiegel) – Nia ist der EINZIGE
## Weg dorthin (Nutzer 15.12.: die Salontür öffnet nichts mehr). Der Server prüft beim Bezahlen die Nähe (Netz.am_salon).

## Gespräch mit Nia: erst hingehen (stand), dann Gruß mit Ja/Nein
static func sprechen(hud: Node, stand := Vector2.INF) -> void:
	var sd: Dictionary = Netz.salon_daten() if Netz.has_method("salon_daten") else {}
	var wer := String(sd.get("wer", "Nia"))
	Netz.hingehen(stand, func():
		var gruss := String(sd.get("gruss", ""))
		if gruss == "":
			spiegel(hud)
			return
		hud.fenster_oeffnen("dialog", "dialog", {"npc": "lokal:" + wer, "zeilen": [{"wer": wer, "text": Tx.t(gruss)}],
			"antworten": [{"id": "ja", "text": Tx.t(String(sd.get("ja", "Zeig mir den Spiegel.")))}, {"id": "nein", "text": Tx.t(String(sd.get("nein", "Ein andermal.")))}],
			"bei_wahl": func(id: String):
				if id == "ja":
					spiegel.call_deferred(hud)   # nach dem Schließen des Gesprächs
				return "zu"}))

## Direkt zu Nias Spiegel (Menü „Neues Aussehen“): hingehen, dann das Salon-Fenster ohne den Gruß
static func direkt(hud: Node, stand := Vector2.INF) -> void:
	Netz.hingehen(stand, func(): spiegel(hud))

static func spiegel(hud: Node) -> void:
	if Spielzustand.verbindung != "im_spiel":
		Spielzustand.melden(Tx.t("Der Salon ist nur mit Anmeldung nutzbar."), "fehler")
		return
	hud.fenster_oeffnen("salon", "salon", {"spiegel": true})
