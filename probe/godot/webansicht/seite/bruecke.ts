/*
 * Brücke Web-Teil ↔ Godot (Machbarkeitstest „Godot-WebView“).
 *
 * Seite → Godot: window.webkit.messageHandlers.godot.postMessage(text)  (iOS, WKWebView; im Browser nur Konsole)
 * Godot → Seite: WebAnsicht.js("__bruecke.xyz(...)")  (evaluateJavaScript)
 *
 * Trefferflächen: Die Seite tastet sich selbst ab (elementFromPoint auf einem Raster), sammelt die HUD-Elemente unter den Punkten
 * und meldet deren Rechtecke. Die WebView nimmt nur Berührungen in diesen Rechtecken an, alles andere geht an Godot.
 * Welt zählt: html, body und #ez-feld (dort lag bisher die 3D-Leinwand). pointer-events:none wird von elementFromPoint ohnehin übersprungen.
 */
type Bote = { postMessage(x: unknown): void };
const bote = (): Bote | null => { const w = window as unknown as { webkit?: { messageHandlers?: { godot?: Bote } } }; return w.webkit?.messageHandlers?.godot || null; };
export const inApp = (): boolean => Boolean(bote());

export function senden(o: Record<string, unknown>): void { const b = bote(); if (b) b.postMessage(JSON.stringify(o)); else (window as unknown as { __anGodot?: unknown[] }).__anGodot?.push(o); }

/* Grobes Raster (24 px) findet alle Flächen ab dieser Größe; kleine freistehende Knöpfe findet der zweite Durchgang
   (alle sichtbaren Bedienelemente, deren Mitte wirklich sie selbst trifft). Ein feines 8-px-Raster kostete im Test ~90 ms. */
const RASTER = 24, BEDIEN = "button,a[href],input,textarea,select,[data-l],[data-taste],[role=button],.ifeld,label";
const istWelt = (el: Element | null): boolean => !el || el === document.documentElement || el === document.body || el.id === "ez-feld" || Boolean(el.closest("#ez-feld"));
export const statistik = { laeufe: 0, msLetzt: 0, msMax: 0, rechtecke: 0, gesendet: 0 };
let letzte = "";

/* ───────── Abtasten nach Containern (Standard seit 11.12., Gerät: Raster 19 ms) ─────────
   Baum ab body: Elemente mit pointer-events:none sind durchlässig → in die Kinder; Elemente, die Berührungen annehmen, sind Fläche
   (ihr Rechteck; Kinder nur, wenn sie absolut/fest sitzen und herausragen können). Runde Formen (border-radius ≥ 40 %) werden in
   waagrechte Streifen zerlegt, damit die Ecken Welt bleiben. Bilder, Schilder-Ebene und die Welt (#ez-feld) zählen nicht. */
const RUND_STREIFEN = 6;
function rund(b: DOMRect, aus: number[]): void { const r = b.height / 2, cy = b.top + r, cx = b.left + b.width / 2, h = b.height / RUND_STREIFEN;
  for (let i = 0; i < RUND_STREIFEN; i++) { const y0 = b.top + i * h, y1 = y0 + h, dy = y0 <= cy && y1 >= cy ? 0 : Math.min(Math.abs(y0 - cy), Math.abs(y1 - cy)), w = 2 * Math.sqrt(Math.max(0, r * r - dy * dy)) * (b.width / b.height);
    aus.push(Math.floor(cx - w / 2), Math.floor(y0), Math.ceil(w) + 1, Math.ceil(h) + 1); } }
