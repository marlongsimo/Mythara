extends RefCounted
## Farbwirkung der 3D-Welt nachladbar (Nutzer 17.12.: „Farben zu blass“ – ausprobieren ohne neuen Build).
## netz/einstellungen.json „bild“: saettigung, kontrast, helligkeit (Faktoren, 1.0 = unverändert), waerme (−1 … 1, 0 = unverändert;
## > 0 wärmer/gelblicher, < 0 kühler). Wirkt auf die vorhandenen Werte (Stil, Handy-Zugabe) – Standard ändert nichts.
## Standard seit 17.12. (Wahl des Nutzers): Sättigung 1,2, Kontrast 1,05. 1.0 = wie vorher.
## Angewendet über Environment.adjustment_* (Compatibility und Mobile), Wärme über eine Farbkorrektur-Kurve.

static func anwenden(env: Environment) -> void:
	if env == null:
		return
	var s := Werte.zahl("bild.saettigung", 1.2)   # Nutzer 17.12.: Variante B (kräftiger)
	var k := Werte.zahl("bild.kontrast", 1.05)
	var h := Werte.zahl("bild.helligkeit", 1.0)
	var w := clampf(Werte.zahl("bild.waerme", 0.0), -1.0, 1.0)
	if is_equal_approx(s, 1.0) and is_equal_approx(k, 1.0) and is_equal_approx(h, 1.0) and is_zero_approx(w):
		return
	# Grundwerte merken, damit ein zweites Anwenden (Stilwechsel, Nachladen) nicht aufmultipliziert
	if not env.has_meta("bild_grund"):
		env.set_meta("bild_grund", [env.adjustment_saturation, env.adjustment_contrast, env.adjustment_brightness])
	var g: Array = env.get_meta("bild_grund")
	env.adjustment_enabled = true
	env.adjustment_saturation = float(g[0]) * s
	env.adjustment_contrast = float(g[1]) * k
	env.adjustment_brightness = float(g[2]) * h
	if not is_zero_approx(w) and env.adjustment_color_correction == null:
		env.adjustment_color_correction = waerme_kurve(w)

## Farbkurve (1D, je Kanal): Rot hoch, Blau runter bei w > 0 (bis ±15 %)
static func waerme_kurve(w: float) -> GradientTexture1D:
	var gr := Gradient.new()
	gr.set_color(0, Color(0, 0, 0))
	gr.set_color(1, Color(clampf(1.0 + 0.15 * w, 0.0, 1.0), 1.0 - 0.03 * absf(w), clampf(1.0 - 0.15 * w, 0.0, 1.0)))
	var t := GradientTexture1D.new()
	t.gradient = gr
	t.width = 256
	return t
