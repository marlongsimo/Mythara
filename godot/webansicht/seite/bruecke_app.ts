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
  t = String(t).slice(0, 520); if (fehlerZeilen.includes(t)) return; fehlerZeilen.push(t); if (fehlerZeilen.length > 6) fehlerZeilen.shift();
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
  else if (!e.filename && /^Script error/i.test(e.message || "")) { /* WebKit hat den Fehler anonymisiert: zeigen, welche Skripte als fremde Herkunft gelten könnten */
    const fremd = [...document.scripts].filter((x) => x.src && !x.src.startsWith(location.origin)).map((x) => x.src).slice(0, 4), ohneCors = [...document.scripts].filter((x) => x.src && !x.crossOrigin).length;
    fehlerZeigen(`Script error (anonymisiert) · fremde Skripte: ${fremd.length ? fremd.join(", ") : "keine"} · ohne crossorigin: ${ohneCors}/${document.scripts.length} · Seite ${location.pathname.split("/").pop()} · ${e.error ? String(e.error.stack || e.error).slice(0, 160) : "kein Fehlerobjekt"}`); }
  else fehlerZeigen(`${e.message || "Fehler"} (${e.filename ? String(e.filename).replace(location.origin, "") : "?"}:${e.lineno}:${e.colno})${e.error && e.error.stack ? " " + String(e.error.stack).split("\n").slice(0, 2).join(" | ").slice(0, 200) : ""}`); }, true);
