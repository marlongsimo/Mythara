/*
 * Riftmere – das Splitternetz (Etappe 1, ENTWURF – abgeschaltet; Konzept doku/konzepte/splittersteine.md, Regeln vom Nutzer 30.11.).
 * 13 Splittersteine statt der 5 Wegstein-Ziele, ein bis zwei je Region, keiner in der Waldmark (dafür gibt es den Heimteleport).
 *  – Quest-Steine (Weidenhain B1, Kielmund G1, Steinhag H1) bleiben an ihrer Quest wie heute.
 *  – Alle anderen: einmal hingehen und dort 250 Splitter binden (Merker im Inventar), danach dauerhaft.
 *  – Übergang (Vorschlag): wer Osthof hatte, hat Nordsaum; wer den Ostufer-Turm hatte, hat Graufurt.
 * Sprung: kostet nur eine Ladung des Wegsteins, nie Splitter (Regel des Nutzers 02.12.: Splitter nur beim Aufladen am Bindestein, 2 je Ladung). Abklingzeit und Reisekarte wie beim Wegstein (server/src/welt.ts).
 * Stellen: Ankunft zwei Felder südlich des Steins (Welt 02.12.: die Steine stehen etwas außerhalb der Orte an der Hauptstraße, Vorgabe des Nutzers; die Steine setzt Welt ab Fr 4.12. als Weltobjekte). Ohne Stelle und „später“ (Sandwaage) gesperrt.
 * Schalter: SPLITTERNETZ_AN (Ausgabe) bzw. Server-Umgebung SPLITTERNETZ=an/aus – solange aus, gelten die alten Wegstein-Ziele.
 */
import { weitereZiele } from "./welt_zusatz";
import { teilAn } from "./etappen";
import type { Bed } from "./questbau";
import { B1_ID, STEINHAG_QUEST } from "./wegstein";
import { ETAPPE1_AN } from "./etappe1";
import { stadtDazu } from "./stadtstufen";

export const SPLITTERNETZ_AN = ETAPPE1_AN;
export const splitternetzAn = (env?: string, welt?: string): boolean => teilAn(1, env, welt); /* Etappen je Welt (etappen.ts); SPLITTERNETZ_AN bleibt der Standard der Ausgabe */
/** Preis fürs Binden am Stein (Splitter) */
export const STEIN_PREIS = 250;
/** So nah muss man am Stein stehen, um ihn zu binden (Felder) */
export const STEIN_WEIT = 3;
/** Merker im Inventar, wenn der Stein gebunden ist */
export const steinMerker = (id: string): string => "splitterstein_" + id;
export interface Splitterstein { id: string; name: string; region: string;
  /** Ankunft (Weltfelder); fehlt: Stelle noch nicht gesetzt (Platzhalter) – gesperrt */ x?: number; y?: number;
  /** freigeschaltet über diese Quest statt übers Binden */ quest?: { id: string; wenn: Bed };
  /** auch frei, wer dieses alte Wegstein-Ziel schon hatte (Übergang) */ ersetzt?: string;
  /** kommt später (Gebäude fehlt noch) */ spaeter?: string;
  /** Hinweis, solange gesperrt */ sperre: string }
