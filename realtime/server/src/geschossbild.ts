import type { Geschoss, Sim, Zustand } from "../../shared/sim";
import { SICHT_WEIT } from "../../shared/sim";

type Flug = { id: number; von: number; ziel: number; art: string; schuss?: Geschoss };
export type BildSim = Pick<Sim, "nach"> & Partial<Pick<Sim, "geschosse" | "waffe" | "instanzVon">>;

// Nur die persönliche Ausgabe nach der Sichtfilterung. Die Simulation behält
// Trefferzeit, Schaden und Lebensdauer. Godot 127 interpoliert dieselbe ID.
export class Geschossbild {
  private unterwegs: Flug[] = [];
  private nummer = -1;
  private instanz?: string;
  private held?: number;

  zeigen(z: Zustand, sim: BildSim, lokal: (typ: string) => boolean): Zustand["g"] {
    const instanz = sim.instanzVon?.(z.ich.id);
    const vorher = this.instanz === instanz && this.held === z.ich.id ? this.unterwegs : [];
    this.instanz = instanz;
    this.held = z.ich.id;
    this.unterwegs = [];
    if (!vorher.length && !z.g.length && !z.ev.some(e => e.a === "hieb" && e.ziel !== undefined)) return z.g;

    const sichtbar = new Map(z.w.map(w => [w[0], w]));
    const ich = sichtbar.get(z.ich.id);
    if (!ich) return z.g;
    const aus = z.g.slice();
    const aktiv = new Set(z.g.map(g => g[0]));
    for (const f of vorher) {
      if (aktiv.has(f.id) || !sichtbar.has(f.von)) continue;
      const ziel = sichtbar.get(f.ziel);
      if (f.ziel && !ziel) continue;
      // tempo=0 setzt nur die Ankunft. Abbruch oder Sichtverlust ist kein Einschlag.
      if (f.schuss && f.schuss.tempo !== 0) continue;
      const x = f.schuss?.zx ?? ziel?.[4], y = f.schuss?.zy ?? ziel?.[5];
      if (x !== undefined && y !== undefined && Math.abs(x - ich[4]) <= SICHT_WEIT && Math.abs(y - ich[5]) <= SICHT_WEIT)
        aus.push([f.id, x, y, f.art]);
    }
    // Pro Verbindung nur vorher sichtbare Schüsse für die nächste Ausgabe merken.
    if (aktiv.size) for (const g of sim.geschosse ?? []) {
      if (aktiv.has(g.id) && sichtbar.has(g.von) && (!g.zielId || sichtbar.has(g.zielId)))
        this.unterwegs.push({ id: g.id, von: g.von, ziel: g.zielId, art: g.art, schuss: g });
    }

    // Gegner ohne eigenes Flugmodell verwenden die vorhandenen Pfeil- und
    // Zauberbilder. Negative IDs kollidieren nicht mit Simulationsgeschossen.
    for (const e of z.ev) {
      if (e.a !== "hieb" || !e.ziel || !sichtbar.has(e.ziel)) continue;
      const von = sichtbar.get(e.id);
      if (!von || von[1] || lokal(von[2])) continue;
      const w = sim.nach(e.id);
      if (!w) continue;
      const art = sim.waffe?.(w).art === "magie" ? "blitz" : "pfeil";
      const id = this.nummer--;
      aus.push([id, von[4], von[5], art]);
      this.unterwegs.push({ id, von: e.id, ziel: e.ziel, art });
    }
    return aus;
  }
}
