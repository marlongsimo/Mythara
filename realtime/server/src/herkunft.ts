/*
 * Riftmere – anonyme Herkunfts- und Bindungszählung für Werbung (Auftrag des Nutzers 09.12., TikTok ab 14.12.).
 * Link riftmere.de/?q=<kennung> (z. B. q=tiktok1): die Startseite merkt sich die Kennung nur im sessionStorage (kein Cookie, kein Pixel von Dritten)
 * und meldet einen Besuch (POST /herkunft). Das Spiel schickt sie bei der Anmeldung mit; ist das Konto neu (höchstens 1 Tag alt), zählt es als
 * neues Konto dieser Kennung, und der Browser behält die Kennung bis Tag 30 (localStorage), um Wiederkehr an Tag 1, 7 und 30 zu melden.
 * Gebucht wird nur über die Tageszähler der Statistik (rpg_stat_tag, Migration 055) – Summen je Kennung und Tag, keine IP, keine E-Mail, keine Konto-ID:
 *  – herkunft_besuch / <kennung>
 *  – herkunft_konto / <kennung>|<Tag der Konto-Erstellung>
 *  – herkunft_zurueck / <kennung>|<Tag der Konto-Erstellung>|<1|7|30>
 * Die IP dient nur im Speicher als Bremse gegen Massenmeldungen (höchstens 20 Besuche je 10 Minuten) und wird nicht gespeichert.
 */
import { statZaehlen, statTag } from "./statistik";

export const KENNUNG = /^[a-z0-9_-]{1,24}$/;
/** Kennung aus einer Eingabe (klein, geprüft) oder null */
export const kennungAus = (v: unknown): string | null => { const s = String(v ?? "").trim().toLowerCase(); return KENNUNG.test(s) ? s : null; };
/** Tage nach Berliner Datum zwischen der Konto-Erstellung (ISO-Zeit) und jetzt */
export const tageSeit = (seit: string, jetzt = Date.now()): number => Math.round((Date.parse(statTag(jetzt)) - Date.parse(statTag(Date.parse(seit)))) / 864e5);
/** Wiederkehr wird an diesen Tagen nach der Konto-Erstellung gezählt */
export const WIEDER = [1, 7, 30] as const;

const bremse = new Map<string, { n: number; bis: number }>(), BESUCHE_JE_ADRESSE = 20, FENSTER_MS = 10 * 60 * 1000;
/* Erstellungszeit der Konten (aus der Token-Prüfung, nur im Speicher) */
const erstellt = new Map<string, string>();
export function kontoSeitMerken(nutzer: string, seit: unknown): void { if (typeof seit === "string" && nutzer) { if (erstellt.size > 100000) erstellt.clear(); erstellt.set(nutzer, seit); } }
export const kontoSeit = (nutzer: string): string | undefined => erstellt.get(nutzer);
/** Ein Besuch über einen Werbelink. adresse: nur für die Bremse im Speicher. Zurück: gezählt? */
export function herkunftBesuch(q: unknown, adresse: string, jetzt = Date.now()): boolean {
  const k = kennungAus(q); if (!k) return false; if (bremse.size > 50000) bremse.clear();
  const b = bremse.get(adresse); if (b && b.bis > jetzt) { if (b.n >= BESUCHE_JE_ADRESSE) return false; b.n++; } else bremse.set(adresse, { n: 1, bis: jetzt + FENSTER_MS });
  statZaehlen("herkunft_besuch", k, 0, 1, jetzt); return true; }

