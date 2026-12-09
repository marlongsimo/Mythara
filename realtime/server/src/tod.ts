/*
 * Riftmere – Tod auf dem Server (A3; Regeln: shared/tod.ts, doku/konzepte/tod.md). index.ts ruft todBuchen, sobald ein Held fällt (einmal je Tod):
 * Art bestimmen (Quest-Fassung und sichere Bosse/Instanzen: nichts verloren; gefährliche: alles außer dem Nicht-Handelbaren; sonst normal),
 * Inventar aufteilen (inventar.todAnwenden), den Rest als Todeshaufen auf den Boden legen (30 min privat, 30 min für alle), merken für die Karte.
 * Ohne Schalter (TOD.an, zum Testen TOD=1): nichts – wie bisher.
 */
import { weltVonNutzer } from "./weltzuordnung";
import { TOD, type TodArt } from "../../shared/tod";
import { BOSSE } from "../../shared/bosse";
import { WELTKAMPF } from "../../shared/weltzonen";
import { weltRegionBei } from "../../shared/karten";
import { bodenDazu, todAnwenden } from "./inventar";
type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
import { instanzAus } from "./bosse";
import { aufAnkerholm } from "../../shared/ankerholm";

/** Schalter (shared/tod.ts); TOD=1 schaltet ihn zum Testen ein, TOD=0 aus */
export const todAn = (): boolean => process.env.TOD === "0" ? false : TOD.an || process.env.TOD === "1";
/** Ein Todeshaufen (für die Karte des Besitzers): Stelle, Region, ab wann ihn alle sehen, bis wann er liegt, wie viele Stücke */
export interface Todeshaufen { id: number; x: number; y: number; region: string; offenAb: number; bis: number; n: number; /** Tod je Welt (07.12.): nur in dieser Welt zu sehen und zu holen */ welt: string }
const haufen = new Map<string, Todeshaufen[]>(); let nr = 1;
/** Die Todeshaufen eines Spielers, die noch liegen – nur die aus der Welt, in der er gerade ist (Tod je Welt, 07.12.) */
export function haufenVon(nutzer: string, jetzt = Date.now()): Todeshaufen[] { const l = (haufen.get(nutzer) || []).filter((h) => h.bis > jetzt); if (l.length) haufen.set(nutzer, l); else haufen.delete(nutzer); const w = weltVonNutzer(nutzer); return l.filter((h) => h.welt === w).map((h) => ({ ...h })); }
const regionName = (r: string): string => { const z = (WELTKAMPF as { region: string; name?: string }[]).find((x) => x.region === r); return (z && z.name) || r; };

/** Wesen, wie die Kampfwelt sie kennt (nur was der Tod braucht) */
export interface TodWesen { id: number; typ: string; x: number; y: number; tot?: boolean; held?: boolean; zielId?: number; instanz?: string }
/** Welche Regel gilt für diesen Tod, und wo liegt der Haufen (Weltfelder)? wesen: alle Wesen der Kampfwelt; u: Ursprung der Karte */
export function todArtBei(h: TodWesen, wesen: TodWesen[], u: [number, number]): { art: TodArt; x: number; y: number; grund: string } {
  const x = u[0] + h.x, y = u[1] + h.y;
  if (h.instanz) { const I = instanzAus(h.instanz); if (I) { const vor = I.def.vor || [x, y];
      if (I.fassung === "quest") return { art: "sicher", x: vor[0], y: vor[1], grund: "quest" }; /* Quest-Fassung: immer sicher */
      const B = (I.def.gegner || []).map((g) => BOSSE[g.art]).find((b) => b && b.tod);
      return { art: I.def.tod || (B && B.tod) || "normal", x: vor[0], y: vor[1], grund: "instanz" }; } }
  if (aufAnkerholm(x, y)) return { art: "sicher", x, y, grund: "ankerholm" }; /* Einsteiger-Insel: am Feuer erwachen, ohne Verlust (doku/konzepte/einsteiger-insel.md) */
  /* offene Welt: ein Boss, der ihn angreift (oder ganz nah ist) */
  const boss = wesen.filter((w) => !w.held && !w.tot && BOSSE[w.typ] && (w.zielId === h.id || Math.hypot(w.x - h.x, w.y - h.y) < 20)).sort((a, b) => Number(b.zielId === h.id) - Number(a.zielId === h.id))[0];
  const t = boss && BOSSE[boss.typ].tod; return { art: t || "normal", x, y, grund: t ? "boss" : "normal" }; }

/** Den Tod buchen: Inventar aufteilen, Haufen legen. Zurück: der neue Haufen (oder null) und der Satz für den Chat */
export function todBuchen(sb: Sb, nutzer: string, art: TodArt, x: number, y: number, jetzt = Date.now()): { haufen: Todeshaufen | null; text: string } {
  const region = weltRegionBei(x, y), ort = regionName(region);
  if (art === "sicher") return { haufen: null, text: aufAnkerholm(x, y) ? "Du bist gefallen – hier verliert niemand etwas. Telses Leute tragen dich zurück ans Feuer." : "Du bist gefallen – hier verliert niemand etwas. Du wachst in der Waldmark auf." };
  const faellt = todAnwenden(sb, nutzer, art), id = nr++; let n = 0;
  for (const s of faellt) { const b = bodenDazu(region, x, y, s.g, s.n, nutzer, TOD.zeiten, jetzt, s.d, id); if (b) n++; }
  if (!n) return { haufen: null, text: "Du bist gefallen. Du hattest nichts dabei, was liegen bleibt – du wachst in der Waldmark auf." };
  const H: Todeshaufen = { id, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, region, offenAb: jetzt + TOD.zeiten.privat, bis: jetzt + TOD.zeiten.privat + TOD.zeiten.offen, n, welt: weltVonNutzer(nutzer) };
  haufen.set(nutzer, [...(haufen.get(nutzer) || []).filter((h) => h.bis > jetzt), H]);
  const minuten = Math.round(TOD.zeiten.privat / 60_000);
  return { haufen: H, text: `Du bist gefallen. Deine Sachen liegen bei ${ort}. Du hast ${minuten} Minuten, bevor andere sie sehen.${art === "gefaehrlich" ? " (Gefährlicher Boss: du hast alles verloren, was handelbar ist.)" : ""}` }; }
/** Die Todesmeldung, falls gerade keine Welt-Verbindung offen war (der Browser lädt nach dem Tod neu): beim nächsten Anmelden (höchstens 5 min alt) */
const meldungen = new Map<string, { text: string; zeit: number }>();
export function meldungMerken(nutzer: string, text: string, jetzt = Date.now()): void { meldungen.set(nutzer, { text, zeit: jetzt }); }
export function meldungNehmen(nutzer: string, jetzt = Date.now()): string | null { const m = meldungen.get(nutzer); meldungen.delete(nutzer); return m && jetzt - m.zeit < 5 * 60_000 ? m.text : null; }
/** Ein Todeshaufen ist ganz aufgehoben: aus der Liste nehmen. Zurück: der Besitzer (für eine neue Liste an seine Karte) oder null */
export function haufenLeer(id: number): string | null { for (const [nutzer, l] of haufen) { const r = l.filter((h) => h.id !== id); if (r.length !== l.length) { if (r.length) haufen.set(nutzer, r); else haufen.delete(nutzer); return nutzer; } } return null; }
