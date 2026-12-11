extends Node
## Prüft ohne Server, dass „ang“ aus der Namensliste in spieler[id].ausruestung landet (Formate: Dictionary, Liste, {g}).
func _ready() -> void:
	var f := 0
	Netz._held_id = 1
	Spielzustand.spieler_setzen(7, {"pos": Vector2.ZERO})
	Spielzustand.spieler_setzen(8, {"pos": Vector2.ZERO})
	Netz._kanal_nachricht({"t": "namen", "liste": [
		{"id": 7, "name": "A", "stufe": 3, "a": {"aussehen": {"g": "mann"}, "waffe": "schwert"}, "ang": {"kopf": "eisenhelm", "brust": {"g": "lederwams"}}},
		{"id": 8, "name": "B", "stufe": 2, "a": {"aussehen": {"g": "frau"}, "waffe": "bogen"}, "ang": [["beine", "lederhose"]]}]})
	var a: Dictionary = Spielzustand.spieler[7]
	var b: Dictionary = Spielzustand.spieler[8]
	print(a, "\n", b)
	if a.ausruestung != {"kopf": "eisenhelm", "brust": "lederwams"} or a.aussehen != {"g": "mann"} or a.waffe != "schwert" or a.level != 3: f += 1; print("✗ A")
	if b.ausruestung != {"beine": "lederhose"} or b.waffe != "bogen": f += 1; print("✗ B")
	print("✓ ang → ausruestung" if f == 0 else "✗ Fehler")
	get_tree().quit(f)