addEventListener("unhandledrejection", (e) => fehlerZeigen("Zusage abgelehnt: " + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
/* Diagnose Tipp-Fehlgriff: console.warn("Tipp-Fehlgriff: …") erscheint im roten Feld; Godots console.info-Zeilen („Godot tipp/lang: …“) merkt sich die Seite für diese Meldung */
{ const cw = console.warn.bind(console), ci = console.info.bind(console);
  console.warn = (...a: unknown[]) => { try { const m = a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "); if (m.startsWith("Tipp-Fehlgriff")) fehlerZeigen(m); } catch { /* egal */ } cw(...a); };
  console.info = (...a: unknown[]) => { try { const m = typeof a[0] === "string" ? a[0] : ""; if (m.startsWith("Godot tipp") || m.startsWith("Godot lang")) (window as unknown as { __rmGodotZeile?: string }).__rmGodotZeile = m; } catch { /* egal */ } ci(...a); }; }
{ const ce = console.error.bind(console); console.error = (...a: unknown[]) => { try { fehlerZeigen("console.error: " + a.map((x) => (x instanceof Error ? x.message : typeof x === "string" ? x : JSON.stringify(x))).join(" ")); } catch { /* egal */ } ce(...a); }; }
/* ───────── Fensterkontrolle (Rückmeldung 12.12.: Rucksack in der App scrollbar/abgeschnitten, im Web nicht) ─────────
   Seitenfenster (.seitentab: Rucksack, Ausrüstung, Skills …) dürfen nichts abschneiden und nicht scrollen (KANON). Ragt etwas unten heraus oder
   scrollt ein Teil, steht im roten Feld, was und mit welchen Maßen (Fenster, innen, Pixeldichte, uz, Sicherheitsrand, visualViewport) –
   die Zahlen vom Gerät sind die Grundlage für die Korrektur. Godot kann mit js("__rmMasse()") die Maße jederzeit anzeigen lassen. */
function masse(): string {
  const doc = document.documentElement, probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(probe); const pc = getComputedStyle(probe), rand = [pc.paddingTop, pc.paddingRight, pc.paddingBottom, pc.paddingLeft].map((x) => parseInt(x) || 0).join("/"); probe.remove();
  const vv = window.visualViewport;
  return `innen ${innerWidth}x${innerHeight} · dpr ${devicePixelRatio} · uz ${getComputedStyle(doc).getPropertyValue("--uz").trim()} · vv ${vv ? Math.round(vv.width) + "x" + Math.round(vv.height) + "@" + vv.scale : "-"} · Rand(o/r/u/l) ${rand} · screen ${screen.width}x${screen.height} · client ${doc.clientWidth}x${doc.clientHeight}`;
}
(window as unknown as { __rmMasse: () => void }).__rmMasse = () => fehlerZeigen("Maße: " + masse());
(window as unknown as { __rmFenster: () => void }).__rmFenster = () => fensterPruefen(); /* Godot/Test: sofort prüfen */
function fensterPruefen(): void {
  for (const t of document.querySelectorAll<HTMLElement>(".seitentab")) {
    const tb = t.getBoundingClientRect(); if (tb.height < 1) continue; let ueber = 0, wer = "";
    for (const e of t.querySelectorAll<HTMLElement>("*")) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.bottom - tb.bottom > Math.max(ueber, 1.5)) { ueber = r.bottom - tb.bottom; wer = e.tagName + "." + String(e.className).split(" ")[0]; } }
    const scroll = [t, ...t.querySelectorAll<HTMLElement>("*")].filter((e) => { const o = getComputedStyle(e).overflowY; return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 2; });
    if (ueber > 1.5 || scroll.length) fehlerZeigen(`Fenster ${t.id || t.className.split(" ").pop()} ${Math.round(tb.width)}x${Math.round(tb.height)}@${Math.round(tb.top)}: ` +
      (ueber > 1.5 ? `ragt ${Math.round(ueber)}px unten heraus (${wer}) ` : "") + (scroll.length ? "scrollbar: " + scroll.map((e) => e.tagName + "." + String(e.className).split(" ")[0] + " " + e.scrollHeight + ">" + e.clientHeight).join(", ") + " " : "") + "· " + masse());
  } }
{ let frist = 0; const spaeter = () => { clearTimeout(frist); frist = window.setTimeout(() => { fensterPruefen(); setTimeout(fensterPruefen, 1500); }, 600); };
  const start = () => { if (!document.body) { setTimeout(start, 50); return; } new MutationObserver((l) => { if (l.some((r) => [...r.addedNodes].some((n) => n instanceof HTMLElement && (n.classList.contains("seitentab") || n.querySelector?.(".seitentab"))))) spaeter(); }).observe(document.body, { childList: true }); addEventListener("resize", spaeter); }; start(); }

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
  /* Vorspann: Anmelde- und Willkommenseite stehen vor einer 3D-Kamerafahrt in Godot. Die Seite meldet {art:"vorspann", an}; durchsichtig wird sie ERST, wenn Godot
     den Vorspann freigibt: js("__rmVorspannFrei(true)") (Klasse „frei“, Stil in bauen_app.mjs). Ohne Freigabe zeigt sie ihr normales Hintergrundbild.
     Die Freigabe überlebt den Seitenwechsel Anmeldung → Willkommen (sessionStorage), nicht aber das Verlassen der Vorspann-Seiten. */
  { const seite = location.pathname.split("/").pop() || "index.html", an = seite === "anmelden.html" || seite === "willkommen.html", doc = document.documentElement;
    const lesen = (): boolean => { try { return sessionStorage.getItem("rm_vorspann_frei") === "1"; } catch { return false; } };
    const setzen = (frei: boolean) => { try { if (frei) sessionStorage.setItem("rm_vorspann_frei", "1"); else sessionStorage.removeItem("rm_vorspann_frei"); } catch { /* egal */ } doc.classList.toggle("frei", frei && an); };
    doc.classList.toggle("vorspann", an); doc.classList.toggle("frei", an && lesen());
    (window as unknown as { __rmVorspannFrei: (frei: boolean) => void }).__rmVorspannFrei = (frei) => setzen(Boolean(frei));
    if (!an) setzen(false);   /* Spiel, Heldeneditor, Rechtliches: Freigabe beendet */
    senden({ art: "vorspann", an });
    /* Spiel an/aus und Karte: Auf jeder Seite außer dem Spiel die Godot-Karte leeren (nach Abmeldung wegen Untätigkeit blieb sie sichtbar) */
    const imSpiel = seite === "index.html" || seite === "";
    senden({ art: "spiel", an: imSpiel });
    if (!imSpiel) senden({ b: [{ t: "karte", r: null, felder: 0 }] });
    addEventListener("pagehide", () => { if (imSpiel) senden({ b: [{ t: "karte", r: null, felder: 0 }] }); }); }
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

/** Diagnose Stapelung: was liegt an (x, y) von oben nach unten (Tag#id.klasse, Position, z-index)? Beispiel: Schild über einem Knopf.
 *  Aufruf von Godot: web.js("__rmStapel(700,340)") – Ausgabe als console.info, auch als Rückgabewert. */
(window as unknown as { __rmStapel: (x: number, y: number) => string }).__rmStapel = (x, y) => {
  const t = document.elementsFromPoint(x, y).slice(0, 10).map((e) => { const c = getComputedStyle(e); return `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${typeof e.className === "string" && e.className ? "." + e.className.split(" ")[0] : ""}[${c.position},z=${c.zIndex}]`; }).join(" > ");
  try { console.info("Stapel " + x + "," + y + ": " + t); } catch { /* egal */ }
  return t;
};
