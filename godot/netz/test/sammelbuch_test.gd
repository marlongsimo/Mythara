extends Node
## Sammelbuch (Paket 9): Seiten da, eigenes Buch laden (frisches Konto: leer, aber Antwort kommt), Fortschritt 0 von N – frisches Testkonto (am Ende gelöscht).
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _fehler := 0

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _warte(bed: Callable, s: float) -> bool:
	var t := 0.0
	while not bed.call() and t < s:
		await get_tree().process_frame
		t += get_process_delta_time()
	return bed.call()

func _ready() -> void:
	var b := Netz.sammelbuch_seiten()
	_pruef(b.get("seiten", []).size() > 5 and b.get("pets", []).has("nagbert"), "Seiten da: %d, Pets: %d" % [b.seiten.size(), b.pets.size()])
	var f0 := Netz.sammelbuch_fortschritt()
	_pruef(int(f0.gesamt[0]) == 0 and int(f0.gesamt[1]) > 10, "leerer Fortschritt: %s" % str(f0.gesamt))
	await Konto.registrieren(_name, _pw)
	var n := [0]
	Spielzustand.sammelbuch_geaendert.connect(func(): n[0] += 1)
	await Netz.sammelbuch_laden()
	_pruef(n[0] == 1 and Spielzustand.sammelbuch.get("geladen", false), "Buch geladen: %s" % str(Spielzustand.sammelbuch).left(140))
	var f := Netz.sammelbuch_fortschritt()
	_pruef(int(f.gesamt[0]) == 0 and f.seiten.size() == b.seiten.size(), "frisches Konto: 0 von %s gesammelt" % str(f.gesamt[1]))
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
