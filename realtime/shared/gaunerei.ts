/*
 * Riftmere – Gaunerei (Beruf nach dem Konzept doku/konzepte/big-update/trickserei.md, freigegeben als Name „Gaunerei“, 09.12.2026).
 * Drei Säulen: Beklauen (Gegner und Figuren), Truhen knacken (Dietrich), Abkürzungen (shared/abkuerzungen.ts). KOMPLETT HINTER EINEM SCHALTER:
 *   Server-Umgebung GAUNEREI_AN = an | aus (übersteuert) und ETAPPE4_WELTEN = alle | admin | aus (wie die Etappen, shared/etappen.ts; Standard aus).
 * Dieses Modul enthält nur Daten und Regeln (rein, ohne Server und Browser): Zielklassen, Chancen, Folgen, Beute, XP, Truhenarten, Dietrich.
 */
import { teilAn } from "./etappen";
import { xpFuer } from "./kampfwerte";

export const BERUF_GAUNEREI = "gaunerei";
/** Die Etappe, in der die Gaunerei kommt (Vorschlag der Leitstelle: Etappe 4, 4a am 08.02.) */
export const GAUNEREI_ETAPPE = 4;
/** Ist die Gaunerei in dieser Welt an? Server: Umgebung GAUNEREI_AN (an/aus) übersteuert, sonst Etappe 4 für die Welt; Browser (welt leer): was der Server gemeldet hat */
export const gaunereiAn = (welt?: string): boolean => teilAn(GAUNEREI_ETAPPE, typeof process !== "undefined" && process.env ? process.env.GAUNEREI_AN : undefined, welt);

/* ---------- Dietrich (Werkzeug wie Beil und Spitzhacke) ---------- */
/** Dietrich: Stufe 0 (Training) bis 5 (Mythisch), benutzbar ab diesem Level der Gaunerei */
export interface Dietrich { g: string; stufe: number; level: number }
export const DIETRICHE: Dietrich[] = [
  { g: "dietrich_training", stufe: 0, level: 1 }, { g: "dietrich_einfach", stufe: 1, level: 10 }, { g: "dietrich_selten", stufe: 2, level: 20 },
  { g: "dietrich_episch", stufe: 3, level: 35 }, { g: "dietrich_legendaer", stufe: 4, level: 45 }, { g: "dietrich_mythisch", stufe: 5, level: 65 }];
export const dietrichVon = (g: string | undefined): Dietrich | undefined => DIETRICHE.find((d) => d.g === g);

/* ---------- Beklauen ---------- */
export type ZielArt = "gegner" | "passant" | "haendler" | "wache" | "adliger" | "gnom";
/** Klassen friedlicher Figuren (Weißliste: nur Figuren mit ausdrücklicher Klasse sind Ziele) mit der Zielstufe, Konzept Abschnitt 6 */
export const KLASSEN: Record<string, { name: string; art: ZielArt; stufe: number }> = {
  bauer: { name: "Bauer", art: "passant", stufe: 1 }, knecht: { name: "Knecht", art: "passant", stufe: 3 }, fuhrmann: { name: "Fuhrmann", art: "passant", stufe: 5 },
  hirte: { name: "Hirte", art: "passant", stufe: 8 }, marktkunde: { name: "Marktkundschaft", art: "passant", stufe: 10 }, angler: { name: "Angler", art: "passant", stufe: 12 },
  handwerker: { name: "Handwerker", art: "passant", stufe: 15 }, haendler_1: { name: "Händler", art: "haendler", stufe: 15 }, haendler_2: { name: "Händler", art: "haendler", stufe: 30 },
  haendler_3: { name: "Händler", art: "haendler", stufe: 40 }, wache_1: { name: "Wache", art: "wache", stufe: 22 }, wache_2: { name: "Torwache", art: "wache", stufe: 35 },
  karawane: { name: "Karawanenmann", art: "passant", stufe: 45 }, adliger_1: { name: "Ratsherr", art: "adliger", stufe: 55 }, hauptmann: { name: "Hauptmann", art: "wache", stufe: 65 },
  adliger_2: { name: "Hoher Adliger", art: "adliger", stufe: 72 } };
