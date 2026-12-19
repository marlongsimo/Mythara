/*
 * Mythara Echtzeit – Handwerk auf dem Server (shared/handwerk.ts). Der Server ist die einzige Wahrheit:
 *   · „handwerk“/„start“ (Rezept, Menge): Nähe zur Werkstatt, Handwerk-Level, Zutaten im Rucksack, Platz für das Ergebnis.
 *   · Je Stück so viele Ticks wie im Rezept; dann Zutaten weg, Ergebnis in den Rucksack, XP für den Beruf der Werkstatt (shared/berufe.ts:
 *     Esse und Amboss → Schmieden, Werkbank und Rucksack → Handwerk, Feuer, Backofen, Herd, Kessel, Brunnen → Kochen). Herstellen gelingt immer – außer beim Kochen:
 *     dort brennt manches an (brennChance), dann gibt es den verbrannten Gegenstand ohne XP. Der Moment heißt dort Garpunkt: das Stück gelingt sicher, +50 % XP.
 *   · Glut (12 % je Stück): Fenster von 1,5 s; „handwerk“/„glut“ darin → beim nächsten Stück eine Einheit der häufigsten Zutat gespart, 50 % mehr XP.
 *   · Abbruch: Menge fertig, Zutaten aus, Rucksack voll, weggegangen, „stop“ oder Verbindung weg.
 */
import { zeitaufgaben } from "./inventar";
import { eventErtrag, spielschalter } from "./spielschalter";
import { teilAn, weltVonKennung } from "../../shared/etappen";
import { SPEZ_LADEN_AB } from "../../shared/spezial";
import { REZEPTE, rezept, Rezept, WERKZEUG_AN, STATIONEN, WERKSTAETTEN, HANDWERK_WEIT, GLUT_CHANCE, GLUT_MS, TICK_MS as SPIEL_TICK_MS, brennChance, werkstattErreichbar, rezeptBeruf, rucksackRezepte, rucksackRezepteFuer, benutzenHinweis } from "../../shared/handwerk";
/** Takt fürs Herstellen; für Tests einstellbar (HANDWERK_TICK_MS, #27) */
const TICK_MS = process.env.HANDWERK_TICK_MS !== undefined ? Number(process.env.HANDWERK_TICK_MS) : SPIEL_TICK_MS;
import { berufAn, beruf } from "../../shared/berufe";
import { levelAus } from "../../shared/kampfwerte";
import "../../shared/zunft"; /* #167: Zunft-Stationen und -Türen eintragen */
import { GEGENSTAENDE, fachG, type Daten } from "../../shared/gegenstaende";
import { inventarVon, reiseBraucht, reiseLaden, besitzt, reiseHatLadung, reiseEntladen } from "./inventar";
import { reiseZiel, reiseLeerZiel, istSchmuck, SCHMUCK_HERSTELLBAR } from "../../shared/schmuck";
import { aufnehmen, abgeben, anzahlVon, berufXp, berufXpDazu, platzFuer, ladungen, ladungenDazu, waffeLadung, waffeLadenDazu, waffeEntladen, wartenVon, wartenSetzen, ladungMax, merkerHat, merkerDazu } from "./inventar";
import { LADUNG_MAX, RESONANZ_MAL, AN_WAFFE, WAFFE_LADUNG_MAX } from "../../shared/splitterbinden";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export interface HandwerkSpieler { nutzer: string; gast: boolean; wx?: number; wy?: number }
interface Arbeit { s: HandwerkSpieler; r: Rezept; rest: number; naechst: number; glutBis: number; glut: boolean; /** #221: Stelle beim Start (Rucksack-Rezepte nur im Stehen) */ x0?: number; y0?: number }
/** #221: so weit (Felder) darf man sich bei einem Rucksack-Rezept bewegen, ohne dass es abbricht (Rundung der Stelle) */
const STEHEN_WEIT = 0.3;
/** Das Werkzeug, das dieses Rezept braucht (Rezept.werkzeug, sonst das der Station: Hammer am Amboss) */
const werkzeugVon = (r: Rezept): string | undefined => r.werkzeug || WERKZEUG_AN[r.station];
const werkzeugText = (w: string): string => { const G = GEGENSTAENDE[w], name = G ? G.name : w.charAt(0).toUpperCase() + w.slice(1); return `Du brauchst ${w === "hammer" ? "einen" : "ein"} ${name} im Rucksack.`; }; /* der Hammer, das Messer */
/** #221: Rucksack-Rezepte gehen nur im Stehen – hat sich der Spieler seit dem Start bewegt? */
const bewegt = (a: Arbeit): boolean => a.r.station === "hand" && a.x0 !== undefined && a.y0 !== undefined && a.s.wx !== undefined && a.s.wy !== undefined && Math.hypot(a.s.wx - a.x0, a.s.wy - a.y0) > STEHEN_WEIT;
let sb: Sb = async () => null, senden: (s: HandwerkSpieler, m: object) => void = () => {};
const arbeiten = new Map<HandwerkSpieler, Arbeit>();
/** nur Tests: HANDWERK_GLUT = Chance der Glut */
const GLUT = process.env.HANDWERK_GLUT !== undefined ? Number(process.env.HANDWERK_GLUT) : GLUT_CHANCE;
/** nur Tests: HANDWERK_BRENN = feste Chance des Anbrennens (sonst brennChance nach Level) */
const BRENN = process.env.HANDWERK_BRENN !== undefined ? Number(process.env.HANDWERK_BRENN) : undefined;
/** nur Tests: HANDWERK_STELLEN = JSON-Liste zusätzlicher Werkstätten (z. B. ein Kessel, solange die Taverne nicht gebaut ist) */
if (process.env.HANDWERK_STELLEN) for (const w of JSON.parse(process.env.HANDWERK_STELLEN) as typeof WERKSTAETTEN) WERKSTAETTEN.push(w);
export let wuerfel = Math.random;

