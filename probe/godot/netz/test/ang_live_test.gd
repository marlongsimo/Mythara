extends Node
## Live-Test Mitspieler-Ausrüstung („ang“ in namen, Systeme #383) mit ZWEI frischen Konten in zwei Godot-Prozessen:
##   --rolle=a: legt die Waffe ab und wieder an · --rolle=b: beobachtet A in Spielzustand.spieler[id].ausruestung. Beide Konten werden gelöscht.
##   Abstimmung über eine Datei: --datei=<Pfad> (A schreibt seinen Namen hinein).
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _rolle := "a"
var _datei := ""

func _warte(bed: Callable, s: float) -> bool:
	var t := 0.0
	while not bed.call() and t < s:
		await get_tree().process_frame
		t += get_process_delta_time()
	return bed.call()

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--rolle="): _rolle = a.substr(8)
		if a.begins_with("--datei="): _datei = a.substr(8)
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "mann", "frisur": "glatze", "bart": "ohne", "haar": "schwarz", "haut": "mittel"}, "waffe": "schwert"})
	await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0)
	print(_rolle, ": im Spiel als ", _name, " bei ", Spielzustand.held.get("pos"))
	var code := 0
	if _rolle == "a":
		var f := FileAccess.open(_datei, FileAccess.WRITE); f.store_string(_name); f.close()
		await _warte(func(): return not Spielzustand.inventar.get("ausgeruestet", {}).is_empty(), 10.0)
		print("a: angelegt ", Spielzustand.inventar.get("ausgeruestet"))
		await get_tree().create_timer(10.0).timeout
		var waffe := String(Spielzustand.inventar.ausgeruestet.get("waffe", ""))
		print("a: ziehe Waffe aus: ", waffe); Netz.inventar_ausziehen("waffe")
		await get_tree().create_timer(8.0).timeout
		var fach := -1
		for p in Spielzustand.inventar.plaetze: if p.id == waffe: fach = int(p.platz)
		print("a: lege Waffe wieder an (Fach ", fach, ")"); Netz.inventar_nutzen(fach)
		await get_tree().create_timer(10.0).timeout
	else:
		await _warte(func(): return FileAccess.file_exists(_datei) and FileAccess.get_file_as_string(_datei) != "", 40.0)
		var a_name := FileAccess.get_file_as_string(_datei)
		var gesehen: Array = []
		var t := 0.0
		while t < 35.0:
			for id in Spielzustand.spieler:
				var s: Dictionary = Spielzustand.spieler[id]
				if s.get("name", "") == a_name:
					var k := JSON.stringify(s.get("ausruestung", {}))
					if gesehen.is_empty() or gesehen[-1] != k: gesehen.append(k); print("b: sieht ", a_name, " mit ", k, " · waffe ", s.get("waffe"), " · aussehen ", s.get("aussehen"))
			await get_tree().create_timer(0.5).timeout
			t += 0.5
		print("b: Spieler in Sicht: ", Spielzustand.spieler.values().map(func(x): return [x.get("name"), x.get("pos"), x.get("ausruestung")]), " · namen roh: ", Netz._namen.values().map(func(n): return JSON.stringify(n)))
		var ang_da := Netz._namen.values().all(func(n): return n.has("ang"))
		var ok: bool = gesehen.size() >= 1 and ang_da
		print(("✓ " if ok else "✗ ") + "b sieht A mit Ausrüstungsfeld (ang in allen namen: %s), Verlauf: %s" % [ang_da, gesehen])
		if gesehen.size() < 3: print("· Wechsel nicht prüfbar: frische Konten haben live nichts angelegt")
		code = 0 if ok else 1
	Netz._kanal({"t": "abreise", "tp": false})
	await Netz.konto_loeschen(_pw)
	print(_rolle, ": Konto gelöscht: ", Spielzustand.verbindung == "getrennt")
	get_tree().quit(code)
