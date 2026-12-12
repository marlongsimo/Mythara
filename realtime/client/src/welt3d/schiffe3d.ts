/*
 * Riftmere – Schiffslinien im Browser (Ausgabe 2; Regeln: shared/schiffe.ts, Server: server/src/schiffe.ts).
 * Je Hafen ein Kapitän (npc.kapitaen) und ein Segelschiff am Liegeplatz (kueste_segelschiff, sonst ein einfacher Rumpf).
 * Ansprechen: der Kapitän nennt die bekannten Häfen mit Preis; die Wahl schickt { t: "schiff", tat: "fahren" } – bei ok kurze Blende und Ankunft am Zielsteg
 * (wie ein Teleport, Entscheidung des Nutzers 27.11.: keine Fahrt an Deck). Das Schiff ist Kulisse am Liegeplatz.
 */
import { HAEFEN, type Hafen } from "../../../shared/schiffe";
import { lokalesGespraech } from "../dialog";
import { schiffFragen, chatSystem } from "../welt";
import type { Darsteller, Figur as DFigur } from "./darsteller";
import { schildAn } from "./mitspieler";
import { figurWeit } from "./motor";

const SCHIFF_GLB = "img/objekte3d/kueste/segelschiff.glb";
interface Umgebung { d: Darsteller; ort: { x: number; y: number }; springen(x: number, y: number): void }
interface Figur { h: Hafen; npc: DFigur; nm: HTMLElement }
const vorname = (h: Hafen) => h.kapitaen.name.replace(/^(Fähr)?[Kk]apitän(in)?\s+/, "").split(" ")[0];

/** Bug-Richtung (Kompass, Grad: 0 = Norden = -y der Welt, 90 = Osten) als Drehung um y – das Modell (glTF) schaut mit dem Bug nach +z */
const kurs = (grad: number) => { const r = grad * Math.PI / 180; return Math.atan2(Math.sin(r), -Math.cos(r)); };
export class SchiffWelt {
  private alle: Figur[] = []; private wartet: Figur | null = null;
  constructor(private u: Umgebung) {
    for (const h of HAEFEN) { const npc = u.d.figur("npc:kapitaen:" + h.id, { art: "npc", datei: "npc.kapitaen" }, 2.0); npc.blick(h.kapitaen.blick[0], h.kapitaen.blick[1]);
      const nm = document.createElement("div"); nm.className = "ez-name3d quest haendler"; nm.innerHTML = `${h.kapitaen.name}<small>Überfahrten</small>`; document.body.appendChild(nm);
      u.d.stelle("schiff:" + h.id, "schiff:segelschiff", h.schiff.x, h.schiff.y, { url: SCHIFF_GLB, dreh: kurs(h.schiff.dreh), nativ: true, wasser: true }); this.alle.push({ h, npc, nm }); }
    addEventListener("ez-schiff", (e) => this.antwort((e as CustomEvent).detail)); }
  private reden(f: Figur) { this.wartet = f; schiffFragen("ziele"); }
  private antwort(m: { ok?: boolean; text?: string; tat?: string; von?: string; ziele?: { id: string; name: string; preis: number }[]; neu?: boolean; nach?: string; name?: string; x?: number; y?: number }) {
    if (!m.ok) { chatSystem(m.text || "Das Schiff legt nicht ab."); return; }
    const f = this.alle.find((x) => x.h.id === m.von) || this.wartet; if (!f) return; const k = f.h.kapitaen.name;
    if (m.tat === "ziele") { const Z = m.ziele || [];
      const gruss = m.neu ? `Willkommen in ${f.h.name}! Merk dir den Hafen – von jedem anderen Kapitän kommst du jetzt hierher.` : `Wohin soll's gehen?`;
      const zeilen = [{ wer: k, text: gruss }, ...(Z.length ? [] : [{ wer: k, text: `Andere Häfen kennst du noch nicht. Reis erst einmal hin – ${HAEFEN.filter((h) => h.id !== f.h.id).map((h) => h.name).join(", ").replace(/, ([^,]*)$/, " und $1")} haben Kapitäne.` }])];
      lokalesGespraech(k, zeilen, [...Z.map((z) => ({ id: z.id, text: `Nach ${z.name} (${z.preis} Splitter)` })), { id: "nichts", text: "Nichts, danke." }],
        (id) => { if (id === "nichts") return [{ wer: k, text: "Gute Winde!" }]; schiffFragen("fahren", id); return "zu"; });
      return; }
    if (m.tat === "fahren" && typeof m.x === "number" && typeof m.y === "number") { chatSystem(`Überfahrt mit ${k} – angelegt in ${m.name || "drüben"}.`); this.u.springen(m.x, m.y); } }
  /** Liegt an diesem Bodenpunkt ein Kapitän? */
  stelle(x: number, y: number): { x: number; y: number; text: string; tat: () => void; da: () => boolean; mehr: { text: string; sym: string; tat: () => void }[] } | null {
    let best: Figur | null = null, bd = 1.3; for (const f of this.alle) { const d = Math.hypot(f.h.kapitaen.x - x, f.h.kapitaen.y - y); if (d < bd) { bd = d; best = f; } } if (!best) return null; const f = best, K = f.h.kapitaen;
    return { x: K.x + K.blick[0] * 1.2, y: K.y + K.blick[1] * 1.2, text: `Mit ${vorname(f.h)} sprechen`, tat: () => this.reden(f), da: () => Math.hypot(K.x - this.u.ort.x, K.y - this.u.ort.y) <= 2.6,
      mehr: [{ text: "Überfahrt", sym: "⛵", tat: () => this.reden(f) }] }; }
  schritt(dt: number): void { const d = this.u.d, o = this.u.ort;
    for (const f of this.alle) { const K = f.h.kapitaen, sichtbar = Math.hypot(K.x - o.x, K.y - o.y) < figurWeit(); f.npc.sichtbar(sichtbar);
      if (sichtbar) { f.npc.stelle(K.x, 0, K.y); f.npc.schritt(dt * 1000, 0); }
      f.nm.hidden = !sichtbar || !schildAn(f.nm, d, K.x, d.hoehe(K.x, K.y) + 2.35, K.y); } }
  /** Kapitäne auf der Karte antippen (die ganze Figur zählt) */
  punkte(): { x: number; y: number; id: string }[] { return this.alle.map((f) => ({ x: f.h.kapitaen.x, y: f.h.kapitaen.y, id: "npc:kapitaen:" + f.h.id })); }
  ortVon(name: string): { x: number; y: number } | null { const f = this.alle.find((x) => x.h.kapitaen.name === name); return f ? { x: f.h.kapitaen.x, y: f.h.kapitaen.y } : null; }
  get liste(): { id: string; name: string; x: number; y: number }[] { return this.alle.map((f) => ({ id: f.h.id, name: f.h.kapitaen.name, x: f.h.kapitaen.x, y: f.h.kapitaen.y })); }
}
