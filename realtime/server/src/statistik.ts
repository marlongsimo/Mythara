/*
 * Riftmere – Spielerstatistik fürs Balancing (#217, kleine erste Fassung, Entscheidung des Nutzers 01.12.; Migration 055).
 * Gezählt wird im Speicher, gebucht wird gebündelt: alle 5 Minuten ein Aufruf rpg_stat_buchen mit allen Zählern seit dem letzten Mal.
 * Klappt das nicht (Migration fehlt, Supabase weg), bleiben die Zähler im Speicher und gehen beim nächsten Mal mit.
 *  – Zähler je Tag (Berliner Datum): sieg/<gegner>, boss_sieg/<boss> (summe: Sekunden), tod/<gegner oder umgebung>, quest/<quest>, xp/<beruf oder skill> (summe: XP),
 *    aktiv/konto (einmal je Konto und Tag), aktiv/gast (je Gastverbindung)
 *  – je Konto und Tag unter einem Pseudonym: Spielzeit (s), XP je Beruf, Gerät. Pseudonym = SHA-256(Konto-Kennung | STAT_SALZ). Das Salz kommt nur aus der
 *    Umgebungsvariable STAT_SALZ des Servers (Render), nie aus einer Datei. Ohne Salz werden keine Spielerzeilen gebucht, nur die gebündelten Zähler.
 *  – Ladezeit je Einstieg (Gerät, Verbindung, Figur, Welt bereit in ms), ohne Kennung; auch von Gästen.
 *  – Bildzeiten (Migration 056) je Sitzung: Gerät, Grafik, Bildschirm, FPS, p95, Ruckler, längster Hänger, Top-3-Orte – mit zufälliger Sitzungskennung, ohne Konto.
 * Keine Namen, E-Mails, Chats oder IP-Adressen. Rohdaten (Spielerzeilen, Ladezeiten) löscht rpg_stat_aufraeumen nach 30 Tagen (einmal täglich aufgerufen).
 */
import { createHash } from "node:crypto";
import { MONSTER } from "../../shared/config";
import { BOSSE } from "../../shared/bosse";
import { QUESTS } from "../../shared/quests";
import { BERUFE } from "../../shared/berufe";
type Sb = (pfad: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) => Promise<unknown>;
export const FLUSH_MS = Number(process.env.STAT_FLUSH_MS) || 5 * 60 * 1000; /* STAT_FLUSH_MS nur für Tests */
const SALZ = (): string => process.env.STAT_SALZ || "";

/** heutiges Datum in Berlin (YYYY-MM-DD) */
export const statTag = (t = Date.now()): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
export const pseudonym = (nutzer: string): string => (SALZ() ? createHash("sha256").update(nutzer + "|" + SALZ()).digest("hex") : "");

interface Zaehler { tag: string; art: string; schluessel: string; anzahl: number; summe: number }
interface SpielerZeile { tag: string; pseudo: string; sekunden: number; xp: Record<string, number>; geraet?: string }
interface Ladezeit { tag: string; geraet: string; verbindung: number | null; figur: number | null; bereit: number | null }
let zaehler = new Map<string, Zaehler>(), zeilen = new Map<string, SpielerZeile>(), ladezeiten: Ladezeit[] = [];
const aktivHeute = new Set<string>(); let aktivTag = "";
/** laufende Sitzungen (Spielzeit wird beim Buchen und beim Abmelden angerechnet) */
const sitzungen = new Map<object, { nutzer: string; letzt: number; geraet?: string }>();

/** einen Zähler erhöhen (art: a–z und _, schluessel: Gegner, Quest, Beruf …) */
export function statZaehlen(art: string, schluessel: string, summe = 0, anzahl = 1, jetzt = Date.now()): void {
  if (!/^[a-z_]{1,30}$/.test(art)) return; const tag = statTag(jetzt), s = String(schluessel || "").slice(0, 80), k = tag + "|" + art + "|" + s;
  const z = zaehler.get(k) || { tag, art, schluessel: s, anzahl: 0, summe: 0 }; z.anzahl += anzahl; z.summe += Number(summe) || 0; zaehler.set(k, z); }
/* Widerspruch (Art. 21 DSGVO, rpg_stat_widerspruch): für diese Konten keine Spielerzeilen; vorhandene löscht statBuchen und hakt sie ab */
let widerspruch = new Set<string>();
function zeile(nutzer: string, jetzt: number): SpielerZeile | null { if (widerspruch.has(nutzer)) return null; const p = pseudonym(nutzer); if (!p) return null; const tag = statTag(jetzt), k = tag + "|" + p;
  let z = zeilen.get(k); if (!z) { z = { tag, pseudo: p, sekunden: 0, xp: {} }; zeilen.set(k, z); } return z; }
