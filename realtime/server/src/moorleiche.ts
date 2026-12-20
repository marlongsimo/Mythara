import type { Ereignis, Sim, Zustand } from "../../shared/sim";

/** Je Kampfverbindung und Spawn genau ein visueller Impuls. Ein erneuter Sichtkontakt
 * mit demselben lebenden Gegner zählt nicht als neuer Spawn. Kein Simulationsevent. */
export class MoorleichenBlick {
  private readonly gezeigt = new Set<number>();
  private seit = new Map<number, number>();

  // Der Tod muss auch außerhalb der Sicht und bei voller Leitung den alten Spawn beenden.
  schritt(ereignisse: readonly Ereignis[]): void {
    for (const e of ereignisse) if (e.a === "tot") {
      this.gezeigt.delete(e.id);
      this.seit.delete(e.id);
    }
  }

  // Erst nach dem ersten gesendeten Zustand hat die App Zeit, den Gegnerknoten anzulegen.
  ausgabe(sicht: Zustand, jetzt: number): Zustand {
    const offen = new Map<number, number>();
    const impulse = [];
    // Die Simulation überträgt bis zu 56 Felder. Erst in Kameranähe aufstehen,
    // damit das Aufstehen beim Heranlaufen nicht außerhalb des Bildes endet.
    const held = sicht.w.find(w => w[0] === sicht.ich.id && w[1] && !w[10]);
    for (const w of sicht.w) {
      const id = w[0];
      if (w[1] || (w[2] !== "moorleiche" && w[2] !== "wiedergaenger")) continue;
      if (w[10]) { this.gezeigt.delete(id); continue; }
      if (!held || Math.hypot(w[4] - held[4], w[5] - held[5]) > 9) continue;
      // Die bestehende Wiederbelebung beim ersten tödlichen Treffer bleibt unverändert.
      const erhebt = sicht.ev.some(e => e.a === "aufstehen" && e.id === id);
      if (this.gezeigt.has(id) && !erhebt) continue;
      const seit = this.seit.get(id) ?? jetzt;
      if (!erhebt && jetzt - seit < 500) { offen.set(id, seit); continue; }
      this.gezeigt.add(id);
      // Das vorhandene Godot-Rezept nutzt fx und b. Keine Warnung, kein Angriff oder Statuswechsel.
      impulse.push({ a: "flackern" as const, id, fx: "aufstehen", b: "Rise", t: 2.67 });
    }
    this.seit = offen;
    // Nur sichtbare Wechsel dekorieren. Den gemeinsamen Simulationszustand nie verändern.
    let ev = sicht.ev;
    if (ev.some(e => e.a === "stil")) ev = ev.map(e => {
      if (e.a !== "stil") return e;
      const typ = sicht.w.find(w => w[0] === e.id && !w[1] && !w[10])?.[2];
      const fx = typ === "turmmeister" ? ["schutzmagie", "schutzfernkampf", "schutznahkampf"][e.nr]
        : typ === "federmutter" ? ["wechsel_stab", "wechsel_bogen", "wechsel_speer"][e.nr] : undefined;
      return fx ? { ...e, fx } : e;
    });
    if (impulse.length) ev = [...ev, ...impulse];
    return ev === sicht.ev ? sicht : { ...sicht, ev };
  }
}

// Gegner treffen direkt, ohne eigenes Geschossobjekt. Die Zuordnung stammt aus dem
// Treffer selbst. Keine Vermutung anhand von Reihenfolge, Angriffs- oder Geschoss-ID.
export function einschlaegeEinrichten(sim: Sim, adminProzess: boolean, welt: string): void {
  if (!adminProzess || welt !== "admin") return;
  sim.gegnerTrefferBild = (typ, art, zielId) => {
    let fx: string;
    if (typ === "glutgeist" && art === "magie") fx = "glutkugel_einschlag";
    else if ((typ === "felsbrocken_waechter" || typ === "wegelagerer_schleuder") && art === "fern") fx = "wurfstein_einschlag";
    else return;
    // Nur Ausgabe. Die normale Sichtfilterung der Zone gilt auch für dieses Ziel.
    const bild = { a: "flackern" as const, id: zielId, fx, t: 0.35 };
    sim.ev.push(bild);
  };
}
