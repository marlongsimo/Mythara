import type { Zustand } from "../../shared/sim";

type Absender = { nutzer: string; admin?: boolean; welt?: string; gast: boolean };

/** Eine kurzlebige Anforderung pro Admin. Nur die persönliche Ausgabe wird ergänzt. */
export class MorvathProbe {
  private anfragen = new Map<string, { zeit: number; offen: boolean }>();

  befehl(text: string, s: Absender, adminProzess: boolean, jetzt: number): boolean {
    if (text.trim().toLowerCase() !== "/morvath") return false;
    // Auch bei fehlenden Rechten oder zu häufigem Tippen nie als Nachricht weiterleiten.
    if (!adminProzess || !s.admin || s.gast || s.welt !== "admin" || !s.nutzer.startsWith("admin:")) return true;
    for (const [id, a] of this.anfragen) if (jetzt - a.zeit >= 10000) this.anfragen.delete(id);
    if (!this.anfragen.has(s.nutzer)) this.anfragen.set(s.nutzer, { zeit: jetzt, offen: true });
    return true;
  }

  ausgabe(sicht: Zustand, nutzer: string, jetzt: number): Zustand {
    const anfrage = this.anfragen.get(nutzer);
    if (!anfrage?.offen || jetzt - anfrage.zeit >= 3000) return sicht;
    const id = sicht.ich.id;
    if (!sicht.w.some(w => w[0] === id && w[1] && !w[10])) return sicht;
    anfrage.offen = false;
    const bild = { a: "flackern" as const, id, fx: "morvath_probe", t: 0 };
    return { ...sicht, ev: [...sicht.ev, bild] };
  }
}

export const morvathProbe = new MorvathProbe();
