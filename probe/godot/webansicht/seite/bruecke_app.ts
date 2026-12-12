/*
 * Brücke für die App-Fassung (vor allen Skripten jeder Seite geladen, bauen_app.mjs). Außerhalb der App tut sie nichts.
 * - Spielseite (#ez-feld vorhanden): Trefferflächen melden (Container-Abtasten, bruecke.ts) und Tipps, die die Seite auf Welt fängt,
 *   als {art:"welt_tipp",x,y} an Godot geben.
 * - Andere Seiten (Anmeldung, Willkommen, Heldeneditor …): nichts melden – die WebView nimmt dann jede Berührung selbst
 *   (WebAnsicht: ohne Flächenmeldung seit dem Laden gilt die ganze Seite).
 */
import { inApp, senden, flaechenBeobachten, istHud } from "./bruecke";

/* ───────── Fehleranzeige (Test, sichtbar auf jeder Seite der App) ─────────
   Zeigt JS-Fehler, nicht ladende Skripte/Stile, console.error und native Meldungen (404, Navigation) als rotes Feld oben links;
   Antippen blendet es aus. Meldet sie zusätzlich an Godot ({art:"js_fehler"}), damit sie im Log stehen. */
const fehlerZeilen: string[] = []; let fehlerFeld: HTMLElement | null = null;
function fehlerZeigen(t: string): void {
  t = String(t).slice(0, 240); if (fehlerZeilen.includes(t)) return; fehlerZeilen.push(t); if (fehlerZeilen.length > 6) fehlerZeilen.shift();
  try { senden({ art: "js_fehler", text: t }); } catch { /* egal */ }
  const bau = () => { if (!document.body) { setTimeout(bau, 50); return; }
    if (!fehlerFeld) { const f = document.createElement("div"); f.id = "rm-fehler"; f.style.cssText = "position:fixed;left:calc(env(safe-area-inset-left,0px) + 6px);top:calc(env(safe-area-inset-top,0px) + 6px);z-index:2147483647;max-width:min(520px,70vw);padding:5px 8px;border-radius:6px;background:rgba(110,10,10,.92);color:#fff;font:11px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-all;pointer-events:auto";
      f.addEventListener("click", () => { f.style.display = "none"; fehlerZeilen.length = 0; }); document.body.appendChild(f); fehlerFeld = f; }
    fehlerFeld.style.display = ""; fehlerFeld.textContent = fehlerZeilen.join("\n"); };
  bau();
}
(window as unknown as { __rmFehler: (t: string) => void }).__rmFehler = fehlerZeigen;
/* Kleiner Ladehinweis, solange die App große Dateien (Rüstungsteile, Modelle) nachlädt: die Grundfigur bleibt sichtbar (window.__rmLaden(n) ruft die App) */
{ let hinweis: HTMLElement | null = null;
  (window as unknown as { __rmLaden: (n: number) => void }).__rmLaden = (n: number) => { const bau = () => { if (!document.body) { setTimeout(bau, 50); return; }
    if (!hinweis) { const h = document.createElement("div"); h.id = "rm-laden"; h.style.cssText = "position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);transform:translateX(-50%);z-index:2147483646;padding:3px 10px;border-radius:10px;background:rgba(20,14,8,.85);border:1px solid #a8843f;color:#f3ead2;font:600 11px Inter,sans-serif;pointer-events:none"; document.body.appendChild(h); hinweis = h; }
    hinweis.style.display = n > 0 ? "" : "none"; hinweis.textContent = "Lade Daten … (" + n + ")"; }; bau(); }; }
addEventListener("error", (e) => { const t = e.target as HTMLElement | null;
  if (t && (t.tagName === "SCRIPT" || t.tagName === "LINK")) fehlerZeigen("lädt nicht: " + ((t as HTMLScriptElement).src || (t as HTMLLinkElement).href));
  else fehlerZeigen(`${e.message || "Fehler"} (${String(e.filename || "").split("/").pop()}:${e.lineno})`); }, true);
addEventListener("unhandledrejection", (e) => fehlerZeigen("Zusage abgelehnt: " + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
{ const ce = console.error.bind(console); console.error = (...a: unknown[]) => { try { fehlerZeigen("console.error: " + a.map((x) => (x instanceof Error ? x.message : typeof x === "string" ? x : JSON.stringify(x))).join(" ")); } catch { /* egal */ } ce(...a); }; }
/* Navigation sichtbar machen: wohin geht die Seite? (im Fehlerfall steht die Zieladresse dabei) */
addEventListener("beforeunload", () => { try { sessionStorage.setItem("rm_nav_von", location.pathname + location.search); } catch { /* egal */ } });

/* Godot ruft __darsteller.<name>(…) gleich nach dem Laden der Seite, bevor das Spiel-Skript den GodotDarsteller angelegt hat („Can't find variable: __darsteller“).
   Platzhalter sammelt die Aufrufe (von bild() nur den letzten) und spielt sie ab, sobald der echte Darsteller window.__darsteller setzt. */
if (inApp()) {
  const warte: [string, unknown[]][] = []; let echt: Record<string, ((...a: unknown[]) => void) | undefined> | null = null;
  const platz = new Proxy({}, { get: (_t, n) => (...a: unknown[]) => { if (n === "bild") { const i = warte.findIndex((w) => w[0] === "bild"); if (i >= 0) warte.splice(i, 1); } warte.push([String(n), a]); if (warte.length > 200) warte.shift(); } });
  Object.defineProperty(window, "__darsteller", { configurable: true, get: () => echt || platz,
    set: (v) => { echt = v; for (const [n, a] of warte.splice(0)) { try { echt?.[n]?.(...a); } catch (e) { fehlerZeigen("__darsteller." + n + ": " + String(e)); } } } });
}

if (inApp()) {
  document.documentElement.classList.add("godot");
  /* Vorspann: Anmelde- und Willkommenseite stehen vor einer 3D-Kamerafahrt in Godot → Seite durchsichtig (Stil in bauen_app.mjs) und Signal an Godot */
  { const seite = location.pathname.split("/").pop() || "index.html", an = seite === "anmelden.html" || seite === "willkommen.html";
    document.documentElement.classList.toggle("vorspann", an); senden({ art: "vorspann", an }); }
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
