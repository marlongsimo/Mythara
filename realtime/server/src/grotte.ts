/*
 * Riftmere – Lichtergrotte auf dem Server (Konzept doku/konzepte/lichtergrotte.md). Der Server ist die einzige Wahrheit:
 *   · „grotte“/„start“: Etappe 2 in dieser Welt, Eintritt (erster Durchgang frei, sonst 15 Splitter), eigene Kopie je Spieler.
 *   · „gehe“ (Ziel), „tippe“ (Irrwisch), „ende“ (aufgeben). Alle 0,5 s ein Schritt (shared/lichtergrotte.ts), danach der Stand an den Browser.
 *   · XP je Aktion sofort (Beruf Splitterbinden); nach Erfolg Bonus-XP, Lichtmarken und ein Lichtfunke (Lootchance, höchstens 10 auf Vorrat).
 *   · „kiste“: ein Lichtfunke → 1–3 Würfe (50/35/15 %) aus der Tabelle des Konzepts. „kaufen“: Liams Laden, die 3 Schuhe je 200 Lichtmarken (die Handschuhe gibt es seit 16.12. bei den Jagdmeisterinnen, shared/jagd.ts JAGD_LADEN).
 * Raum in der Welt (Plan doku/konzepte/lichtergrotte-raum.md): die Grotte ist die Region „lichtergrotte“ (Weltfelder 12320|9600…); der Held läuft mit der normalen Steuerung, der Server rechnet
 * Weltstelle minus Ursprung. „start“ mit welt:true gilt am Grottenmund (Rabenmoor) und setzt den Helden in den Raum; verlässt er ihn, endet der Durchgang.
 * Ohne welt:true läuft die Grotte im eigenen Fenster (Rückfall, Spielerstelle = Fensterfeld).
 */
import { eventErtrag, spielschalter } from "./spielschalter";
import { etappeFuer } from "../../shared/etappen";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { levelAus } from "../../shared/kampfwerte";
import { GROTTE, grotteStart, grotteSchritt, grotteLohn, kistenWuerfe, GROTTE_LICHTER, type GrotteZustand } from "../../shared/lichtergrotte";
import { GROTTE_KARTE, GROTTE_QUELLEN, GROTTE_B, GROTTE_H, GROTTE_WASSER, GROTTE_URSPRUNG, GROTTE_ANKUNFT, GROTTE_MUND, grotteAusWelt, imGrottenFeld, grotteSchrittZu } from "../../shared/lichtergrotte_karte";
import { motorEreignis, qStand } from "./questmotor";
import { lage } from "../../shared/questbau";
import { LICHTER_WISSEN, QUEST_LICHTER_WISSEN } from "../../shared/quest_lichtergrotte";
import { beuteLegen, besitztIrgendwo, aufnehmen, anzahlVon, abgeben, bezahlen, berufXp, berufXpDazu, platzFuer, merkerHat, merkerDazu } from "./inventar";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
/** wx/wy: Weltstelle des Spielers (seit #553 die Server-Position; die Welt-Spieler-Objekte tragen sie) */
export interface GrotteSpieler { nutzer: string; gast: boolean; wx?: number; wy?: number }
export const BERUF_GROTTE = "splitterbinden", ERSTER_FREI = "grotte_erster_durchgang";
export const TICK_MS = process.env.GROTTE_TICK_MS !== undefined ? Number(process.env.GROTTE_TICK_MS) : 500;
export const LADEN: { id: string; preis: number }[] = ["fuesse_staerke", "fuesse_fernkampf", "fuesse_magie"].map((id) => ({ id, preis: 200 }));
/* welt: der Held ist der eigene Held in der Spielwelt (Raum in der Welt); sonst Fenster mit eigener Steuerung (Rückfall). draussen: Takte, seit denen der Held nicht im Raum war */
interface Sitz { welt: boolean; draussen: number; s: GrotteSpieler; z: GrotteZustand; ziel: [number, number] | null; antippen?: number; gutgeschrieben: number; erhalten: number; r: () => number }
const sitze = new Map<GrotteSpieler, Sitz>();
let sb: Sb = async () => null, senden: (s: GrotteSpieler, m: object) => void = () => {};
export let zufall: () => number = Math.random;
/** versetzen: den Helden in der Welt an eine Stelle setzen (Server-Position seit #553: welt.ts teleportZiel + „zurueck“) */
let versetzen: (s: GrotteSpieler, x: number, y: number) => void = (s, x, y) => { s.wx = x; s.wy = y; senden(s, { t: "zurueck", x, y }); };
export function grotteEinrichten(o: { sb: Sb; senden: (s: GrotteSpieler, m: object) => void; zufall?: () => number; versetzen?: (s: GrotteSpieler, x: number, y: number) => void }): void { sb = o.sb; senden = o.senden; if (o.zufall) zufall = o.zufall; if (o.versetzen) versetzen = o.versetzen; }
const text = (s: GrotteSpieler, t: string) => senden(s, { t: "grotte", tat: "text", text: t });
const nein = (s: GrotteSpieler, t: string) => senden(s, { t: "grotte", tat: "nein", text: t });
export const grotteLevel = (nutzer: string): number => levelAus(berufXp(nutzer, BERUF_GROTTE));
export const grotteAktiv = (s: GrotteSpieler): boolean => sitze.has(s);