/** Quest-Rezepte (Rezept.quest): quests.ts setzt, ob man darf und was ein fertiges Stück bewirkt */
export const HANDWERK_QUEST = { pruefen: (_nutzer: string, _r: Rezept): string | null => "Das geht noch nicht.", fertig: (_nutzer: string, _r: Rezept): void => { /* quests.ts */ },
  /** Werkstatt mit Quest-Schalter (Werkstatt.schalter): an für diesen Spieler? (quests.ts) */ schalter: (_nutzer: string, _id: string): boolean => false,
  /** Quest-Rezept: braucht die Quest noch ein Stück? (der passende Schritt ist noch offen) */ weiter: (_nutzer: string, _r: Rezept): boolean => false };
export function handwerkEinrichten(o: { sb: Sb; senden: (s: HandwerkSpieler, m: object) => void }): void { sb = o.sb; senden = o.senden; }
/** Level im Beruf dieser Werkstatt (Schmieden an Esse und Amboss, sonst Handwerk) */
export const rezeptLevel = (nutzer: string, r: Rezept): number => levelAus(berufXp(nutzer, rezeptBeruf(r))); /* #133: Brauen zählt zur Kräuterkunde */
export const handwerkLevel = (nutzer: string, station: Rezept["station"] = "werkbank"): number => levelAus(berufXp(nutzer, berufAn(station)));
const offen = (s: HandwerkSpieler, W: { schalter?: string; beruf?: { id: string; level: number } }) => (!W.schalter || HANDWERK_QUEST.schalter(s.nutzer, W.schalter))
  && (!W.beruf || levelAus(berufXp(s.nutzer, W.beruf.id)) >= W.beruf.level); /* #167: Zunft-Stationen erst ab der Berufsstufe */
