extends Node
## Netz-Anbindung für das Godot-HUD (Leitstelle 12.12.), gegen den Live-Server mit FRISCHEM Testkonto (am Ende gelöscht):
## Name frei? · Fehler melden · Rucksack tauschen · Chat-Kanäle · Spielerkarte · Blockieren · Melden · Quest-Details · Mengenfenster
## Start: godot --headless --path . res://netz/test/hud_netz_test.tscn -- --server=ws://localhost:8788/r1   (relais.mjs läuft)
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
	Spielzustand.meldung_neu.connect(func(m): print("meldung: ", m.text))
	# 7. Name frei? (anonyme Sitzung wie im Web)
	_pruef(await Konto.handle_frei("ab") == "ungueltig", "Name „ab“ → ungueltig")
	_pruef(await Konto.handle_frei(_name) == "frei", "frischer Name %s → frei" % _name)
	await Konto.registrieren(_name, _pw)
	_pruef(Spielzustand.verbindung == "angemeldet", "registriert als %s" % _name)
	_pruef(await Konto.handle_frei(_name) == "frei", "der eigene Name gilt für den Inhaber als frei (SQL: user_id = auth.uid())")
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel")
	await _warte(func(): return Spielzustand.inventar.get("plaetze", []).size() > 1, 10.0)
	# 5. Quest-Details (Stände vom Server: „auftrag_<bits>“ = Schritte erledigt)
	var q0: Dictionary = {}
	for q in Netz.quests_daten():
		if q.schritte.size() >= 2: q0 = q; break
	Netz._quest_roh = {q0.id: "auftrag_1"}
	Netz._quests_melden()
	var qd: Dictionary = Spielzustand.quest_details
	var qs: Array = qd.get(q0.id, {}).get("schritte", [])
	_pruef(qs.size() == q0.schritte.size() and qs[0].erledigt and not qs[1].erledigt and qd[q0.id].phase == "laeuft" and qd[q0.id].titel == q0.titel, "Quest-Details: %s – Schritt 1 erledigt, Schritt 2 offen (Phase %s)" % [q0.titel, qd[q0.id].phase])
	Netz._quest_roh = {}
	Netz._quests_melden()
	_pruef(Spielzustand.quest_details.is_empty(), "Quest-Details: ohne Stände leer")
	# 2. Rucksack tauschen – ein frisches Konto hat nichts: erst Dinge vom Boden aufheben (Trainings-Set liegt am Start), sonst nur „Server nimmt es an“
	await _warte(func(): return not Spielzustand.boden.is_empty(), 5.0)
	print("Boden am Start: ", Spielzustand.boden.size(), " Dinge")
	if not Spielzustand.boden.is_empty():
		var ids: Array = []
		for i in Spielzustand.boden: ids.append(i)
		var p0: Dictionary = Spielzustand.boden[ids[0]]
		Netz.aufheben(ids, p0.get("pos", Vector2.INF))
		await _warte(func(): return Spielzustand.inventar.get("plaetze", []).size() >= 2, 10.0)
	var vorher: Array = Spielzustand.inventar.get("plaetze", []).map(func(p): return str(p.get("id", "")))
	var echt: bool = vorher.size() >= 2 and vorher[0] != vorher[1]
	Netz.inventar_tauschen(0, 1)
	var geaendert: bool = await _warte(func(): return Spielzustand.inventar.get("plaetze", []).map(func(p): return str(p.get("id", ""))) != vorher, 6.0) if echt else true
	_pruef(geaendert, "Rucksack: Fach 0 ↔ 1 %s (%s)" % ["getauscht" if echt else "(nichts zum Tauschen im Rucksack – nur Annahme geprüft)", str(vorher.slice(0, 2))])
	# 3. Chat-Kanäle
	var chat := {}
	Spielzustand.chat_neu.connect(func(z): chat[z.text] = z.kanal)
	Netz.chat_senden("Kanal öffentlich", "oeffentlich")
	_pruef(await _warte(func(): return chat.get("Kanal öffentlich", "") == "oeffentlich", 6.0), "Chat öffentlich: Kanal kommt zurück")
	Netz.chat_kanal_setzen("gruppe")
	_pruef(Netz.chat_kanal == "gruppe", "Chat-Kanal gewählt: gruppe")
	Netz.chat_senden("Kanal Gruppe ohne Gruppe")
	await get_tree().create_timer(1.5).timeout
	_pruef(Spielzustand.verbindung == "im_spiel", "Chat an die Gruppe (ohne Gruppe): Verbindung bleibt, Antwort: %s" % str(chat.get("Kanal Gruppe ohne Gruppe", "(keine)")))
	Netz.chat_kanal_setzen("oeffentlich")
	# Spielerkarte
	var k := Netz.spieler_karte(_name)
	_pruef(k.ich and k.name == _name and not k.fluestern and not k.melden and not k.blockiert, "Spielerkarte (ich): %s" % str(k))
	var k2 := Netz.spieler_karte("GT_Niemand")
	_pruef(not k2.ich and k2.fluestern and k2.melden and k2.id == -1 and not k2.freund, "Spielerkarte (fremd, nicht in Sicht): Flüstern/Melden möglich")
	# 4. Blockieren
	Netz.blockieren("GT_Niemand", true)
	_pruef(Netz.blockierte().has("GT_Niemand") and Netz.ist_blockiert("GT_Niemand") and Netz.spieler_karte("GT_Niemand").blockiert, "Blockiert: Liste enthält GT_Niemand")
	var cf := ConfigFile.new(); cf.load("user://netz.cfg")
	_pruef("GT_Niemand" in cf.get_value("chat", "blockiert", []), "Blockierliste auf dem Gerät gemerkt")
	await get_tree().create_timer(1.0).timeout
	_pruef(Spielzustand.verbindung == "im_spiel", "Server nimmt „blockiert“ an (Verbindung bleibt)")
	# 4b. Melden (live: landet im Admin-Posteingang, deutlich als Test gekennzeichnet)
	var rr := [null, ""]
	Netz.spieler_melden("GT_Niemand", Netz.MELDE_GRUENDE[6], "[TEST – bitte ignorieren] Godot-Netz-Test", false, func(ok, t): rr[0] = ok; rr[1] = t)
	_pruef(await _warte(func(): return rr[0] != null, 15.0) and rr[0] == true, "Spieler melden: gesendet (%s)" % str(rr[1]))
	Netz.blockieren("GT_Niemand", false)
	_pruef(not Netz.ist_blockiert("GT_Niemand") and Netz.blockierte().is_empty(), "Blockierung aufgehoben")
	# 1. Fehler melden
	var fr := [null, ""]
	Netz.fehler_melden("kurz", func(ok, t): fr[0] = ok; fr[1] = t)
	_pruef(fr[0] == false, "Fehler melden: zu kurzer Text abgelehnt (%s)" % str(fr[1]).substr(0, 40))
	fr = [null, ""]
	Netz.fehler_melden("[TEST – bitte ignorieren] Godot-Netz-Test der Fehlermeldung", func(ok, t): fr[0] = ok; fr[1] = t)
	_pruef(await _warte(func(): return fr[0] != null, 15.0) and fr[0] == true, "Fehler melden: gesendet (%s)" % str(fr[1]))
	# 6. Mengenfenster
	var mf := [{}]
	Spielzustand.menge_fragen.connect(func(d): mf[0] = d)
	Netz._handwerk_nachricht({"tat": "wahl", "a": "messer", "b": "stamm", "rezepte": [{"id": "kurzbogen", "ergebnis": "kurzbogen", "name": "Kurzbogen", "level": 1, "xp": 5, "ticks": 3, "max": 4, "kann": true},
		{"id": "langbogen", "ergebnis": "langbogen", "name": "Langbogen", "level": 9, "xp": 9, "ticks": 5, "max": 2, "kann": false}]})
	var d: Dictionary = mf[0]
	_pruef(d.has("ergebnisse") and d.ergebnisse.size() == 2 and d.ergebnisse[0].hoechstens == 4 and d.ergebnisse[1].zu == "Level 9" and d.los is Callable, "Mengenfenster aus „Benutzen auf“ (wahl): 2 Ergebnisse, zweites gesperrt")
	Spielzustand.inventar = {"plaetze": [{"id": "flachs", "anzahl": 7}], "ausgeruestet": {}}
	mf[0] = {}
	Netz.herstellen_fragen("bogensehne")
	d = mf[0]
	_pruef(d.has("ergebnisse") and d.ergebnisse.size() == 1 and d.ergebnisse[0].hoechstens == 7, "Mengenfenster beim Herstellen: höchstens 7 aus 7 Flachs")
	# 7b. Fremde Sitzung sieht den Namen als vergeben
	Netz._kanal({"t": "abreise", "tp": false})
	Netz.abmelden()
	_pruef(await Konto.handle_frei(_name) == "vergeben", "Name %s aus fremder (anonymer) Sitzung → vergeben" % _name)
	await Netz.anmelden(_name, _pw)
	# Aufräumen: Konto löschen
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	_ende()

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
