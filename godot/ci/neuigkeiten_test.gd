extends Node
## Test (godot --headless --path godot res://ci/neuigkeiten_test.tscn): Neuigkeiten ohne Build (17.12.)
## geladen → gemerkt und gezeigt; ohne Netz → zuletzt geladene; kaputtes JSON → nicht übernommen; nichts gemerkt → eingebaut; Bild-Adressen
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var N = load("res://hud/neuigkeiten.gd")
	if FileAccess.file_exists(N.GEMERKT):
		DirAccess.remove_absolute(N.GEMERKT)
	var eingebaut: Dictionary = N.daten()
	_pruef(not eingebaut.is_empty() and (eingebaut["neuigkeiten"] as Array).size() > 0, "nichts gemerkt: eingebaute Neuigkeiten (%d)" % (eingebaut.get("neuigkeiten", []) as Array).size())
	# geladen
	var neu := {"neuigkeiten": [{"id": "n-test", "datum": "2026-12-17", "bild": "/img/echtzeit/start/kristall.webp", "titel": "Testneuigkeit", "aufhaenger": "kurz", "text": "lang"}]}
	var d: Dictionary = N.antwort(HTTPRequest.RESULT_SUCCESS, 200, JSON.stringify(neu).to_utf8_buffer())
	_pruef(not d.is_empty() and String(d["neuigkeiten"][0]["titel"]) == "Testneuigkeit", "geladen: neue Fassung zurück")
	_pruef(String(N.daten()["neuigkeiten"][0]["titel"]) == "Testneuigkeit", "geladen: gemerkt und gezeigt")
	_pruef(N.antwort(HTTPRequest.RESULT_SUCCESS, 200, JSON.stringify(neu).to_utf8_buffer()).is_empty(), "dieselbe Fassung nochmal: kein Neuzeichnen")
	# ohne Netz
	_pruef(N.antwort(HTTPRequest.RESULT_CANT_CONNECT, 0, PackedByteArray()).is_empty(), "ohne Netz: nichts übernommen")
	_pruef(String(N.daten()["neuigkeiten"][0]["titel"]) == "Testneuigkeit", "ohne Netz: zuletzt geladene bleibt")
	_pruef(N.antwort(HTTPRequest.RESULT_SUCCESS, 404, "nicht gefunden".to_utf8_buffer()).is_empty(), "Fehler 404: nichts übernommen")
	# kaputtes JSON
	_pruef(N.antwort(HTTPRequest.RESULT_SUCCESS, 200, "{\"neuigkeiten\": [".to_utf8_buffer()).is_empty(), "kaputtes JSON: nicht übernommen")
	_pruef(N.antwort(HTTPRequest.RESULT_SUCCESS, 200, "{\"anders\": 1}".to_utf8_buffer()).is_empty(), "falsche Form: nicht übernommen")
	_pruef(String(N.daten()["neuigkeiten"][0]["titel"]) == "Testneuigkeit", "nach kaputtem JSON: zuletzt geladene bleibt")
	# kaputte gemerkte Datei → eingebaut
	var f := FileAccess.open(N.GEMERKT, FileAccess.WRITE); f.store_string("kaputt"); f.close()
	_pruef(N.daten() == eingebaut, "gemerkte Datei kaputt: eingebaute")
	DirAccess.remove_absolute(N.GEMERKT)
	# Bilder
	_pruef(N.bild_url("kristall") == "", "eingebauter Bildname")
	_pruef(N.bild_url("/img/echtzeit/start/x.webp") == "https://riftmere.de/img/echtzeit/start/x.webp", "Pfad unter riftmere.de")
	_pruef(N.bild_url("img/neu.webp") == "https://riftmere.de/img/neu.webp", "relativer Pfad")
	_pruef(N.bild_url("https://riftmere.de/img/a.png") == "https://riftmere.de/img/a.png", "volle Adresse riftmere.de")
	_pruef(N.bild_url("https://fremd.example/a.png") == "", "fremde Adresse: nicht laden")
	# eigene Bilder aus dem Werkstatt-Reiter (#711): Name ohne eingebautes Bild → riftmere.de/img/echtzeit/start/<name>.webp
	_pruef(N.bild_url("winterfest") == "https://riftmere.de/img/echtzeit/start/winterfest.webp", "unbekannter Name: Bild von riftmere.de/img/echtzeit/start")
	_pruef(N.bild_url("a?b") == "" and N.bild_url("a:b") == "", "ungültiger Name: nicht laden")
	var Dn: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	Dn["neuigkeiten"]["bild_basis"] = "https://fremd.example/x"
	Werte.setzen(Dn)
	_pruef(N.bild_url("winterfest") == "", "Basis außerhalb von riftmere.de: nicht laden (Kristall)")
	Dn["neuigkeiten"]["bild_basis"] = "https://riftmere.de/neu/"
	Werte.setzen(Dn)
	_pruef(N.bild_url("winterfest") == "https://riftmere.de/neu/winterfest.webp", "Basis nachladbar")
	Werte.setzen(null)
	var tr := TextureRect.new()
	N.bild_setzen(tr, "rabe")
	_pruef(tr.texture != null, "eingebautes Bild gesetzt")
	print("NEUIGKEITEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