const naheWerkstaetten = (s: HandwerkSpieler, r: Rezept) => s.wx !== undefined && s.wy !== undefined ? WERKSTAETTEN.filter((W) => W.station === r.station && Math.hypot(s.wx! - W.x, s.wy! - W.y) <= HANDWERK_WEIT && werkstattErreichbar(s.wx!, s.wy!, W)) : []; /* nicht durch die Wand (#57) */
const nah = (s: HandwerkSpieler, r: Rezept) => { if (r.station === "hand") return true; /* im Rucksack: überall */ return naheWerkstaetten(s, r).some((W) => offen(s, W)); };   /* irgendein (freigeschalteter) Standort dieser Station */
/** „ladung:wegstein“ → wegstein (Rezepte, die Ladungen statt eines Gegenstands geben) */
const ladungZiel = (r: Rezept): string | null => (r.ergebnis.startsWith("ladung:") ? r.ergebnis.slice(7) : null);
/** Phase 5b: Waffe laden/entladen – die angelegte Waffe passt zum Rezept (Seltenheit)? Zurück: Fehlertext oder null */
const entladen = (r: Rezept): boolean => r.ergebnis === "entladen:" + AN_WAFFE;
function waffePasst(nutzer: string, r: Rezept): string | null { const w = waffeLadung(nutzer), G = w && GEGENSTAENDE[w.g]; if (!w || !G || !G.waffe) return "Leg die Waffe an, die du laden willst.";
  if (entladen(r)) return w.n > 0 ? null : `${G.name} ist nicht geladen.`;
  if (r.fuer === "spezial" || G.spezial) return r.fuer === "spezial" && G.spezial ? null : G.spezial ? `${G.name} lädst du erst ab Splitterbinden ${SPEZ_LADEN_AB} (Waffe mit Spezialangriff).` : `Dieses Binden ist für Waffen mit Spezialangriff – ${G.name} ist keine.`; /* Etappe 2 */
  if (r.fuer === "stufe70" || G.passiv) return r.fuer === "stufe70" && G.passiv ? null : G.passiv ? `${G.name} lädst du mit einem Splitter je Ladung (Waffe der Stufe 70).` : `Dieses Binden ist für Waffen der Stufe 70 – ${G.name} ist keine.`; /* #151 */
  if (!entladen(r) && w.n > 0 && (w.art || undefined) !== (r.ladungArt || undefined)) return `${G.name} trägt noch ${w.art === "gruen" ? "grüne" : "gewöhnliche"} Ladungen – erst am Bindestein entladen.`; /* #180: eine Art je Waffe */
  if (r.fuer && G.seltenheit !== r.fuer) return `Dieses Binden ist für ${r.fuer === "selten" ? "seltene" : r.fuer === "episch" ? "epische" : r.fuer === "legendaer" ? "legendäre" : "mythische"} Waffen – ${G.name} ist das nicht.`; return null; }
/** #180 Aufwertung: die Daten (gebunden) des ersten Stücks dieser Art im Rucksack – ohne Ladung (die gehört nicht zum neuen Stück) */
function datenVonZutat(nutzer: string, g: string): Daten | undefined { const I = inventarVon(nutzer); if (!I) return undefined; const f = I.rucksack.find((x) => Boolean(x) && fachG(x!) === g);
  const d = f && typeof f !== "string" ? f.d : undefined; return d && d.gebunden ? { gebunden: true } : undefined; }
/** Welche Sorte einer Zutat nehmen: die erste, von der genug da ist */
const sorte = (nutzer: string, g: string[], n: number) => g.find((x) => anzahlVon(nutzer, x) >= n) || null;
/** Was fehlt für ein Stück (null = alles da); spar: diese Zutat (Index) braucht eine Einheit weniger (Glut) */
function fehlt(nutzer: string, r: Rezept, spar = -1): string | null {
  for (let i = 0; i < r.zutaten.length; i++) { const z = r.zutaten[i], n = Math.max(0, z.n - (i === spar ? 1 : 0)); if (n && !sorte(nutzer, z.g, n)) return `${n} × ${z.g.map((g) => GEGENSTAENDE[g] ? GEGENSTAENDE[g].name : g).join(" oder ")}`; }
  return null; }
const sparIndex = (r: Rezept) => { let best = -1, n = 1; r.zutaten.forEach((z, i) => { if (z.n > n) { n = z.n; best = i; } }); return best; };   // die häufigste Zutat (mindestens 2 nötig)
/** Passt das Ergebnis noch in den Rucksack? Wenn eine verbrauchte Zutat einzeln liegt, wird ihr Fach frei */
const passt = (nutzer: string, r: Rezept) => { if (entladen(r)) return true; { const rz = reiseZiel(r.ergebnis); if (rz) return reiseBraucht(nutzer, rz); const rl = reiseLeerZiel(r.ergebnis); if (rl) return reiseHatLadung(nutzer, rl); } /* Etappe 1: Reise-Schmuck aufladen – nur, wenn eins Ladung braucht */ const l = ladungZiel(r); return l === AN_WAFFE ? (waffeLadung(nutzer) || { n: WAFFE_LADUNG_MAX }).n < WAFFE_LADUNG_MAX : l ? ladungen(nutzer, l) < ladungMax(nutzer, l) : merkerZiel(r) ? true : passtG(nutzer, r); };
/** „merker:…“ (Splitterkern einsetzen): das Rezept setzt einen Merker im Inventar statt eines Gegenstands */
const merkerZiel = (r: Rezept): string | null => (r.ergebnis.startsWith("merker:") ? r.ergebnis.slice(7) : null);
const passtG = (nutzer: string, r: Rezept) => platzFuer(nutzer, r.ergebnis) || r.zutaten.some((z) => z.g.some((g) => GEGENSTAENDE[g] && !GEGENSTAENDE[g].stapel && anzahlVon(nutzer, g) > 0));

