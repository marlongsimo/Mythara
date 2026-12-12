class_name Riftmere
## Zentrales HUD-Theme (res://hud/riftmere.tres, gebaut von hud/theme/bauen.gd aus Bildern, die aus dem Original gebacken sind).
## Jedes Fenster setzt `theme = Riftmere.theme()` und nutzt nur Varianten daraus (theme_type_variation): Fenster, ChatRahmen, ChatListe, Saeule,
## Kampfart, Zaehler (Panel) · Ifeld, Schliessen, Reiter, ReiterAn, EingabeKnopf (Button) · Eingabe (LineEdit) · Titel, Zaehlertext, Gedaempft (Label).
## Farben/Maße des Typs „Hud“: Riftmere.farbe("gold"), Riftmere.konst("uz_promille") …  Keine Einzel-Stile in den Fenstern.
const UZ := 0.704                 ## CSS-Zoom der Oberfläche auf dem Handy (--uz)
const ENTWURF := 393.0            ## Höhe der CSS-Punkte (iPhone quer 852 × 393)
## Einheit aller Theme-Maße = Bildpunkt (3 × CSS-Punkt). Ein Container mit scale = PX rechnet in die HUD-Entwurfseinheiten (923 hoch) um.
const PX := 923.0 / 393.0 / 3.0
## Pixel-Container für Theme-Fenster: Kinder werden in Bildpunkten gebaut (3 × CSS-Punkt)
static func container() -> Control:
	var c := Control.new()
	c.scale = Vector2(PX, PX)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return c
static var _t: Theme

static func theme() -> Theme:
	if _t == null:
		_t = load("res://hud/riftmere.tres")
	return _t

static func farbe(n: String) -> Color:
	return theme().get_color(n, "Hud")

static func konst(n: String) -> int:
	return theme().get_constant(n, "Hud")

## Knopf/Fenster mit einer Theme-Variante anlegen
static func variante(c: Control, v: String) -> Control:
	c.theme_type_variation = v
	return c
