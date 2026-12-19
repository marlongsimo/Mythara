/*
 * Mythara – Holzfällerei (seit 24.11.2026, Konzept doku/berufe/Mythara-Holzfaellerei.pdf).
 * Nur die eigenen Holzfäller-Bäume (leuchtende Adern, Figuren-Fabrik: img/objekte3d/skilling/holzfaellerei/) sind fällbar; die Landschaftsbäume bleiben Schmuck.
 * Ablauf: Baum antippen → alle 3 Ticks (1,5 s) ein Hieb. Erfolg → ein Stamm (stapelt nicht) und XP; mit 25 % dazu 5–15 Splitter.
 * Nach jedem Stamm fällt der Baum mit seiner Fällchance (sinkt mit dem Baumlevel); dann steht für alle der Stumpf, bis er nachwächst.
 * Kernschlag: nach einem Hieb manchmal (12 %) glühen die Adern auf; wer binnen 1,5 s antippt, bekommt zwei Stämme und 50 % mehr XP.
 * Der Server rechnet alles (server/src/holz.ts). Die XP stehen im Inventar des Helden (Feld „berufe“), wie die Bank – keine neue Tabelle.
 */
import { SAMMEL_BALANCE } from "./sammel_balance";
import STANDORTE_JSON from "./holz_standorte.json";
import { SammelArt, SammelWerkzeug } from "./sammeln";
export { hiebChance, SPLITTER_CHANCE, SPLITTER_MIN, SPLITTER_MAX } from "./sammeln";

export type BaumArt = "eiche" | "tanne" | "eibe" | "moorweide" | "kernbaum" | "weltenbaum" | "waldgott" | "linde_totholz" | "kiefer";
export interface BaumDef extends SammelArt { art: BaumArt; /** = ertrag */ stamm: string; modell: string; stumpf: string; /** Höhe im Spiel (Felder) */ hoehe: number }
const M = "img/objekte3d/skilling/holzfaellerei/";
const B = (d: Omit<BaumDef, "ertrag">): BaumDef => ({ ...d, ertrag: d.stamm });
export const BAEUME: Record<BaumArt, BaumDef> = {
  eiche: B({ art: "eiche", name: "Eiche", ...SAMMEL_BALANCE.eiche, stamm: "stamm_eiche", modell: M + "eiche.glb", stumpf: M + "eiche-stumpf.glb", hoehe: 5.5 }),
  tanne: B({ art: "tanne", name: "Tanne", ...SAMMEL_BALANCE.tanne, stamm: "stamm_tanne", modell: M + "tanne.glb", stumpf: M + "tanne-stumpf.glb", hoehe: 5.75 }),
  eibe: B({ art: "eibe", name: "Eibe", ...SAMMEL_BALANCE.eibe, stamm: "stamm_eibe", modell: M + "eibe.glb", stumpf: M + "eibe-stumpf.glb", hoehe: 5.5 }),
  moorweide: B({ art: "moorweide", name: "Moorweide", ...SAMMEL_BALANCE.moorweide, stamm: "stamm_moorweide", modell: M + "moorweide.glb", stumpf: M + "moorweide-stumpf.glb", hoehe: 5.25 }),
  kernbaum: B({ art: "kernbaum", name: "Kernbaum", ...SAMMEL_BALANCE.kernbaum, stamm: "stamm_kernbaum", modell: M + "kernbaum.glb", stumpf: M + "kernbaum-stumpf.glb", hoehe: 5.75 }),
  weltenbaum: B({ art: "weltenbaum", name: "Weltenbaum-Setzling", ...SAMMEL_BALANCE.weltenbaum, stamm: "stamm_weltenbaum", modell: M + "weltenbaum_setzling.glb", stumpf: M + "weltenbaum_setzling-stumpf.glb", hoehe: 5.25 }),
  /* Quest 03 (shared/quest03.ts): der Baum des Waldgottes im Nordwald – ein Stamm je Held, nur mit dem Auftrag des Försters; er fällt nie */
  waldgott: B({ art: "waldgott", name: "Baum des Waldgottes", ...SAMMEL_BALANCE.waldgott, stamm: "holz_waldgott", modell: M + "weltenbaum_setzling.glb", stumpf: M + "weltenbaum_setzling-stumpf.glb", hoehe: 8.5, quest: "nordwald_waldsaebel" }),
  /* B1 „Der Wegstein“ (shared/quest_b1.ts): Totholz der alten Linde in Weidenhain – ein Span je Held, Holzfällerei 15, nur mit dem Auftrag von Agnes; fällt nie */
  linde_totholz: B({ art: "linde_totholz", name: "Totholz der Linde", ...SAMMEL_BALANCE.linde_totholz, stamm: "lindenspan", modell: "img/objekte3d/baum-tot.glb", stumpf: "img/objekte3d/baum-tot.glb", hoehe: 4.5, quest: "weidenhain_der_wegstein" }),
  /* #190 Ankerholm (Einsteiger-Insel): Kiefern für den neuen Mast der Seeschwalbe – Holzfällerei 1, nur mit der Quest „Gestrandet auf Ankerholm“; fällt nie
     (jeder Neue braucht drei Stämme). Modell vorerst die Tanne. */
  kiefer: B({ art: "kiefer", name: "Kiefer", ...SAMMEL_BALANCE.kiefer, stamm: "stamm_kiefer", modell: M + "tanne.glb", stumpf: M + "tanne-stumpf.glb", hoehe: 6, quest: "ankerholm_gestrandet" }),
};
/** Ein Holzfäller-Baum in der Welt (Weltfelder; die Lichtungen und Feldwege trägt werkzeug/welt/lichtungen.mjs in die Gebiete ein) */
export interface Holzbaum { id: string; art: BaumArt; x: number; y: number; region: string }
export interface Lichtung { name: string; baeume: Holzbaum[] }
export const LICHTUNGEN: Lichtung[] = (STANDORTE_JSON as { lichtungen: Lichtung[] }).lichtungen;
export const HOLZBAEUME: Holzbaum[] = LICHTUNGEN.flatMap((l) => l.baeume);
export const holzbaum = (id: string): Holzbaum | undefined => HOLZBAEUME.find((b) => b.id === id);

/** Holzbeile: Stufe 0 (Training) bis 5 (Mythisch); fällen ab Holzfällerei-Level, anlegen als Waffe wie andere Waffen (Geschick) */
export type Beil = SammelWerkzeug;
export const BEILE: Beil[] = [
  { g: "holzbeil_training", stufe: 0, level: 1 }, { g: "holzbeil_einfach", stufe: 1, level: 10 }, { g: "holzbeil_selten", stufe: 2, level: 20 },
  { g: "holzbeil_episch", stufe: 3, level: 35 }, { g: "holzbeil_legendaer", stufe: 4, level: 45 }, { g: "holzbeil_mythisch", stufe: 5, level: 65 }];
export const beilVon = (g: string | undefined): Beil | undefined => BEILE.find((b) => b.g === g);

export const HOLZ_TAKT_MS = 1500;           // 3 Ticks
export const HOLZ_WEIT = 2.2;               // so nah muss man am Stamm stehen (Felder)
export const KERN_CHANCE = 0.12, KERN_FENSTER_MS = 1500;
export const BERUF = "holzfaellerei";