const ARTIKEL: Partial<Record<string, string>> = { bindestein: "den", amboss: "den", schneidertisch: "den", feuer: "ein", backofen: "einen", herd: "einen", kessel: "einen", brunnen: "einen" };
/** Mit dem Herstellen beginnen. Zurück: Fehlertext oder null */
export function handwerkStart(s: HandwerkSpieler, id: string, menge: number): string | null {
  if (s.gast) return "Handwerk geht mit Konto (Menü → Anmelden).";
  const r = rezept(id); if (!r) return "Dieses Rezept gibt es nicht.";
  if (!nah(s, r) && r.station !== "hand") { const zu = naheWerkstaetten(s, r).find((W) => !offen(s, W)); return zu ? zu.gesperrt || "Das geht hier noch nicht." : `Geh näher an ${ARTIKEL[r.station] || "die"} ${STATIONEN[r.station].name}.`; }
  if (r.warten && wartenVon(s.nutzer)) return wartenAbholen(s, r); /* läuft schon ein Auftrag: abholen (oder sagen, wie lange noch) */
  if (!SCHMUCK_HERSTELLBAR && istSchmuck(GEGENSTAENDE[r.ergebnis])) return "Schmuck kann man nicht herstellen – es gibt ihn nur als Beute."; /* Etappe 1, Nutzer 02.12. */
  const L = rezeptLevel(s.nutzer, r); if (L < r.level) return `Dafür brauchst du ${(beruf(rezeptBeruf(r)) || { name: "Handwerk" }).name} ${r.level}.`;
  if (r.quest) { let q: string | null = HANDWERK_QUEST.pruefen(s.nutzer, r); for (const id of r.auchQuest || []) if (q) q = HANDWERK_QUEST.pruefen(s.nutzer, { ...r, quest: id }) && q; if (q) return q; } /* auchQuest (#126): eine der Quests genügt */
  { const m = merkerZiel(r); if (m && merkerHat(s.nutzer, m)) return "Dein Wegstein trägt schon einen Splitterkern."; if (m && anzahlVon(s.nutzer, "wegstein") <= 0) return "Du brauchst deinen Wegstein im Rucksack."; }
  const w = werkzeugVon(r); if (w && anzahlVon(s.nutzer, w) <= 0) return werkzeugText(w); /* #221: Messer im Rucksack */
  const f = fehlt(s.nutzer, r); if (f) return `Dir fehlt: ${f}.`;
  if (ladungZiel(r) === AN_WAFFE || entladen(r)) { const w = waffePasst(s.nutzer, r); if (w) return w; if (!passt(s.nutzer, r)) return `Mehr als ${WAFFE_LADUNG_MAX} Ladungen hält keine Waffe.`; } /* Phase 5b */
  else if (reiseZiel(r.ergebnis)) { const g = reiseZiel(r.ergebnis)!, G = GEGENSTAENDE[g]; if (!teilAn(1, process.env.SCHMUCK, weltVonKennung(s.nutzer))) return "Dieses Rezept gibt es nicht."; if (!passt(s.nutzer, r)) return besitzt(s.nutzer).includes(g) ? `${G ? G.name : g} ist schon voll.` : `Du brauchst ${G ? G.name : g} bei dir (angelegt oder im Rucksack).`; } /* Etappe 1 */
  else if (reiseLeerZiel(r.ergebnis)) { const g = reiseLeerZiel(r.ergebnis)!, G = GEGENSTAENDE[g]; if (!teilAn(1, process.env.SCHMUCK, weltVonKennung(s.nutzer))) return "Dieses Rezept gibt es nicht."; if (!passt(s.nutzer, r)) return besitzt(s.nutzer).includes(g) ? `${G ? G.name : g} ist nicht geladen.` : `Du brauchst ${G ? G.name : g} bei dir (angelegt oder im Rucksack).`; } /* Nutzer 16.12.: entladen */
  else if (!passt(s.nutzer, r)) return ladungZiel(r) ? `Der ${GEGENSTAENDE[ladungZiel(r)!] ? GEGENSTAENDE[ladungZiel(r)!].name : "Stein"} ist voll – mehr als ${ladungMax(s.nutzer, ladungZiel(r)!)} Ladungen hält er nicht.` : "Dein Rucksack ist voll.";
  if (ladungZiel(r) && ladungZiel(r) !== AN_WAFFE && anzahlVon(s.nutzer, ladungZiel(r)!) <= 0) return `Du brauchst deinen ${GEGENSTAENDE[ladungZiel(r)!].name} im Rucksack.`;
  const n = Math.max(1, Math.min(1000, Math.floor(menge) || 1));
  if (r.warten) return wartenStart(s, r, n); /* Räucherhütte (#102) */
  arbeiten.set(s, { s, r, rest: n, naechst: Date.now() + r.ticks * TICK_MS, glutBis: 0, glut: false, ...(r.station === "hand" ? { x0: s.wx, y0: s.wy } : {}) });
  senden(s, { t: "handwerk", tat: "start", rezept: r.id, station: r.station, menge: n, ms: r.ticks * TICK_MS }); return null;
}
/* ───────── Station mit Wartezeit (Räucherhütte, #102) ───────── */
/** Hineinlegen: Zutaten für so viele Stück, wie da sind (höchstens n), sofort nehmen; fertig nach r.warten Sekunden */
function wartenStart(s: HandwerkSpieler, r: Rezept, n: number): string | null { let k = 0;
  while (k < n && !fehlt(s.nutzer, r)) { for (const z of r.zutaten) { const g = sorte(s.nutzer, z.g, z.n)!; for (let i = 0; i < z.n; i++) abgeben(sb, s.nutzer, g); } k++; }
  if (!k) return "Dir fehlen die Zutaten.";
  const fertig = Date.now() + r.warten! * 1000; wartenSetzen(sb, s.nutzer, { r: r.id, n: k, fertig });
  senden(s, { t: "handwerk", tat: "warten", rezept: r.id, station: r.station, menge: k, fertig, ms: r.warten! * 1000 });
  senden(s, { t: "chat", kanal: "system", text: `${k} × ${(GEGENSTAENDE[r.ergebnis] || { name: r.ergebnis }).name} hängen jetzt im Rauch – fertig in ${zeitText(r.warten! * 1000)}.`, zeit: Date.now() }); return null; }
