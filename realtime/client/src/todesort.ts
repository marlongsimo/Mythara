/*
 * Riftmere – Tod (A3, doku/konzepte/tod.md, #194): die eigenen Todeshaufen als Totenkopf-Zeichen mit Restzeit auf Minikarte und Weltkarte.
 * Daten: Nachricht „todeshaufen“ des Servers (welt.ts → Ereignis „ez-todeshaufen“ { liste: [{ id, x, y, region, offenAb, bis, n }] }).
 * Ein Haufen verschwindet von der Karte, wenn seine Zeit um ist – oder wenn man nah genug ist (Bodensicht) und nichts mehr von ihm am Boden liegt (alles genommen).
 */
import { bodenListe } from "./welt";

export interface Todeshaufen { id: number; x: number; y: number; region: string; offenAb: number; bis: number; n: number }
let liste: Todeshaufen[] = [];
/** so weit (Weltfelder) schickt der Server, was am Boden liegt (server/src/inventar.ts BODEN_SICHT) */
const SICHT = 40;

addEventListener("ez-todeshaufen", (e) => { const d = (e as CustomEvent).detail as { liste?: Todeshaufen[] }; if (Array.isArray(d && d.liste)) { liste = d.liste!.map((h) => ({ ...h })); window.dispatchEvent(new Event("ez-todesort")); } });

/** Die eigenen Haufen, die noch liegen. ich: Stelle des Helden (dann fallen leer genommene weg) */
export function todesorte(ich?: { x: number; y: number }, jetzt = Date.now()): Todeshaufen[] {
  liste = liste.filter((h) => h.bis > jetzt); if (!ich) return [...liste]; const b = bodenListe();
  return liste.filter((h) => Math.max(Math.abs(h.x - ich.x), Math.abs(h.y - ich.y)) >= SICHT - 4 || b.some((d) => d.h === h.id)); }

/** Restzeit als kurzer Text: erst die Zeit, bis andere den Haufen sehen (privat, gold), danach bis er verschwindet (rot) */
export function restzeit(h: Todeshaufen, jetzt = Date.now()): { text: string; privat: boolean; lang: string } {
  const privat = jetzt < h.offenAb, m = Math.ceil((h.bis - jetzt) / 60_000), pm = Math.ceil((h.offenAb - jetzt) / 60_000), ms = (privat ? h.offenAb : h.bis) - jetzt, text = ms < 60_000 ? "<1 min" : `${privat ? pm : m} min`;
  return { text, privat, lang: privat ? `Deine Sachen · noch ${pm} min nur für dich, liegen noch ${m} min` : `Deine Sachen · jetzt für alle sichtbar, liegen noch ${m} min` }; }

/** Für die Minikarte (spielwelt.ts, nach den Symbolen): Totenkopf mit Restzeit; liegt der Haufen außerhalb, sitzt das Zeichen am Rand in seiner Richtung */
export function todMalen(c: HTMLCanvasElement, felder: number, o: { x: number; y: number }, g: number): void {
  const hs = todesorte(o); if (!hs.length) return; const x = c.getContext("2d"); if (!x) return;
  const n = c.width, k = n / felder, rand = n / 2 / 1.5, gr = Math.max(18, n * 0.11);
  for (const h of hs) { const dx = h.x - o.x, dy = h.y - o.y; let px = (dx * Math.cos(g) + dy * -Math.sin(g)) * k, py = -(dx * -Math.sin(g) + dy * -Math.cos(g)) * k;
    const l = Math.hypot(px, py), max = rand - gr * 0.95, aussen = l > max; if (aussen) { px *= max / l; py *= max / l; }
    const sx = n / 2 + px, sy = n / 2 + py, r = restzeit(h); x.save();
    x.beginPath(); x.arc(sx, sy, gr * 0.62, 0, Math.PI * 2); x.fillStyle = "rgba(20,8,10,.82)"; x.fill(); x.lineWidth = Math.max(1.5, gr * 0.08); x.strokeStyle = r.privat ? "#e0c37a" : "#ff6a5a"; x.stroke();
    x.font = `${Math.round(gr * 0.78)}px "Segoe UI Symbol","Noto Sans Symbols 2","Apple Symbols",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#f4ead2"; x.fillText("☠", sx, sy + gr * 0.03);
    if (!aussen) { x.font = `700 ${Math.round(gr * 0.5)}px Inter, sans-serif`; x.lineWidth = Math.max(2.5, gr * 0.16); x.strokeStyle = "#140a06"; x.strokeText(r.text, sx, sy + gr * 0.98); x.fillStyle = r.privat ? "#ffe7a8" : "#ffb0a6"; x.fillText(r.text, sx, sy + gr * 0.98); }
    x.restore(); } }
