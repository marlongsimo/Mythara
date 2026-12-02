/*
 * Riftmere – Jagdaufträge (Etappe 1, Vorgabe des Nutzers 02.12.; hinter ETAPPE1_AN, Server-Umgebung JAGD=an/aus).
 *  – An einer Jagdtafel (daneben die Jagdmeisterin) würfelt der Server 3 Aufträge passend zum Heldenlevel: Gegner aus den Lagern der Welt,
 *    in Regionen, die der Spieler betreten darf, keine Bosse. Man wählt einen; immer nur ein Auftrag zugleich.
 *  – Menge je Gegner: MonsterDef.jagd {min, max} (Integration), sonst aus der Stufe. Jeder Held mit Schaden am Gegner zählt (auch in der Gruppe).
 *  – Abschluss beim letzten Abschuss: Splitter, Jagdmarken (Konto-Zähler im Inventar, kein Rucksackplatz) und Bonus-Kampf-XP (15 % der Kampf-XP des Auftrags).
 *  – Abbruch kostet ABBRUCH_MARKEN; wer weniger hat, bricht nach ABBRUCH_FREI_MS kostenlos ab.
 * Der Stand liegt im Inventar (inv.jagd, inv.jagdmarken) und wird mit ihm gespeichert.
 */
import { MONSTER, type MonsterDef } from "./config";
import { BOSSE } from "./bosse";
import { WELTKAMPF } from "./weltzonen";
import { ETAPPE1_AN } from "./etappe1";

export const JAGD_AN = ETAPPE1_AN;
export const jagdAn = (env?: string): boolean => (env === "an" ? true : env === "aus" ? false : JAGD_AN);
/** So nah muss man an der Tafel stehen (Felder) */
export const TAFEL_WEIT = 3;
/** Angebote je Besuch an der Tafel */
export const ANGEBOTE = 3;
/** Passend zum Heldenlevel: Stufe des Gegners zwischen Level − UNTER und Level + UEBER */
export const UNTER = 15, UEBER = 5;
/** Bonus-Kampf-XP beim Abschluss: Anteil an der Kampf-XP des Auftrags */
export const BONUS_XP = 0.15;
/** Abbruch: kostet so viele Marken; ohne genug Marken kostenlos nach dieser Zeit */
export const ABBRUCH_MARKEN = 5, ABBRUCH_FREI_MS = 60 * 60 * 1000;
/** Die Jagdtafeln (Integration trägt die Stellen ein: zuerst Waldmark, dazu Graufurt und Grauwacht) */
export interface Jagdtafel { id: string; name: string; region: string; x: number; y: number }
export const JAGD_TAFELN: Jagdtafel[] = [];
export const jagdtafel = (id: string): Jagdtafel | undefined => JAGD_TAFELN.find((t) => t.id === id);
/** Der laufende Auftrag (im Inventar) */
export interface JagdStand { typ: string; soll: number; ist: number; /** angenommen (ms) */ seit: number }
export interface JagdLohn { splitter: number; marken: number; xp: number }
export interface JagdAngebot { nr: number; typ: string; name: string; stufe: number; n: number; lohn: JagdLohn }

const stufeVon = (D: MonsterDef): number => Math.max(1, Math.round(D.stufe ?? D.planStufe ?? 1));
/** Kommt diese Gegnerart als Auftrag in Frage? (kein Boss, keine Zielscheibe, nicht fest, nicht ausgeschlossen) */
export function jagdbar(typ: string): boolean { const D = MONSTER[typ]; return Boolean(D && !D.boss && !BOSSE[typ] && !D.zielscheibe && !D.fest && !D.unsichtbar && !(D.jagd && D.jagd.aus) && D.lp > 0); }
/** Wo die Art in der Welt lebt (Regionen mit einem Lager dieser Art) */
export const JAGD_REGIONEN: Map<string, string[]> = (() => { const m = new Map<string, string[]>();
  for (const z of WELTKAMPF) for (const l of z.lager) { const r = m.get(l.art) || []; if (!r.includes(z.region)) r.push(z.region); m.set(l.art, r); } return m; })();