const zeitText = (ms: number): string => { const s = Math.max(1, Math.ceil(ms / 1000)); return s >= 120 ? `${Math.ceil(s / 60)} min` : `${s} s`; };
/** Abholen: fertig → in den Rucksack (was nicht passt, bleibt hängen), XP je Stück; sonst wie lange noch */
function wartenAbholen(s: HandwerkSpieler, r0: Rezept): string | null { const W = wartenVon(s.nutzer)!, r = rezept(W.r) || r0, jetzt = Date.now();
  if (r.station !== r0.station) return `In der ${r.station === "hand" ? "Werkstatt" : STATIONEN[r.station].name} wartet noch etwas auf dich.`;
  if (jetzt < W.fertig) return `Noch nicht fertig – noch ${zeitText(W.fertig - jetzt)}.`;
  const je = r.menge || 1; let k = 0; while (k < W.n && aufnehmen(sb, s.nutzer, r.ergebnis, je, false) === je) k++;
  if (!k) return "Dein Rucksack ist voll.";
  berufXpDazu(sb, s.nutzer, rezeptBeruf(r), eventErtrag(r.xp, spielschalter().xpMal) * k); for (let i = 0; i < k; i++) HANDWERK_QUEST.fertig(s.nutzer, r); /* jedes Stück zählt für Quests (G4: drei Räucherheringe) – wie beim sofortigen Herstellen, auch ohne Quest-Rezept */
  if (!r.quest) zeitaufgaben(sb, s.nutzer, "herstellen", k);
  wartenSetzen(sb, s.nutzer, k < W.n ? { ...W, n: W.n - k } : null);
  senden(s, { t: "handwerk", tat: "abgeholt", rezept: r.id, menge: k * je, rest: W.n - k });
  senden(s, { t: "chat", kanal: "system", text: `Du nimmst ${k * je} × ${(GEGENSTAENDE[r.ergebnis] || { name: r.ergebnis }).name} aus dem Rauch.${k < W.n ? " Der Rest hängt noch – dein Rucksack ist voll." : ""}`, zeit: Date.now() }); return null; }
