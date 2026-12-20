import type { Ereignis, Sim, Zustand } from "../../shared/sim";

import wechsel from "../../shared/wechselgegner.json";

const gegner = new Map<string, { id: string; art: string; geschoss?: string }>(Object.entries(wechsel));

/** Je Kampfverbindung und Spawn genau ein visueller Impuls. Ein erneuter Sichtkontakt
 * mit demselben lebenden Gegner zählt nicht als neuer Spawn. Kein Simulationsevent. */
export class MoorleichenBlick {
  private readonly gezeigt = new Set<number>();
  private ravena = new Map<number, { modell: string; ziel: string; bis: number }>();
  private seit = new Map<number, number>();

  // Der Tod muss auch außerhalb der Sicht und bei voller Leitung den alten Spawn beenden.
  schritt(ereignisse: readonly Ereignis[]): void {
    for (const e of ereignisse) if (e.a === "tot") {
      this.gezeigt.delete(e.id);
      this.seit.delete(e.id);
      this.ravena.delete(e.id);
    }
  }

  // Erst nach dem ersten gesendeten Zustand hat die App Zeit, den Gegnerknoten anzulegen.
  ausgabe(sicht: Zustand, jetzt: number, sim?: Pick<Sim, "nach">): Zustand {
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
    // Der Wechselclip läuft noch auf der bisherigen Waffe, ab dem gesendeten Ereignis.
    // Wer später in Sicht kommt, sieht gleich die aktuelle Waffe.
    let zeilen = sicht.w;
    if (sim) {
      const neu = new Map<number, { modell: string; ziel: string; bis: number }>();
      for (const [i, w] of sicht.w.entries()) {
        if (w[1]) continue;
        // Nur den persönlichen Netzstand umbenennen. Quests und Beute nutzen weiter w.typ.
        const ersatz = gegner.get(w[2]);
        if (ersatz) {
          if (zeilen === sicht.w) zeilen = sicht.w.slice();
          zeilen[i] = [...w];
          zeilen[i][2] = ersatz.id;
          continue;
        }
        if (w[2] !== "federmutter") continue;
        const id = w[0], nr = sim.nach(id)?.stil ?? 0;
        const ziel = ["federmutter", "federmutter_bogen", "federmutter_speer"][nr] ?? w[2];
        const alt = this.ravena.get(id);
        let modell = ziel, bis = 0;
        if (!w[10] && alt) {
          if (alt.ziel !== ziel && ev.some(e => e.a === "stil" && e.id === id && e.nr === nr)) {
            modell = alt.modell;
            bis = jetzt + 1167;
          } else if (alt.ziel === ziel && jetzt < alt.bis) {
            modell = alt.modell;
            bis = alt.bis;
          }
        }
        // Bereits 0,5 s nach dem Stilwechsel kann der nächste Angriff beginnen.
        // Der bisherige Knoten kennt auch die Angriffe der neuen Waffe.
        if (modell !== ziel && ev.length) {
          ev = ev.map(e => {
            if (e.a === "hieb" && e.id === id) return { ...e, b: ["zauber_stab", "bogen", "stich2h"][nr] };
            if (e.a === "ansage" && e.id === id && e.b === "zauber")
              return { ...e, b: ["zauber_stab", "zauber_bogen", "zauber_speer"][nr] };
            return e;
          });
        }
        // Godot 126 löscht den alten Knoten erst am Frame-Ende. Ein direkt
        // eingesetzter Nachfolger bekommt dadurch einen anonymen Namen und
        // verliert den HUD-Anker. Kurz dieselbe neue Pose unter einem Alias
        // zeigen, bis der Name Gegner_<id> wieder frei ist.
        if (!w[10] && alt && modell === ziel && alt.modell !== ziel && alt.modell !== ziel + "_wechsel") {
          modell = ziel + "_wechsel";
          bis = jetzt + 180;
        }
        if (!w[10]) neu.set(id, { modell, ziel, bis });
        // Build 126 vergleicht den Winkel, aber nicht die Art. Eine volle Drehung
        // in der Netzauflösung macht den Wechsel auch im Stillstand sichtbar.
        const wechsel = alt && alt.modell !== modell;
        if (modell !== w[2] || wechsel) {
          if (zeilen === sicht.w) zeilen = sicht.w.slice();
          const kopie = zeilen[i] = [...w] as Zustand["w"][number];
          kopie[2] = modell;
          if (wechsel) {
            const umlauf = modell.endsWith("_wechsel") ? 628 : 1257;
            kopie[6] = (Math.round(w[6] * 100) + (w[6] < 0 ? -umlauf : umlauf)) / 100;
          }
        }
      }
      this.ravena = neu;
    }
    return ev === sicht.ev && zeilen === sicht.w ? sicht : { ...sicht, w: zeilen, ev };
  }
}

// Gegner treffen direkt, ohne eigenes Geschossobjekt. Die Zuordnung stammt aus dem
// Treffer selbst. Keine Vermutung anhand von Reihenfolge, Angriffs- oder Geschoss-ID.
export function einschlaegeEinrichten(sim: Sim, adminProzess: boolean, welt: string): void {
  if (!adminProzess || welt !== "admin") return;
  sim.wechselgegnerAn = true;
  sim.gegnerTrefferBild = (typ, art, zielId) => {
    let fx: string;
    const ersatz = gegner.get(typ);
    if (ersatz?.geschoss && ersatz.art === art) fx = "neu_" + ersatz.geschoss;
    else if (typ === "glutgeist" && art === "magie") fx = "glutkugel_einschlag";
    else if ((typ === "felsbrocken_waechter" || typ === "wegelagerer_schleuder") && art === "fern") fx = "wurfstein_einschlag";
    else return;
    // Nur Ausgabe. Die normale Sichtfilterung der Zone gilt auch für dieses Ziel.
    const bild = { a: "flackern" as const, id: zielId, fx, t: 0.35 };
    sim.ev.push(bild);
  };
}