/** ein Konto (nutzer) oder ein Gast (null) ist da – Konten zählen einmal je Tag */
export function statAktiv(nutzer: string | null, jetzt = Date.now()): void { const tag = statTag(jetzt); if (tag !== aktivTag) { aktivTag = tag; aktivHeute.clear(); }
  if (!nutzer) { statZaehlen("aktiv", "gast", 0, 1, jetzt); return; } if (aktivHeute.has(nutzer)) return; aktivHeute.add(nutzer); statZaehlen("aktiv", "konto", 0, 1, jetzt); }
/** Sitzung eines Kontos beginnt (schluessel: die Verbindung) */
export function statSitzung(schluessel: object, nutzer: string, jetzt = Date.now()): void { statAktiv(nutzer, jetzt); sitzungen.set(schluessel, { nutzer, letzt: jetzt }); }
function zeitAnrechnen(s: { nutzer: string; letzt: number; geraet?: string }, jetzt: number): void { const sek = Math.max(0, Math.round((jetzt - s.letzt) / 1000)); s.letzt = jetzt;
  const z = zeile(s.nutzer, jetzt); if (!z) return; z.sekunden += sek; if (s.geraet) z.geraet = s.geraet; }
/** Sitzung endet: Spielzeit anrechnen */
export function statSitzungEnde(schluessel: object, jetzt = Date.now()): void { const s = sitzungen.get(schluessel); if (!s) return; sitzungen.delete(schluessel); zeitAnrechnen(s, jetzt); }
/** XP in einem Beruf oder Kampfskill (nutzer leer: nur gebündelt) */
export function statXp(nutzer: string, beruf: string, n: number, jetzt = Date.now()): void { if (!(n > 0) || nutzer.startsWith("admin:")) return; /* die Admin-Welt (eigener Spielstand) zählt nicht */ statZaehlen("xp", beruf, n, 1, jetzt);
  const z = nutzer ? zeile(nutzer, jetzt) : null; if (z) z.xp[beruf] = (z.xp[beruf] || 0) + n; }
const ms = (v: unknown): number | null => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n <= 600000 ? n : null; };
/** Ladezeit eines Einstiegs (der Browser meldet sie einmal); geraet „handy“ oder „rechner“. schluessel: die Verbindung (für das Gerät der Spielerzeile) */
export function statLadezeit(m: { geraet?: unknown; verbindung?: unknown; figur?: unknown; bereit?: unknown }, schluessel?: object, jetzt = Date.now()): boolean {
  const geraet = m.geraet === "handy" ? "handy" : m.geraet === "rechner" ? "rechner" : ""; if (!geraet) return false;
  const l = { tag: statTag(jetzt), geraet, verbindung: ms(m.verbindung), figur: ms(m.figur), bereit: ms(m.bereit) }; if (l.verbindung === null && l.figur === null && l.bereit === null) return false;
  if (ladezeiten.length < 5000) ladezeiten.push(l); const s = schluessel && sitzungen.get(schluessel); if (s) s.geraet = geraet; return true; }

/* Bildzeiten (Migration 056, Auftrag des Nutzers 02.12.): je Sitzung (zufällige Kennung des Browsers, kein Konto, kein Pseudonym) alle 2 Minuten und beim Verlassen */
export interface Bildzeit { tag: string; sitzung: string; geraet: string; klasse: string; gpu: string | null; breite: number | null; hoehe: number | null; dpr: number | null; bilder: number;
  fps: number | null; p95_ms: number | null; ueber33: number; ueber100: number; haenger_ms: number | null; orte: { ort: string; ruckler: number; bilder?: number }[] }
