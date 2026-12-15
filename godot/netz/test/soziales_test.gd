extends Node
## Soziales (Paket 5): Freundschaftsanfrage live (Ping an den anderen), Antwort „angenommen“, zu_freund-Antwort – mit ZWEI frischen Testkonten (am Ende gelöscht).
## Zwei Prozesse mit eigenem XDG_DATA_HOME: --rolle=a (fragt an, will zum Freund), --rolle=b (nimmt an); Absprache über --datei=PFAD (b schreibt seinen Namen, a schreibt „fertig“ nach PFAD.fertig).
var _rolle := "a"
var _datei := ""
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
	for a in OS.get_cmdline_user_args() + OS.get_cmdline_args():
		if a.begins_with("--rolle="): _rolle = a.substr(8)
		elif a.begins_with("--datei="): _datei = a.substr(8)
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "[%s] im Spiel als %s" % [_rolle, _name])
	if _rolle == "a": await _a()
	else: await _b()
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "[%s] Testkonto gelöscht" % _rolle)
	print("Ergebnis [%s]: %d Fehler" % [_rolle, _fehler])
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)

func _a() -> void:
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei), 60.0), "[a] Absprache-Datei da")
	var b := FileAccess.get_file_as_string(_datei)
	var ping := [null]
	Spielzustand.freundanfrage_neu.connect(func(von, ang): ping[0] = [von, ang])
	var zf := [null]
	Spielzustand.zu_freund_ergebnis.connect(func(n, ok, t): zf[0] = [n, ok, t])
	Netz.freund_anfragen(b)
	_pruef(await _warte(func(): return Spielzustand.freunde_gesendet.has(b), 15.0), "[a] Anfrage an %s steht in „gesendet“" % b)
	_pruef(await _warte(func(): return ping[0] != null and ping[0][1] == true, 40.0), "[a] bekommt live „angenommen“ von %s: %s" % [b, str(ping[0])])
	_pruef(await _warte(func(): return Spielzustand.freunde.any(func(f): return String(f.get("n", "")) == b), 10.0), "[a] %s steht in der Freundesliste" % b)
	Netz.zu_freund(b)
	_pruef(await _warte(func(): return zf[0] != null, 10.0), "[a] zu_freund beantwortet: %s" % str(zf[0]))
	_pruef(zf[0] != null and zf[0][1] == false and String(zf[0][2]) != "", "[a] zu_freund wird (Ankerholm/Startinsel) mit Grund abgelehnt")
	Netz.zu_freund("GT_Niemand")
	await get_tree().create_timer(1.5).timeout
	_pruef(Spielzustand.verbindung == "im_spiel", "[a] Verbindung bleibt")
	var f := FileAccess.open(_datei + ".fertig", FileAccess.WRITE); f.store_string("ja"); f.close()

func _b() -> void:
	var f := FileAccess.open(_datei, FileAccess.WRITE); f.store_string(_name); f.close()
	var ping := [null]
	Spielzustand.freundanfrage_neu.connect(func(von, ang): ping[0] = [von, ang])
	_pruef(await _warte(func(): return ping[0] != null and ping[0][1] == false, 60.0), "[b] bekommt live die Anfrage: %s" % str(ping[0]))
	if ping[0] == null: return
	var a: String = ping[0][0]
	Netz.freund_antworten(a, true)
	_pruef(await _warte(func(): return Spielzustand.freunde.any(func(x): return String(x.get("n", "")) == a), 15.0), "[b] %s steht in der Freundesliste" % a)
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei + ".fertig"), 60.0), "[b] a ist fertig")