/** Was der Browser bei der Anmeldung mitschickt: Kennung, schon als Konto gemeldet, schon gemeldete Wiederkehr-Tage */
export interface HerkunftMeldung { q?: unknown; konto?: unknown; tage?: unknown }
/** Antwort an den Browser: konto – als neues Konto gezählt (Kennung behalten); tag – Wiederkehr gezählt; weg – Kennung vergessen */
export interface HerkunftAntwort { t: "herkunft"; q: string; konto?: true; tag?: number; weg?: true }
/** gegen doppelte Zählung im laufenden Server (der Browser merkt sich das Gemeldete zusätzlich) */
const gezaehlt = new Set<string>();
/** Anmeldung eines Kontos mit Kennung. seit: Erstellungszeit des Kontos (Supabase created_at). Zurück: Antwort an den Browser oder null */
export function herkunftAnmeldung(nutzer: string, m: HerkunftMeldung | undefined, seit: string | undefined, jetzt = Date.now()): HerkunftAntwort | null {
  const k = m ? kennungAus(m.q) : null; if (!k || !nutzer || nutzer.startsWith("admin:") || !seit || !Number.isFinite(Date.parse(seit))) return null;
  const d = tageSeit(seit, jetzt), kohorte = statTag(Date.parse(seit)); if (gezaehlt.size > 100000) gezaehlt.clear();
  if (m!.konto !== true) { /* noch nicht als Konto gemeldet: nur neue Konten (Erstellung heute oder gestern) zählen, ältere Konten vergessen die Kennung */
    if (d > 1 || d < 0) return { t: "herkunft", q: k, weg: true };
    if (!gezaehlt.has(nutzer + "|konto")) { gezaehlt.add(nutzer + "|konto"); statZaehlen("herkunft_konto", k + "|" + kohorte, 0, 1, jetzt); } return { t: "herkunft", q: k, konto: true }; }
  const schon = Array.isArray(m!.tage) ? (m!.tage as unknown[]).map(Number) : [];
  if ((WIEDER as readonly number[]).includes(d)) { const key = nutzer + "|" + d;
    if (!schon.includes(d) && !gezaehlt.has(key)) { gezaehlt.add(key); statZaehlen("herkunft_zurueck", k + "|" + kohorte + "|" + d, 0, 1, jetzt); }
    return d === 30 ? { t: "herkunft", q: k, tag: d, weg: true } : { t: "herkunft", q: k, tag: d }; }
  return d > 30 ? { t: "herkunft", q: k, weg: true } : null; }

/** Eine Zeile der Auswertung je Kennung. faellig: Konten, deren Tag 1/7/30 schon erreicht ist (Grundlage der Quote) */
export interface HerkunftZeile { kennung: string; besuche: number; konten: number; zurueck: Record<"1" | "7" | "30", number>; faellig: Record<"1" | "7" | "30", number> }
/** Zeilen aus rpg_stat_tag (art, schluessel, anzahl) zu einer Tabelle je Kennung (sortiert nach Konten, dann Besuchen) */
export function herkunftTabelle(zeilen: { art: string; schluessel: string; anzahl: number }[], jetzt = Date.now()): HerkunftZeile[] {
  const t = new Map<string, HerkunftZeile>(), heute = Date.parse(statTag(jetzt));
  const z = (k: string) => { let r = t.get(k); if (!r) { r = { kennung: k, besuche: 0, konten: 0, zurueck: { 1: 0, 7: 0, 30: 0 }, faellig: { 1: 0, 7: 0, 30: 0 } }; t.set(k, r); } return r; };
  for (const r of zeilen) { const n = Number(r.anzahl) || 0, [k, kohorte, tag] = String(r.schluessel).split("|"); if (!kennungAus(k)) continue;
    if (r.art === "herkunft_besuch") z(k).besuche += n;
    else if (r.art === "herkunft_konto") { const e = z(k); e.konten += n; const alter = Math.round((heute - Date.parse(kohorte)) / 864e5); for (const w of WIEDER) if (alter >= w) e.faellig[String(w) as "1"] += n; }
    else if (r.art === "herkunft_zurueck" && (tag === "1" || tag === "7" || tag === "30")) z(k).zurueck[tag] += n; }
  return [...t.values()].sort((a, b) => b.konten - a.konten || b.besuche - a.besuche || a.kennung.localeCompare(b.kennung)); }