/** Karte und Regeln für den Browser */
const karteNachricht = (welt: boolean) => ({ welt, ox: GROTTE_URSPRUNG[0] + 0.5, oy: GROTTE_URSPRUNG[1] + 0.5, b: GROTTE_B, h: GROTTE_H, wasser: GROTTE_WASSER, laternen: GROTTE_KARTE.laternen, steine: GROTTE_KARTE.steine, dauer: GROTTE.dauer, tragen: GROTTE.tragen, lichter: GROTTE_LICHTER.map((l) => ({ id: l.id, name: l.name, level: l.level })) });
const funken = (nutzer: string) => anzahlVon(nutzer, "lichtfunke"), marken = (nutzer: string) => anzahlVon(nutzer, "lichtmarke");
/** Stand für den Laden und die Kiste */
export function grotteInfo(s: GrotteSpieler): void { senden(s, { t: "grotte", tat: "info", marken: marken(s.nutzer), funken: funken(s.nutzer), level: grotteLevel(s.nutzer), eintritt: GROTTE.eintritt, frei: !merkerHat(s.nutzer, ERSTER_FREI), laden: LADEN.map((l) => ({ ...l, name: GEGENSTAENDE[l.id] ? GEGENSTAENDE[l.id].name : l.id })) }); }

/** Dem Questmotor melden (Quest „Was die Lichter wissen“) */
function melden(nutzer: string, art: "grotte_betreten" | "grotte_erfolg"): void { try { motorEreignis(sb, nutzer, { art }); } catch { /* ohne Questmotor (Tests) */ } }
export function grotteStartBefehl(s: GrotteSpieler, welt = false): string | null {
  if (!etappeFuer(2, s.nutzer)) return "Die Lichtergrotte ist hier noch verschlossen.";
  if (s.gast) return "Die Lichtergrotte ist nur für angemeldete Helden.";
  if (sitze.has(s)) return "Du bist schon in der Grotte.";
  if (process.env.GROTTE_QUEST !== "aus" && lage(QUEST_LICHTER_WISSEN, qStand(s.nutzer, LICHTER_WISSEN)).phase === "neu") return "Liam lässt dich noch nicht hinein. Sprich zuerst mit Agnes an der Linde in Weidenhain (Quest „Was die Lichter wissen“).";
  if (welt && (s.wx === undefined || s.wy === undefined || Math.hypot(s.wx - GROTTE_MUND[0], s.wy - GROTTE_MUND[1]) > 8)) return "Du bist zu weit vom Eingang der Lichtergrotte entfernt.";
  const frei = !merkerHat(s.nutzer, ERSTER_FREI);
  if (!frei) { const f = bezahlen(sb, s.nutzer, "splitter", GROTTE.eintritt); if (f) return `Der Eintritt kostet ${GROTTE.eintritt} Splitter. ${f}`; }
  else merkerDazu(sb, s.nutzer, ERSTER_FREI);
  const level = grotteLevel(s.nutzer), z = grotteStart(level, GROTTE_KARTE, zufall);
  if (!welt) { z.held.x = Math.round(z.held.x - 0.5); z.held.y = Math.round(z.held.y - 0.5); } /* Fenster: ganze Felder */
  sitze.set(s, { welt, draussen: 0, s, z, ziel: null, gutgeschrieben: 0, erhalten: 0, r: zufall });
  melden(s.nutzer, "grotte_betreten");
  if (welt) versetzen(s, GROTTE_ANKUNFT[0], GROTTE_ANKUNFT[1]); /* der Server setzt den Helden in den Raum (Position nur vom Server, #553) */
  senden(s, { t: "grotte", tat: "start", karte: karteNachricht(welt), erster: frei, level });
  text(s, frei ? "Der erste Durchgang ist frei. Sammle Lichter, binde sie am leuchtenden Stein und bring die Kristalle zu den Laternen." : `${GROTTE.eintritt} Splitter für das Öl der Laternen. Viel Glück.`);
  return null; }

