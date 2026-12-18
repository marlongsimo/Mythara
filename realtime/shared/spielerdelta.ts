/*
 * Riftmere – Spielerliste als Änderung (Bandbreite, Wunsch des Nutzers 07.12.): statt bis zu 5-mal je Sekunde die ganze Liste aller Spieler in Sichtweite
 * (Name, Aussehen, Stelle …) nur, was neu ist oder sich geändert hat. Nachricht { t: "spielerd", o: online, v?: 1, l?: neue ganze Einträge, c?: Änderungen, w?: weg }.
 * Der Browser meldet mit ?sd=1 an der Weltverbindung, dass er das versteht; ohne bekommt er weiter { t: "spieler", liste }.
 *  - v: 1 = Grundstand, der Browser vergisst alles Bisherige (beim ersten Mal und nach einer ausgelassenen Nachricht)
 *  - l: Spieler, die neu in Sicht sind (ganzer Eintrag); c: je bekanntem Spieler { i, geänderte Felder, _x: weggefallene Felder }; w: Kennungen, die nicht mehr in Sicht sind
 * Verlustfrei: der Browser setzt daraus genau dieselbe Liste zusammen wie vorher (Reihenfolge: bisherige, neue hinten).
 */
export type SEintrag = { i: number; [k: string]: unknown };
/** Eintrag mit je Feld als JSON (einmal je Runde und Spieler gerechnet, für alle Empfänger gleich) */
export interface SQuelle { rec: SEintrag; js: Map<string, string> }
export const sQuelle = (rec: SEintrag): SQuelle => { const js = new Map<string, string>(); for (const k of Object.keys(rec)) { const v = rec[k]; if (v !== undefined) js.set(k, JSON.stringify(v)); } return { rec, js }; };
export interface SDelta { v?: 1; l?: SEintrag[]; c?: Array<Record<string, unknown>>; w?: number[] }
/** Server: Änderung gegenüber dem zuletzt gesendeten Stand (null = Grundstand) */
export function spielerDeltaVon(liste: SQuelle[], stand: Map<number, Map<string, string>> | null): { d: SDelta; stand: Map<number, Map<string, string>> } {
  const neu = new Map<number, Map<string, string>>(), d: SDelta = stand ? {} : { v: 1 }, l: SEintrag[] = [], c: Array<Record<string, unknown>> = [];
  for (const q of liste) { const id = q.rec.i, alt = stand && stand.get(id); neu.set(id, q.js);
    if (!alt) { l.push(q.rec); continue; }
    if (alt === q.js) continue; let ch: Record<string, unknown> | null = null, x: string[] | null = null;
    for (const [k, j] of q.js) if (alt.get(k) !== j) { (ch = ch || { i: id })[k] = q.rec[k]; }
    for (const k of alt.keys()) if (!q.js.has(k)) (x = x || []).push(k);
    if (ch || x) { ch = ch || { i: id }; if (x) ch._x = x; c.push(ch); } }
  const w: number[] = []; if (stand) for (const id of stand.keys()) if (!neu.has(id)) w.push(id);
  if (l.length) d.l = l; if (c.length) d.c = c; if (w.length) d.w = w;
  return { d, stand: neu }; }
/** Browser: setzt die Liste aus Grundstand und Änderungen zusammen */
export class SpielerLeser {
  private m = new Map<number, SEintrag>(); private da = false;
  lesen(d: SDelta): SEintrag[] | null {
    if (d.v) { this.m.clear(); this.da = true; } if (!this.da) return null; /* ohne Grundstand nichts anzeigen */
    if (d.w) for (const id of d.w) this.m.delete(id);
    if (d.l) for (const e of d.l) this.m.set(e.i, e);
    if (d.c) for (const ch of d.c) { const a = this.m.get(ch.i as number); if (!a) continue; const { _x, ...rest } = ch as Record<string, unknown> & { _x?: string[] }; const n: SEintrag = { ...a, ...rest }; if (_x) for (const k of _x) delete n[k]; this.m.set(a.i, n); }
    return [...this.m.values()]; }
}
