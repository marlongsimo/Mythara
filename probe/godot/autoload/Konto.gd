extends Node
## Supabase-Konto (Besitzer: Godot-Netz). Nur der Publishable Key (realtime/client/src/verbindung), nie ein Secret.
## Gerüst des Leads: Funktionsnamen verbindlich, Inhalt Sache von Netz. Ergebnis immer über Spielzustand.konto / Spielzustand.meldung.

func registrieren(_email: String, _passwort: String) -> void:
	push_warning("Konto.registrieren: noch nicht umgesetzt")

func anmelden(_email: String, _passwort: String) -> void:
	push_warning("Konto.anmelden: noch nicht umgesetzt")

func abmelden() -> void:
	Netz.abmelden()

## Pflicht bei Apple: das Konto samt Daten löschen
func konto_loeschen() -> void:
	push_warning("Konto.konto_loeschen: noch nicht umgesetzt")