export function handwerkStop(s: HandwerkSpieler, grund = ""): void { const a = arbeiten.get(s); if (!a) return; arbeiten.delete(s); senden(s, { t: "handwerk", tat: "stop", rezept: a.r.id, grund }); }
export const handwerkWeg = (s: HandwerkSpieler): void => { arbeiten.delete(s); };
/** Glut angetippt: gilt für das Stück, an dem gerade gearbeitet wird */
export function handwerkGlut(s: HandwerkSpieler): void { const a = arbeiten.get(s); if (!a || !a.glutBis || Date.now() > a.glutBis + 300) return; a.glutBis = 0; a.glut = true; }

/** Ein Stück fertig: Zutaten weg, Ergebnis dazu, XP. Zurück: ob es weitergeht */
function fertigStueck(a: Arbeit): boolean {
  const { s, r } = a, laden = ladungZiel(r), kochen = Boolean(r.verbrannt), spar = a.glut && !laden && !kochen && sparIndex(r) >= 0 ? sparIndex(r) : -1, glut = a.glut; a.glut = false; /* Resonanz (Laden): statt Sparen doppelt so viele Ladungen; Garpunkt (Kochen): brennt sicher nicht an */
  if (fehlt(s.nutzer, r, spar)) { handwerkStop(s, "zutaten"); return false; }
  if ((laden === AN_WAFFE || entladen(r)) && waffePasst(s.nutzer, r)) { handwerkStop(s, "werkzeug"); return false; } /* Waffe unterwegs abgelegt oder gewechselt */
  if (entladen(r)) { const n = waffeEntladen(sb, s.nutzer), w = waffeLadung(s.nutzer); a.rest = 0; arbeiten.delete(s); /* Entladen: die Splitter verfallen */
    senden(s, { t: "handwerk", tat: "fertig", rezept: r.id, g: w ? w.g : "", name: w && GEGENSTAENDE[w.g] ? GEGENSTAENDE[w.g].name : "Waffe", xp: 0, beruf: rezeptBeruf(r), glut: false, gespart: false, rest: 0, level: rezeptLevel(s.nutzer, r), aufstieg: 0, ladungen: 0, entladen: n });
    senden(s, { t: "handwerk", tat: "stop", rezept: r.id, grund: "fertig" }); return false; }
  { const w = werkzeugVon(r); if (w && anzahlVon(s.nutzer, w) <= 0) { handwerkStop(s, "werkzeug"); return false; } }   /* Hammer oder Messer unterwegs abgelegt */
  const altD = r.aufwertung ? datenVonZutat(s.nutzer, sorte(s.nutzer, r.zutaten[0].g, 1) || r.zutaten[0].g[0]) : undefined; /* #180 Aufwertung: gebunden bleibt gebunden */
  for (let i = 0; i < r.zutaten.length; i++) { const z = r.zutaten[i], n = Math.max(0, z.n - (i === spar ? 1 : 0)), g = sorte(s.nutzer, z.g, n); if (!g) continue; for (let k = 0; k < n; k++) abgeben(sb, s.nutzer, g); }
  if (r.zurueck) aufnehmen(sb, s.nutzer, r.zurueck, 1, false); /* leerer Krug zurück (auch bei Anbrennen) */
  let stueck = 1;
  /* Kochen: Anbrennen (sinkt mit dem Level, ab +30 nie; Garpunkt schützt) – dann der verbrannte Gegenstand, ohne XP, zählt nicht für Quests */
  const verbrannt = kochen && !glut && wuerfel() < (BRENN !== undefined ? BRENN : brennChance(rezeptLevel(s.nutzer, r), r));
  if (verbrannt) { if (!aufnehmen(sb, s.nutzer, r.verbrannt!, 1)) { handwerkStop(s, "voll"); return false; }
    a.rest--; const V = GEGENSTAENDE[r.verbrannt!];
    senden(s, { t: "handwerk", tat: "fertig", rezept: r.id, g: r.verbrannt, name: V ? V.name : r.verbrannt, xp: 0, beruf: rezeptBeruf(r), glut: false, gespart: false, verbrannt: true, rest: a.rest, level: rezeptLevel(s.nutzer, r), aufstieg: 0 });
    if (a.rest <= 0) { arbeiten.delete(s); senden(s, { t: "handwerk", tat: "stop", rezept: r.id, grund: "fertig" }); return false; }
    if (fehlt(s.nutzer, r)) { handwerkStop(s, "zutaten"); return false; }
    return true; }
  if (laden === AN_WAFFE) { stueck = waffeLadenDazu(sb, s.nutzer, glut ? RESONANZ_MAL : 1, r.ladungArt); if (!stueck) { handwerkStop(s, "voll"); return false; } } /* #180: ladungArt (grün) */ /* Phase 5b: Ladungen an der angelegten Waffe */
  else if (laden) { if (anzahlVon(s.nutzer, laden) <= 0) { handwerkStop(s, "werkzeug"); return false; } stueck = ladungenDazu(sb, s.nutzer, laden, glut ? RESONANZ_MAL : 1); if (!stueck) { handwerkStop(s, "voll"); return false; } }
  else if (merkerZiel(r)) { if (!merkerDazu(sb, s.nutzer, merkerZiel(r)!)) { handwerkStop(s, "fertig"); return false; } a.rest = 1; } /* Splitterkern: einmal */
  else if (reiseZiel(r.ergebnis)) { const n = reiseLaden(sb, s.nutzer, reiseZiel(r.ergebnis)!); if (n < 0) { handwerkStop(s, "voll"); return false; } stueck = 1; } /* Etappe 1: eine Ladung auf den Reise-Schmuck (passt() hat vorher geprüft) */
  else if (reiseLeerZiel(r.ergebnis)) { if (!reiseEntladen(sb, s.nutzer, reiseLeerZiel(r.ergebnis)!)) { handwerkStop(s, "fertig"); return false; } stueck = 1; } /* Nutzer 16.12.: Reise-Schmuck entladen */
  else if (!aufnehmen(sb, s.nutzer, r.ergebnis, r.menge || 1, true, altD)) { handwerkStop(s, "voll"); return false; } else stueck = r.menge || 1;
  const vorher = rezeptLevel(s.nutzer, r), xp = eventErtrag(Math.round(r.xp * (glut ? 1.5 : 1)), spielschalter().xpMal), b = rezeptBeruf(r); berufXpDazu(sb, s.nutzer, b, xp); const nachher = rezeptLevel(s.nutzer, r);
  if (!r.quest) zeitaufgaben(sb, s.nutzer, "herstellen");
  a.rest--; const G = GEGENSTAENDE[laden === AN_WAFFE ? (waffeLadung(s.nutzer) || { g: "" }).g : laden || reiseZiel(r.ergebnis) || reiseLeerZiel(r.ergebnis) || r.ergebnis]; HANDWERK_QUEST.fertig(s.nutzer, r); /* jedes Stück zählt für Quests (2 Bogensehnen, 2 Kupferbarren …) */ if (r.quest && ![r.quest, ...(r.auchQuest || [])].some((id) => HANDWERK_QUEST.weiter(s.nutzer, { ...r, quest: id }))) a.rest = 0; /* Questrezept: nur so viele, wie die Quest noch braucht (B2: drei Tafeln) */
  senden(s, { t: "handwerk", tat: "fertig", rezept: r.id, g: r.ergebnis, name: G ? G.name : merkerZiel(r) ? "Splitterkern im Wegstein" : r.ergebnis, xp, beruf: b, glut, gespart: spar >= 0, rest: a.rest, level: nachher, aufstieg: nachher > vorher ? nachher : 0,
    ...(laden ? { ladungen: laden === AN_WAFFE ? (waffeLadung(s.nutzer) || { n: 0 }).n : ladungen(s.nutzer, laden), stueck } : r.menge ? { stueck } : {}) });
  if (a.rest <= 0) { arbeiten.delete(s); senden(s, { t: "handwerk", tat: "stop", rezept: r.id, grund: "fertig" }); return false; }
  if (fehlt(s.nutzer, r)) { handwerkStop(s, "zutaten"); return false; }
  if (!passt(s.nutzer, r)) { handwerkStop(s, "voll"); return false; }
  return true;
}
/** Takt: alle 100 ms (vom Weltserver gerufen) */
export function handwerkTakt(jetzt = Date.now()): void {
  for (const [s, a] of [...arbeiten]) {
    if (!nah(s, a.r)) { handwerkStop(s, "weg"); continue; }
    if (bewegt(a)) { handwerkStop(s, "bewegt"); continue; } /* #221: Schnitzen und Spannen nur im Stehen */
    if (a.glutBis && jetzt > a.glutBis + 300) a.glutBis = 0;
    if (jetzt < a.naechst) continue;
    senden(s, { t: "handwerk", tat: "schlag", rezept: a.r.id });
    if (!fertigStueck(a)) continue;
    a.naechst = jetzt + a.r.ticks * TICK_MS;
    if (!a.glut && !a.glutBis && wuerfel() < GLUT) { a.glutBis = jetzt + GLUT_MS; senden(s, { t: "handwerk", tat: "glut", rezept: a.r.id, ms: GLUT_MS }); }
  }
}
/** b "": ein Gegenstand allein (Flachs → Bogensehne von Hand, rucksackRezepteFuer) */
/** #221 „Benutzen auf“ im Rucksack (beide Richtungen: Messer auf Holz = Holz auf Messer, Sehne auf Bogen (u) …): die möglichen Rezepte für das Mengenfenster.
 *  Antwort { t: "handwerk", tat: "wahl", a, b, rezepte: [{ id, ergebnis, name, level, xp, ticks, max, kann }] } – max: wie viele die Zutaten hergeben, kann: Level reicht.
 *  Passt nichts: { tat: "nein", text }. Danach schickt der Browser „start“ mit rezept und menge (1/5/10/X/Alle = max). */
