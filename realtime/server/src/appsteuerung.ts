/*
 * Riftmere – App-Steuerung beim Start (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teil 5; Format mit Godot-Spiel abgestimmt).
 * GET /app.json (vor dem Login, ohne WebSocket) → { wartung?: { text, bis? }, version: { min, empfohlen, store?: { ios?, android? } }, hinweis? }
 *  – min/empfohlen: eine Build-Nummer für beide oder je Plattform { ios, android } (eigene Lauf-Nummern; fehlt eine, gilt 0)
 *  – App-Build < min: Pflicht-Update (nur Store-Knopf) · < empfohlen: sanfter Hinweis · wartung: Meldung statt „Ins Spiel“ · hinweis: Zeile im Willkommen
 * Gesteuert über eine Datei auf dem Server (APP_STEUERUNG, Standard app_steuerung.json im Arbeitsordner) – die Integration ändert sie ohne Build.
 * Fehlt die Datei oder ist sie kaputt: keine Sperre ({ version: { min: 0, empfohlen: 0 } }). Texte zweisprachig als „Deutsch | English“ wie überall.
 */
import { readFileSync, statSync } from "node:fs";

export type Nummer = number | { ios: number; android: number };
export interface AppSteuerung { wartung?: { text: string; bis?: string }; version: { min: Nummer; empfohlen: Nummer; store?: { ios?: string; android?: string } }; hinweis?: string }
export const OHNE_SPERRE: AppSteuerung = { version: { min: 0, empfohlen: 0 } };
const text = (v: unknown, max: number): string | undefined => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const zahl = (v: unknown): number => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e6) : 0; };
const link = (v: unknown): string | undefined => (typeof v === "string" && /^https:\/\/[^\s"<>]{4,300}$/.test(v) ? v : undefined);

/** Rohdaten prüfen: nur bekannte Felder, Längen begrenzt, Store-Links nur https, eine vergangene Wartung fällt weg */
export function appSteuerungPruefen(roh: unknown, jetzt = Date.now()): AppSteuerung {
  if (!roh || typeof roh !== "object") return OHNE_SPERRE; const o = roh as Record<string, unknown>, aus: AppSteuerung = { version: { min: 0, empfohlen: 0 } };
  const v = (o.version && typeof o.version === "object" ? o.version : {}) as Record<string, unknown>; const je = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
  if (je(v.min) || je(v.empfohlen)) { /* je Plattform: beide Seiten als { ios, android }, eine einzelne Zahl gilt für beide */
    const teil = (x: unknown, p: "ios" | "android") => zahl(je(x) ? x[p] : x), mi = { ios: teil(v.min, "ios"), android: teil(v.min, "android") };
    aus.version.min = mi; aus.version.empfohlen = { ios: Math.max(mi.ios, teil(v.empfohlen, "ios")), android: Math.max(mi.android, teil(v.empfohlen, "android")) }; }
  else { aus.version.min = zahl(v.min); aus.version.empfohlen = Math.max(aus.version.min, zahl(v.empfohlen)); }
  { const s = (v.store && typeof v.store === "object" ? v.store : {}) as Record<string, unknown>, ios = link(s.ios), android = link(s.android); if (ios || android) aus.version.store = { ...(ios ? { ios } : {}), ...(android ? { android } : {}) }; }
  { const w = (o.wartung && typeof o.wartung === "object" ? o.wartung : null) as Record<string, unknown> | null, t = w && text(w.text, 400);
    if (w && t) { const bis = typeof w.bis === "string" && !isNaN(Date.parse(w.bis)) ? w.bis : undefined; if (!bis || Date.parse(bis) > jetzt) aus.wartung = { text: t, ...(bis ? { bis } : {}) }; } }
  { const h = text(o.hinweis, 300); if (h) aus.hinweis = h; }
  return aus; }

let zwischen: { datei: string; zeit: number; mtime: number; wert: AppSteuerung } | null = null;
/** Stand aus der Datei (bei Änderung neu gelesen, höchstens alle 5 s nachgesehen) */
export function appSteuerung(datei = process.env.APP_STEUERUNG || "app_steuerung.json", jetzt = Date.now()): AppSteuerung {
  if (zwischen && zwischen.datei === datei && jetzt - zwischen.zeit < 5000) return appSteuerungPruefen(zwischen.wert, jetzt);
  let mtime = -1; try { mtime = statSync(datei).mtimeMs; } catch { zwischen = { datei, zeit: jetzt, mtime: -1, wert: OHNE_SPERRE }; return OHNE_SPERRE; }
  if (zwischen && zwischen.datei === datei && zwischen.mtime === mtime) { zwischen.zeit = jetzt; return appSteuerungPruefen(zwischen.wert, jetzt); }
  let wert = OHNE_SPERRE; try { wert = appSteuerungPruefen(JSON.parse(readFileSync(datei, "utf8")), jetzt); } catch (e) { console.error("App-Steuerung: Datei nicht lesbar –", (e as Error).message); }
  zwischen = { datei, zeit: jetzt, mtime, wert }; return wert; }
