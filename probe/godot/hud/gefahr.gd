class_name Gefahr
## Stufe und Gefahrenfarbe eines Gegners für den eigenen Helden (Live-Spiel: gefahranzeige.ts, shared/gefahr.ts).
## NÄHERUNG: Das Web rechnet die Farbe aus einer Kampfschätzung mit den Kampfwerten des Helden; in Godot gibt es die nicht –
## hier zählt die Differenz (eigene Stufe − Gegnerstufe): ≥ +4 grün (leicht) · ≥ −1 gelb (machbar) · ≥ −5 orange (gefährlich) · sonst rot (tödlich).
## Gegnerstufe aus res://daten/welt/gegnerstufen.json ({art: stufe}, aus shared/config.ts stufeVon), sonst Feld `stufe` des Gegners.
## Eigene Stufe: held.level (Netz) bzw. Heldenlevel aus held.skills. Besitzer: HUD.
const GRUEN := Color("5fe35f")
const GELB := Color("ffe14a")
const ORANGE := Color("ff9a2e")
const ROT := Color("ff4a3a")
const OHNE := Color("ffe7b0")
static var _stufen: Dictionary = {}
static var _geladen := false

static func _laden() -> void:
	_geladen = true
	var f := FileAccess.open("res://daten/welt/gegnerstufen.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			_stufen = d

static func stufe_von(art: String, g: Dictionary = {}) -> int:
	if not _geladen:
		_laden()
	if _stufen.has(art):
		return int(_stufen[art])
	return int(g.get("stufe", 0))

static func eigene_stufe() -> int:
	var h: Dictionary = Spielzustand.held
	if h.get("level") != null and int(h.get("level", 0)) > 0:
		return int(h["level"])
	return maxi(1, GhBau.heldenlevel(GhBau.skill_xp()))

static func farbe_fuer(stufe: int) -> Color:
	if stufe <= 0:
		return OHNE
	var d := eigene_stufe() - stufe
	if d >= 4:
		return GRUEN
	if d >= -1:
		return GELB
	if d >= -5:
		return ORANGE
	return ROT

static func text_fuer(stufe: int) -> String:
	var d := eigene_stufe() - stufe
	if stufe <= 0:
		return ""
	if d >= 4:
		return Tx.t("leicht")
	if d >= -1:
		return Tx.t("machbar")
	if d >= -5:
		return Tx.t("gefährlich")
	return Tx.t("tödlich")

## {stufe, farbe, text} für eine Gegnerart
static func lv(art: String, g: Dictionary = {}) -> Dictionary:
	var s := stufe_von(art, g)
	return {"stufe": s, "farbe": farbe_fuer(s), "text": text_fuer(s)}

static func anzeigename(art: String, g: Dictionary = {}) -> String:
	var n := String(g.get("name", ""))
	return n if n != "" else art.replace("_", " ").capitalize()