export function grotteGehe(s: GrotteSpieler, x: unknown, y: unknown): void { const a = sitze.get(s); if (!a || a.welt || !Number.isFinite(x) || !Number.isFinite(y)) return; a.ziel = [Math.max(0, Math.min(GROTTE_B - 1, Math.round(Number(x)))), Math.max(0, Math.min(GROTTE_H - 1, Math.round(Number(y))))]; }
export function grotteTippe(s: GrotteSpieler, i: unknown): void { const a = sitze.get(s); if (a && Number.isInteger(i)) a.antippen = Number(i); }
export function grotteEnde(s: GrotteSpieler, grund: "aufgegeben" | "weg" = "aufgegeben"): void { const a = sitze.get(s); if (!a) return; if (!a.z.ende) a.z.ende = "abgebrochen"; fertigMachen(a, grund); }

function xpBuchen(a: Sitz): void { const d = a.z.aktionsXp - a.gutgeschrieben; if (d > 0) { const xp = eventErtrag(d, spielschalter().xpMal); berufXpDazu(sb, a.s.nutzer, BERUF_GROTTE, xp); a.erhalten += xp; a.gutgeschrieben = a.z.aktionsXp; } }
function fertigMachen(a: Sitz, grund: string): void {
  xpBuchen(a); sitze.delete(a.s); const lohn = grotteLohn(a.z), n = a.s.nutzer; let marken = 0, funke = false, vorher = grotteLevel(n);
  const bonus = spielschalter();
  lohn.bonusXp = eventErtrag(lohn.bonusXp, bonus.xpMal);
  lohn.marken = eventErtrag(lohn.marken, bonus.lohnMal);
  if (lohn.bonusXp) berufXpDazu(sb, n, BERUF_GROTTE, lohn.bonusXp);
  if (lohn.marken && platzFuer(n, "lichtmarke")) marken = aufnehmen(sb, n, "lichtmarke", lohn.marken) ? lohn.marken : 0;
  if (lohn.lootchance && funken(n) < GROTTE.lootchanceMax && platzFuer(n, "lichtfunke")) funke = Boolean(aufnehmen(sb, n, "lichtfunke", 1));
  if (a.z.ende === "erfolg") melden(n, "grotte_erfolg");
  const nachher = grotteLevel(n);
  senden(a.s, { t: "grotte", tat: "ende", ende: a.z.ende, grund, punkte: a.z.punkte, aktionsXp: a.erhalten, bonusXp: lohn.bonusXp, marken, funke, laternen: a.z.laternen.filter((l) => !l.aus).length, aufstieg: nachher > vorher ? nachher : 0 });
  grotteInfo(a.s); }

/** Ein Takt (alle 0,5 s): jede laufende Grotte einen Schritt weiter */
export function grotteTakt(): void {
  for (const a of [...sitze.values()]) {
    const h = a.z.held, ein: { x?: number; y?: number; antippen?: number } = {};
    if (a.welt) { /* der eigene Held: Stelle aus der Welt; im Raum gehalten, außerhalb (mehr als 6 s) endet der Durchgang */
      const w = a.s; if (w.wx !== undefined && w.wy !== undefined && imGrottenFeld(w.wx, w.wy)) { a.draussen = 0; const [px, py] = grotteAusWelt(w.wx, w.wy); ein.x = px; ein.y = py; }
      else if (++a.draussen > 12 && !a.z.ende) a.z.ende = "abgebrochen"; }
    else if (a.ziel) { const [nx, ny] = grotteSchrittZu(h.x, h.y, a.ziel[0], a.ziel[1]); if (nx === a.ziel[0] && ny === a.ziel[1]) a.ziel = null; if (nx !== h.x || ny !== h.y) { ein.x = nx; ein.y = ny; } else a.ziel = null; }
    if (a.antippen !== undefined) { ein.antippen = a.antippen; a.antippen = undefined; }
    const ev = grotteSchritt(a.z, ein, GROTTE_QUELLEN, a.r); xpBuchen(a);
    if (a.z.ende) { fertigMachen(a, "ende"); continue; }
    senden(a.s, { t: "grotte", tat: "stand", welt: a.welt, s: a.z.schritt, held: { x: h.x, y: h.y, l: h.lichter, k: h.kristalle }, lichter: a.z.lichter.map((l) => ({ i: l.id, a: l.art, x: l.x, y: l.y, r: l.rest, g: l.gesperrt })),
      laternen: a.z.laternen.map((l) => ({ h: Math.round(l.hell), aus: l.aus })), stein: a.z.aktiverStein, vorlauf: a.z.naechsterWechsel - a.z.schritt <= GROTTE.steinVorlauf ? (a.z.aktiverStein + 1) % a.z.steine.length : -1, wische: a.z.wische.map((w) => ({ l: w.laterne })), punkte: a.z.punkte, xp: a.erhalten, ev: ev.filter((e) => e !== "licht_neu") });
  } }