/** Chance eines Beklauens: 45 % bei gleicher Stufe, +2 % je Stufe Vorsprung, +10 % beim Schleichen, zwischen 10 und 95 % */
export const beklauenChance = (stufe: number, zielStufe: number, schleichen: boolean): number => Math.max(0.1, Math.min(0.95, (45 + 2 * (stufe - zielStufe) + (schleichen ? 10 : 0)) / 100));
/** Ab welcher Stufe darf man es versuchen (Konzept: Zielstufe − 10); darunter geht es nicht */
export const beklauenAb = (zielStufe: number): number => Math.max(1, zielStufe - 10);
/** Takte eines Griffs (1,5 s) und Glücksgriff (Tasche glimmt, 12 %, doppelte Beute, 50 % mehr XP – wie der Kernschlag) */
export const GRIFF_TAKTE = 3, GLUECKSGRIFF_CHANCE = 0.12, GLUECKSGRIFF_MS = 1500, GLUECKSGRIFF_XP = 1.5;
/** Folgen eines Fehlschlags (Konzept 3.2) – alle enden von selbst und werden nicht gespeichert */
export const FOLGEN = {
  alarmRadius: 8, /* Felder: Gegner im Lager greifen mit an */ schleichenSperreSek: 10, passantLaeuftSek: 10, cooldownMin: 20, /* je Figur und Held */
  ladenZuSek: 60, /* Händler: nur für diesen Helden */ festSek: 3, gesuchtSek: 60, bussMal: 2, bussMin: 5, bussMax: 100, gnomenAlarmSek: 30 } as const;
/** Buße bei Wache und Adligen: doppelter Beutewert, mindestens 5, höchstens 100 Splitter (nie Gegenstände) */
export const buesse = (beuteWert: number): number => Math.max(FOLGEN.bussMin, Math.min(FOLGEN.bussMax, Math.round(beuteWert * FOLGEN.bussMal)));
/** Splitter je Erfolg: Faktor × Zielstufe (Streuung über zufall 0…1) – Gegner 0,5–1,0, Passant 0,6–1,4, Händler/Wache/Adliger/Gnom 1,0–2,0; mindestens 1 */
const FAKTOR: Record<ZielArt, [number, number]> = { gegner: [0.5, 1.0], passant: [0.6, 1.4], haendler: [1, 2], wache: [1, 2], adliger: [1, 2], gnom: [1, 2] };
export const beuteSplitter = (art: ZielArt, zielStufe: number, zufall: number): number => { const [a, b] = FAKTOR[art]; return Math.max(1, Math.round(zielStufe * (a + (b - a) * zufall))); };
/** Tagesdeckel: ab so vielen Splittern am Tag aus Beklauen und Truhen zählt der Ertrag nur noch halb (Gegenstände nicht) */
export const TAGESDECKEL = 2000;
export const splitterMitDeckel = (heute: number, neu: number): number => { const frei = Math.max(0, Math.min(neu, TAGESDECKEL - heute)); return frei + Math.floor((neu - frei) / 2); };

/* ---------- XP ---------- */
/** Ziel der Kurve (Konzept Abschnitt 7): 12 Erfolge je Stufe bei Stufe 1, 42 bei Stufe 99 → XP je Erfolg = XP bis zur nächsten Stufe / Erfolge je Stufe */
export const erfolgeJeStufe = (stufe: number): number => 12 + 0.3 * stufe;
export const xpJeErfolg = (stufe: number): number => Math.max(1, Math.round((xpFuer(stufe + 1) - xpFuer(stufe)) / erfolgeJeStufe(stufe)));
export type XpArt = "beklauen" | "truhe" | "abkuerzung";
const XP_MAL: Record<XpArt, number> = { beklauen: 1, truhe: 1.5, abkuerzung: 0.8 };
/** XP eines Erfolgs: Wert der Zielstufe × Art; ein Ziel unter der eigenen Stufe zählt weniger (1 + (Ziel − Stufe)/20, 0,1 bis 1,5) */
export function erfolgXp(art: XpArt, zielStufe: number, eigeneStufe: number, glueck = false): number {
  const f = Math.max(0.1, Math.min(1.5, 1 + (zielStufe - eigeneStufe) / 20));
  return Math.max(1, Math.round(xpJeErfolg(zielStufe) * XP_MAL[art] * f * (glueck ? GLUECKSGRIFF_XP : 1))); }

