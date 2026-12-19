extends Control
## Einsteiger-Tipp-Kärtchen (einsteigertipps.ts, #ez-tipp): dunkle Karte mit Goldrand oben in der Mitte, Titel (Cinzel, gold), Text (Inter),
## „×“ rechts oben. Antippen schließt; nach 12 Sekunden verschwindet sie von selbst.
## Öffnen: hud.fenster_oeffnen("tipp", "tipp", daten). `daten` (Dictionary): {id: "rucksack"|"aktionsmenue"|"bank"|"laden"|"wegstein"|"stil"}
## oder eigener Inhalt {titel: "…", text: "…"}; handy: true zeigt die Handy-Fassung. Spielzustand.tipp (gleiches Format) wird sonst gelesen.
## Keine Aktionen über Netz. „Schon gesehen“ merkt der Aufrufer (live: localStorage „ez_tipp_<id>“).
signal schliessen
static func titel() -> String: return "Tipp"
static func groesse() -> Vector2: return Vector2(clampf(Werte.zahl("fenster.tipp.breite", 360.0), 260.0, 470.0), 100)
const TIPPS := {
	"rucksack": {"titel": "Rucksack", "pc": "Klick einen Gegenstand an: Benutzen oder Anlegen. Rechtsklick zeigt alle Möglichkeiten.", "handy": "Tippe einen Gegenstand an: Benutzen oder Anlegen. Langes Drücken zeigt alle Möglichkeiten."},
	"aktionsmenue": {"titel": "Aktionsmenü", "pc": "Das Aktionsmenü (Rechtsklick) zeigt alles, was du mit einer Figur oder einem Ding tun kannst. Ein einfacher Klick führt die erste Möglichkeit aus.", "handy": "Das Aktionsmenü (langes Drücken) zeigt alles, was du mit einer Figur oder einem Ding tun kannst. Ein kurzer Tipp führt die erste Möglichkeit aus."},
	"bank": {"titel": "Bank", "pc": "Hier lagerst du Gegenstände sicher. Klick im Rucksack: einzahlen. Klick in der Bank: abheben.", "handy": "Hier lagerst du Gegenstände sicher. Tippe im Rucksack: einzahlen. Tippe in der Bank: abheben."},
	"laden": {"titel": "Laden", "pc": "Klick: untersuchen. Rechtsklick: kaufen. Im Rucksack zeigt ein Klick den Preis, Rechtsklick: verkaufen.", "handy": "Tippe: untersuchen. Lange drücken: kaufen. Im Rucksack zeigt ein Tipp den Preis, langes Drücken: verkaufen."},
	"wegstein": {"titel": "Wegstein", "pc": "Reib den Stein, wähle ein Ziel, und du reist dorthin. Jede Reise braucht eine Ladung; laden kannst du ihn am Bindestein an der Linde in Weidenhain.", "handy": "Reib den Stein, wähle ein Ziel, und du reist dorthin. Jede Reise braucht eine Ladung; laden kannst du ihn am Bindestein an der Linde in Weidenhain."},
	"stil": {"titel": "Angriffsstil", "pc": "Hier wählst du, wie deine Waffe zuschlägt. Jeder Stil ändert die Werte; unten siehst du, was sich daraus ergibt.", "handy": "Hier wählst du, wie deine Waffe zuschlägt. Jeder Stil ändert die Werte; unten siehst du, was sich daraus ergibt."},
}
var BREITE := groesse().x
var daten: Dictionary = {}
var _zeit := clampf(Werte.zahl("fenster.tipp.dauer", 12.0), 3.0, 45.0)
static var _merk: Dictionary = {}

func _ready() -> void:
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("tipp")
		daten = d if d is Dictionary else {}
	if daten.is_empty():
		daten = {"id": "rucksack"}
	_merk = daten
	var t: Dictionary = TIPPS.get(String(daten.get("id", "")), {})
	for seite in load("res://hud/fenster_hilfe.gd").laden():
		if seite.id == daten.get("id"):
			t = seite
			break
	var handy := bool(daten.get("handy", DisplayServer.is_touchscreen_available()))
	var titel_s := Tx.wahl(Tx.t(String(daten.get("titel", t.get("titel", "")))))
	var text_s := Tx.wahl(Tx.t(String(daten.get("text", t.get("handy" if handy else "pc", t.get("text", ""))))))
	var f_t := FZier.cinzel()
	var f_x := FZier.inter()
	var breit := BREITE - 2.0 * 1.5 - 12.0 - 30.0
	var lh := 13.0 * clampf(Werte.zahl("fenster.tipp.zeilenhoehe", 1.4), 1.2, 1.8)
	var h := 1.5 + 9.0 + f_t.get_height(13) - 1.0 + FZier.zeilen(text_s, f_x, 13, breit) * lh + 9.0 + 1.5
	var hud_w := 2000.0
	var inh := get_parent() as Control
	if inh and inh.get_parent() and inh.get_parent().get_parent():
		hud_w = (inh.get_parent().get_parent() as Control).size.x
	FZier.lf_leeren(self, Vector2((hud_w - BREITE) * 0.5, clampf(Werte.zahl("fenster.tipp.oben", 58.0), 10.0, 165.0)), Vector2(BREITE, ceilf(h)))
	var tex := FZier.rund_tex(int(BREITE), int(ceilf(h)), 10.0, Color("c9a45a"), func(_u: float, _v: float) -> Color: return Color(23.0 / 255, 17.0 / 255, 11.0 / 255, 0.94), 1.5, "tipp_%d_%d" % [int(BREITE), int(h)])
	FZier.bild(self, tex, Vector2.ZERO)
	FZier.text(self, titel_s, Vector2(1.5 + 12.0, 1.5 + 9.0), f_t, 13, Color("f0c86a"))
	FZier.text(self, text_s, Vector2(1.5 + 12.0, 1.5 + 9.0 + f_t.get_height(13) - 1.0), f_x, 13, Color("eadfc2"), breit, HORIZONTAL_ALIGNMENT_LEFT, lh)
	var x := Control.new()
	x.position = Vector2(BREITE - 10.0 - 14.0, 11.0)
	x.size = Vector2(14, 14)
	x.mouse_filter = Control.MOUSE_FILTER_IGNORE
	x.draw.connect(func(): FZier.kreuz(x, Vector2(7, 7), 3.0, Color(0.918, 0.875, 0.761, 0.7), 1.0))
	add_child(x)
	mouse_filter = Control.MOUSE_FILTER_STOP
	gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			_zu())

func _process(dt: float) -> void:
	_zeit -= dt
	if _zeit <= 0.0:
		set_process(false)
		_zu()

func _zu() -> void:
	_merk = {}
	schliessen.emit()

static func testdaten(art: String) -> Dictionary:
	return {"id": art if TIPPS.has(art) else "rucksack"}