let uhr: ReturnType<typeof setInterval> | null = null;
export function grotteUhr(): void { if (!uhr && TICK_MS > 0) uhr = setInterval(grotteTakt, TICK_MS); }

/** Tabelle der Lichtkiste nach dem Konzept: Erz, Holz, Fisch, Kräuter nach den eigenen Berufsleveln (höchste Stufe, in 25 % eine darunter) */
const STUFEN: Record<string, [number, string][]> = {
  bergbau: [[1, "erz_kupfer"], [10, "erz_eisen"], [20, "erz_schwarzeisen"], [35, "erz_sterneisen"], [45, "erz_splittereisen"], [65, "erz_ureisen"]],
  holzfaellerei: [[1, "stamm_eiche"], [10, "stamm_tanne"], [20, "stamm_eibe"], [35, "stamm_moorweide"], [45, "stamm_kernbaum"], [65, "stamm_weltenbaum"]],
  fischen: [[1, "fisch_bachling_roh"], [10, "fisch_muehlbarsch_roh"], [20, "fisch_hering_roh"], [35, "fisch_klippenbarsch_roh"], [45, "fisch_seeaal_roh"], [65, "fisch_glutwels_roh"]],
  kraeuterkunde: [[1, "wegerich"], [10, "ringelblume"], [20, "moorgloeckchen"], [35, "eisenhut"], [45, "nebelkraut"], [65, "lindenbluete"]] };
const stufeFuer = (nutzer: string, beruf: string, r: () => number): string | null => { const L = levelAus(berufXp(nutzer, beruf)), T = STUFEN[beruf].filter(([l, g]) => l <= L && GEGENSTAENDE[g]); if (!T.length) return null; return T[Math.max(0, T.length - 1 - (r() < 0.25 ? 1 : 0))][1]; };
export interface Wurf { g: string; n: number }
/** Ein Beutewurf: Tabelle des Konzepts (Chancen je Wurf summieren sich auf 100 %: Erz 20, Holz 20, Fisch 18, Kräuter 14, Marken 12, Seelenlichter 8, Splitter 6, Splitterkern 1,8; der Rest ergibt Splitter) */
export function kistenWurf(nutzer: string, r: () => number, level = grotteLevel(nutzer)): Wurf {
  const w = r() * 100, ziff = (a: number, b: number) => a + Math.floor(r() * (b - a + 1)); let acc = 0;
  if (w >= 99.8 && !besitztIrgendwo(nutzer, "lichtschweif")) return { g: "lichtschweif", n: 1 }; /* 0,2 %: kosmetisch, nur einmal */
  const hit = (p: number) => (w < (acc += p));
  if (hit(20)) { const g = stufeFuer(nutzer, "bergbau", r); if (g) return { g, n: ziff(3, 8) }; }
  else if (hit(20)) { const g = stufeFuer(nutzer, "holzfaellerei", r); if (g) return { g, n: ziff(3, 8) }; }
  else if (hit(18)) { const g = stufeFuer(nutzer, "fischen", r); if (g) return { g, n: ziff(2, 6) }; }
  else if (hit(14)) { const g = stufeFuer(nutzer, "kraeuterkunde", r); if (g) return { g, n: ziff(2, 5) }; }
  else if (hit(12)) return { g: "lichtmarke", n: ziff(5, 15) };
  else if (hit(8)) return { g: "seelenlicht", n: ziff(2, 5) + Math.floor(level / 25) };
  else if (hit(1.8)) return { g: "splitterkern", n: 1 };
  return { g: "splitter", n: ziff(20, 60) }; }