/* ---------- Truhen ---------- */
export interface TruhenArt { id: string; name: string; level: number; /** Griffe (je 3 Takte) bis das Schloss offen ist */ griffe: number; /** Chance je Griff (lo bei Level 1 … hi bei 99, je /256, +8 je Dietrichstufe, wie shared/sammeln.ts) */ lo: number; hi: number;
  /** Falle: Alarm der Banditen bzw. Gnomenglocke (nie Schaden) */ falle?: "banditen" | "gnomen"; /** Sekunden bis wieder zu */ nachwachsen: number; /** Splitter: Faktor × Stufe (von, bis) */ splitter: [number, number]; /** Wurf aus der Beutetabelle: gewöhnlich 1, seltener je Chance */ selten: number; episch: number; legendaer: number }
const T = (id: string, name: string, level: number, griffe: number, lo: number, hi: number, nachwachsen: number, splitter: [number, number], selten: number, extra: Partial<TruhenArt> = {}): TruhenArt =>
  ({ id, name, level, griffe, lo, hi, nachwachsen, splitter, selten, episch: 0, legendaer: 0, ...extra });
/** Die Truhenarten bis Stufe 40 gebaut (Etappe 4a); die höheren stehen im Konzept und kommen mit 4b */
export const TRUHEN: Record<string, TruhenArt> = {
  holzkiste: T("holzkiste", "Holzkiste", 1, 3, 70, 230, 1800, [1, 2], 0),
  beschlagen: T("beschlagen", "Beschlagene Truhe", 10, 3, 60, 220, 2400, [2, 3], 0, { falle: "banditen" }),
  fischerkiste: T("fischerkiste", "Fischerkiste", 15, 4, 56, 215, 2400, [2, 3], 0),
  eisentruhe: T("eisentruhe", "Eisentruhe", 20, 4, 50, 210, 3000, [2, 3], 0.3, { falle: "banditen" }),
  kassette: T("kassette", "Verschlossene Kassette", 30, 5, 44, 205, 3600, [2, 3], 1),
  gnomenkiste: T("gnomenkiste", "Gnomenkiste", 40, 5, 40, 200, 3600, [2.5, 6], 1, { falle: "gnomen", episch: 0.05 }),
};
export const truhenArt = (id: string): TruhenArt | undefined => TRUHEN[id];
/** Splitter aus einer Truhe (Faktor × Stufe der Truhe, zufall 0…1) */
export const truhenSplitter = (a: TruhenArt, zufall: number): number => Math.max(1, Math.round(a.level * (a.splitter[0] + (a.splitter[1] - a.splitter[0]) * zufall)));
/** Fehlgriff (Schloss klemmt): Chance je Griff, danach 3 Takte Pause, sonst nichts */
export const KLEMMER_CHANCE = 0.1, KLEMMER_TAKTE = 3;

/* ---------- Stufentabelle (Konzept Abschnitt 6): was ab welcher Stufe neu ist ---------- */
export const STUFENBAENDER: { von: number; bis: number; neu: string }[] = [
  { von: 1, bis: 9, neu: "Schleichen, Beklauen (Bauern, Mooshocker, Banditen), Holzkiste, Dietrich Training, Abkürzung Moorsteg" },
  { von: 10, bis: 19, neu: "Dietrich Einfach (10), Beschlagene Truhe, Fischerkiste, Händler und Handwerker, Wölfe, Füchse, Wildschweine" },
  { von: 20, bis: 29, neu: "Dietrich Selten (20), Eisentruhe, Wachen, Wegelagerer, Wurfseil" },
  { von: 30, bis: 39, neu: "Verschlossene Kassette, Strandräuber, Heidewölfe, Kielmunder Händler, Torwachen, Dietrich Episch (35)" },
  { von: 40, bis: 49, neu: "Gnomenkiste, Donnereber, Deserteure, Karawanenleute, Dietrich Legendär (45)" },
];
/** Die Stufe, ab der Etappe 4a gilt: bis hierhin ist der Kern gebaut */
export const KERN_BIS_STUFE = 40;
