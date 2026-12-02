/*
 * Riftmere – Bildzeiten messen (Auftrag des Nutzers 02.12.; Server: statistik.ts statBildzeit, Migration 056).
 * Misst je Bild die Zeit seit dem letzten (eigene requestAnimationFrame-Schleife, kaum Kosten) und meldet alle 2 Minuten und beim Verlassen:
 * Gerät und Geräteklasse, Grafik-Renderer (falls der Browser ihn nennt), Bildschirm und Pixelverhältnis, Anzahl Bilder, mittlere FPS, p95-Bildzeit,
 * Bilder über 33 ms und über 100 ms, längster Hänger, die drei Orte (Region/Chunk) mit den meisten Rucklern.
 * Keine Konto-Kennung: nur eine zufällige Sitzungskennung je Seitenaufruf. Im Hintergrund (Tab nicht sichtbar) wird nicht gemessen.
 */
export const BILDZEIT_ALLE_MS = 2 * 60 * 1000;
/** Geräteklasse aus dem User-Agent (grob) */
export function geraetVon(ua: string, beruehrung: boolean, kurz: number): { geraet: "handy" | "tablet" | "rechner"; klasse: "iphone" | "ipad" | "android" | "desktop" | "andere" } {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && beruehrung), iphone = /iPhone|iPod/.test(ua), android = /Android/.test(ua);
  const klasse = iphone ? "iphone" : ipad ? "ipad" : android ? "android" : /Windows|Macintosh|Linux|CrOS/.test(ua) ? "desktop" : "andere";
  const geraet = iphone || (android && /Mobile/.test(ua)) ? "handy" : ipad || android || (beruehrung && kurz >= 600) ? "tablet" : beruehrung && kurz < 600 ? "handy" : "rechner";
  return { geraet, klasse }; }
/** Die Messung: Bildzeiten sammeln und zusammenfassen (ohne Browser testbar) */
export class Bildzeiten {
  private n = 0; private summe = 0; private ueber33 = 0; private ueber100 = 0; private max = 0; private hist = new Uint32Array(1001); private orte = new Map<string, number>();
  /** ein Bild: dt in ms, ort = Region/Chunk */
  bild(dt: number, ort: string): void { if (!(dt > 0) || dt > 5000) return; /* länger: Tab im Hintergrund oder Gerät schlief – kein Ruckler im Spiel */
    this.n++; this.summe += dt; this.hist[Math.min(1000, Math.round(dt))]++; if (dt > this.max) this.max = dt;
    if (dt > 33) { this.ueber33++; if (ort) this.orte.set(ort, (this.orte.get(ort) || 0) + 1); } if (dt > 100) this.ueber100++; }
  get anzahl(): number { return this.n; }
  /** Zusammenfassung seit dem letzten Mal (und zurücksetzen) */
  abschluss(): { bilder: number; fps: number; p95_ms: number; ueber33: number; ueber100: number; haenger_ms: number; orte: { ort: string; ruckler: number }[] } | null {
    if (!this.n) return null; let k = 0, p95 = 0; const ziel = Math.ceil(this.n * 0.95); for (let i = 0; i <= 1000; i++) { k += this.hist[i]; if (k >= ziel) { p95 = i; break; } }
    const aus = { bilder: this.n, fps: Math.round((1000 * this.n / this.summe) * 10) / 10, p95_ms: p95, ueber33: this.ueber33, ueber100: this.ueber100, haenger_ms: Math.round(this.max),
      orte: [...this.orte].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([ort, ruckler]) => ({ ort, ruckler })) };
    this.n = 0; this.summe = 0; this.ueber33 = 0; this.ueber100 = 0; this.max = 0; this.hist.fill(0); this.orte.clear(); return aus; } }
/** Grafik-Renderer (WEBGL_debug_renderer_info), falls der Browser ihn nennt */
export function gpuVon(gl: WebGLRenderingContext | WebGL2RenderingContext | null): string | null { try { if (!gl) return null; const e = gl.getExtension("WEBGL_debug_renderer_info");
  const t = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); return typeof t === "string" && t ? t.slice(0, 120) : null; } catch { return null; } }
let laeuft = false;
/** Messen starten (einmal je Seite). ort(): aktuelle Region/Chunk; gl: der WebGL-Kontext der Welt; senden: Nachricht an den Spielserver */
/** Ein Bild der Schleife: zählt nur, wenn dieses und das vorige Bild im Spiel waren (an); zurück: Zeitpunkt für das nächste (0 = Lücke) */
export function bildSchritt(b: Bildzeiten, letzt: number, t: number, an: boolean, ort: () => string): number { if (letzt && an) b.bild(t - letzt, ort()); return an ? t : 0; }
/** zaehlen: ob dieses Bild ins Spiel gehört – unter dem Ladeschirm nicht (Leitstelle 02.12.: dort baut der Motor bis 60 ms je Bild Chunks;
 *  diese Bilder zählten als Ruckler des Start-Chunks, etwa 2773 im Osthof c205_200, wo man oft ausloggt). Das Laden misst die Ladezeit (ladezeitMelden). */
export function bildzeitStarten(ort: () => string, gl: WebGLRenderingContext | WebGL2RenderingContext | null, senden: (m: object) => void, zaehlen: () => boolean = () => true): void {
  if (laeuft || typeof window === "undefined") return; laeuft = true;
  const b = new Bildzeiten(), z = new Uint8Array(8); crypto.getRandomValues(z); const sitzung = [...z].map((x) => x.toString(16).padStart(2, "0")).join("");
  const kurz = Math.min(screen.width, screen.height), g = geraetVon(navigator.userAgent, (navigator.maxTouchPoints || 0) > 0, kurz), gpu = gpuVon(gl);
  const melden = (ende = false) => { const a = b.abschluss(); if (!a) return; senden({ t: "bildzeit", sitzung, ...g, gpu, breite: screen.width, hoehe: screen.height, dpr: Math.round(devicePixelRatio * 100) / 100, ...a, ...(ende ? { ende: true } : {}) }); };
  let letzt = 0, ruheBis = 0; const schritt = (t: number) => { letzt = bildSchritt(b, letzt, t, !document.hidden && t >= ruheBis && zaehlen(), ort); requestAnimationFrame(schritt); };
  /* Zurück aus dem Hintergrund (Leitstelle 02.12.: im Osthof oft): die Lücke ist kein Bild, und die erste Sekunde danach baut der Browser die Grafik neu auf – nicht zählen */
  document.addEventListener("visibilitychange", () => { letzt = 0; if (!document.hidden) ruheBis = performance.now() + 1000; });
  requestAnimationFrame(schritt); setInterval(() => melden(), BILDZEIT_ALLE_MS);
  addEventListener("pagehide", () => melden(true)); document.addEventListener("visibilitychange", () => { if (document.hidden) melden(); }); }
