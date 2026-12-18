/*
 * Riftmere – Kartensymbole aus den Spieldaten (Issue #34): Fanggründe, Bindestein und Taverne stehen nicht in den Weltdaten (welt/bibliothek/kartensymbole.json),
 * sondern ergeben sich aus den Systemen. Minikarte und Weltkarte zeigen sie zusätzlich zu den Symbolen der Welt. Bilder: img/karte/symbole/<kennung>.webp (Figuren, #33).
 */
import { FANGGRUENDE } from "./fischen";
import { WERKSTAETTEN } from "./handwerk";
import KOCHSTELLEN from "./kochstellen.json";
import { SALONS } from "./salon";
import "./zunft"; /* die Stationen der Zünfte stehen erst danach in WERKSTAETTEN */
import { GEGENSTAENDE } from "./gegenstaende";
import { LICHTUNGEN } from "./holz";
import { SENKEN } from "./bergbau";
import { KRAUTSTELLEN } from "./kraeuter";
import { SEELENLICHTER } from "./splitterbinden";

export interface KartenSymbol { s: string; x: number; y: number; region: string }
const mitte = (f: [number, number][]) => [f.reduce((s, p) => s + p[0], 0) / f.length, f.reduce((s, p) => s + p[1], 0) / f.length];
/** Station → Kartensymbol (img/karte/symbole/<s>.webp); Schneidertisch hat noch kein Bild */
export const STATION_SYMBOL: Partial<Record<string, string>> = { amboss: "amboss", esse: "ofen", werkbank: "werkbank", schneidertisch: "schneidertisch", feuer: "kochstelle", herd: "kochstelle", backofen: "kochstelle", kessel: "kochstelle", raeucherhuette: "kochstelle" };
const KOCH_LISTE = (KOCHSTELLEN as unknown as { stellen: { id: string; station: string; x: number; y: number; ort: string }[] }).stellen, KOCH_IDS = new Set(KOCH_LISTE.map((k) => k.id));
const KOCH_SYMBOLE: KartenSymbol[] = KOCH_LISTE.filter((k) => k.station !== "brunnen").map((k) => ({ s: "kochstelle", x: k.x, y: k.y, region: k.ort }));
/** Umkreis (Felder), in dem gleiche Stationen ein Symbol teilen; Banken (Schalter eines Hauses) 12 */
export const STATION_BUENDEL = 6, BANK_BUENDEL = 12;
/** Skilling (Auftrag des Nutzers 15.12.): Bäume, Erzadern und Kräuter aus ihren Standort-Dateien – je Stelle ein Symbol, gleiche bis 10 Felder Abstand ein Symbol in ihrer Mitte.
    Neue (ws_) und entfernte Stellen der Werkstatt wirken ohne Code; ist die letzte Stelle einer Gruppe weg, ist ihr Symbol weg */
