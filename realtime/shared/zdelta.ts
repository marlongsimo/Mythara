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
export interface DeltaStand { w: Map<number, Zeile>; b: string; /** übrige Felder als JSON */ k: Record<string, string> }
/** immer gesendet (ändern sich je Schritt) */
const IMMER = new Set(["tick", "ev", "g"]);

/** Server: Änderung gegenüber stand (null = Grundstand). Gibt die Nachricht und den neuen Stand zurück. */
export function deltaVon(z: Zustand, stand: DeltaStand | null): { d: ZDelta; stand: DeltaStand } {
  const alt = stand ? stand.w : null, neu = new Map<number, Zeile>(), w: unknown[][] = [];
  for (const e of z.w) { const id = e[0] as number; neu.set(id, e); const a = alt && alt.get(id);
    if (!a || a[1] !== e[1] || a[2] !== e[2] || a[3] !== e[3] || a[8] !== e[8] || e.length !== a.length || e.length !== 13) { w.push(e as unknown[]); continue; }
    let gleich = true; for (const i of KURZ) if (a[i] !== e[i]) { gleich = false; break; } if (!gleich) w.push(KURZ.map((i) => e[i])); }
  const wx: number[] = []; if (alt) for (const id of alt.keys()) if (!neu.has(id)) wx.push(id);
  const bs = JSON.stringify(z.b || []), { w: _w, b: _b, ...rest } = z; void _w; void _b;
  const k: Record<string, string> = {}, aus: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(rest)) { if (v === undefined) continue; if (IMMER.has(key)) { aus[key] = v; continue; } const j = JSON.stringify(v); k[key] = j; if (!stand || stand.k[key] !== j) aus[key] = v; }
  const weg = stand ? Object.keys(stand.k).filter((key) => !(key in k)) : []; /* Feld fällt weg (z. B. pr) */
  const d = { ...aus, w, ...(stand ? {} : { v: 1 as const }), ...(wx.length ? { wx } : {}), ...(weg.length ? { kx: weg } : {}), ...(!stand || bs !== stand.b ? { b: z.b || [] } : {}) } as ZDelta;
  return { d, stand: { w: neu, b: bs, k } };
}

/** Browser: die Änderung auf den bisherigen Stand legen – zurück der volle Zustand (Reihenfolge: bisherige Wesen, neue hinten) */
export class DeltaLeser {
  private w = new Map<number, Zeile>(); private b: Zustand["b"] = []; private da = false; private k: Record<string, unknown> = {};
  private ty: string[] = [];
  lesen(d0: ZDelta): Zustand | null {
    const d = zdEntpacken(d0, this.ty);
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

/*
 * Stufe 2 (Bandbreite, Wunsch des Nutzers 07.12.): Änderung noch kompakter – Nachricht { t: "zd", z: { p: 1, … } }. Der Browser meldet das mit ?zd=2 (mit ?zd=1 bleibt alles wie vorher).
 * Verlustfrei: Positionen mal 2 (ganze Zahlen auf dem Feldraster), Blick mal 100, Typnamen als Nummern (je Verbindung eine Liste „ty“, die mit dem Grundstand neu beginnt),
 * häufige Ereignisse als Liste [Nummer, Kennung, Zahl], leere g/ev entfallen. Lässt sich ein Wert nicht verlustfrei umrechnen, geht die ganze Nachricht unverändert hinaus (ohne „p“).
 */
const EVK = ["schaden", "null", "block", "heil", "hieb"] as const;
const rund2 = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** Server: verpackt eine Änderung. ty = Typnamen dieser Verbindung (beim Grundstand leer). Gibt bei „geht nicht verlustfrei“ die unveränderte Änderung zurück. */
export function zdPacken(d: ZDelta, ty: Map<string, number>): ZDelta {
  const neuTy: string[] = [], zurueck = () => { for (const n of neuTy) ty.delete(n); }, nr = (n: string) => { let i = ty.get(n); if (i === undefined) { i = ty.size; ty.set(n, i); neuTy.push(n); } return i; };
  const w: unknown[][] = [];
  for (const e of d.w) { const lang = e.length >= 13, o = lang ? 4 : 1, b = lang ? 6 : 3; const r = e.slice();
    for (const i of [o, o + 1]) { const x = r[i]; if (!rund2(x)) { zurueck(); return d; } r[i] = x * 2; }
    const bl = r[b]; if (!rund2(bl)) { zurueck(); return d; } const q = Math.round(bl * 100); if (q / 100 !== bl) { zurueck(); return d; } r[b] = q;
    if (lang) { if (typeof r[2] !== "string") { zurueck(); return d; } r[2] = nr(r[2]); }
    w.push(r); }
  const ev: unknown[] = []; const evIn = (d as { ev?: unknown[] }).ev || [];
  for (const x of evIn) { const e = x as Record<string, unknown>, k = EVK.indexOf(e.a as typeof EVK[number]), keys = Object.keys(e);
    if (k >= 0 && rund2(e.id) && keys.every((q) => q === "a" || q === "id" || (q === "n" && rund2(e.n)))) ev.push(e.n === undefined ? [k, e.id] : [k, e.id, e.n]); else ev.push(x); }
  const { w: _w, ev: _ev, g, ...rest } = d as ZDelta & { ev?: unknown[]; g?: unknown[] }; void _w; void _ev;
  const o: Record<string, unknown> = { ...rest, p: 1, w }; if (g && g.length) o.g = g; if (ev.length) o.e = ev; if (neuTy.length) o.ty = neuTy;
  return o as unknown as ZDelta; }
/** Browser: macht daraus wieder die Änderung von oben (ty = Typnamen dieser Verbindung, wird ergänzt) */
export function zdEntpacken(d: ZDelta, ty: string[]): ZDelta {
  const m = d as unknown as { p?: number; ty?: string[]; e?: unknown[]; g?: unknown[]; w: unknown[][] };
  if (d.v) ty.length = 0; if (!m.p) return d; if (m.ty) for (const n of m.ty) ty.push(n);
  const w = m.w.map((e) => { const r = e.slice(), lang = r.length >= 13, o = lang ? 4 : 1, b = lang ? 6 : 3;
    r[o] = (r[o] as number) / 2; r[o + 1] = (r[o + 1] as number) / 2; r[b] = (r[b] as number) / 100; if (lang) r[2] = ty[r[2] as number]; return r; });
  const ev = (m.e || []).map((x) => { if (!Array.isArray(x)) return x; const o: Record<string, unknown> = { a: EVK[x[0] as number], id: x[1] }; if (x.length > 2) o.n = x[2]; return o; });
  const { p: _p, ty: _ty, e: _e, ...rest } = m as Record<string, unknown>; void _p; void _ty; void _e;
  return { ...rest, g: m.g || [], ev, w } as unknown as ZDelta; }
