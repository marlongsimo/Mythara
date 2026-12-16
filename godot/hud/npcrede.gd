class_name Npcrede
## „Sprechen“ bringt IMMER eine Antwort (Regel des Nutzers 16.12.): hat eine Figur gerade keinen Quest-Dialog (Server: „Hier ist niemand.“) oder antwortet
## der Server nicht, sagt sie ihren eigenen Spruch (netz/npcs.json „spruch“, aus welt/npc_orte.json) bzw. den Gruß ihres Ladens (netz/haendler.json);
## fehlt beides, einen allgemeinen Satz je Art (Wache, Händler, Bewohner). Anzeige: kurzes Gespräch, Sprechblase über der Figur und Zeile im Chat.

## Allgemeine Sätze je Art („DE | EN“); die Figur wählt fest nach ihrer Kennung, damit sie nicht bei jedem Antippen etwas anderes sagt
const SAETZE := {
	"wache": ["Alles ruhig hier. Halt die Augen offen, Wanderer. | All quiet here. Keep your eyes open, traveller.",
		"Die Wacht hält. Geh mit Bedacht. | The Watch holds. Tread carefully.",
		"Keine Sorge, ich pass schon auf. | Don't worry, I'm keeping watch."],
	"haendler": ["Schön, dich zu sehen. Komm ruhig wieder, wenn du etwas brauchst. | Good to see you. Come back whenever you need something.",
		"Die Geschäfte laufen, danke der Nachfrage. | Business is going well, thanks for asking.",
		"Heute ist ein guter Tag zum Handeln. | Today is a good day for trading."],
	"tier": ["Mäh! | Baa!", "Määääh. | Baaaa.", "*kaut zufrieden weiter* | *keeps chewing contentedly*"],
	"bewohner": ["Schöner Tag heute, nicht wahr? | Lovely day today, isn't it?",
		"Ah, ein Wanderer. Pass auf dich auf da draußen. | Ah, a traveller. Take care out there.",
		"Ich hab gerade alle Hände voll zu tun. Ein andermal, ja? | My hands are full right now. Another time, all right?",
		"Man hört so einiges in letzter Zeit … | You hear all sorts of things lately …"],
}

## Art der Figur für die allgemeinen Sätze
static func art(e: Dictionary) -> String:
	var n := String(e.get("name", "")) + " " + String(e.get("rolle", ""))
	if n.begins_with("Schaf") or n.begins_with("Ziege"):
		return "tier"
	if n.contains("Wacht") or n.contains("Wache") or String(e.get("art", "")).contains("wache"):
		return "wache"
	if String(e.get("laden", "")) != "" or String(e.get("kontor", "")) != "" or n.contains("Händler") or n.contains("Kontor"):
		return "haendler"
	return "bewohner"

## Eigener Spruch der Figur („DE | EN“) oder "" (dann gilt ein allgemeiner Satz)
static func eigener_spruch(e: Dictionary) -> String:
	if String(e.get("spruch", "")) != "":
		return String(e["spruch"])
	var laden := String(e.get("laden", ""))
	if laden != "":
		var d := Haendlerrede.daten(laden)
		if String(d.get("gruss", "")) != "":
			return String(d["gruss"])
	return ""

## Was die Figur sagt: eigener Spruch, sonst ein allgemeiner Satz ihrer Art (nie leer)
static func satz(id: String, e: Dictionary) -> String:
	var s := eigener_spruch(e)
	if s != "":
		return s
	var liste: Array = Werte.tabelle("npc.saetze", SAETZE).get(art(e), SAETZE[art(e)])
	return String(liste[absi(hash(id)) % liste.size()])

## Kurzes Gespräch zeigen (ohne Server), dazu Chat-Zeile und – über main.gd – die Sprechblase
static func zeigen(hud: Node, id: String) -> String:
	var e: Dictionary = Spielzustand.npcs.get(id, {})
	var wer := String(e.get("name", id))
	var text := Tx.wahl(satz(id, e))
	if hud != null and hud.has_method("fenster_oeffnen"):
		hud.fenster_oeffnen("dialog", "dialog", {"npc": "lokal:" + wer, "zeilen": [{"wer": wer, "text": text}],
			"antworten": [{"id": "zu", "text": Tx.t("Auf Wiedersehen.")}], "bei_wahl": func(_a: String): return "zu"})
	Spielzustand.chat_hinzufuegen({"von": "", "text": "%s: %s" % [wer, text], "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})
	return text