export function flaechenMessenContainer(): number[] {
  const t0 = performance.now(), W = innerWidth, H = innerHeight, aus: number[] = [];
  const besuch = (el: Element, tiefe: number, nurHeraus: boolean) => {
    if (el.id === "ez-feld" || el.id === "gw-mess-nicht" || el.classList.contains("ez-ebene3d") || el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
    const cs = getComputedStyle(el); if (cs.display === "none") return;
    if (nurHeraus && cs.position !== "absolute" && cs.position !== "fixed") return;
    if (cs.pointerEvents === "none" || cs.visibility === "hidden") { if (tiefe < 12) for (const k of el.children) besuch(k, tiefe + 1, false); return; }
    const b = el.getBoundingClientRect();
    if (b.width >= 1 && b.height >= 1 && b.right > 0 && b.bottom > 0 && b.left < W && b.top < H && Number(cs.opacity) > 0.01) {
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      if (rad >= 0.4 * Math.min(b.width, b.height) && Math.abs(b.width - b.height) < 4) rund(b, aus); else aus.push(Math.floor(b.left), Math.floor(b.top), Math.ceil(b.width) + 1, Math.ceil(b.height) + 1);
    }
    if (tiefe < 12) for (const k of el.children) besuch(k, tiefe + 1, true); /* herausragende Kinder (Menüs, Bögen) */
  };
  for (const k of document.body.children) besuch(k, 0, false);
  const ms = performance.now() - t0; statistik.laeufe++; statistik.msLetzt = ms; statistik.msMax = Math.max(statistik.msMax, ms); statistik.rechtecke = aus.length / 4;
  return aus;
}

/** Raster abtasten → Rechtecke der getroffenen HUD-Elemente (enthaltene fallen weg) – alte Fassung, zum Vergleich (?raster) */
export function flaechenMessenRaster(): number[] {
  const t0 = performance.now(), W = innerWidth, H = innerHeight, els = new Set<Element>();
  for (let y = RASTER / 2; y < H; y += RASTER) for (let x = RASTER / 2; x < W; x += RASTER) { const el = document.elementFromPoint(x, y); if (!istWelt(el)) els.add(el!); }
  for (const el of document.querySelectorAll(BEDIEN)) { if (els.has(el)) continue; const b = el.getBoundingClientRect(); if (b.width < 1 || b.bottom < 0 || b.top > H || b.right < 0 || b.left > W) continue;
    const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (t && (t === el || el.contains(t))) els.add(el); }
  /* Eltern dazu, solange sie selbst Berührungen annehmen (pointer-events nicht none) und nicht Welt sind: deren Rand und Polster gehören auch zum HUD */
  for (const el of [...els]) { let e = el.parentElement; for (let i = 0; e && i < 6 && !istWelt(e) && !els.has(e); i++, e = e.parentElement) { if (getComputedStyle(e).pointerEvents === "none") break; const b = e.getBoundingClientRect(); if (b.width * b.height > W * H * 0.5) break; els.add(e); } }
  const r: DOMRect[] = [], gleich = new Set<string>(); /* gleiche Rechtecke nur einmal – sonst enthielten sie sich gegenseitig und fielen beide weg */
  for (const el of els) { const b = el.getBoundingClientRect(), k = `${b.left},${b.top},${b.width},${b.height}`; if (b.width > 0 && b.height > 0 && !gleich.has(k)) { gleich.add(k); r.push(b); } }
  const innen = (a: DOMRect, b: DOMRect) => a !== b && a.left >= b.left && a.top >= b.top && a.right <= b.right && a.bottom <= b.bottom;
  const aus = r.filter((a) => !r.some((b) => innen(a, b)));
  const zahlen: number[] = []; for (const b of aus) zahlen.push(Math.floor(b.left), Math.floor(b.top), Math.ceil(b.width) + 1, Math.ceil(b.height) + 1);
  const ms = performance.now() - t0; statistik.laeufe++; statistik.msLetzt = ms; statistik.msMax = Math.max(statistik.msMax, ms); statistik.rechtecke = aus.length;
  return zahlen;
}
export const flaechenMessen = (): number[] => (location.search.includes("raster") ? flaechenMessenRaster() : flaechenMessenContainer());
/** Prüfen, ob ein Punkt HUD ist (für die Treffer-Messung: Godot fragt bei jedem Welt-Tipp nach) */
export const istHud = (x: number, y: number): boolean => !istWelt(document.elementFromPoint(x, y));

let geplant = 0;
export function flaechenMelden(sofort = false): void {
  if (geplant && !sofort) return;
  const los = () => { geplant = 0; const z = flaechenMessen(), s = z.join(","); if (s === letzte) return; letzte = s; statistik.gesendet++;
    const b = bote(); if (b) b.postMessage({ flaechen: z }); else (window as unknown as { __flaechen?: number[] }).__flaechen = z; };
  if (sofort) los(); else geplant = window.setTimeout(los, 60);
  /* Nachmessen, wenn Übergänge und Einblendungen (bis ~300 ms) fertig sind */
  clearTimeout(nach); nach = window.setTimeout(() => flaechenMelden(true), 350);
}
let nach = 0;
/** Beobachten: jede Änderung am DOM (Fenster auf/zu, Chat klappt ein …), Größe, Übergänge – gebündelt auf höchstens alle 60 ms */
export function flaechenBeobachten(): void {
  /* Schilder über Figuren (.ez-ebene3d) ändern sich jedes Bild und nehmen keine Berührung an: auslassen */
  const nurSchilder = (r: MutationRecord) => { const t = r.target as Node, e = t.nodeType === 1 ? (t as Element) : t.parentElement; return Boolean(e && e.closest(".ez-ebene3d")); };
  /* reine Textwechsel (Chatzeile, Zahlen, Messfeld) ändern keine Fläche */
  const nurText = (r: MutationRecord) => r.type === "childList" && [...r.addedNodes, ...r.removedNodes].every((n) => n.nodeType === 3);
  new MutationObserver((l) => { if (!l.every((r) => nurSchilder(r) || nurText(r))) flaechenMelden(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden", "style", "open"] });
  for (const ev of ["resize", "transitionend", "animationend", "orientationchange"]) addEventListener(ev, () => flaechenMelden(), true);
  flaechenMelden(true);
}
