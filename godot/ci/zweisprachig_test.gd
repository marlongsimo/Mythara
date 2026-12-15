extends Node
## „Deutsch | English“-Texte: nur die gewählte Sprache wird gezeigt (Fehlerliste B8).
var fehler := 0
func _ok(b: bool, t: String) -> void:
	print(("ok   " if b else "FEHLT ") + t)
	if not b:
		fehler += 1
func _ready() -> void:
	var s := "Dein Rucksack ist voll. | Your backpack is full."
	Einstellungen.sprache = "de"
	_ok(Tx.wahl(s) == "Dein Rucksack ist voll.", "de: nur Deutsch (%s)" % Tx.wahl(s))
	Einstellungen.sprache = "en"
	_ok(Tx.wahl(s) == "Your backpack is full.", "en: nur Englisch (%s)" % Tx.wahl(s))
	_ok(Tx.wahl("Kein Trenner hier") == "Kein Trenner hier", "ohne Trenner unverändert")
	_ok(Tx.wahl("A | B | C") == "A | B | C", "ungerade Teile unverändert")
	_ok(Tx.wahl("Du bekommst Holz. Dazu 3 Splitter. | You get wood. Plus 3 shards.") == "You get wood. Plus 3 shards.", "zusammengesetzter Satz")
	_ok(Tx.t(s) == "Your backpack is full.", "Tx.t wählt ebenfalls")
	Einstellungen.sprache = "de"
	print("FEHLER: %d" % fehler)
	get_tree().quit(fehler)
