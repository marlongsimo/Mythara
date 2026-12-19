import { trefferwirkung, type Trefferwirkung } from "./kampfeffekte";
/*
 * Riftmere – Spezialangriff (Etappe 1, KANON „Skilling-Bosse – Beute im Detail“).
 * Energie 0–100 %, +10 % alle 30 s (50 Ticks à 0,6 s). Der Knopf markiert den nächsten regulären Angriff der Waffe;
 * der kostet dann 50 % Energie (und wie jeder Angriff mit geladener Waffe eine Ladung, auch bei Fehlschlag) und zählt mit Trefferwert × 1,15.
 * Nur Waffen mit `spezial` (gegenstaende.ts) und nur geladen (Aufladen am Bindestein ab Splitterbinden SPEZ_LADEN_AB).
 * Schalter: Etappe 1 je Welt (shared/etappen.ts); der Server setzt Sim.spezialAn je Zone.
 */
import daten from "./spezialangriffe.json";
import { bool, felder, id, objekt, pruefe, text, zahl } from "./kampfschema";
export type SpezialId = keyof typeof daten.rezepte;
export interface SpezialDef { effekte?: Trefferwirkung; name: string; /** Animation am Helden (held4mann/held4frau, #236) */ anim: string; /** Effekt-Rezept der App (netz/effekte.json, 17.12.) – fehlt es, gilt die Spezial-Id */ fx?: string;
  /** Schaden × (Waldgottstab: 0,75) */ schadenMal?: number; /** festhalten (s): kann nicht laufen, greift weiter an – auch Bosse */ fest?: number;
  /** alle Verteidigungen × (1 − senkung) für dauer s, ohne Stapeln (ein neuer Treffer frischt nur auf) */ senkung?: number; dauer?: number;
  /** Wirbelwind: ein zweiter Stoß gleich danach (selber Schaden, trifft mit dem ersten; nur Optik von Kreuzen, getroffen wird ein Ziel) */ zweiter?: boolean;
  /** Arkan-Siegel: Magie-Abwehr des Ziels × (1 − magieSenkung) für magieDauer s */ magieSenkung?: number; magieDauer?: number;
  /** Eisenschuss: trifft er, steigt die eigene Abwehr (alle drei Arten) für abwehrDauer s um den verursachten Schaden */ abwehrDauer?: number }

const zeit = zahl(0.1, 600), anteil = zahl(0.001, 1);
const energie = felder({ kosten: zahl(1, 100, true), plus: zahl(1, 100, true), alleSekunden: zeit,
  genauigkeit: zahl(0.01, 10), ladenAb: zahl(1, 100, true) });
const rezept = felder({ name: text, anim: id }, { effekte: trefferwirkung, fx: id, schadenMal: zahl(0.01, 10), fest: zeit, senkung: anteil,
  dauer: zeit, zweiter: bool, magieSenkung: anteil, magieDauer: zeit, abwehrDauer: zeit });
export function pruefeSpezialangriffe(v: unknown) {
  felder({ energie, rezepte: objekt })(v, "spezialangriffe.json");
  const paket = v as typeof daten;
  for (const k of ["ranken", "bruch", "wirbelwind", "arkansiegel", "eisenschuss"])
    pruefe(Object.prototype.hasOwnProperty.call(paket.rezepte, k), "spezialangriffe.json.rezepte." + k);
  for (const [k, r] of Object.entries(paket.rezepte)) {
    const p = "spezialangriffe.json.rezepte." + k;
    id(k, p);
    rezept(r, p);
    pruefe(("senkung" in r) === ("dauer" in r), p + ".dauer");
    pruefe(("magieSenkung" in r) === ("magieDauer" in r), p + ".magieDauer");
  }
  return paket;
}
const paket = pruefeSpezialangriffe(daten);
export const SPEZIAL: Record<SpezialId, SpezialDef> = paket.rezepte;
export const { kosten: SPEZ_KOSTEN, plus: SPEZ_PLUS, alleSekunden: SPEZ_ALLE_S,
  genauigkeit: SPEZ_GENAU, ladenAb: SPEZ_LADEN_AB } = paket.energie;
export const istSpezial = (v: unknown): v is SpezialId => typeof v === "string" && Object.prototype.hasOwnProperty.call(SPEZIAL, v);
