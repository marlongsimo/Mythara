/*
 * Riftmere – Lagerscheine (Etappe 1, ENTWURF – abgeschaltet; Konzept doku/konzepte/lagerscheine.md, Regeln vom Nutzer 30.11.).
 * Ein Lagerschein ist ein normales Rucksackfach mit dem Merker d.schein: { g: "erz_eisen", n: 40, d: { schein: true } }.
 *  – stapelt in EINEM Fach (auch Dinge, die sonst nicht stapeln), höchstens SCHEIN_MAX
 *  – ist nicht benutzbar: nicht anlegen, nicht essen/trinken, nicht verarbeiten, keine Questabgabe, kein Werkzeug, kein Zahlungsmittel
 *    (server/src/inventar.ts zählt Scheine bei anzahlVon/hat/besitzt/abgeben nicht mit)
 *  – tragen, handeln, verkaufen, auf den Boden legen, in die Bank geben (die Bank löst ihn dabei auf)
 *  – entsteht nur an der Bank („als Lagerschein abheben“), solange LAGERSCHEIN_AN aus ist, gar nicht
 * Offen beim Nutzer (Leitstelle, 01.12.): was Schein werden darf, Regel beim Tod, Obergrenze.
 */
import { teilAn } from "./etappen";
import { GEGENSTAENDE, type Daten, handelbar } from "./gegenstaende";
import { BANK_MAX } from "./bank";
import { ETAPPE1_AN } from "./etappe1";
/** Schalter: Lagerscheine an (erst mit Etappe 1 auf das Wort des Nutzers) */
export const LAGERSCHEIN_AN = ETAPPE1_AN;
/** An? env: Server-Umgebung LAGERSCHEIN ("an"/"aus" schlägt ETAPPE1_AN) */
export const lagerscheinAn = (env?: string, welt?: string): boolean => teilAn(1, env, welt); /* Etappen je Welt (etappen.ts) */
/** Höchstzahl in einem Schein (Vorschlag: wie ein Bankfach) */
export const SCHEIN_MAX = BANK_MAX;
/** Ist dieses Fach ein Lagerschein? */
export const istSchein = (d?: Daten): boolean => Boolean(d && d.schein);
/** Darf g (mit diesen Daten) zum Lagerschein werden? Vorschlag: alles Handelbare ohne eigene Daten, das nicht ohnehin stapelt */
export function scheinMoeglich(g: string, d?: Daten): boolean { const G = GEGENSTAENDE[g]; if (!G || G.stapel || !handelbar(g, d)) return false;
  return !d || Object.keys(d).every((k) => k === "schein"); }
