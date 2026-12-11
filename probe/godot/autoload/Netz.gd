extends Node
## Verbindung zum Server (Besitzer: Godot-Netz, Zweig claude/godot-netz). Siehe ARCHITEKTUR.md.
## DIES IST DAS GERÜST des Leads: Funktionsnamen und Parameter sind verbindlich (Oberfläche und Welt rufen nur diese auf),
## der Inhalt ist Sache von Netz. Solange nichts verbunden ist, bleibt `Spielzustand.verbindung == "getrennt"` und die Welt läuft im Offline-Modus.

func anmelden(_email: String, _passwort: String) -> void:
	push_warning("Netz.anmelden: noch nicht umgesetzt")

func registrieren(_email: String, _passwort: String) -> void:
	push_warning("Netz.registrieren: noch nicht umgesetzt")

func abmelden() -> void:
	Spielzustand.zuruecksetzen()
	Spielzustand.konto = null
	Spielzustand.verbindung = "getrennt"

func konto_loeschen() -> void:
	push_warning("Netz.konto_loeschen: noch nicht umgesetzt")

func held_waehlen(_id) -> void:
	push_warning("Netz.held_waehlen: noch nicht umgesetzt")

func held_erstellen(_daten: Dictionary) -> void:
	push_warning("Netz.held_erstellen: noch nicht umgesetzt")

func beitreten() -> void:
	push_warning("Netz.beitreten: noch nicht umgesetzt")

## Ziel in Feldern (Weltkoordinate minus 6400)
func gehe_zu(_pos: Vector2) -> void:
	push_warning("Netz.gehe_zu: noch nicht umgesetzt")

func angreifen(_ziel_id) -> void:
	push_warning("Netz.angreifen: noch nicht umgesetzt")

func chat_senden(_text: String) -> void:
	push_warning("Netz.chat_senden: noch nicht umgesetzt")

func inventar_nutzen(_platz: int) -> void:
	push_warning("Netz.inventar_nutzen: noch nicht umgesetzt")

func inventar_ablegen(_platz: int) -> void:
	push_warning("Netz.inventar_ablegen: noch nicht umgesetzt")
