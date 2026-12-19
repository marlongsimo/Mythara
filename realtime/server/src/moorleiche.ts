import type { Ereignis, Zustand } from "../../shared/sim";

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
      if (w[1] || w[2] !== "moorleiche") continue;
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
    return impulse.length ? { ...sicht, ev: [...sicht.ev, ...impulse] } : sicht;
  }
}
