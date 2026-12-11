/*
 * Brücke für die App-Fassung (vor allen Skripten jeder Seite geladen, bauen_app.mjs). Außerhalb der App tut sie nichts.
 * - Spielseite (#ez-feld vorhanden): Trefferflächen melden (Container-Abtasten, bruecke.ts) und Tipps, die die Seite auf Welt fängt,
 *   als {art:"welt_tipp",x,y} an Godot geben.
 * - Andere Seiten (Anmeldung, Willkommen, Heldeneditor …): nichts melden – die WebView nimmt dann jede Berührung selbst
 *   (WebAnsicht: ohne Flächenmeldung seit dem Laden gilt die ganze Seite).
 */
import { inApp, senden, flaechenBeobachten, istHud } from "./bruecke";

if (inApp()) {
  document.documentElement.classList.add("godot");
  const los = () => {
    if (!document.getElementById("ez-feld")) return;
    document.documentElement.classList.add("godot-welt"); /* nur die Spielseite: durchsichtig (Stil in bauen_app.mjs) */
    flaechenBeobachten();
    let start: { x: number; y: number; t: number } | null = null;
    addEventListener("pointerdown", (e) => { start = e.isTrusted && !istHud(e.clientX, e.clientY) ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; }, true);
    addEventListener("pointerup", (e) => { const s = start; start = null; if (!s || !e.isTrusted) return;
      if (performance.now() - s.t < 500 && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12) senden({ art: "welt_tipp", x: e.clientX, y: e.clientY }); }, true);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", los); else los();
}
