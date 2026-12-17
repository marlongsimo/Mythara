class_name Kampfzeit
## Abmelden ist jederzeit möglich, außer im Kampf und bis 15 s nach dem letzten Kampfgeschehen (Treffer gemacht oder Schaden bekommen) – Regel des Nutzers 15.12.
## (Web: kampfzeit.ts wechselWarten mit 10 s; für Godot 15 s.) Zeitpunkt aus Spielzustand.kampf_ereignis (Ereignis mit ich = Schaden/Verfehlt am eigenen Helden, oder Treffer am eigenen Ziel) und
## Spielzustand.kampf.aktiv (eigenes Ziel gesetzt = im Kampf). Das HUD ruft verbinden() beim Start. Besitzer: HUD.
const SPERRE_S := 15
static var zuletzt_ms := -1000000
static var _verbunden := false

static func verbinden() -> void:
	if _verbunden:
		return
	_verbunden = true
	Spielzustand.kampf_ereignis.connect(_ereignis)

static func _ereignis(e: Dictionary) -> void:
	var art := String(e.get("art", ""))
	if art not in ["schaden", "kritisch", "verfehlt", "hieb"]:   # hieb: eigener Angriff (ich) zählt wie im Web als Kampf
		return
	var eigenes_ziel := int(Spielzustand.kampf.get("ziel_id", 0))
	if bool(e.get("ich", false)) or (eigenes_ziel != 0 and int(e.get("ziel_id", -1)) == eigenes_ziel):
		zuletzt_ms = Time.get_ticks_msec()

## Sekunden, die man noch warten muss, bis Abmelden geht (0 = jetzt möglich)
static func warten_s() -> int:
	if bool(Spielzustand.kampf.get("aktiv", false)):
		zuletzt_ms = Time.get_ticks_msec()
	var rest := zuletzt_ms + SPERRE_S * 1000 - Time.get_ticks_msec()
	return maxi(0, int(ceil(float(rest) / 1000.0)))