let bildzeiten: Bildzeit[] = [], ohne056 = false; const BILDZEIT_MAX = 3000;
/** Ruckler: ganze Zahl zwischen 0 und der Anzahl Bilder */
const kappe = (v: unknown, bilder: number): number => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(bilder, n)) : 0; };
const zahl = (v: unknown, max: number): number | null => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
/** Eine Bildzeit-Meldung des Browsers prüfen und vormerken (false: unbrauchbar). Je Verbindung höchstens eine je Minute (welt.ts) */
export function statBildzeit(m: Record<string, unknown>, jetzt = Date.now()): boolean {
  const sitzung = typeof m.sitzung === "string" && /^[0-9a-f]{16}$/.test(m.sitzung) ? m.sitzung : "", geraet = ["handy", "tablet", "rechner"].includes(String(m.geraet)) ? String(m.geraet) : "";
  const klasse = ["iphone", "ipad", "android", "desktop", "andere"].includes(String(m.klasse)) ? String(m.klasse) : "andere", bilder = Math.round(zahl(m.bilder, 1_000_000) ?? -1);
  if (!sitzung || !geraet || bilder < 1) return false;
  const gpu = typeof m.gpu === "string" && m.gpu.trim() ? m.gpu.replace(/[^A-Za-z0-9 ()[\],.+_\/:-]/g, "").trim().slice(0, 120) || null : null;
  const orte = (Array.isArray(m.orte) ? m.orte : []).slice(0, 3).map((o) => { const ruckler = Math.min(bilder, Math.round(zahl((o as { ruckler?: unknown }).ruckler, 1_000_000) ?? 0)), ob = zahl((o as { bilder?: unknown }).bilder, 1_000_000);
    return { ort: String((o as { ort?: unknown }).ort || "").replace(/[^a-z0-9_/]/gi, "").slice(0, 60), ruckler, ...(ob !== null ? { bilder: Math.min(bilder, Math.max(ruckler, Math.round(ob))) } : {}) }; }).filter((o) => o.ort && o.ruckler > 0); /* bilder: Bilder am Ort (für den Anteil, Migration 060) */
  const r = (v: unknown, max: number, nk = 0) => { const n = zahl(v, max); return n === null ? null : Number(n.toFixed(nk)); };
  const b: Bildzeit = { tag: statTag(jetzt), sitzung, geraet, klasse, gpu, breite: r(m.breite, 20000), hoehe: r(m.hoehe, 20000), dpr: r(m.dpr, 10, 2), bilder, fps: r(m.fps, 1000, 1),
    p95_ms: r(m.p95_ms, 600000, 1), ueber33: kappe(m.ueber33, bilder), ueber100: kappe(m.ueber100, bilder), haenger_ms: r(m.haenger_ms, 600000), orte };
  if (bildzeiten.length >= BILDZEIT_MAX) bildzeiten.shift(); bildzeiten.push(b); return true; }
/** Bildzeiten buchen (eigene Funktion aus Migration 056; fehlt sie, bleiben sie im Speicher – höchstens BILDZEIT_MAX) */
export async function statBildzeitBuchen(sb: Sb): Promise<boolean> { if (!bildzeiten.length) return true; const alt = bildzeiten; bildzeiten = [];
  try { await sb("/rest/v1/rpc/rpg_stat_bildzeit_buchen", { method: "POST", body: JSON.stringify({ p: alt }) }); ohne056 = false; return true; }
  catch (e) { const t = (e as Error).message; if (!ohne056) console.error(/PGRST202|404|bildzeit/.test(t) ? "Migration 056 fehlt noch: Bildzeiten bleiben im Speicher." : "Bildzeiten buchen: " + t); ohne056 = true;
    bildzeiten = [...alt, ...bildzeiten].slice(-BILDZEIT_MAX); return false; } }
/** nur für Tests */
export const statBildzeiten = (): Bildzeit[] => [...bildzeiten];

/** Was gebucht würde (für Tests und für statBuchen) */
export function statStand(jetzt = Date.now()): { tag: Zaehler[]; spieler: SpielerZeile[]; ladezeit: Ladezeit[] } {
  for (const s of sitzungen.values()) zeitAnrechnen(s, jetzt);
  return { tag: [...zaehler.values()], spieler: [...zeilen.values()].filter((z) => z.sekunden > 0 || Object.keys(z.xp).length), ladezeit: [...ladezeiten] }; }
let ohne055 = false, letztesAufraeumen = "", namenGebucht = false;
const SKILL_NAMEN: Record<string, string> = { geschick: "Geschick", staerke: "Stärke", fernkampf: "Fernkampf", magie: "Magie", lp: "Lebenspunkte", defense: "Verteidigung" };
/** Anzeigenamen für die Wache (einmal je Serverstart): Gegner (mit Boss), Quests, Berufe und Kampfskills */
export function statNamen(): { art: string; schluessel: string; name: string; boss?: boolean }[] {
  return [...Object.entries(MONSTER).map(([k, m]) => ({ art: "gegner", schluessel: k, name: String((m as { name?: string }).name || k), boss: Boolean(BOSSE[k] || (m as { boss?: unknown }).boss) })),
    { art: "gegner", schluessel: "umgebung", name: "Umgebung", boss: false },
    ...QUESTS.map((q) => ({ art: "quest", schluessel: q.id, name: q.titel })), ...BERUFE.map((b) => ({ art: "beruf", schluessel: b.id, name: b.name })),
    ...Object.entries(SKILL_NAMEN).map(([k, n]) => ({ art: "beruf", schluessel: k, name: n }))]; }