/** Lichtkiste öffnen. inBank: „Alles in die Bank“ (lagerscheine.md, Abschnitt Lichtkiste); sonst in den Rucksack, große Mengen als Lagerschein, was nicht passt, in die Bank */
export function grotteKiste(s: GrotteSpieler, inBank = false): void {
  if (!etappeFuer(2, s.nutzer)) return nein(s, "Die Lichtkiste bleibt zu.");
  if (funken(s.nutzer) < 1) return nein(s, "Die Kiste bleibt zu, Kind. Erst ein guter Durchgang, dann öffnet sie sich.");
  if (!abgeben(sb, s.nutzer, "lichtfunke")) return nein(s, "Die Kiste bleibt zu.");
  const wuerfe = kistenWuerfe(zufall), summe = new Map<string, number>();
  for (let i = 0; i < wuerfe; i++) { const w = kistenWurf(s.nutzer, zufall); summe.set(w.g, (summe.get(w.g) || 0) + w.n); }
  const beute: (Wurf & { bank?: number })[] = []; let weg = 0;
  for (const [g, n] of summe) { const r = beuteLegen(sb, s.nutzer, g, n, inBank); if (r.rucksack + r.bank) beute.push({ g, n: r.rucksack + r.bank, ...(r.bank ? { bank: r.bank } : {}) }); weg += n - r.rucksack - r.bank; }
  if (!beute.length) { aufnehmen(sb, s.nutzer, "lichtfunke", 1); return nein(s, "Rucksack und Bank sind voll. Mach Platz und versuch es noch einmal."); }
  if (beute.some((b) => b.bank) && !inBank) nein(s, "Nicht alles passte in den Rucksack – der Rest liegt in deiner Bank.");
  if (weg) { console.error(`Lichtkiste: ${weg} Stück für ${s.nutzer} passten nirgends hin`); nein(s, "Rucksack und Bank waren zu voll – ein Teil der Beute ist verloren."); }
  senden(s, { t: "grotte", tat: "kiste", wuerfe, beute: beute.map((b) => ({ ...b, name: GEGENSTAENDE[b.g] ? GEGENSTAENDE[b.g].name : b.g })) }); grotteInfo(s); }

export function grotteKaufen(s: GrotteSpieler, id: unknown): void {
  const L = LADEN.find((l) => l.id === id); if (!L || !etappeFuer(2, s.nutzer)) return nein(s, "Das gibt es hier nicht.");
  if (!platzFuer(s.nutzer, L.id)) return nein(s, "Der Rucksack ist voll.");
  const f = bezahlen(sb, s.nutzer, "lichtmarke", L.preis); if (f) return nein(s, f);
  if (!aufnehmen(sb, s.nutzer, L.id, 1)) { aufnehmen(sb, s.nutzer, "lichtmarke", L.preis, false); return nein(s, "Der Rucksack ist voll."); }
  text(s, `${GEGENSTAENDE[L.id].name} gekauft.`); grotteInfo(s); }

/** Alle „grotte“-Nachrichten des Browsers */
export function grotteNachricht(s: GrotteSpieler, e: { tat?: unknown; x?: unknown; y?: unknown; i?: unknown; id?: unknown; welt?: unknown }): void {
  if (!etappeFuer(2, s.nutzer)) return nein(s, "Die Lichtergrotte ist hier noch verschlossen.");
  if (e.tat === "start") { const f = grotteStartBefehl(s, e.welt === true); if (f) nein(s, f); }
  else if (e.tat === "gehe") grotteGehe(s, e.x, e.y);
  else if (e.tat === "tippe") grotteTippe(s, e.i);
  else if (e.tat === "ende") grotteEnde(s);
  else if (e.tat === "info") grotteInfo(s);
  else if (e.tat === "kiste") grotteKiste(s, (e as { bank?: unknown }).bank === true); /* { bank: true } = „Alles in die Bank“ */
  else if (e.tat === "kaufen") grotteKaufen(s, e.id); }
export const grotteWeg = (s: GrotteSpieler): void => grotteEnde(s, "weg");
/** Nur Tests */
export function grotteVergessen(): void { sitze.clear(); }
