extends Node
## Headless-Test Godot-Netz gegen einen Spielserver (lokal: netz/test/supabase_attrappe.mjs + realtime-Server mit SPIELTAKT=an).
## Kampf: … -- --server=… --kampf --bei=136,183 (bei den Banditen im Kreuzwald)
## Start: GT_NAME=<Benutzername> GT_PW=<Passwort> godot --headless --path . res://netz/test/netz_test.tscn -- --server=ws://localhost:8787 [--puffer=0.15]
## Zugangsdaten nur aus der Umgebung (nie in Dateien). Ablauf: anmelden → Welt betreten → mehrere Wege laufen → Messwerte als JSON.

const WEGE0 := [Vector2(60, 40), Vector2(48, 46), Vector2(70, 30), Vector2(50, 40)]   # in der Waldmark ab (48.5, 37.5)
var WEGE: Array = WEGE0.duplicate()   # anderswo (Live: neue Konten starten auf Ankerholm) relativ zur Startstelle
var _t := 0.0
var _schritt := 0
var _start := -1.0
var _fehler := 0
var _fertig := false
var _schaden := 0
var _chat_ok := false
var _kampf_ab := -1.0
var _mit_gegnern := false
var _arten := {}

func _ready() -> void:
	Engine.max_fps = 60
	Spielzustand.verbindung_geaendert.connect(func(v): print("verbindung: ", v))
	Spielzustand.meldung_neu.connect(func(m): print("meldung: ", m))
	Spielzustand.kampf_ereignis.connect(func(e):
		_arten[e.get("a")] = _arten.get(e.get("a"), 0) + 1
		if e.get("a") in ["schaden", "hieb", "null", "block"]: _schaden += 1)
	Spielzustand.chat_neu.connect(func(z): print("chat: ", z); if z.text == "Hallo aus Godot": _chat_ok = true)
	Spielzustand.inventar_geaendert.connect(func(): print("inventar: ", Spielzustand.inventar.plaetze.size(), " Fächer belegt, angelegt ", Spielzustand.inventar.ausgeruestet))
	await Netz.anmelden(OS.get_environment("GT_NAME"), OS.get_environment("GT_PW"))
	if Spielzustand.verbindung != "angemeldet":
		_ende(1); return
	print("konto: ", Spielzustand.konto)
	var h = Spielzustand.get("helden")
	print("helden: ", h)
	if h is Array and h.is_empty():
		print("lege Helden an")
		Netz.held_erstellen({"aussehen": {"g": "mann", "frisur": "undercut", "bart": "ohne", "haar": "dunkelbraun", "haut": "mittel"}, "waffe": "schwert"})
	else:
		Netz.beitreten()

func _process(dt: float) -> void:
	if _fertig:
		return
	_t += dt
	if _t > 120.0:
		print("Zeitüberschreitung"); _ende(1); return
	if Spielzustand.verbindung != "im_spiel" or Spielzustand.held.is_empty():
		return
	if _start < 0.0:
		_start = _t
		var st: Vector2 = Spielzustand.held.pos
		if st.distance_to(Vector2(48.5, 37.5)) > 1.0:
			WEGE = []
			for w in [Vector2(4, 0), Vector2(0, 4), Vector2(-4, 0), Vector2(0, -4)]: WEGE.append(st + w)
		print("im Spiel: held ", Spielzustand.held.pos, " gegner ", Spielzustand.gegner.size(), " npcs ", Spielzustand.npcs.size(), " kampfart ", Spielzustand.kampfart, " ausdauer ", Spielzustand.held.get("ausdauer"))
		if Spielzustand.npcs.size() < 100: print("✗ NPCs fehlen"); _fehler += 1
	var seit := _t - _start
	var waldmark: bool = not ("--kampf" in OS.get_cmdline_user_args())   # Lauftest (Waldmark-Wege) oder mit --kampf nur Kampf und Chat
	if waldmark and _schritt < WEGE.size() and seit > 1.0 + _schritt * 8.0:
		print("gehe_zu ", WEGE[_schritt], " (held ", Spielzustand.held.pos, ")")
		Netz.gehe_zu(WEGE[_schritt]); _schritt += 1
	var lauf_ende := 1.0 + WEGE.size() * 8.0 + 2.0 if waldmark else 2.0
	if seit > lauf_ende and _kampf_ab < 0.0:
		_kampf_ab = seit
		if waldmark: _lauf_pruefen()
		var ziel := -1
		var nah := INF
		for id in Spielzustand.gegner:
			var g: Dictionary = Spielzustand.gegner[id]
			if not ("zielscheibe" in g.typ or "puppe" in g.typ) and not g.tot and g.pos.distance_to(Spielzustand.held.pos) < nah:
				ziel = id; nah = g.pos.distance_to(Spielzustand.held.pos)
		_mit_gegnern = ziel >= 0
		print("angreifen ", ziel, " ", Spielzustand.gegner.get(ziel, {}).get("pos"))
		Netz.angreifen(ziel)
		Netz.chat_senden("Hallo aus Godot")
	if _kampf_ab >= 0.0 and seit > _kampf_ab + (40.0 if not waldmark else 8.0):
		print("Kampf: Ereignisse ", _arten, " · Treffer ", _schaden, " · Ziel ", Spielzustand.kampf.ziel_id, " · Held ", Spielzustand.held.pos)
		if _schaden == 0 and _mit_gegnern and not waldmark: print("✗ keine Treffer am Ziel"); _fehler += 1
		elif not _mit_gegnern: print("· ohne Gegner in dieser Region (Kampf nicht geprüft)")
		elif not waldmark: print("✓ Treffer am Ziel")
		if not _chat_ok: print("✗ Chat kam nicht zurück"); _fehler += 1
		else: print("✓ Chat gesendet und empfangen")
		_ende(_fehler)

func _lauf_pruefen() -> void:
	var b := Netz.messung.bericht()
	print("MESSUNG ", JSON.stringify(b))
	print(Netz.messung.text())
	var ziel: Vector2 = WEGE[-1]
	if Spielzustand.held.pos.distance_to(ziel) > 1.0: print("✗ Held nicht am Ziel: ", Spielzustand.held.pos); _fehler += 1
	else: print("✓ Held am Ziel ", Spielzustand.held.pos)
	if b.ticks_fehlend > 0: print("✗ Ticks fehlen"); _fehler += 1
	if b.rueckstand_max > 2.0: print("✗ Rückstand beim neuen Feld zu groß"); _fehler += 1
	# der Puffer (ab 0,125 s) fängt bis 120 ms Verspätung ab: bis dahin darf der Held nie mitten im Weg stehen
	if b.stocken > 0 and Netz._jitter_ms <= 120.0: print("✗ Held stockt beim Laufen"); _fehler += 1

func _ende(code: int) -> void:
	_fertig = true
	Netz._kanal({"t": "abreise", "tp": false})   # Test: Held verlässt die Kampfwelt (sonst übernimmt der nächste Lauf ihn an dieser Stelle)
	await get_tree().create_timer(0.3).timeout
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
