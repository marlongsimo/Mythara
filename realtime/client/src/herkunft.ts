/*
 * Riftmere – Herkunftszählung im Spiel (server/src/herkunft.ts). Die Startseite legt die Kennung eines Werbelinks (?q=…) in den sessionStorage („rift_q“).
 * Bei der Anmeldung geht sie mit; ist das Konto neu, behält der Browser sie (localStorage „rift_herkunft“) bis Tag 30, um die Wiederkehr zu melden.
 * Antwortet der Server „weg“ (altes Konto oder Tag 30 vorbei), wird sie gelöscht. Kein Cookie, nichts von Dritten.
 */
const LS = "rift_herkunft", SS = "rift_q";
interface Stand { q: string; konto?: boolean; tage?: number[] }
/** Was bei der Anmeldung mitgeht (oder nichts) */
export function herkunftMeldung(): Stand | undefined {
  try { const l = localStorage.getItem(LS); if (l) { const s = JSON.parse(l) as Stand; if (s && typeof s.q === "string") return s; }
    const q = sessionStorage.getItem(SS); return q ? { q } : undefined; } catch { return undefined; } }
/** Antwort des Servers ({ t: "herkunft", q, konto?, tag?, weg? }) */
export function herkunftAntwort(m: { q?: unknown; konto?: unknown; tag?: unknown; weg?: unknown }): void {
  try { if (m.weg) { localStorage.removeItem(LS); sessionStorage.removeItem(SS); return; }
    const s = herkunftMeldung(); if (!s || s.q !== m.q) return; if (m.konto === true) s.konto = true;
    if (typeof m.tag === "number") s.tage = [...new Set([...(s.tage || []), m.tag])];
    if (s.konto) { localStorage.setItem(LS, JSON.stringify(s)); sessionStorage.removeItem(SS); } } catch { /* privat */ } }
