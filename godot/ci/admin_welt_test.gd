extends Node
## Offline mit eigenem Benutzerverzeichnis ausführen. Keine echten Server oder Konten.
var fehler := 0

func pruefen(ok: bool, text: String) -> void:
	if not ok:
		fehler += 1
		push_error(text)

func _ready() -> void:
	pruefen(Netz._welt_url("beta") == "wss://welt.riftmere.de/r1", "Spielserver")
	pruefen(Netz._welt_url("admin") == "wss://welt.riftmere.de/admin", "Admin-Server")
	pruefen(Netz._welt_url("falsch") == "", "Unbekannte Welt")
	for inhalt in ['{}', '{"admin_isoliert":true}', '{"ok":true,"admin_isoliert":false}', '{"ok":true,"admin_isoliert":"true"}', '{"ok":true,"admin_isoliert":1}']:
		pruefen(not Netz._admin_health_ok([0, 200, [], inhalt.to_utf8_buffer()]), "Unsicherer Server")
	var sicher := '{"ok":true,"admin_isoliert":true}'.to_utf8_buffer()
	pruefen(Netz._admin_health_ok([0, 200, [], sicher]), "Isolierter Admin-Server")
	pruefen(not Netz._admin_health_ok([0, 302, [], sicher]), "Umleitung")
	Netz.server_url = "wss://test.invalid/r1"
	pruefen(Netz._welt_url("admin") == "", "Kein Wechsel auf Produktion aus Testumgebung")
	Netz.server_url = "ws://127.0.0.1:8787/"
	pruefen(Netz._welt_url("admin") == Netz.server_url, "Lokaler Test")
	Netz.admin_server_url = "ws://localhost:8788"
	pruefen(Netz._welt_url("admin") == Netz.admin_server_url, "Separater Testserver")
	Welten.waehlen("admin")
	pruefen(not Netz._konto_erlaubt(), "Keine Kontoänderungen bei Admin-Wahl")
	Netz._verbindungswelt = "admin"
	Netz._soll_verbunden = true
	Netz._verloren(-2, "Test")
	pruefen(Netz._welt_parameter() == "&weltid=admin", "Reconnect und Kampf bleiben Admin")
	Netz._admin_frist = 10000
	Netz._nachricht('{"t":"weltid","id":"admin"}')
	pruefen(Netz._admin_frist == -1, "Welt bestätigt")
	Spielzustand.admin_stand = {"stand": 1}
	Netz._nachricht('{"t":"weltid","id":"beta"}')
	pruefen(not Netz._soll_verbunden and Netz.get_meta("welt_id") == "admin", "Kein Rückfall auf normale Welt")
	pruefen(Spielzustand.admin_stand.is_empty(), "Admin-Daten verworfen")
	Netz._soll_verbunden = true
	Netz._verbindungswelt = "admin"
	Netz._admin_frist = 0
	Netz._wachhund(0.1)
	pruefen(not Netz._soll_verbunden and Netz.get_meta("welt_id") == "admin", "Keine Bestätigung, kein Rückfall")
	Welten.waehlen("beta")
	pruefen(Netz._konto_erlaubt() and Netz._welt_parameter().is_empty(), "Bewusste Rückkehr")
	print("ADMIN-WELT Fehler: ", fehler)
	get_tree().quit(fehler)
