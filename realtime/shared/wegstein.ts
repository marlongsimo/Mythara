/*
 * Riftmere – Ziele des Wegsteins (Phase 3a, 26.11.2026). Server und Browser lesen dieselbe Liste:
 * der Browser zeigt beim „Reiben“ die freigeschalteten Ziele, der Server prüft das Ziel, zieht eine Ladung ab und setzt die Position.
 * Neue Ziele kommen nur als Eintrag dazu (Rabenmoor nach C1, Graufurt …).
 */
import { weitereZiele } from "./welt_zusatz";
import { teilAn } from "./etappen";
import type { Bed } from "./questbau";
import { H_QUESTS } from "./hochlande";
import { ETAPPE1_AN } from "./etappe1";

export interface WegZiel { id: string; name: string; /** Ankunft (Weltfelder) */ x: number; y: number; region: string; /** freigeschaltet, wenn diese Bedingung für die Quest gilt */ quest: string; wenn: Bed; /** Hinweis, solange gesperrt */ sperre: string }
export const B1_ID = "weidenhain_der_wegstein";
/** Phase 11: das Wegstein-Ziel Steinhag hängt an H1 „Über den Pass“ (Block H, noch nicht freigegeben) – Quest-Id vorläufig */
export const STEINHAG_QUEST = H_QUESTS.h1;
export const WEGSTEIN_ZIELE: WegZiel[] = [
  { id: "weidenhain_linde", name: "Weidenhain – die Linde", x: 6452.5, y: 6684.5, region: "weidenhain", quest: B1_ID, wenn: { phase: ["fertig"] }, sperre: "Agnes an der Linde in Weidenhain weiß, wie man einen Wegstein macht." },
  { id: "osthof_muehle", name: "Osthof – die Windmühle", x: 6562.5, y: 6429.5, region: "osthof", quest: "osthof_die_muehle_steht_still", wenn: { phase: ["fertig"] }, sperre: "Die Mühle im Osthof steht still – Till Mahler braucht Hilfe." },
  /* Phase 7 (#40): D2-Lohn – vor dem Turm am Ostufer */
  /* Phase 10 (#118): G1-Lohn – am Wegstein von Kielmund. Nutzer 16.12. (Welt #609): der Stein steht auf dem Molenkopf (6353,3|7338,3), Ankunft = Stehplatz „binden“
     1 Feld nördlich (Hafenseite; südlich liegt die Brüstung). Freischaltungen hängen an der Kennung „kielmund“, nicht an der Stelle – nichts geht verloren */
  { id: "kielmund", name: "Kielmund – der Wegstein", x: 6353.3, y: 7337.3, region: "fl_186_225", quest: "kueste_die_suedstrasse", wenn: { phase: ["fertig"] }, sperre: "Kielmund liegt am Ende der Südstraße. Wer den Frachtbrief dorthin bringt, findet den Weg zurück." },
  /* Phase 11, vorbereitet: Steinhag am Wegstein des Markts (Welt: steinhag_wegstein, 6984,5 | 5889,5), Ankunft zwei Felder südlich. Gesperrt, bis H1 „Über den Pass“
     im Spiel ist (Quest-Id vorläufig, Block H wartet auf die Freigabe des Nutzers) – soll es vorher frei sein, genügt quest/wenn auf eine abgeschlossene Quest zu setzen */
  { id: "steinhag", name: "Steinhag – der Markt", x: 6984.5, y: 5891.5, region: "fl_216_183", quest: STEINHAG_QUEST, wenn: { phase: ["fertig"] }, sperre: "Steinhag liegt hinter der Brücke zur Furt, hoch in den Bergen. Wer einmal dort war, findet den Weg zurück." },
  { id: "ostufer_turm", name: "Ostufer – der Turm", x: 6834.5, y: 6524.5, region: "ostufer", quest: "ostufer_das_gruene_licht", wenn: { phase: ["fertig"] }, sperre: "Drüben am Ostufer steht ein Turm mit grünem Licht. Wer dort war, findet den Weg zurück." },
];
for (const z of weitereZiele(WEGSTEIN_ZIELE)) WEGSTEIN_ZIELE.push({ ...z, wenn: { phase: ["fertig"] } });
export const wegZiel = (id: string): WegZiel | undefined => WEGSTEIN_ZIELE.find((z) => z.id === id);
/** Reisekarte (Phase 9, #102): gebundener Gegenstand – einmal am Tag ein Wegstein-Sprung ohne Ladung (auch ohne Wegstein). Der Tag zählt nach deutscher Zeit. */
export const REISEKARTE = "reisekarte";
/** Der Tag (JJJJMMTT, Europe/Berlin) – an ihm hängt der freie Sprung der Reisekarte */
export function reiseTag(ms = Date.now()): string { try { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date(ms)).replace(/-/g, ""); } catch { return new Date(ms).toISOString().slice(0, 10).replace(/-/g, ""); } }
/** Merker im Inventar: an diesem Tag ist der freie Sprung verbraucht */
export const reiseMerker = (tag: string): string => "reisekarte_" + tag;
/** eigene Abklingzeit des Wegsteins (unabhängig vom Heim-Teleport) */
export const WEGSTEIN_PAUSE_MS = 2 * 60 * 1000;
/** Entscheidung des Nutzers 02.12.: Wegstein, Splitternetz und Reise-Schmuck ohne Abklingzeit – nur eine kurze Sperre gegen doppelte Sprünge beim Zonenwechsel.
 *  Schalter: geht mit ETAPPE1_AN an (Nutzer 03.12.: am 14.12. zusammen mit Etappe 1); bis dahin wie heute (2 min). Der Server schaltet ihn einzeln über REISE_OHNE_PAUSE = an/aus.
 *  Mit dem Schalter an fällt auch die Kampfsperre weg (Flucht immer möglich). Der Heim-Teleport behält seine 5 min (Nutzer 02.12.). */
export const REISE_OHNE_PAUSE = ETAPPE1_AN, REISE_SPERRE_MS = 3000;
/** Abklingzeit von Wegstein, Splitternetz und Reise-Schmuck (ms). env: REISE_OHNE_PAUSE ("an"/"aus"/leer); pauseEnv: WEGSTEIN_PAUSE_MS (nur Tests, gewinnt immer) */
/** Schalter an? (env: REISE_OHNE_PAUSE "an"/"aus"/leer) */
export const reiseOhnePauseAn = (env?: string, welt?: string): boolean => teilAn(1, env, welt); /* Etappen je Welt (etappen.ts): welt fehlt = diese Seite (Browser) */
export function reisePauseMs(env?: string, pauseEnv?: string, welt?: string): number {
  if (pauseEnv) return Number(pauseEnv); return reiseOhnePauseAn(env, welt) ? REISE_SPERRE_MS : WEGSTEIN_PAUSE_MS; }
/** Entscheidung des Nutzers 02.12. („Eine Flucht sollte immer möglich sein.“): mit dem Schalter an springen Wegstein, Splitternetz und Schmuck auch mitten im Kampf */
export const reiseKampfGesperrt = (env?: string, welt?: string): boolean => !reiseOhnePauseAn(env, welt);
/** Heim-Teleport (Taste T): Startpunkt der Waldmark (wie welt.json regionen.waldmark.start[0], test/wegstein-ui prüft das) */
export const HEIM = { x: 6448, y: 6437.5, region: "waldmark" };