const FERTIG: Bed = { phase: ["fertig"] };
export const SPLITTERSTEINE: Splitterstein[] = [
  /* Grenzland */
  { id: "weidenhain_linde", name: "Weidenhain – die Linde", region: "weidenhain", x: 6452.5, y: 6684.5, quest: { id: B1_ID, wenn: FERTIG }, sperre: "Agnes an der Linde in Weidenhain weiß, wie man einen Wegstein macht." },
  { id: "graufurt", name: "Graufurt", region: "osthang", x: 6613.5, y: 6509.5, ersetzt: "ostufer_turm", sperre: "Geh nach Graufurt und binde dort den Splitterstein." },
  { id: "nordsaum", name: "Nordsaum", region: "nordsaum", x: 6699.5, y: 6383.5, ersetzt: "osthof_muehle", sperre: "Geh nach Nordsaum und binde dort den Splitterstein." },
  /* Smaragdküste */
  { id: "kielmund", name: "Kielmund – der Wegstein", region: "fl_186_225", x: 6353.3, y: 7337.3 /* Mole (Nutzer 16.12.) */, quest: { id: "kueste_die_suedstrasse", wenn: FERTIG }, sperre: "Kielmund liegt am Ende der Südstraße. Wer den Frachtbrief dorthin bringt, findet den Weg zurück." },
  { id: "erlengrund", name: "Erlengrund", region: "fl_201_211", x: 6446.5, y: 7006.5, sperre: "Geh zum Holzfällerhof Erlengrund und binde dort den Splitterstein." },
  /* Fahle Weiten */
  { id: "grauwacht", name: "Grauwacht", region: "fl_201_169", x: 6740.5, y: 5806.5, sperre: "Geh nach Grauwacht und binde dort den Splitterstein." },
  { id: "huegelgrund", name: "Hügelgrund", region: "fl_186_169", x: 6208.5, y: 5841.5, sperre: "Geh nach Hügelgrund und binde dort den Splitterstein." },
  /* Hochlande */
  { id: "steinhag", name: "Steinhag – der Markt", region: "fl_216_183", x: 6984.5, y: 5891.5, quest: { id: STEINHAG_QUEST, wenn: FERTIG }, sperre: "Steinhag liegt hinter der Brücke zur Furt, hoch in den Bergen. Wer einmal dort war, findet den Weg zurück." },
  { id: "hochpass", name: "Hochpass", region: "fl_216_169", x: 6958.5, y: 5643.5, sperre: "Geh zum Hochpass und binde dort den Splitterstein." },
  /* Glutsande */
  { id: "glutbrunn", name: "Glutbrunn", region: "fl_216_211", x: 7093.5, y: 6933.5, sperre: "Geh nach Glutbrunn und binde dort den Splitterstein." },
  { id: "sandwaage", name: "Sandwaage", region: "sandwaage", spaeter: "Das Handelskontor Sandwaage ist noch im Bau.", sperre: "Das Handelskontor Sandwaage ist noch im Bau." },
  /* Ockerlande */
  { id: "rotlehm", name: "Rotlehm", region: "fl_201_225", x: 6825.5, y: 7270.5, sperre: "Geh nach Rotlehm und binde dort den Splitterstein." },
  { id: "tafelrast", name: "Tafelrast", region: "fl_231_225", x: 7442.5, y: 7492.5, sperre: "Geh nach Tafelrast und binde dort den Splitterstein." },
];
for (const z of weitereZiele(SPLITTERSTEINE)) SPLITTERSTEINE.push({ ...z, quest: { id: z.quest, wenn: FERTIG } });
export const splitterstein = (id: string): Splitterstein | undefined => SPLITTERSTEINE.find((z) => z.id === id);
/** Hat der Stein eine Stelle und ist er nicht „später“? */
export const steinGesetzt = (z: Splitterstein): boolean => z.x !== undefined && z.y !== undefined && !z.spaeter;
/** Ist der Stein für den Spieler frei? questFrei: gilt die Bedingung der Quest; merker: Merker im Inventar; altFrei: war das alte Wegstein-Ziel frei (Übergang) */
export function steinFrei(z: Splitterstein, questFrei: (id: string, wenn: Bed) => boolean, merker: (m: string) => boolean, altFrei: (altId: string) => boolean): boolean {
  if (!steinGesetzt(z)) return false;
  if (z.quest) return questFrei(z.quest.id, z.quest.wenn);
  return merker(steinMerker(z.id)) || Boolean(z.ersetzt && altFrei(z.ersetzt)); }
/** Binden am Stein: Fehlertext oder null (kann binden). wo: Stelle des Spielers; frei: schon frei; splitter: wie viele er hat */
export function bindenPruefen(z: Splitterstein | undefined, wo: { x?: number; y?: number }, frei: boolean, splitter: number): string | null {
  if (!z) return "Diesen Stein gibt es nicht.";
  if (z.spaeter) return z.spaeter;
  if (!steinGesetzt(z)) return "Dieser Stein steht noch nicht.";
  if (z.quest) return "Diesen Stein bindet man nicht – er öffnet sich mit einer Aufgabe.";
  if (frei) return `${z.name} ist schon gebunden.`;
  if (wo.x === undefined || wo.y === undefined || Math.hypot(wo.x - z.x!, wo.y - z.y!) > STEIN_WEIT) return "Geh näher an den Splitterstein.";
  if (splitter < STEIN_PREIS) return `Zum Binden brauchst du ${STEIN_PREIS} Splitter.`;
  return null; }
/* Stadtstufen je Stein (Welt 07.12., claude/etappe1-welt): ausbau „splitterstein_<id>“ zeigt sich, sobald der Stein für den Spieler frei ist (gebunden, Quest oder Übergang),
   ausbau_bis „splitterstein_<id>“ verschwindet dann. Den Schalter „splitterstein_<id>“ beantwortet der Browser mit steinFreiStand (splitternetzfrei.ts) */
for (const z of SPLITTERSTEINE) stadtDazu({ id: "stein_" + z.id, name: z.name, stufen: [{ id: z.id + "_offen" }, { id: steinMerker(z.id), schalter: steinMerker(z.id) }] });
