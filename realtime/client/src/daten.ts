/*
 * Riftmere – woher die großen Spieldaten kommen (Stufe B, Leitstelle 02.12.): Dateien nach DATEN_MUSTER kommen von DATEN_BASIS
 * (Cloudflare R2, z. B. https://daten.mythara-dungeon.de/), alles andere wie bisher von der Seite selbst (GitHub Pages).
 *  – DATEN_BASIS setzt der Bau (esbuild define __DATEN_BASIS__, Umgebung DATEN_BASIS); leer = alles von der Seite (wie bisher).
 *  – Zum Testen: ?daten=pages (alles von der Seite) bzw. ?daten=<https-Adresse>.
 *  – Rückfall (B1: die Dateien liegen weiter auch auf der Seite): antwortet R2 beim Start nicht (datenPruefen), gilt für die Sitzung die Seite;
 *    scheitert ein einzelnes Modell, lädt der GLTF-Lader es noch einmal von der Seite (welt3d/gltf.ts), fetch über datenFetch ebenso.
 *  – Der Service Worker (sw.ts) kennt dieselben Pfade (aus download-liste.json) und speichert R2-Dateien unter demselben Pfad wie die der Seite.
 */
declare const __DATEN_BASIS__: string | undefined;
/** welche Dateien (Pfad ab der Wurzel der Seite) von DATEN_BASIS kommen – B1a: 3D-Modelle und Figurendaten (271 MB), alle über die three.js-Lader bzw. datenFetch.
 *  Noch nicht: img/figuren-fabrik (2D-Bilder auf Leinwand, brauchen crossOrigin), img/landing (Oberfläche), Symbole (Oberfläche, klein).
 *  Gleich in werkzeug/download-liste.mjs (DATEN_MUSTER) – der Service Worker bekommt sie über die Liste. */
export const DATEN_MUSTER = [/^img\/figuren-echt3d\/.+\.(glb|json|webp)$/, /^img\/objekte3d\/.+\.glb$/];
/** kleine Datei, an der der Start prüft, ob R2 antwortet (lädt Integration mit hoch) */
export const DATEN_PROBE = "daten-probe.json";
const erlaubt = (b: string): boolean => /^https:\/\/[^/]+\/?$|^https:\/\/[^/]+\/.*\/$/.test(b) || /^http:\/\/localhost(:\d+)?\//.test(b); /* localhost nur für Tests */
function vorgabe(): string {
  try { const q = typeof location !== "undefined" ? new URLSearchParams(location.search).get("daten") : null; if (q === "pages") return ""; if (q && erlaubt(q.replace(/\/?$/, "/"))) return q.replace(/\/?$/, "/"); } catch { /* ohne location */ }
  const b = typeof __DATEN_BASIS__ === "string" ? __DATEN_BASIS__.trim().replace(/\/?$/, "/") : ""; return b !== "/" && erlaubt(b) ? b : ""; }
let basis = vorgabe(), rueckfall = false;
/** nur Tests */
export function datenSetzen(b: string): void { basis = b ? b.replace(/\/?$/, "/") : ""; rueckfall = false; ohne.clear(); }
/** die geltende Quelle ("" = die Seite selbst) */
export const datenBasis = (): string => (rueckfall ? "" : basis);
/** einzelne Adressen, die (nach einem Fehler bei R2) von der Seite kommen */
const ohne = new Set<string>();
/** Pfad ab der Wurzel der Seite, wenn die Adresse zu DATEN_MUSTER gehört (sonst null) */
export function datenPfad(url: string): string | null {
  try { if (typeof location === "undefined") return null; const u = new URL(url, location.href); if (u.origin !== location.origin) return null;
    const p = decodeURIComponent(u.pathname.replace(/^\//, "")); return DATEN_MUSTER.some((m) => m.test(p)) ? p : null; } catch { return null; } }
/** Adresse umschreiben: Dateien nach DATEN_MUSTER von DATEN_BASIS, alles andere unverändert */
export function datenUrl(url: string): string { const b = datenBasis(); if (!b) return url; const p = datenPfad(url); if (p === null) return url;
  const voll = new URL(url, location.href); if (ohne.has(voll.href)) return url; return b + p.split("/").map(encodeURIComponent).join("/") + voll.search; }
/** diese Adresse künftig von der Seite holen (nach einem Fehler bei R2) */
export function datenOhne(url: string): void { try { ohne.add(new URL(url, location.href).href); } catch { /* ungültig */ } }
/** fetch mit Rückfall: erst R2, scheitert es (Netz oder kein 2xx), die Seite */
export async function datenFetch(url: string, init?: RequestInit): Promise<Response> { const z = datenUrl(url); if (z === url) return fetch(url, init);
  try { const r = await fetch(z, init); if (r.ok) return r; } catch { /* R2 nicht erreichbar */ } datenOhne(url); return fetch(url, init); }
/** beim Start einmal: antwortet R2 nicht binnen ms, gilt für diese Sitzung die Seite. Zurück: ob R2 gilt */
export async function datenPruefen(ms = 2000): Promise<boolean> { if (!basis) return false;
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); const r = await fetch(basis + DATEN_PROBE, { method: "HEAD", cache: "no-store", signal: c.signal }); clearTimeout(t);
    if (!r.ok) throw new Error(String(r.status)); return true; } catch (e) { rueckfall = true; console.warn("Riftmere: Spieldaten von R2 nicht erreichbar, lade von der Seite:", String(e)); return false; } }
