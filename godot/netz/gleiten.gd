class_name NetzGleiten
## Gleiten im Spieltakt – 1:1 wie realtime/client/src/welt/gleiten.ts und welt/kampf.ts (Abnahme des Nutzers 07.12.).
## Der Server bewegt feldweise je Tick (0,5 s). Jede Strecke dauert GLEIT Ticks (etwas länger als ein Tick) und beginnt dort,
## wo die Figur gerade gezeigt wird. Der kleine Rückstand ist der Puffer gegen Netz-Jitter. Der Client sagt nichts voraus.

## Dauer einer Strecke in Ticks (wie gleiten.ts)
const GLEIT := 1.25
## so lange (in Ticks seit der letzten neuen Stelle) gilt eine Figur noch als laufend
const LAUF_NACH := 1.6
## ab diesem gemessenen Zustandsabstand (ms) gilt der Spieltakt (darunter: weiche Annäherung wie bei 20 Zuständen/s)
const TAKT_LINEAR := 150.0
## weiter als so viele Felder: springen statt gleiten (Teleport, Respawn)
const SPRUNG := 6.0

## Dauer einer Strecke in ms. puffer_s < 0: wie das Web (GLEIT × Takt); sonst Takt + Darstellungs-Puffer (KANON 476: 0,15 / 0,3 / 0,5 s)
static func dauer(takt_ms: float, puffer_s: float) -> float:
	return takt_ms * GLEIT if puffer_s < 0.0 else takt_ms + puffer_s * 1000.0

## Stelle auf der Strecke von → nach, begonnen bei t0 (ms)
static func stelle(von: Vector2, nach: Vector2, t0: float, jetzt: float, takt_ms: float, puffer_s: float) -> Vector2:
	if von.distance_to(nach) > SPRUNG:
		return nach
	var a := clampf((jetzt - t0) / dauer(takt_ms, puffer_s), 0.0, 1.0)
	return von.lerp(nach, a)

## Läuft die Figur noch? (Rest der Strecke oder eben erst eine neue Stelle bekommen)
static func laeuft_noch(rest: float, t0: float, jetzt: float, takt_ms: float) -> bool:
	return rest > 0.03 or (t0 >= 0.0 and jetzt - t0 < takt_ms * LAUF_NACH)
