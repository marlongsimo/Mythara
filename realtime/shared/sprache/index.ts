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
  return w ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in w ? String(w[k]) : m)) : text;
}
/** Übersetzt für eine bestimmte Sprache (Server: je Verbindung) */
export function uebersetzen(de: string, sprache: Sprache, w?: Werte): string {
  return fuellen(sprache === "en" && Object.prototype.hasOwnProperty.call(EN, de) && EN[de] ? EN[de] : de, w);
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
