/*
 * Riftmere – anonyme Herkunftszählung für Werbelinks (Auftrag des Nutzers 09.12., TikTok ab 14.12.; Leitstelle: ohne Speicher auf dem Gerät, § 25 TDDDG).
 * Link riftmere.de/?q=<kennung> (z. B. q=tiktok1): die Startseite meldet einen Besuch und jeden Klick auf „Jetzt kostenlos spielen“ (POST /herkunft),
 * die Kennung bleibt nur in der Adresse – kein Cookie, kein sessionStorage/localStorage, kein Pixel von Dritten.
 * Gebucht wird nur über die Tageszähler der Statistik (rpg_stat_tag, Migration 055) – Summen je Kennung und Tag, keine IP, kein Konto:
 *  – herkunft_besuch / <kennung>
 *  – herkunft_klick  / <kennung>|<ziel>   (ziel: ios, android, mac, windows, andere)
 * Die IP dient nur im Speicher als Bremse gegen Massenmeldungen (höchstens 20 je 10 Minuten) und wird nicht gespeichert.
 * Konten und Wiederkehr je Kennung zählen wir nicht: neue Konten entstehen in der App (App Store, Programm), ohne Speicher auf dem Gerät lässt sich
 * dort keine Kennung zuordnen. Für iPhone zählt App Store Connect Installationen und Wiederkehr je Kampagne (Link mit ct=<kennung>, startseite.html).
 */
import { statZaehlen } from "./statistik";

export const KENNUNG = /^[a-z0-9_-]{1,24}$/;
/** Kennung aus einer Eingabe (klein, geprüft) oder null */
export const kennungAus = (v: unknown): string | null => { const s = String(v ?? "").trim().toLowerCase(); return KENNUNG.test(s) ? s : null; };
export const ZIELE = ["ios", "android", "mac", "windows", "andere"] as const;
export type Ziel = (typeof ZIELE)[number];

const bremse = new Map<string, { n: number; bis: number }>(), JE_ADRESSE = 20, FENSTER_MS = 10 * 60 * 1000;
/** Meldung der Startseite: { q, klick?: ziel }. adresse: nur für die Bremse im Speicher. Zurück: gezählt? */
export function herkunftMelden(m: { q?: unknown; klick?: unknown }, adresse: string, jetzt = Date.now()): boolean {
  const k = kennungAus(m && m.q); if (!k) return false; const klick = m.klick === undefined ? null : (ZIELE as readonly string[]).includes(String(m.klick)) ? String(m.klick) : "andere";
  if (bremse.size > 50000) bremse.clear();
  const b = bremse.get(adresse); if (b && b.bis > jetzt) { if (b.n >= JE_ADRESSE) return false; b.n++; } else bremse.set(adresse, { n: 1, bis: jetzt + FENSTER_MS });
  if (klick) statZaehlen("herkunft_klick", k + "|" + klick, 0, 1, jetzt); else statZaehlen("herkunft_besuch", k, 0, 1, jetzt); return true; }

/** Eine Zeile der Auswertung je Kennung */
export interface HerkunftZeile { kennung: string; besuche: number; klicks: number; je: Record<Ziel, number> }
/** Zeilen aus rpg_stat_tag (art, schluessel, anzahl) zu einer Tabelle je Kennung (sortiert nach Klicks, dann Besuchen) */
export function herkunftTabelle(zeilen: { art: string; schluessel: string; anzahl: number }[]): HerkunftZeile[] {
  const t = new Map<string, HerkunftZeile>();
  const z = (k: string) => { let r = t.get(k); if (!r) { r = { kennung: k, besuche: 0, klicks: 0, je: { ios: 0, android: 0, mac: 0, windows: 0, andere: 0 } }; t.set(k, r); } return r; };
  for (const r of zeilen) { const n = Number(r.anzahl) || 0, [k, ziel] = String(r.schluessel).split("|"); if (!kennungAus(k)) continue;
    if (r.art === "herkunft_besuch") z(k).besuche += n;
    else if (r.art === "herkunft_klick") { const e = z(k), w = ((ZIELE as readonly string[]).includes(ziel) ? ziel : "andere") as Ziel; e.klicks += n; e.je[w] += n; } }
  return [...t.values()].sort((a, b) => b.klicks - a.klicks || b.besuche - a.besuche || a.kennung.localeCompare(b.kennung)); }