/** Alles seit dem letzten Mal buchen; schlägt es fehl, bleibt es im Speicher (zusammengeführt mit dem, was inzwischen dazukam) */
export async function statBuchen(sb: Sb, jetzt = Date.now()): Promise<boolean> {
  /* Widersprüche holen: diese Konten bekommen keine Spielerzeilen mehr, offene werden gelöscht und abgehakt */
  const loeschen: string[] = [], erledigt: string[] = [];
  try { const w = (await sb("/rest/v1/rpc/rpg_stat_widersprueche", { method: "POST", body: "{}" })) as { user_id: string; erledigt: boolean }[];
    if (Array.isArray(w)) { widerspruch = new Set(w.map((x) => x.user_id)); for (const x of w) if (!x.erledigt) { const ps = pseudonym(x.user_id); if (ps) loeschen.push(ps); erledigt.push(x.user_id); } } } catch { /* ohne Migration: wie bisher */ }
  if (loeschen.length) for (const [k, z] of zeilen) if (loeschen.includes(z.pseudo)) zeilen.delete(k);
  const p: ReturnType<typeof statStand> & { namen?: ReturnType<typeof statNamen>; loeschen?: string[]; erledigt?: string[] } = statStand(jetzt);
  if (!namenGebucht) p.namen = statNamen(); if (loeschen.length || erledigt.length) { p.loeschen = loeschen; p.erledigt = erledigt; }
  if (!p.tag.length && !p.spieler.length && !p.ladezeit.length && !p.namen && !erledigt.length) return true;
  const altZ = zaehler, altS = zeilen, altL = ladezeiten; zaehler = new Map(); zeilen = new Map(); ladezeiten = [];
  try { await sb("/rest/v1/rpc/rpg_stat_buchen", { method: "POST", body: JSON.stringify({ p }) }); ohne055 = false; namenGebucht = true;
    const tag = statTag(jetzt); if (letztesAufraeumen !== tag) { letztesAufraeumen = tag; await sb("/rest/v1/rpc/rpg_stat_aufraeumen", { method: "POST", body: "{}" }).catch((e) => console.error("Statistik aufräumen:", (e as Error).message)); }
    return true; }
  catch (e) { const t = (e as Error).message; if (!ohne055) console.error(/PGRST202|404|rpg_stat/.test(t) ? "Migration 055 fehlt noch: Statistik bleibt im Speicher." : "Statistik buchen: " + t); ohne055 = true;
    for (const [k, z] of altZ) { const n = zaehler.get(k); if (n) { n.anzahl += z.anzahl; n.summe += z.summe; } else zaehler.set(k, z); }
    for (const [k, z] of altS) { const n = zeilen.get(k); if (n) { n.sekunden += z.sekunden; for (const [b, x] of Object.entries(z.xp)) n.xp[b] = (n.xp[b] || 0) + x; n.geraet = n.geraet || z.geraet; } else zeilen.set(k, z); }
    ladezeiten = [...altL, ...ladezeiten].slice(-5000); if (zaehler.size > 20000) zaehler = new Map([...zaehler].slice(-20000)); return false; } }
/** Beim Start: alle 5 Minuten buchen. Zurück: Abschalten (Tests) */
export function statStarten(sb: Sb): () => void { if (!SALZ()) console.log("Statistik: ohne STAT_SALZ nur gebündelte Zähler (keine Spielerzeilen)");
  const t = setInterval(() => { void statBuchen(sb); void statBildzeitBuchen(sb); }, FLUSH_MS); return () => clearInterval(t); }
/** nur für Tests */
export function statZuruecksetzen(): void { bildzeiten = []; ohne056 = false; widerspruch = new Set(); namenGebucht = false; zaehler = new Map(); zeilen = new Map(); ladezeiten = []; sitzungen.clear(); aktivHeute.clear(); aktivTag = ""; ohne055 = false; letztesAufraeumen = ""; }
/** Wer hat den Helden getötet? Der nächste lebende Gegner, der ihn als Ziel hat (sonst der nächste in 6 Feldern, sonst „umgebung“) */
export function toeterVon(h: { id: number; x: number; y: number }, wesen: { held?: boolean; tot?: boolean; typ: string; zielId?: number; x: number; y: number }[]): string {
  const g = wesen.filter((w) => !w.held && !w.tot), d = (w: { x: number; y: number }) => Math.hypot(w.x - h.x, w.y - h.y);
  const z = g.filter((w) => w.zielId === h.id).sort((a, b) => d(a) - d(b))[0] || g.filter((w) => d(w) <= 6).sort((a, b) => d(a) - d(b))[0]; return z ? z.typ : "umgebung"; }
