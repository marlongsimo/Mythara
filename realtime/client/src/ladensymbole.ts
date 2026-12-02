/*
 * Riftmere – Läden auf Welt- und Minikarte (Frage des Nutzers 02.12.: „Auf der Weltkarte sieht man aber keine Läden?“).
 * Bisher standen nur die von Hand gesetzten Symbole der Welt (welt/bibliothek/kartensymbole.json) auf der Karte – die meisten Läden fehlten.
 * Hier: je Laden aus shared/laeden.ts ein Symbol nach seiner Ware (Waffen, Rüstung, Tränke, Essen, Taverne, Trödler, sonst Händler),
 * dazu die Banken (bank.ts), Name beim Antippen (Weltkarte) – nur Läden, die für den Spieler offen sind (ladenOffen: Quest/Stadtstufe), ohne reine Gesprächsfiguren.
 * Steht schon ein gleiches Symbol der Welt in der Nähe, kommt kein zweites dazu.
 */
import { LADEN_LISTE, ladenOffen, type Laden } from "../../shared/laeden";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { schalterAn } from "../../shared/quests";
import { weltRegionBei } from "../../shared/karten";
import { questStandB } from "./welt";
import { BANKGEBAEUDE, BANKSCHALTER } from "../../shared/bank";

export interface LadenSymbol { s: string; x: number; y: number; region: string; n: string }
export const LADEN_SYMBOL_NAMEN: Record<string, string> = { essenhaendler: "Essen und Vorräte", troedler: "Trödler" };
const RUESTUNG = new Set(["kopf", "brust", "beine", "nebenhand", "haende", "fuesse", "umhang"]);
/** Art eines Ladens nach der Mehrzahl seiner Waren */
export function ladenArt(L: Laden): string {
  if (L.troedler) return "troedler";
  if (/taverne|herberge|wirtshaus|schenke/.test(L.id)) return "taverne";
  const z: Record<string, number> = {};
  for (const w of L.waren || []) { const G = GEGENSTAENDE[w.g]; if (!G) continue; const k = G.platz === "waffe" ? "waffenhaendler" : G.platz && RUESTUNG.has(G.platz) ? "ausruestungshaendler" : G.art === "Trank" ? "traenkehaendler" : G.art === "Essen" ? "essenhaendler" : "handwerkshaendler"; z[k] = (z[k] || 0) + 1; }
  return Object.entries(z).sort((a, b) => b[1] - a[1])[0]?.[0] || "handwerkshaendler"; }
const ARTEN = LADEN_LISTE.filter((L) => !L.nurReden && Number.isFinite(L.x) && Number.isFinite(L.y)).map((L) => ({ L, s: ladenArt(L), region: weltRegionBei(L.x, L.y) }));
/** Ist der Laden für diesen Spieler offen (Quest, Stadtstufe)? */
export function ladenIstOffen(L: Laden): boolean { const st = (id: string) => questStandB(id); try { return ladenOffen(L, st, (x) => schalterAn(st, x)); } catch { return true; } }
/** Banken (Leitstelle 02.12.): die Bankgebäude der Städte und die Schalter (shared/bank.ts) */
const BANKEN = [...BANKGEBAEUDE.map((b) => ({ s: "bank", x: b.x, y: b.y, n: `Bank ${b.stadt}` })), ...BANKSCHALTER.map((b) => ({ s: "bank", x: b.x, y: b.y, n: b.bank || (b.ort === "weidenhain" ? "Bankschalter Weidenhain" : "Bank der Waldmark") }))];
/** Die Ladensymbole, die dieser Spieler gerade sehen soll; vorhandene: Symbole der Welt (keine Doppelten im Umkreis von 4 Feldern) */
export function ladenSymbole(vorhanden: { s: string; x: number; y: number }[] = []): LadenSymbol[] {
  const laeden = ARTEN.filter(({ L }) => ladenIstOffen(L)).map(({ L, s, region }) => ({ s, x: L.x, y: L.y, region, n: L.name }));
  const banken = BANKEN.map((b) => ({ ...b, region: weltRegionBei(b.x, b.y) })).filter((b, i, a) => !a.slice(0, i).some((c) => Math.hypot(c.x - b.x, c.y - b.y) < 8)); /* zwei Schalter einer Bank: ein Symbol */
  return [...laeden, ...banken].filter((q) => !vorhanden.some((v) => v.s === q.s && Math.hypot(v.x - q.x, v.y - q.y) < (q.s === "bank" ? 10 : 4))); }
