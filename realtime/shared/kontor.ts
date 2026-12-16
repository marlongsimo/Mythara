/*
 * Riftmere – Handelskontore (Großmarkt; Konzept doku/konzepte/handelskontor.md, Entscheidungen des Nutzers 30.11. und 16.12.2026).
 * Mehrere Kontore, EIN Markt: Sandwaage (Glutsande), südlich von Steinhag (Hochlande) … Einstellen, Ansehen und Abholen gehen an jedem.
 * Die Orte kommen aus welt/stationen_orte.json (Gruppe „kontore“, setzt die Werkstatt: { x, y, name? }) – nichts ist hier fest verdrahtet.
 * Nähe wie an der Bank: Abstand KONTOR_WEIT, Weg über freie Felder und freie Sicht (keine Mauer dazwischen).
 */
import { STATIONEN_ORTE, stelleGueltig } from "./stationen_orte";
import { werkstattErreichbar } from "./handwerk";
import { schalterSicht } from "./bank";
import { teilAn, type EtappenWelt } from "./etappen";

export interface Kontor { id: string; name: string; x: number; y: number }
/** So nah muss man am Kontor (Stehplatz am Tresen) stehen (Felder) */
export const KONTOR_WEIT = 3.5;
/** Offene Aufträge je Spieler (Nutzer 30.11.; dieselbe Zahl steht in Migration 067 rpg_markt_plaetze) */
export const MARKT_PLAETZE = 6;
/** Höchstpreis je Stück und Höchstmenge je Auftrag (Schutz vor Überläufen) */
export const MARKT_PREIS_MAX = 1_000_000, MARKT_MENGE_MAX = 100_000;
/** Was nie auf den Markt darf, auch wenn es sonst handelbar ist (Konzept: Lichtmarken, Pets; Splitter sind das Zahlungsmittel) */
export const MARKT_NIE = new Set(["splitter", "lichtmarke"]);

export const KONTORE: Kontor[] = Object.entries(STATIONEN_ORTE.kontore || {}).filter(([, o]) => stelleGueltig(o))
  .map(([id, o]) => ({ id, name: (o && typeof o.name === "string" && o.name) || "Handelskontor", x: o!.x, y: o!.y }));

/** Steht man an einem Kontor? Zurück: das Kontor oder null */
export function kontorBei(x: number, y: number): Kontor | null {
  return KONTORE.find((k) => Math.hypot(k.x - x, k.y - y) <= KONTOR_WEIT && werkstattErreichbar(x, y, k) && schalterSicht(x, y, k)) || null; }
/** Großmarkt an? Teil des großen Updates (Etappe 1 je Welt); Server-Umgebung HANDELSKONTOR=an/aus übersteuert */
export const marktAn = (env?: string, welt?: EtappenWelt | string): boolean => teilAn(1, env, welt);
