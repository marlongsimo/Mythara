extends RefCounted
## Messung des Spieltakts (Auftrag der Leitstelle 11.12.): Ticks aus dem Server-Strom mitschreiben,
## Abstand, Jitter, Ruckler und die Abweichung der gezeigten Heldposition zur Serverposition.
## Netz.gd füttert sie; das Debug-HUD (netz/netz_anzeige.gd) und der Test (netz/test/) lesen bericht().

const FENSTER := 120         # so viele Abstände zählen für Mittel/Jitter (60 s bei 0,5 s)
var soll_ms := 500.0         # Spieltakt laut Server (hallo.tick)

var abstaende: Array[float] = []
var zustaende := 0
var ticks_fehlend := 0       # Lücken in der Ticknummer
var ticks_doppelt := 0
var ruckler := 0             # Abstand außerhalb 0,5 … 1,5 × Soll
var _letzte_ms := -1.0
var _letzter_tick := -1

# Heldposition
var abw_jetzt := 0.0         # gezeigte Stelle – letzte Serverstelle (Felder), je Bild
var abw_max_lauf := 0.0      # größte Abweichung beim Laufen
var rueckstand_summe := 0.0  # beim Eintreffen eines neuen Felds: wie weit die gezeigte Stelle noch vom VORIGEN Serverfeld entfernt war
var rueckstand_n := 0
var rueckstand_max := 0.0
var stocken := 0             # Bilder, in denen der Held mitten im Weg stand (gezeigte Stelle am Ziel, das nächste Feld kam zu spät) – sichtbares Ruckeln
var _stand_bilder := 0       # laufende Reihe stehender Bilder; zählt erst, wenn danach noch ein Feld kommt (am Wegende ist Stehen richtig)
var lauf_bilder := 0
var tempo_bilder: Array[float] = []   # gezeigte Geschwindigkeit je Bild beim Laufen (Felder/s), für Gleichmäßigkeit

func zustand_da(tick: int, jetzt_ms: float) -> void:
	zustaende += 1
	if _letzte_ms >= 0.0:
		var d := jetzt_ms - _letzte_ms
		abstaende.append(d)
		if abstaende.size() > FENSTER:
			abstaende.pop_front()
		if d > soll_ms * 1.5 or d < soll_ms * 0.5:
			ruckler += 1
	if _letzter_tick >= 0:
		if tick > _letzter_tick + 1:
			ticks_fehlend += tick - _letzter_tick - 1
		elif tick <= _letzter_tick:
			ticks_doppelt += 1
	_letzte_ms = jetzt_ms
	_letzter_tick = tick

## Ein neues Serverfeld für den Helden: gezeigt war 'gezeigt', das vorige Ziel war 'vorher'
func neues_feld(gezeigt: Vector2, vorher: Vector2) -> void:
	stocken += _stand_bilder
	_stand_bilder = 0
	var r := gezeigt.distance_to(vorher)
	rueckstand_summe += r
	rueckstand_n += 1
	rueckstand_max = maxf(rueckstand_max, r)

## je Bild: gezeigte Stelle, Serverstelle, läuft?, Bewegung seit dem letzten Bild (Felder), Bildzeit (s)
func bild(gezeigt: Vector2, server: Vector2, laeuft: bool, schritt: float, dt: float) -> void:
	abw_jetzt = gezeigt.distance_to(server)
	if not laeuft:
		_stand_bilder = 0
		return
	lauf_bilder += 1
	abw_max_lauf = maxf(abw_max_lauf, abw_jetzt)
	if schritt < 0.0005:
		_stand_bilder += 1
	else:
		_stand_bilder = 0
	if dt > 0.0:
		tempo_bilder.append(schritt / dt)
		if tempo_bilder.size() > 2000:
			tempo_bilder.pop_front()

static func _mittel(a: Array) -> float:
	if a.is_empty():
		return 0.0
	var s := 0.0
	for x in a:
		s += x
	return s / a.size()

static func _streuung(a: Array) -> float:
	if a.size() < 2:
		return 0.0
	var m := _mittel(a)
	var s := 0.0
	for x in a:
		s += (x - m) * (x - m)
	return sqrt(s / (a.size() - 1))

func bericht() -> Dictionary:
	return {
		"zustaende": zustaende, "takt_mittel_ms": _mittel(abstaende), "takt_min_ms": abstaende.min() if abstaende.size() else 0.0,
		"takt_max_ms": abstaende.max() if abstaende.size() else 0.0, "jitter_ms": _streuung(abstaende),
		"ruckler": ruckler, "ticks_fehlend": ticks_fehlend, "ticks_doppelt": ticks_doppelt,
		"abw_jetzt": abw_jetzt, "abw_max_lauf": abw_max_lauf,
		"rueckstand_mittel": rueckstand_summe / rueckstand_n if rueckstand_n else 0.0, "rueckstand_max": rueckstand_max, "felder": rueckstand_n,
		"stocken": stocken, "lauf_bilder": lauf_bilder,
		"tempo_mittel": _mittel(tempo_bilder), "tempo_streuung": _streuung(tempo_bilder),
	}

func text() -> String:
	var b := bericht()
	return "Takt %.0f ms (%.0f–%.0f) · Jitter %.1f ms · Zustände %d · fehlend %d · Ruckler %d\nHeld: Abw. %.2f (max lauf %.2f) · Rückstand Ø %.2f max %.2f · Stocken %d/%d · Tempo %.2f±%.2f F/s" % [
		b.takt_mittel_ms, b.takt_min_ms, b.takt_max_ms, b.jitter_ms, b.zustaende, b.ticks_fehlend, b.ruckler,
		b.abw_jetzt, b.abw_max_lauf, b.rueckstand_mittel, b.rueckstand_max, b.stocken, b.lauf_bilder, b.tempo_mittel, b.tempo_streuung]
