/*
 * Riftmere – Zustand als Änderung (Bandbreite, Leitstelle 07.12.): statt 20 voller Zustände je Sekunde nur, was sich seit dem letzten gesendeten geändert hat.
 * Nur über das Netz – Tick, Kampf und Schaden bleiben gleich, der Browser setzt daraus wieder den vollen Zustand zusammen (netz.ts), alles danach sieht keinen Unterschied.
 * Nachricht { t: "zd", z: ZDelta }. Der Browser meldet mit ?zd=1, dass er das versteht (alte Fassungen aus dem Cache bekommen weiter { t: "z" }).
 * Wesen-Zeile (sim.ts zustand): [id, held, typ, team, x, y, blick, lp, max, bits, tot, schutz, modus].
 *  - neu oder held/typ/team/max geändert: die ganze Zeile (13 Felder)
 *  - sonst nur bei Änderung die kurze Zeile [id, x, y, blick, lp, bits, tot, schutz, modus]
 *  - unverändert: gar nicht; verschwunden: Kennung in wx
 * Beute (b) und alle übrigen Felder (ich, phase, splitter …) nur, wenn sie sich geändert haben – immer dabei sind tick, ev und g (je Schritt neu). v: 1 = Grundstand (der Browser vergisst alles Bisherige) – beim ersten Mal und nach einem ausgelassenen Zustand.
 */
import type { Zustand } from "./sim";
type Zeile = Zustand["w"][number];
export const KURZ = [0, 4, 5, 6, 7, 9, 10, 11, 12] as const;
export type ZDelta = Partial<Omit<Zustand, "w" | "b">> & { v?: 1; w: unknown[][]; wx?: number[]; kx?: string[]; b?: Zustand["b"] };
/** Was der Server je Verbindung zuletzt gesendet hat */
export interface DeltaStand { w: Map<number, Zeile>; /** zweite Tabelle zum Tauschen (kein Neuanlegen je Schritt) */ frei?: Map<number, Zeile>; b: string; /** übrige Felder als JSON */ k: Record<string, string> }
/** immer gesendet (ändern sich je Schritt) */
const IMMER = new Set(["tick", "ev", "g"]);

/** Server: Änderung gegenüber stand (null = Grundstand). Gibt die Nachricht und den neuen Stand zurück. */
export function deltaVon(z: Zustand, stand: DeltaStand | null): { d: ZDelta; stand: DeltaStand } {
  const alt = stand ? stand.w : null, neu = (stand && stand.frei) || new Map<number, Zeile>(), w: unknown[][] = []; neu.clear();
  for (const e of z.w) { const id = e[0] as number; neu.set(id, e); const a = alt && alt.get(id);
    if (!a || a[1] !== e[1] || a[2] !== e[2] || a[3] !== e[3] || a[8] !== e[8] || e.length !== a.length || e.length !== 13) { w.push(e as unknown[]); continue; }
    let gleich = true; for (const i of KURZ) if (a[i] !== e[i]) { gleich = false; break; } if (!gleich) w.push(KURZ.map((i) => e[i])); }
  const wx: number[] = []; if (alt) for (const id of alt.keys()) if (!neu.has(id)) wx.push(id);
  const bs = JSON.stringify(z.b || []), { w: _w, b: _b, ...rest } = z; void _w; void _b;
  const k: Record<string, string> = {}, aus: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(rest)) { if (v === undefined) continue; if (IMMER.has(key)) { aus[key] = v; continue; } const j = JSON.stringify(v); k[key] = j; if (!stand || stand.k[key] !== j) aus[key] = v; }
  const weg = stand ? Object.keys(stand.k).filter((key) => !(key in k)) : []; /* Feld fällt weg (z. B. pr) */
  const d = { ...aus, w, ...(stand ? {} : { v: 1 as const }), ...(wx.length ? { wx } : {}), ...(weg.length ? { kx: weg } : {}), ...(!stand || bs !== stand.b ? { b: z.b || [] } : {}) } as ZDelta;
  if (alt) alt.clear(); return { d, stand: { w: neu, frei: alt || undefined, b: bs, k } };
}

/** Browser: die Änderung auf den bisherigen Stand legen – zurück der volle Zustand (Reihenfolge: bisherige Wesen, neue hinten) */
export class DeltaLeser {
  private w = new Map<number, Zeile>(); private b: Zustand["b"] = []; private da = false; private k: Record<string, unknown> = {};
  lesen(d: ZDelta): Zustand | null {
    if (d.v) { this.w.clear(); this.b = []; this.k = {}; this.da = true; } if (!this.da) return null; /* ohne Grundstand nichts anzeigen */
    if (d.wx) for (const id of d.wx) this.w.delete(id);
    for (const e of d.w) { const id = e[0] as number;
      if (e.length >= 13) { this.w.set(id, e as Zeile); continue; }
      const a = this.w.get(id); if (!a) continue; const n = a.slice() as unknown[]; KURZ.forEach((i, k) => { n[i] = e[k]; }); this.w.set(id, n as Zeile); }
    if (d.b) this.b = d.b;
    const { v: _v, wx: _wx, kx, w: _w, b: _b, ...rest } = d; void _v; void _wx; void _w; void _b;
    if (kx) for (const key of kx) delete this.k[key]; for (const [key, v] of Object.entries(rest)) if (!IMMER.has(key)) this.k[key] = v;
    return { ...this.k, ...rest, w: [...this.w.values()], b: this.b } as unknown as Zustand; }
}