export function handwerkWahl(s: HandwerkSpieler, a: string, b: string): void {
  if (s.gast) { senden(s, { t: "handwerk", tat: "nein", text: "Handwerk geht mit Konto (Menü → Anmelden)." }); return; }
  if (anzahlVon(s.nutzer, a) <= 0 || (b !== "" && anzahlVon(s.nutzer, b) <= 0)) { senden(s, { t: "handwerk", tat: "nein", text: "Das hast du nicht im Rucksack." }); return; }
  const l = (b === "" ? rucksackRezepteFuer(a) /* ein Gegenstand allein: Flachs → Sehne von Hand */ : rucksackRezepte(a, b)).filter((r) => !r.quest || HANDWERK_QUEST.pruefen(s.nutzer, r) === null);
  if (!l.length) { senden(s, { t: "handwerk", tat: "nein", text: b === "" ? "Daraus kannst du von Hand nichts machen." : benutzenHinweis(a, b) }); return; } /* #221 Bugfix: hilfreiche Meldung */
  const max = (r: Rezept) => (r.werkzeug && anzahlVon(s.nutzer, r.werkzeug) <= 0 ? 0 : Math.min(...r.zutaten.map((z) => Math.floor(Math.max(...z.g.map((g) => anzahlVon(s.nutzer, g))) / z.n))));
  senden(s, { t: "handwerk", tat: "wahl", a, b, rezepte: l.map((r) => ({ id: r.id, ergebnis: r.ergebnis, name: GEGENSTAENDE[r.ergebnis] ? GEGENSTAENDE[r.ergebnis].name : r.ergebnis, level: r.level, xp: r.xp, ticks: r.ticks, max: max(r), kann: rezeptLevel(s.nutzer, r) >= r.level })) }); }
export const handwerkAktiv = (s: HandwerkSpieler): string | null => (arbeiten.get(s) ? arbeiten.get(s)!.r.id : null);
export { REZEPTE };