/** Menge je Auftrag: aus dem Gegner-Eintrag, sonst aus der Stufe (niedrig 10–20, mittel 15–30, hoch 20–40) */
export function jagdSpanne(typ: string): [number, number] { const D = MONSTER[typ], J = D && D.jagd; if (J && J.min >= 1 && J.max >= J.min) return [Math.floor(J.min), Math.floor(J.max)];
  const s = D ? stufeVon(D) : 1; return s < 20 ? [10, 20] : s < 50 ? [15, 30] : [20, 40]; }
/** Kampf-XP für einen Abschuss (Leben × XP je Schaden: 4 auf den Kampf-Skill + 4/3 auf LP, wie im Kampf) */
export const XP_JE_LEBEN = 4 + 4 / 3;
/** Lohn für einen Auftrag über n Abschüsse */
export function jagdLohn(typ: string, n: number): JagdLohn { const D = MONSTER[typ], s = D ? stufeVon(D) : 1, J = D && D.jagd;
  const je = J && J.splitter !== undefined ? J.splitter : 1 + Math.floor(s / 5);
  const marken = J && J.marken !== undefined ? J.marken : Math.min(5, 1 + Math.floor(s / 20));
  return { splitter: Math.max(0, Math.round(je * n)), marken: Math.max(0, Math.round(marken)), xp: Math.round(BONUS_XP * n * (D ? D.lp : 0) * XP_JE_LEBEN) }; }
/** Die passenden Arten für einen Helden: level = Heldenlevel, frei(region) = darf er dorthin */
export function jagdKandidaten(level: number, frei: (region: string) => boolean): string[] {
  return [...JAGD_REGIONEN.entries()].filter(([typ, reg]) => jagdbar(typ) && reg.some(frei) && (() => { const s = stufeVon(MONSTER[typ]); return s >= level - UNTER && s <= level + UEBER; })()).map(([typ]) => typ).sort(); }
/** 3 Angebote würfeln (verschiedene Arten). zufall: [0, 1) */
export function jagdAngebote(level: number, frei: (region: string) => boolean, zufall: () => number = Math.random): JagdAngebot[] {
  const k = jagdKandidaten(level, frei), aus: JagdAngebot[] = [];
  while (k.length && aus.length < ANGEBOTE) { const typ = k.splice(Math.floor(zufall() * k.length), 1)[0], [a, b] = jagdSpanne(typ), n = a + Math.floor(zufall() * (b - a + 1));
    aus.push({ nr: aus.length + 1, typ, name: MONSTER[typ].name, stufe: stufeVon(MONSTER[typ]), n, lohn: jagdLohn(typ, n) }); }
  return aus; }
/** Abbruch: Fehlertext oder null; kosten = wie viele Marken er kostet */
export function abbruchPruefen(stand: JagdStand | undefined, marken: number, jetzt = Date.now()): { fehler: string | null; kosten: number } {
  if (!stand) return { fehler: "Du hast gerade keinen Jagdauftrag.", kosten: 0 };
  if (marken >= ABBRUCH_MARKEN) return { fehler: null, kosten: ABBRUCH_MARKEN };
  if (jetzt - stand.seit >= ABBRUCH_FREI_MS) return { fehler: null, kosten: 0 };
  const min = Math.ceil((stand.seit + ABBRUCH_FREI_MS - jetzt) / 60000); return { fehler: `Abbrechen kostet ${ABBRUCH_MARKEN} Jagdmarken – oder warte noch ${min} Minute${min === 1 ? "" : "n"}, dann geht es kostenlos.`, kosten: 0 }; }
/** Gespeicherten Stand prüfen (aus dem Inventar) */
export function jagdStandPruefen(v: unknown): JagdStand | undefined { const o = v as Partial<JagdStand> | null; if (!o || typeof o !== "object" || typeof o.typ !== "string" || !MONSTER[o.typ]) return undefined;
  const soll = Math.floor(Number(o.soll)), ist = Math.floor(Number(o.ist)), seit = Number(o.seit); if (!(soll >= 1 && soll <= 1000) || !(ist >= 0) || !Number.isFinite(seit)) return undefined;
  return { typ: o.typ, soll, ist: Math.min(ist, soll), seit }; }
