extends SceneTree
## Test mit ECHTEM Server (nur lokal): meldet das Testkonto an (RIFTMERE_FILM_USER / _PASS) und holt die Weltenliste (/konto/welten, mit Origin-Kopfzeile).
func _initialize() -> void:
	call_deferred("_los")

func _los() -> void:
	await process_frame
	var ok = await root.get_node("Konto").anmelden(OS.get_environment("RIFTMERE_FILM_USER"), OS.get_environment("RIFTMERE_FILM_PASS"))
	print("anmelden: ", ok)
	var w = load("res://hud/welten.gd")
	var geaendert = await w.laden()
	print("Liste vom Server: ", geaendert, " Welten: ", str(w.liste.map(func(x): return x.get("id", ""))))
	quit()
