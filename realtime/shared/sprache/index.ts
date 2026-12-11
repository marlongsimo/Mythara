/*
 * Riftmere – Textsystem (Deutsch/Englisch). Anleitung: doku/sprache/LIESMICH.md
 * „Deutsch als Schlüssel“: Der deutsche Satz ist der Schlüssel, en.ts liefert den englischen. Fehlt ein Eintrag, bleibt der deutsche Satz.
 * Platzhalter im Satz: {name}. Sätze mit Zahlen oder Namen immer als EIN Satz mit Platzhaltern schreiben, nie Satzteile zusammenkleben.
 */
import { EN } from "./en";

export type Sprache = "de" | "en";
export type Werte = Record<string, string | number>;
/** Ein Text, der erst beim Empfänger in dessen Sprache gesetzt wird (Server → Client, siehe welt.ts senden) */
export interface Vorlage { __t: string; w?: Werte }

export const SPRACHEN: readonly Sprache[] = ["de", "en"];
export const istSprache = (x: unknown): x is Sprache => x === "de" || x === "en";
/** Gerätesprache → Spielsprache: Deutsch bleibt Deutsch, alles andere Englisch */
export const ausGeraet = (kennung: string | undefined | null): Sprache => (/^de\b/i.test(String(kennung || "de")) ? "de" : "en");

export function fuellen(text: string, w?: Werte): string {
  return w ? text.replace(/\{([\w:]+)\}/g, (m, k: string) => (k in w ? String(w[k]) : m)) : text;
}
/* Muster: Schlüssel mit {platzhalter} passen auch auf fertig zusammengesetzte Texte („Du hast 5 Splitter.“ ↔ „Du hast {n} Splitter.“).
   So übersetzt der Server auch Sätze, die er mit Zahlen oder Namen füllt, ohne dass jede Stelle umgebaut wird. Die gefundenen Werte werden selbst übersetzt (Namen). */
interface Muster { re: RegExp; en: string; namen: string[]; fest: number }
let muster: Muster[] | null = null;
const zwischen = new Map<string, string | null>();
function mustersammlung(): Muster[] {
  if (muster) return muster; muster = [];
  for (const de of Object.keys(EN)) {
    if (!/\{[\w:]+\}/.test(de) || !EN[de]) continue;
    const namen: string[] = []; let fest = 0;
    const re = "^" + de.split(/(\{[\w:]+\})/).map((t) => { const m = /^\{([\w:]+)\}$/.exec(t); if (m) { namen.push(m[1]); return "([\\s\\S]+?)"; } fest += t.length; return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("") + "$";
    muster.push({ re: new RegExp(re), en: EN[de], namen, fest });
  }
  muster.sort((a, b) => b.fest - a.fest); return muster;
}
/** Zusammengesetzte Anzeigetexte („Name: Beschreibung“, „Karte (K)“, „A · B“, „Quest – nicht gestartet“): an festen Trennern teilen und die Teile einzeln übersetzen */
const TRENNER = [": ", " – ", " · ", " (", " / ", " – "];
function zerlegt(de: string): string | null {
  if (de.startsWith("› ")) { const b = de.slice(2), eb = uebersetzen(b, "en"); if (eb !== b) return "› " + eb; }
  if (de.length > 3 && de.endsWith(" ·")) { const a = de.slice(0, -2), ea = uebersetzen(a, "en"); if (ea !== a) return ea + " ·"; }
  for (const t of TRENNER) {
    const i = de.indexOf(t); if (i <= 0) continue;
    const a = de.slice(0, i), b = de.slice(i + t.length);
    const klammer = t === " (" && b.endsWith(")"), ea = uebersetzen(a, "en"), eb = klammer ? uebersetzen(b.slice(0, -1), "en") + ")" : uebersetzen(b, "en");
    if (ea !== a || eb !== b) return ea + t + eb;
  }
  return null;
}
/** Übersetzt für eine bestimmte Sprache (Server: je Verbindung). Reihenfolge: Satz mit Werten w, genauer Treffer, Muster; sonst Deutsch. */
export function uebersetzen(de: string, sprache: Sprache, w?: Werte): string {
  if (sprache !== "en") return fuellen(de, w);
  if (Object.prototype.hasOwnProperty.call(EN, de) && EN[de]) return fuellen(EN[de], w);
  if (!zwischen.has(de)) {
    let r: string | null = null;
    if (/[A-Za-zÄÖÜäöü]/.test(de)) for (const m of mustersammlung()) { const x = m.re.exec(de); if (x) { const wert: Werte = {}; m.namen.forEach((n, i) => { wert[n] = uebersetzen(x[i + 1], "en"); }); r = fuellen(m.en, wert); break; } }
    if (r === null) r = zerlegt(de);
    if (zwischen.size > 5000) zwischen.clear(); zwischen.set(de, r);
  }
  return fuellen(zwischen.get(de) ?? de, w);
}
/** Markiert einen Text samt Werten zum späteren Übersetzen (Server: Chat-Meldungen mit Zahlen/Namen) */
export const vorlage = (de: string, w?: Werte): Vorlage => ({ __t: de, ...(w ? { w } : {}) });
export const istVorlage = (x: unknown): x is Vorlage => !!x && typeof x === "object" && typeof (x as Vorlage).__t === "string";

/* Client: eine Sprache je Gerät (localStorage „ez_sprache“; Standard: Gerätesprache) */
const SCHLUESSEL = "ez_sprache";
let aktuell: Sprache | null = null;
export function sprache(): Sprache {
  if (aktuell) return aktuell;
  let s: Sprache | null = null;
  try { const g = localStorage.getItem(SCHLUESSEL); if (istSprache(g)) s = g; } catch { /* privat */ }
  if (!s) s = ausGeraet(typeof navigator !== "undefined" ? navigator.language : "de");
  return (aktuell = s);
}
/** Sprache setzen und merken; die Oberfläche lädt danach neu (Aufrufer) */
export function spracheSetzen(s: Sprache): void { aktuell = s; try { localStorage.setItem(SCHLUESSEL, s); } catch { /* privat */ } }
/** Der Text in der Sprache dieses Geräts */
export function t(de: string, w?: Werte): string { return uebersetzen(de, sprache(), w); }