export const SKILL_BUENDEL = 10;
/** Symbolarten, die nur das Spiel setzt – gebackene der Welt (bauen.mjs: Holzfällerei, Mine) zeigen die Karten nicht mehr (sonst doppelt oder veraltet) */
export const SPIEL_ARTEN = new Set(["holzfaellerei", "mine", "kraeuter", "seelenlicht", "fanggrund"]);
export const weltSymboleOhneSpiel = <T extends { s: string }>(l: T[]): T[] => l.filter((q) => !SPIEL_ARTEN.has(q.s));
export const SPIEL_SYMBOLE: KartenSymbol[] = [
  ...FANGGRUENDE.filter((g) => g.felder.length).map((g) => { const [x, y] = mitte(g.felder); return { s: "fanggrund", x, y, region: g.region }; }), /* ein leerer Grund (Werkstatt) hat kein Symbol */
  ...WERKSTAETTEN.filter((W) => W.station === "bindestein").map((W) => ({ s: "bindestein", x: W.x, y: W.y, region: W.ort })),
  /* Kochstellen (Wunsch des Nutzers, 28.11.): Feuer, Herde, Kessel und Räucherhütte aus kochstellen.json – Brunnen sind keine Kochstellen */
  /* Taverne der Waldmark: an der Tür (Hilde Krug steht davor; Quest „Die Taverne öffnet“) */
  { s: "taverne", x: 6435, y: 6429.8, region: "waldmark" },
  ...buendeln([...LICHTUNGEN.flatMap((l) => l.baeume.map((b) => ({ s: "holzfaellerei", x: b.x, y: b.y, region: b.region }))),
    ...SENKEN.flatMap((k) => k.adern.map((a) => ({ s: "mine", x: a.x, y: a.y, region: a.region }))),
    ...KRAUTSTELLEN.map((k) => ({ s: "kraeuter", x: k.x, y: k.y, region: k.region })),
    ...SEELENLICHTER.map((l) => ({ s: "seelenlicht", x: l.x, y: l.y, region: l.region }))], SKILL_BUENDEL), /* Bild seelenlicht.webp: Figuren, PR #487 */
  /* Stationen aus ihren Positionen (Leitstelle 15.12., Wort des Nutzers): Amboss, Ofen (Esse, Schmelz- und Brennofen), Werkbank, Kochstellen der Werkstätten
     und der Friseur – je Art und Umkreis von 4 Feldern nur ein Symbol (eine Küche mit Herd und Kessel: ein Symbol) */
  /* Korrektur des Nutzers 15.12.: gleiche Stationen dicht beieinander (zwei Ambosse, Herd und Kessel einer Küche) = EIN Symbol in ihrer Mitte */
  ...buendeln([...KOCH_SYMBOLE, ...WERKSTAETTEN.filter((W) => STATION_SYMBOL[W.station] && !KOCH_IDS.has(W.id)).map((W) => ({ s: STATION_SYMBOL[W.station]!, x: W.x, y: W.y, region: W.ort })),
    ...SALONS.map((S) => ({ s: "friseur", x: S.x, y: S.y, region: S.region }))], STATION_BUENDEL),
];
/** je Symbolart nur eins im Umkreis von 4 Feldern */
/** Gleiche Symbole dicht beieinander zu einem zusammenfassen, das Symbol in ihrer Mitte (Korrektur des Nutzers 15.12.) */
export function buendeln<T extends { s: string; x: number; y: number }>(l: T[], r: number): T[] {
  const gruppen: { q: T; xs: number; ys: number; n: number }[] = [];
  for (const q of l) { const g = gruppen.find((g) => g.q.s === q.s && Math.hypot(g.xs / g.n - q.x, g.ys / g.n - q.y) < r); if (g) { g.xs += q.x; g.ys += q.y; g.n++; } else gruppen.push({ q, xs: q.x, ys: q.y, n: 1 }); }
  return gruppen.map((g) => ({ ...g.q, x: Math.round((g.xs / g.n) * 10) / 10, y: Math.round((g.ys / g.n) * 10) / 10 })); }
export const SPIEL_SYMBOL_NAMEN: Record<string, string> = { fanggrund: "Fanggrund", bindestein: "Bindestein", taverne: "Taverne", kochstelle: "Kochstelle", amboss: "Schmiede", ofen: "Schmiedeofen", werkbank: "Werkbank", kraeuter: "Kräuter", seelenlicht: "Seelenlicht", holzfaellerei: "Holzfällerei", mine: "Mine", friseur: "Friseur / Makeover" };
/** Spielsymbole ohne die, für die die Welt schon ein gleiches Symbol in der Nähe hat (gebackene Handliste welt/bibliothek/kartensymbole.json – bis Welt neu backt, keine Doppelten) */
export function spielSymboleOhne(welt: { s: string; x: number; y: number }[], liste: KartenSymbol[] = SPIEL_SYMBOLE): KartenSymbol[] {
  return liste.filter((q) => !welt.some((w) => w.s === q.s && Math.hypot(w.x - q.x, w.y - q.y) < 4)); }

const RUESTUNG = new Set(["kopf", "brust", "beine", "nebenhand", "haende", "fuesse", "umhang"]);
/** Art eines Ladens nach der Mehrzahl seiner Waren */
export function ladenArt(L: { id: string; troedler?: unknown; waren?: { g: string }[] }): string {
  if (L.troedler) return "troedler";
  if (/taverne|herberge|wirtshaus|schenke/.test(L.id)) return "taverne";
  const z: Record<string, number> = {};
  for (const w of L.waren || []) { const G = GEGENSTAENDE[w.g]; if (!G) continue; const k = G.platz === "waffe" ? "waffenhaendler" : G.platz && RUESTUNG.has(G.platz) ? "ausruestungshaendler" : G.art === "Trank" ? "traenkehaendler" : G.art === "Essen" ? "essenhaendler" : "handwerkshaendler"; z[k] = (z[k] || 0) + 1; }
  return Object.entries(z).sort((a, b) => b[1] - a[1])[0]?.[0] || "handwerkshaendler"; }
