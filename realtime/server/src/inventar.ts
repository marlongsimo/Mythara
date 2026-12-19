/*
 * Mythara Echtzeit – Inventar des eigenen Helden und Gegenstände am Boden (seit 22.11.2026). Der Server ist die einzige Wahrheit:
 * Der Browser bittet (anlegen, ablegen, fallen lassen, aufheben), der Server prüft, ändert und schickt das neue Inventar zurück.
 *
 * Inventar: je Konto im Arbeitsspeicher, geladen aus rpg_held.inventar (Migration 043; fehlt es, aus der Startwaffe), gespeichert über
 *   rpg_held_inventar_setzen (nur service_role) kurz nach jeder Änderung und beim Gehen. Form: { angelegt: {waffe, brust, nebenhand}, rucksack: [id | {g, n}, …], v }.
 *   Stapelbare Gegenstände (z. B. Splitter) liegen als {g, n} in einem Fach. v: Stand (2: Startausrüstung mit Rüstung zu Bogen und Stab; 3: feste Fächer, #220).
 *   #220: der Rucksack hat immer RUCKSACK_PLAETZE feste Fächer, ein leeres Fach ist null. Neues kommt ins erste freie Fach (nach dem Auffüllen
 *   von Stapeln), Herausnehmen lässt eine Lücke, Tauschen auf ein leeres Fach verschiebt. Ein Stand v2 (kompakte Liste) wird verlustfrei auf Fach 0 … n−1 gelegt.
 *   Übergang: dem Browser geht der Rucksack weiter kompakt (rucksack) und zusätzlich mit Lücken (faecher); Befehle nehmen fach (0 … 23) oder den alten Index i.
 * Boden: je Region (Weltfelder), nur im Arbeitsspeicher.
 *   Beute eines Gegners: 30 s nur für den, der den meisten Schaden gemacht hat (bei Gleichstand den letzten Schlag), dann 5 min für alle.
 *   Selbst fallen gelassen: 1 min nur für einen selbst, dann 10 min für alle. Danach verschwindet es.
 */
import { spielschalter } from "./spielschalter";
import { fortschrittLesen, periode, type Tat, type Fortschritt } from "./zeitaufgaben";
import { weltVonNutzer } from "./weltzuordnung";
import { teilAn, weltVonKennung, etappeFuer } from "../../shared/etappen";
import { statXp } from "./statistik";
import { PETS, petGegenstand } from "../../shared/pets";
import { ANKERHOLM } from "../../shared/ankerholm";
import type { LadungArt } from "../../shared/gegenstaende";
import { TOD, todAufteilen, type TodArt, type TodPlatz } from "../../shared/tod";
import { Wirkung, wirkungenPruefen, wirkungenAktiv, wirkungDazu } from "../../shared/wirkungen";
import { LADBAR, LADUNG_MAX, LADUNG_MAX_KERN, KERN_MERKER, WAFFE_LADEN, WAFFE_LADUNG_MAX } from "../../shared/splitterbinden";
import { aktiveSets } from "../../shared/gegenstaende";
import { GEGENSTAENDE, Platz, PLAETZE, ALLE_PLAETZE, RUCKSACK_PLAETZE, startAusruestung, Fach, fachG, fachN, fachD, Daten, datenPruefen, datenGleich, geladen, ablegbar, handelbar, anzeigeName } from "../../shared/gegenstaende";
import { berufeUmstellen, UMSTELLUNG_SCHMIEDEN, UMSTELLUNG_HANDWERKSTEILUNG } from "../../shared/berufe";
import { robeUmstellen, hatRobe } from "./umstellung_robe";
import { Startwaffe } from "../../shared/aussehen";
import { BANK_PLAETZE, BANK_MAX, BANK_REITER } from "../../shared/bank";
import { REISEKARTE, reiseTag, reiseMerker } from "../../shared/wegstein";
import { lagerscheinAn, SCHEIN_MAX, istSchein, scheinMoeglich } from "../../shared/lagerschein";
import { REISE_SCHMUCK, reiseRest, reiseDaten, reiseErlaubt, reiseAltDaten, UMSTELLUNG_REISE } from "../../shared/schmuck";
import { jagdStandPruefen, jagdAngebotePruefen, type JagdStand, type JagdAngebot } from "../../shared/jagd";
/** Etappe 1: Plätze, die man belegen darf – die sichtbaren, dazu Hals und Ring mit dem Schalter (Server-Umgebung SCHMUCK=an zum Testen); Hände und Füße noch nicht */
const platzOffen = (p: Platz, nutzer: string): boolean => (p === "hals" || p === "ring" ? teilAn(1, process.env.SCHMUCK, weltVonKennung(nutzer)) : p === "haende" || p === "fuesse" ? etappeFuer(2, nutzer) : PLAETZE.some((x) => x.id === p)); /* Etappen je Welt */ /* Etappe 1: Hals und Ring nach dem Schalter (Server-Umgebung SCHMUCK=an/aus schlägt ETAPPE1_AN) */

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export interface Inv { zeitaufgaben?: Fortschritt; angelegt: Partial<Record<Platz, string>>; /** Daten der angelegten Exemplare (Phase 5a: Ladungen der Waffe, gebunden) */ angelegtD?: Partial<Record<Platz, Daten>>; /** #220: immer RUCKSACK_PLAETZE Fächer, leer = null */ rucksack: (Fach | null)[]; v?: number; /** Bank (shared/bank.ts): [Gegenstand, Menge, Daten?] – stapelt bei gleichen Daten */ bank?: BankFach[]; /** Reiter der Bank: Gegenstand → 1 … BANK_REITER (fehlt = ohne Reiter) */ bankTabs?: Record<string, number>; /** #117: Platzhalter an – wer alles abhebt, behält das Feld (Menge 0) */ bankPlatzhalter?: boolean; /** XP der Berufe (Holzfällerei …), nur der Server schreibt */ berufe?: Record<string, number>; /** Ladungen (shared/splitterbinden.ts): Gegenstand → Zahl, z. B. { wegstein: 10 } – nicht am Gegenstand, damit Stapel und Bank einfach bleiben */ ladungen?: Record<string, number>; /** laufende Wirkungen (shared/wirkungen.ts, Phase 3b) */ wirkungen?: Wirkung[]; /** einmalige Umstellungen, die schon geschehen sind (shared/berufe.ts) */ merker?: string[];
  /** Räucherhütte (#102): ein laufender Auftrag – Rezept, Stück, fertig ab (ms) */ warten?: Warten;
  /** #170: gefundene Pets (shared/pets.ts, gebunden) und welches gerade folgt */ pets?: string[]; petAktiv?: string;
  /** Etappe 1 Jagdaufträge (shared/jagd.ts): der laufende Auftrag und die Jagdmarken (Konto-Zähler, kein Rucksackplatz) */ jagd?: JagdStand; jagdmarken?: number;
  /** 19.12.: feste Angebote je Jagdtafel (bis zur Annahme oder zum Neuwürfeln) */ jagdAngebote?: Record<string, JagdAngebot[]> }
/** Ein Auftrag an einer Station mit Wartezeit (Rezept.warten): die Zutaten sind schon genommen */
export interface Warten { r: string; n: number; fertig: number }
const INV_STAND = 3;
/** #220: Hilfen für den Rucksack mit festen Fächern */
const leererRucksack = (): (Fach | null)[] => Array.from({ length: RUCKSACK_PLAETZE }, () => null);
const gVon = (f: Fach | null | undefined): string => (f ? fachG(f) : ""), /** Etappe 1: wie gVon, aber ein Lagerschein zählt nicht (nicht benutzbar) */ nutzG = (f: Fach | null | undefined): string => (f && !istSchein(fachD(f)) ? fachG(f) : ""), nVon = (f: Fach | null | undefined): number => (f ? fachN(f) : 0);
const freiIn = (R: (Fach | null)[]): number => R.reduce((s, f) => s + (f ? 0 : 1), 0);
const istFach = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < RUCKSACK_PLAETZE;
/** Der Rucksack ohne Lücken (für ältere Browser) */
export const kompakt = (R: (Fach | null)[]): Fach[] => R.filter((f): f is Fach => Boolean(f));
/** Das Inventar so, wie es der Browser bekommt: rucksack kompakt (alter Browser), faecher mit Lücken (#220) */
export const invFuerBrowser = (i: Inv): Omit<Inv, "rucksack"> & { rucksack: Fach[]; faecher: (Fach | null)[] } => ({ ...i, rucksack: kompakt(i.rucksack), faecher: i.rucksack });
/** Alter Browser: Index i in der kompakten Liste → Fach (-1: gibt es nicht) */
export function kompaktZuFach(nutzer: string, i: unknown): number { const e = je.get(nutzer); if (!e || !Number.isInteger(i) || (i as number) < 0) return -1; let k = -1;
  for (let f = 0; f < e.inv.rucksack.length; f++) if (e.inv.rucksack[f] && ++k === i) return f; return -1; }
/** Fach aus einem Befehl: fach (neu) oder i (alter Browser, kompakter Index). -1: keins */
export function fachAusBefehl(nutzer: string, m: { fach?: unknown; i?: unknown }): number { return m.fach !== undefined ? (istFach(m.fach) ? (m.fach as number) : -1) : kompaktZuFach(nutzer, m.i); }
/** Ein Bankfach: Gegenstand, Menge und (Phase 5a) Daten je Exemplar */
export type BankFach = [string, number] | [string, number, Daten];
const dKopie = (d?: Daten): Daten | undefined => (d ? { ...d } : undefined);
/** Etappe 1: Daten ohne den Lagerschein-Merker (Bank, Einlösen) */
const ohneSchein = (d?: Daten): Daten | undefined => { if (!d || !d.schein) return d; const x: Daten = { ...d }; delete x.schein; return Object.keys(x).length ? x : undefined; };
/** Ladungen nur an Waffen ab Selten (Phase 5b) – sonst fallen sie weg */
const datenFuer = (g: string, d?: Daten): Daten | undefined => { if (!d) return undefined; const G = GEGENSTAENDE[g], x: Daten = { ...d }; if (x.ladungen && !(G && G.waffe && WAFFE_LADEN[G.seltenheit])) delete x.ladungen; if (!x.ladungen) delete x.ladungArt; /* #180: die Art geht mit der Ladung */ return Object.keys(x).length ? x : undefined; };
interface Eintrag { /** Sicherheit 16.12.: Fehlversuche beim Speichern in Folge (0 = zuletzt gespeichert) */ fehler?: number; inv: Inv; waffe: Startwaffe; /** Gründer-Pet: wann der Held angelegt wurde, ob er vor diesem Besuch schon in der Welt war (Inventar oder Quests gespeichert) */ heldAm?: string; warInWelt?: boolean; uhr?: ReturnType<typeof setTimeout>; /** laufendes Speichern (inventarFrisch wartet darauf) */ schreibt?: Promise<void>; hoerer: Set<(inv: Inv) => void> }
const je = new Map<string, Eintrag>(), laedt = new Map<string, Promise<Eintrag | null>>();
const kopie = (i: Inv): Inv => ({ ...(i.zeitaufgaben ? { zeitaufgaben: fortschrittLesen(i.zeitaufgaben) } : {}), angelegt: { ...i.angelegt }, ...(i.angelegtD ? { angelegtD: Object.fromEntries(Object.entries(i.angelegtD).map(([k, d]) => [k, { ...d }])) } : {}), rucksack: i.rucksack.map((f) => (f === null ? null : typeof f === "string" ? f : f.d ? { ...f, d: { ...f.d } } : { ...f })), v: i.v, ...(i.bank ? { bank: i.bank.map((b) => (b[2] ? [b[0], b[1], { ...b[2] }] : [b[0], b[1]]) as BankFach) } : {}), ...(i.bankTabs ? { bankTabs: { ...i.bankTabs } } : {}), ...(i.bankPlatzhalter ? { bankPlatzhalter: true } : {}), ...(i.berufe ? { berufe: { ...i.berufe } } : {}), ...(i.ladungen ? { ladungen: { ...i.ladungen } } : {}), ...(i.wirkungen ? { wirkungen: i.wirkungen.map((w) => ({ ...w, werte: { ...w.werte } })) } : {}), ...(i.merker ? { merker: [...i.merker] } : {}), ...(i.warten ? { warten: { ...i.warten } } : {}), ...(i.pets ? { pets: [...i.pets] } : {}), ...(i.petAktiv ? { petAktiv: i.petAktiv } : {}), ...(i.jagd ? { jagd: { ...i.jagd } } : {}), ...(i.jagdmarken ? { jagdmarken: i.jagdmarken } : {}), ...(i.jagdAngebote ? { jagdAngebote: Object.fromEntries(Object.entries(i.jagdAngebote).map(([t, L]) => [t, L.map((a) => ({ ...a, lohn: { ...a.lohn }, regionen: [...a.regionen] }))])) } : {}) });
/** Bank aus unbekannter Quelle prüfen: nur bekannte Gegenstände, ganze Mengen 1 … BANK_MAX, jeder Gegenstand einmal, höchstens BANK_PLAETZE */
function bankPruefen(roh: unknown): BankFach[] { const b: BankFach[] = []; if (!Array.isArray(roh)) return b;
  for (const f of roh) { if (!Array.isArray(f)) continue; const g = String(f[0]), n = Math.floor(Number(f[1])), d = ohneSchein(datenFuer(g, datenPruefen(f[2]))) /* in der Bank gibt es keine Lagerscheine */; if (!GEGENSTAENDE[g] || !(n >= 0)) continue;
    if (n === 0) { if (!b.some((x) => x[0] === g) && b.length < BANK_PLAETZE) b.push([g, 0]); continue; } /* #117: Platzhalter (Menge 0, ohne Daten) */
    { const p = b.findIndex((x) => x[0] === g && x[1] === 0); if (p >= 0) { b[p] = d ? [g, Math.min(BANK_MAX, n), d] : [g, Math.min(BANK_MAX, n)]; continue; } }
    const da = b.find((x) => x[0] === g && datenGleich(x[2], d)); if (da) da[1] = Math.min(BANK_MAX, da[1] + n); else if (b.length < BANK_PLAETZE) b.push(d ? [g, Math.min(BANK_MAX, n), d] : [g, Math.min(BANK_MAX, n)]); }
  return b; }

/** Inventar aus unbekannter Quelle prüfen: nur bekannte Gegenstände, jeder auf seinem Platz, höchstens RUCKSACK_PLAETZE im Rucksack */
export function invPruefen(roh: unknown, waffe: Startwaffe): Inv {
  try { roh = robeUmstellen(roh, RUCKSACK_PLAETZE, BANK_PLAETZE); } catch (x) { console.error("Trainingshose umstellen:", (x as Error).message); } /* 14.12.: Trainingsrobe → Trainingshose (umstellung_robe.ts); ein Fehler verhindert den Login nicht */
  const o = (roh && typeof roh === "object" ? roh : null) as { angelegt?: Record<string, unknown>; rucksack?: unknown[] } | null;
  if (!o || !o.angelegt || !Array.isArray(o.rucksack)) return { angelegt: startAusruestung(waffe), rucksack: leererRucksack(), v: INV_STAND, merker: [UMSTELLUNG_SCHMIEDEN, UMSTELLUNG_HANDWERKSTEILUNG, UMSTELLUNG_REISE] }; /* neuer Held: nichts umzustellen */
  const angelegt: Partial<Record<Platz, string>> = {}, angelegtD: Partial<Record<Platz, Daten>> = {}, rohD = ((o as { angelegtD?: unknown }).angelegtD || {}) as Record<string, unknown>;
  for (const id of ALLE_PLAETZE) { const g = o.angelegt[id]; if (typeof g === "string" && GEGENSTAENDE[g] && GEGENSTAENDE[g].platz === id) { /* Etappe 1: auch Hals und Ring bleiben erhalten, wenn der Schalter wieder aus ist */ angelegt[id] = g; const d = datenFuer(g, datenPruefen(rohD[id])); if (d) angelegtD[id] = d; } }
  const fachAus = (f: unknown): Fach | null => { const g = typeof f === "string" ? f : f && typeof f === "object" ? String((f as { g?: unknown }).g) : "", G = GEGENSTAENDE[g]; if (!G) return null;
    const d = typeof f === "string" ? undefined : datenFuer(g, datenPruefen((f as { d?: unknown }).d)); /* Phase 5a: Daten je Exemplar bleiben erhalten */
    if (d && d.schein && !scheinMoeglich(g, d)) delete d.schein; /* Etappe 1: nur Erlaubtes bleibt Schein */
    const grenze = d && d.schein ? SCHEIN_MAX : G.stapel;
    if (grenze) { const n = Math.max(1, Math.min(grenze, Math.floor(Number(typeof f === "string" ? 1 : (f as { n?: unknown }).n) || 1))); return d && Object.keys(d).length ? { g, n, d } : { g, n }; } return d && Object.keys(d).length ? { g, n: 1, d } : g; };
  /* #220: ab v3 liegt jedes Ding in seinem Fach (null = leer); ein älterer Stand ist eine kompakte Liste und kommt auf Fach 0 … n−1. Was keinen eigenen Platz hat, kommt ins erste freie Fach */
  const v0 = Number((o as { v?: unknown }).v) || 1, rucksack = leererRucksack(), uebrig: Fach[] = [];
  o.rucksack.forEach((f, k) => { const x = f === null || f === undefined ? null : fachAus(f); if (!x) return; if (v0 >= 3 && k < RUCKSACK_PLAETZE && !rucksack[k]) rucksack[k] = x; else uebrig.push(x); });
  for (const x of uebrig) { const p = rucksack.indexOf(null); if (p < 0) break; rucksack[p] = x; }
  /* Zweihandwaffe und Nebenhand zugleich (alter Stand, z. B. Bogen mit Schild): die Nebenhand kommt in den Rucksack – passt sie nicht hinein, bleibt sie, wo sie war */
  { const p = rucksack.indexOf(null); if (angelegt.waffe && angelegt.nebenhand && GEGENSTAENDE[angelegt.waffe].zweihand && p >= 0) { const d = angelegtD.nebenhand; rucksack[p] = d ? { g: angelegt.nebenhand, n: 1, d } : angelegt.nebenhand; delete angelegt.nebenhand; delete angelegtD.nebenhand; } }
  const inv: Inv = { angelegt, ...(Object.keys(angelegtD).length ? { angelegtD } : {}), rucksack, v: v0 };
  { const bank = bankPruefen((o as { bank?: unknown }).bank); if (bank.length) inv.bank = bank; if ((o as { bankPlatzhalter?: unknown }).bankPlatzhalter === true) inv.bankPlatzhalter = true;
    const t = (o as { bankTabs?: unknown }).bankTabs; if (t && typeof t === "object" && bank.length) { const tabs: Record<string, number> = {};
      for (const [g, v] of Object.entries(t as Record<string, unknown>)) { const n = Math.floor(Number(v)); if (bank.some((b) => b[0] === g) && n >= 1 && n <= BANK_REITER) tabs[g] = n; }
      if (Object.keys(tabs).length) { inv.bankTabs = tabs; reiterOrdnen(inv); } } }
  { const b = (o as { berufe?: unknown }).berufe; if (b && typeof b === "object") { const be: Record<string, number> = {}; for (const [k, v] of Object.entries(b as Record<string, unknown>)) { const n = Math.floor(Number(v)); if (/^[a-z]{3,20}$/.test(k) && n > 0) be[k] = Math.min(200_000_000, n); } if (Object.keys(be).length) inv.berufe = be; } }
  { const l = (o as { ladungen?: unknown }).ladungen; if (l && typeof l === "object") { const la: Record<string, number> = {}; for (const [k, v] of Object.entries(l as Record<string, unknown>)) { const n = Math.floor(Number(v)); if ((LADBAR as readonly string[]).includes(k) && n > 0) la[k] = Math.min(LADUNG_MAX_KERN, n); } if (Object.keys(la).length) inv.ladungen = la; } }
  { const w = wirkungenAktiv(wirkungenPruefen((o as { wirkungen?: unknown }).wirkungen)); if (w.length) inv.wirkungen = w; }
  { const w = (o as { warten?: Record<string, unknown> }).warten; if (w && typeof w === "object" && typeof w.r === "string" && /^[a-z0-9_]{1,40}$/.test(w.r) && Number(w.n) >= 1 && Number.isFinite(Number(w.fertig))) inv.warten = { r: w.r, n: Math.min(1000, Math.floor(Number(w.n))), fertig: Number(w.fertig) }; } /* Räucherhütte */
  { const p = (o as { pets?: unknown }).pets, a = (o as { petAktiv?: unknown }).petAktiv; /* #170: nur bekannte Pets, jedes einmal */
    if (Array.isArray(p)) { const l = [...new Set(p.filter((x): x is string => typeof x === "string" && x in PETS))]; if (l.length) { inv.pets = l; if (typeof a === "string" && l.includes(a)) inv.petAktiv = a; } } }
  const fortschritt = fortschrittLesen((o as { zeitaufgaben?: unknown }).zeitaufgaben);
  if (Object.keys(fortschritt).length) inv.zeitaufgaben = fortschritt;
  { const j = jagdStandPruefen((o as { jagd?: unknown }).jagd), m = Math.floor(Number((o as { jagdmarken?: unknown }).jagdmarken)); if (j) inv.jagd = j; if (m > 0) inv.jagdmarken = Math.min(1e7, m); const A = jagdAngebotePruefen((o as { jagdAngebote?: unknown }).jagdAngebote); if (A) inv.jagdAngebote = A; } /* Etappe 1: Jagdaufträge */
  /* Einmalige Umstellung der Berufe (shared/berufe.ts): Schmieden startet mit dem Stand des Handwerks – mit Merker, damit es nur einmal geschieht */
  { const m = (o as { merker?: unknown }).merker, merker = Array.isArray(m) ? m.filter((x): x is string => typeof x === "string" && /^[a-z0-9_]{1,30}$/.test(x)).slice(0, 50) : [];
    const u = berufeUmstellen(inv.berufe || {}, merker); if (Object.keys(u.berufe).length) inv.berufe = u.berufe; inv.merker = u.merker; }
  /* Nutzer 16.12.: Reise-Schmuck ohne Merker ist ab jetzt leer – alte Stücke einmal auf voll mit Bestandsschutz (shared/schmuck.ts UMSTELLUNG_REISE) */
  if (!(inv.merker || []).includes(UMSTELLUNG_REISE)) {
    inv.rucksack = inv.rucksack.map((f) => { if (!f) return f; const g = fachG(f); if (!REISE_SCHMUCK[g]) return f; const d = reiseAltDaten(g, fachD(f)); return d === fachD(f) ? f : { g, n: fachN(f), d: d! }; });
    for (const [p, g] of Object.entries(inv.angelegt) as [Platz, string][]) if (g && REISE_SCHMUCK[g]) { const D = inv.angelegtD || {}, d = reiseAltDaten(g, D[p]); if (d !== D[p]) inv.angelegtD = { ...D, [p]: d! }; }
    if (inv.bank) inv.bank = inv.bank.map((b) => { if (!REISE_SCHMUCK[b[0]] || b[1] === 0) return b; const d = reiseAltDaten(b[0], b[2]); return d === b[2] ? b : [b[0], b[1], d!]; });
    inv.merker = [...(inv.merker || []), UMSTELLUNG_REISE]; }
  if (v0 < 2) { /* Startausrüstung erweitert (Rüstung zu Bogen und Stab): einmal nachreichen, wenn der Platz frei ist und sie nirgends liegt – nur für Stände vor v2 (v2 → v3 ändert nur die Fächer) */
    for (const [platz, g] of Object.entries(startAusruestung(waffe)) as [Platz, string][]) if (!inv.angelegt[platz] && !inv.rucksack.some((f) => gVon(f) === g)) inv.angelegt[platz] = g; }
  inv.v = INV_STAND;
  return inv;
}
/** #190: Schalter Ankerholm (shared/ankerholm.ts); ANKERHOLM=1 schaltet ihn zum Testen ein, ANKERHOLM=0 aus (ältere Tests mit neuen Figuren ohne Insel) */
export const ankerholmAn = (): boolean => process.env.ANKERHOLM === "0" ? false : ANKERHOLM.an || process.env.ANKERHOLM === "1";
/** #190: wirklich neu – noch kein Inventar, keine Quests, keine Kampf-XP (ein alter Held ohne gespeichertes Inventar bleibt, wo er ist) */
function ganzNeu(r: Record<string, unknown>): boolean { const q = r.quests; if (q && typeof q === "object" && Object.keys(q as object).length) return false;
  return ["skill_geschick", "skill_staerke", "skill_fernkampf", "skill_magie", "skill_lp", "skill_defense"].every((k) => !Number(r[k])); }
/** #190 (Quest „nehmen“): wie viele davon im Rucksack und angelegt */
export function anzahlMitAngelegt(nutzer: string, g: string): number { const e = je.get(nutzer); return e ? anzahlVon(nutzer, g) + Object.values(e.inv.angelegt).filter((x) => x === g).length : 0; }
/** #190: einen Gegenstand abgeben – aus dem Rucksack, sonst vom Körper (angelegt). Zurück: ob es ihn gab */
export function abgebenAuchAngelegt(sb: Sb, nutzer: string, g: string): boolean { if (abgeben(sb, nutzer, g)) return true; const e = je.get(nutzer); if (!e) return false;
  const p = (Object.keys(e.inv.angelegt) as Platz[]).find((k) => e.inv.angelegt[k] === g); if (!p) return false; delete e.inv.angelegt[p]; if (e.inv.angelegtD) delete e.inv.angelegtD[p]; geaendert(sb, nutzer, e); return true; }
/** Das Inventar eines Kontos laden (einmal; danach aus dem Arbeitsspeicher). null: das Konto hat noch keinen eigenen Helden */
export function inventarLaden(sb: Sb, nutzer: string): Promise<Eintrag | null> {
  const da = je.get(nutzer); if (da) return Promise.resolve(da); const l = laedt.get(nutzer); if (l) return l;
  const p = (sb(`/rest/v1/rpg_held?user_id=eq.${nutzer}&select=*`) as Promise<({ waffe: string; inventar?: unknown } & Record<string, unknown>)[]>).then((z) => {
    const r = z && z[0]; if (!r || !["schwert", "bogen", "stab"].includes(String(r.waffe))) return null; const waffe = r.waffe as Startwaffe;
    const e: Eintrag = { inv: invPruefen(r.inventar, waffe), waffe, hoerer: new Set(), heldAm: typeof r.created_at === "string" ? r.created_at : undefined,
      warInWelt: Boolean(r.inventar) || Boolean(r.quests && typeof r.quests === "object" && Object.keys(r.quests as object).length) };
    if (!r.inventar && ankerholmAn() && ganzNeu(r)) e.inv = { angelegt: {}, rucksack: leererRucksack(), v: INV_STAND, merker: [UMSTELLUNG_SCHMIEDEN, UMSTELLUNG_HANDWERKSTEILUNG, ANKERHOLM.merker, UMSTELLUNG_REISE] }; /* #190: neue Figur – Start auf Ankerholm, ohne Waffe */ je.set(nutzer, e); if (petNachreichen(e)) merken(sb, nutzer, e); else { let robe = false; try { robe = hatRobe(r.inventar); } catch { /* egal */ } if (robe) merken(sb, nutzer, e); } /* 14.12.: umgestelltes Inventar gleich sichern */ /* #170: früher gefundene Pets als Gegenstand */ if (!r.inventar || (Number((r.inventar as { v?: unknown }).v) || 1) < INV_STAND) merken(sb, nutzer, e); return e; })
    .catch((x) => { console.error("Inventar laden:", (x as Error).message); return null; }).finally(() => laedt.delete(nutzer));
  laedt.set(nutzer, p); return p; }
/** Gründer-Pet: Angaben zum Helden aus dem Laden (oder null) */
export function heldAngaben(nutzer: string): { heldAm?: string; warInWelt: boolean } | null { const e = je.get(nutzer); return e ? { heldAm: e.heldAm, warInWelt: !!e.warInWelt } : null; }
/** Admin-Welt (Migration 061): Inventar aus dem Speicher nehmen – gibt den aktuellen Stand zurück (ohne zu sichern); beim nächsten inventarLaden kommt es neu aus dem Stand */
export function inventarVergessen(nutzer: string): Inv | null { const e = je.get(nutzer); if (!e) return null; if (e.uhr) clearTimeout(e.uhr); je.delete(nutzer); return e.inv; }
/** Das geladene Inventar (Kopie) oder null */
/** Etappe 2 (Skilling-Bosse): Vorteil der angelegten Teile im Beruf – xpMal: je Teil +0,5 % XP; stufen: unsichtbare Stufen mit dem ganzen Set (nur beim Schlag). Nur in Welten mit Etappe 2 */
export function berufVorteil(nutzer: string, beruf: string): { xpMal: number; stufen: number } {
  const e = je.get(nutzer); if (!e || !etappeFuer(2, nutzer)) return { xpMal: 1, stufen: 0 }; const ids = Object.values(e.inv.angelegt) as string[];
  const anteil = ids.reduce((a, id) => a + (GEGENSTAENDE[id] && GEGENSTAENDE[id].berufXp && GEGENSTAENDE[id].berufXp!.beruf === beruf ? GEGENSTAENDE[id].berufXp!.anteil : 0), 0);
  return { xpMal: 1 + anteil, stufen: aktiveSets(ids).reduce((a, st) => a + (st.berufStufen && st.berufStufen.beruf === beruf ? st.berufStufen.plus : 0), 0) }; }
export function inventarVon(nutzer: string): Inv | null { const e = je.get(nutzer); return e ? kopie(e.inv) : null; }
/** Bei jeder Änderung Bescheid bekommen (Welt-Verbindung schickt es dem Browser, das Kampfgebiet setzt die Kampfwerte neu). Zurück: abmelden */
export function inventarHoeren(nutzer: string, f: (inv: Inv) => void): () => void { const e = je.get(nutzer); if (!e) return () => {}; e.hoerer.add(f); return () => { e.hoerer.delete(f); }; }
function geaendert(sb: Sb, nutzer: string, e: Eintrag) { petPruefen(e); for (const f of e.hoerer) try { f(kopie(e.inv)); } catch (x) { console.error("Inventar-Hörer:", (x as Error).message); } merken(sb, nutzer, e); }
/** Speichern kurz nach der letzten Änderung (mehrere schnelle Änderungen = ein Speichern) */
function merken(sb: Sb, nutzer: string, e: Eintrag) { if (e.uhr) clearTimeout(e.uhr); e.uhr = setTimeout(() => { e.uhr = undefined; void speichern(sb, nutzer, e); }, 1500); }
/** Sicherheit 16.12. (Speichern): Schreibvorgänge eines Kontos laufen der Reihe nach (ein älterer Stand überschreibt nie einen neueren – jeder schreibt den
 *  Stand, der beim Schreiben im Speicher ist), und ein fehlgeschlagenes Speichern wird mit wachsender Pause wiederholt, bis es klappt (höchstens SPEICHERN_VERSUCHE). */
export const SPEICHERN_VERSUCHE = 6, SPEICHERN_PAUSE_MS = Number(process.env.SPEICHERN_PAUSE_MS) || 2000;
async function speichern(sb: Sb, nutzer: string, e: Eintrag) { const vorher = e.schreibt;
  const p = (async () => { if (vorher) await vorher.catch(() => undefined); return speichernJetzt(sb, nutzer, e); })(); e.schreibt = p.then(() => undefined);
  const ich = e.schreibt; try { await p; } finally { if (e.schreibt === ich) e.schreibt = undefined; } }
async function speichernJetzt(sb: Sb, nutzer: string, e: Eintrag): Promise<boolean> {
  try { await sb("/rest/v1/rpc/rpg_held_inventar_setzen", { method: "POST", body: JSON.stringify({ p_user: nutzer, p_inventar: e.inv }) }); e.fehler = 0; return true; }
  catch (x) { e.fehler = (e.fehler || 0) + 1; console.error(`Inventar nicht gespeichert (Versuch ${e.fehler}):`, (x as Error).message);
    if (e.fehler < SPEICHERN_VERSUCHE && !e.uhr) e.uhr = setTimeout(() => { e.uhr = undefined; void speichern(sb, nutzer, e); }, SPEICHERN_PAUSE_MS * 2 ** (e.fehler - 1)); /* erneut versuchen */
    return false; } }
/** Jetzt speichern (beim Gehen) */
/** #209 Update: alle gemerkten Inventare sofort speichern (vor dem Trennen). Zurück: wie viele */
export async function inventareAlleSichern(sb: Sb): Promise<number> { const offen = [...je.entries()].filter(([, e]) => e.uhr); for (const [, e] of offen) { clearTimeout(e.uhr); e.uhr = undefined; }
  await Promise.all(offen.map(([n, e]) => speichern(sb, n, e).catch((x) => console.error("Inventar sichern (Update):", (x as Error).message)))); return offen.length; }
/** Tod und Weltwechsel (07.12.): beim Betreten einer Welt das Inventar frisch aus dem Konto lesen – erst Ausstehendes sichern bzw. laufendes Schreiben abwarten.
 *  So kann kein Server mit altem Stand (andere Welt, anderer Prozess) gefallene oder gehandelte Sachen zurückschreiben. Hört hier noch jemand zu (Kampfzone), bleibt der Stand. */
export async function inventarFrisch(sb: Sb, nutzer: string): Promise<void> { const e = je.get(nutzer); if (!e) return;
  if (e.uhr) { clearTimeout(e.uhr); e.uhr = undefined; await speichern(sb, nutzer, e); } else if (e.schreibt) await e.schreibt.catch(() => undefined);
  if (je.get(nutzer) === e && !e.hoerer.size && !e.uhr && !e.fehler) je.delete(nutzer); } /* Sicherheit 16.12.: ungespeichert bleibt der Stand im Speicher */
export function inventarSichern(sb: Sb, nutzer: string): void { const e = je.get(nutzer); if (!e || !e.uhr) return; clearTimeout(e.uhr); e.uhr = undefined; void speichern(sb, nutzer, e); }

/* ───────── Aktionen (Rückgabe: Fehlertext für den Spieler oder null) ───────── */
/** Anlegen aus Fach i (#220: das Abgelegte kommt in dieses Fach; was zusätzlich weg muss – Nebenhand bei Zweihand –, ins erste freie; ein Schild legt die Zweihandwaffe in sein Fach) */
export function anlegen(sb: Sb, nutzer: string, i: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; const R = e.inv.rucksack, f = istFach(i) ? R[i] : null, g = gVon(f), G = g ? GEGENSTAENDE[g] : null; if (!f || !g || !G) return "Diesen Gegenstand gibt es im Rucksack nicht.";
  if (istSchein(fachD(f))) return "Einen Lagerschein kannst du nicht anlegen – löse ihn an der Bank ein."; /* Etappe 1 */
  if (!G.platz || !platzOffen(G.platz, nutzer)) return "Das kann man nicht anlegen."; /* Etappe 1: Hals und Ring erst mit dem Schalter */
  /* Zweihänder und Speer belegen auch die Nebenhand; ein Schild bei angelegter Zweihandwaffe legt die Waffe ab. Was weg muss, kommt in den Rucksack. */
  const W = e.inv.angelegt.waffe, wegPlatz: Platz | null = G.zweihand && e.inv.angelegt.nebenhand ? "nebenhand" : G.platz === "nebenhand" && W && GEGENSTAENDE[W] && GEGENSTAENDE[W].zweihand ? "waffe" : null;
  const alt = e.inv.angelegt[G.platz], frei = freiIn(R) + (alt ? 0 : 1); /* freie Fächer, nachdem f sein Fach verlassen hat und alt hineingelegt ist */
  if (wegPlatz && frei < 1) return "Der Rucksack ist voll.";
  const D = e.inv.angelegtD || (e.inv.angelegtD = {}), alsFach = (x: string, d?: Daten): Fach => (d ? { g: x, n: 1, d } : x), dNeu = fachD(f);
  R[i] = alt ? alsFach(alt, D[G.platz]) : null;
  if (wegPlatz) { R[R[i] === null ? i : R.indexOf(null)] = alsFach(e.inv.angelegt[wegPlatz]!, D[wegPlatz]); delete e.inv.angelegt[wegPlatz]; delete D[wegPlatz]; }
  e.inv.angelegt[G.platz] = g; if (dNeu) D[G.platz] = { ...dNeu }; else delete D[G.platz]; if (!Object.keys(D).length) delete e.inv.angelegtD; geaendert(sb, nutzer, e); return null; }
export function ablegen(sb: Sb, nutzer: string, platz: string): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; if (!Object.prototype.hasOwnProperty.call(e.inv.angelegt, platz)) return "Dort ist nichts angelegt."; /* Sicherheit 16.12.: keine Namen wie „constructor“ */ const g = e.inv.angelegt[platz as Platz]; if (!g) return "Dort ist nichts angelegt.";
  const p = e.inv.rucksack.indexOf(null); if (p < 0) return "Der Rucksack ist voll."; const d = e.inv.angelegtD && e.inv.angelegtD[platz as Platz]; delete e.inv.angelegt[platz as Platz];
  if (e.inv.angelegtD) { delete e.inv.angelegtD[platz as Platz]; if (!Object.keys(e.inv.angelegtD).length) delete e.inv.angelegtD; } e.inv.rucksack[p] = d ? { g, n: 1, d } : g; geaendert(sb, nutzer, e); return null; }
/** Ein ganzes Fach aus dem Rucksack nehmen (zum Fallenlassen; ein Stapel als Ganzes). Zurück: Gegenstand und Anzahl oder null */
/** Rucksack umsortieren (ziehen, #220): Fach i mit Fach j tauschen – ist j leer, wandert der Gegenstand dorthin und i wird frei. Zurück: Fehlertext oder null */
export function tauschen(sb: Sb, nutzer: string, i: number, j: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; const R = e.inv.rucksack;
  if (!istFach(i) || !istFach(j) || !R[i]) return "Dieses Fach gibt es nicht."; if (i === j) return null;
  [R[i], R[j]] = [R[j], R[i]]; geaendert(sb, nutzer, e); return null; }
/** Alter Browser (kompakte Liste): i, j sind Indizes der Liste ohne Lücken; j hinter dem letzten = ans Ende (ins erste freie Fach hinter dem letzten belegten) */
export function tauschenKompakt(sb: Sb, nutzer: string, i: number, j: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; const R = e.inv.rucksack, a = kompaktZuFach(nutzer, i);
  if (a < 0 || !Number.isInteger(j) || j < 0 || j >= RUCKSACK_PLAETZE) return "Dieses Fach gibt es nicht."; let b = kompaktZuFach(nutzer, j);
  if (b < 0) { let letzt = -1; R.forEach((f, k) => { if (f) letzt = k; }); b = R.indexOf(null, letzt + 1); if (b < 0) b = R.indexOf(null); if (b < 0) return null; }
  return tauschen(sb, nutzer, a, b); }
export function herausnehmen(sb: Sb, nutzer: string, i: number): { g: string; n: number; d?: Daten } | { fehler: string } | null { const e = je.get(nutzer); if (!e) return null; const f = istFach(i) ? e.inv.rucksack[i] : null; if (!f) return null;
  if (!ablegbar(fachG(f), fachD(f))) return { fehler: "Eine geladene Waffe kannst du nicht ablegen. Entlade sie am Bindestein." }; /* Kanon (Phase 5b) */
  e.inv.rucksack[i] = null; /* #220: die Lücke bleibt */ geaendert(sb, nutzer, e); const d = fachD(f); return d ? { g: fachG(f), n: fachN(f), d: { ...d } } : { g: fachG(f), n: fachN(f) }; }
/** In den Rucksack legen, so viele wie Platz ist – Stapelbares auf vorhandene Stapel, sonst je Gegenstand ein Fach. Zurück: wie viele genommen wurden */
/** Einlegen ohne Meldung (Stapel auffüllen, dann freie Fächer). Zurück: wie viele hineinpassten */
/** d: Daten je Exemplar (Phase 5a) – gestapelt wird nur mit gleichen Daten, Geladenes nie */
function einlegen(e: Eintrag, g: string, n: number, d0?: Daten): number { const G = GEGENSTAENDE[g]; if (!G || n < 1) return 0; let rest = n; const d = datenFuer(g, d0), mit = (x: Fach) => (d ? { ...(x as object), d: { ...d } } as Fach : x);
  const R = e.inv.rucksack; /* #220: Stapel auffüllen, dann das erste freie Fach */
  const grenze = istSchein(d) ? SCHEIN_MAX : G.stapel; /* Etappe 1: ein Lagerschein stapelt auch, was sonst nicht stapelt */
  if (grenze && !geladen(d)) { for (const f of R) if (f && typeof f !== "string" && f.g === g && f.n < grenze && datenGleich(f.d, d)) { const k = Math.min(rest, grenze - f.n); f.n += k; rest -= k; if (!rest) break; }
    for (let p = R.indexOf(null); rest > 0 && p >= 0; p = R.indexOf(null, p + 1)) { const k = Math.min(rest, grenze); R[p] = mit({ g, n: k }); rest -= k; } }
  else for (let p = R.indexOf(null); rest > 0 && p >= 0; p = R.indexOf(null, p + 1)) { R[p] = d ? { g, n: 1, d: { ...d } } : g; rest--; }
  return n - rest; }
export function aufnehmen(sb: Sb, nutzer: string, g: string, n: number, melden = true, d?: Daten): number { const e = je.get(nutzer); if (!e || !GEGENSTAENDE[g] || n < 1) return 0;
  const k = einlegen(e, g, n, d); if (k && melden) geaendert(sb, nutzer, e); if (k) for (const f of AUFGENOMMEN) f(nutzer, g, k); return k; }
/** Bedingungen für Drop-Rolls (config.ts MonsterDef.drops nur), eingetragen von den Quests: „einsteigerquest“ – Quest 01 läuft (quests.ts) */
export const BEDINGUNGEN = new Map<string, (nutzer: string) => boolean>();
BEDINGUNGEN.set("etappe1", (nutzer) => etappeFuer(1, nutzer)); /* Etappen je Welt: Etappe-1-Beute (config.ts „nur: etappe1“) nur, wo Etappe 1 an ist */
BEDINGUNGEN.set("etappe2", (nutzer) => etappeFuer(2, nutzer)); /* Etappe 2 je Welt: Beute „nur: etappe2“ */
export function bedingungErfuellt(nutzer: string, name: string): boolean { const f = BEDINGUNGEN.get(name); return Boolean(f && nutzer && f(nutzer)); }
/** Wer erfahren will, was jemand in den Rucksack bekommt (Quests: das Schriftstück) */
export const AUFGENOMMEN: ((nutzer: string, g: string, n: number) => void)[] = [];
/** Trägt er diesen Gegenstand im Rucksack? */
export function hat(nutzer: string, g: string): boolean { const e = je.get(nutzer); return Boolean(e && e.inv.rucksack.some((f) => nutzG(f) === g)); }
/** Einen Gegenstand aus dem Rucksack abgeben (Quest: Beweis übergeben). Zurück: ob es ihn gab */
export function abgeben(sb: Sb, nutzer: string, g: string): boolean { const e = je.get(nutzer); if (!e) return false; const i = e.inv.rucksack.findIndex((f) => nutzG(f) === g); if (i < 0) return false; /* Lagerscheine gibt man nicht ab */
  const f = e.inv.rucksack[i]!; if (typeof f !== "string" && f.n > 1) f.n--; else e.inv.rucksack[i] = null; geaendert(sb, nutzer, e); return true; }

/** Reisekarte (#102): ist der freie Sprung heute noch frei (Karte im Rucksack oder angelegt)? */
export function reisekarteFrei(nutzer: string, tag = reiseTag()): boolean { const e = je.get(nutzer); return Boolean(e && besitzt(nutzer).includes(REISEKARTE) && !(e.inv.merker || []).includes(reiseMerker(tag))); }
/** Den freien Sprung von heute verbrauchen (ältere Merker der Reisekarte gehen). Zurück: ob er frei war */
export function reisekarteNutzen(sb: Sb, nutzer: string, tag = reiseTag()): boolean { const e = je.get(nutzer); if (!e || !reisekarteFrei(nutzer, tag)) return false;
  e.inv.merker = [...(e.inv.merker || []).filter((m) => !m.startsWith("reisekarte_")), reiseMerker(tag)]; geaendert(sb, nutzer, e); return true; }
/** Räucherhütte (#102): der laufende Auftrag (oder null) */
export function wartenVon(nutzer: string): Warten | null { const e = je.get(nutzer); return e && e.inv.warten ? { ...e.inv.warten } : null; }
/** Auftrag setzen (null: abgeholt) – gespeichert wie der Rucksack */
export function wartenSetzen(sb: Sb, nutzer: string, w: Warten | null): void { const e = je.get(nutzer); if (!e) return; if (w) e.inv.warten = { ...w }; else delete e.inv.warten; geaendert(sb, nutzer, e); }
/** Wie viele davon im Rucksack liegen (alle Fächer zusammen) */
export function anzahlVon(nutzer: string, g: string): number { const e = je.get(nutzer); return e ? e.inv.rucksack.reduce((n, f) => n + (nutzG(f) === g ? nVon(f) : 0), 0) : 0; } /* Lagerscheine zählen nicht (nicht benutzbar) */
/** Passt ein weiteres Stück davon in den Rucksack? */
export function platzFuer(nutzer: string, g: string): boolean { const e = je.get(nutzer), G = GEGENSTAENDE[g]; if (!e || !G) return false;
  return e.inv.rucksack.includes(null) || Boolean(G.stapel && e.inv.rucksack.some((f) => f && typeof f !== "string" && f.g === g && !f.d && f.n < G.stapel!)); }
/** Bezahlen (Schiffslinien): n Stück der Währung aus dem Rucksack nehmen – alles oder nichts. Zurück: Fehlertext oder null */
export function bezahlen(sb: Sb, nutzer: string, waehrung: string, n: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; const hat = anzahlVon(nutzer, waehrung);
  if (hat < n) return `Dafür fehlen dir ${n - hat} ${GEGENSTAENDE[waehrung] ? GEGENSTAENDE[waehrung].name : waehrung}.`;
  let rest = n; for (let i = e.inv.rucksack.length - 1; i >= 0 && rest > 0; i--) { const f = e.inv.rucksack[i]; if (!f || fachG(f) !== waehrung || (typeof f !== "string" && f.d)) continue; const k = Math.min(fachN(f), rest); rest -= k;
    if (k >= fachN(f)) e.inv.rucksack[i] = null; else (f as { g: string; n: number }).n -= k; }
  geaendert(sb, nutzer, e); return null; }
/** Kaufen: preis Stück der Währung abgeben, dann den Gegenstand in den Rucksack (alles oder nichts). Zurück: Fehlertext oder null */
export function kaufen(sb: Sb, nutzer: string, g: string, preis: number, waehrung: string): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; if (!GEGENSTAENDE[g] || GEGENSTAENDE[g].untauschbar) return "Das gibt es hier nicht."; /* nicht tauschbar: nur als Questbelohnung */
  const hat = anzahlVon(nutzer, waehrung); if (hat < preis) return `Dafür fehlen dir ${preis - hat} ${GEGENSTAENDE[waehrung] ? GEGENSTAENDE[waehrung].name : waehrung}.`;
  let rest = preis; for (let i = e.inv.rucksack.length - 1; i >= 0 && rest > 0; i--) { const f = e.inv.rucksack[i]; if (!f || fachG(f) !== waehrung || istSchein(fachD(f))) continue; const n = fachN(f), k = Math.min(n, rest); rest -= k;
    if (k >= n) e.inv.rucksack[i] = null; else (f as { g: string; n: number }).n = n - k; }
  if (!platzFuer(nutzer, g)) { aufnehmen(sb, nutzer, waehrung, preis, false); return "Der Rucksack ist voll."; } /* Geld zurück (es lag eben noch drin, also passt es) */
  aufnehmen(sb, nutzer, g, 1, false); geaendert(sb, nutzer, e); return null; } /* Reise-Schmuck kommt leer an: ohne Merker (Nutzer 16.12.) */
/** An einen Händler verkaufen (#87/#88): n Stück aus Fach i für preis Splitter je Stück – alles oder nichts. Zurück: Fehlertext oder { n, splitter, g } */
export function verkaufen(sb: Sb, nutzer: string, i: number, n: number, preis: (g: string, d?: Daten) => number | null): string | { g: string; n: number; splitter: number } {
  const e = je.get(nutzer); if (!e) return "Kein Inventar."; const f = istFach(i) ? e.inv.rucksack[i] : null; if (!f) return "Diesen Gegenstand gibt es im Rucksack nicht.";
  const g = fachG(f), d = fachD(f), p = preis(g, d); if (p === null || !(p > 0)) return "Das kauft dieser Händler nicht.";
  const hat = fachN(f), k = Math.max(1, Math.min(hat, Math.floor(Number(n) || 1))), summe = k * p, G = GEGENSTAENDE.splitter;
  /* passen die Splitter hinein? auf einen Stapel, in ein freies Fach oder in das Fach, das der Verkauf frei macht */
  const raum = e.inv.rucksack.reduce((s, x) => s + (x && typeof x !== "string" && x.g === "splitter" && !x.d ? Math.max(0, (G.stapel || 1) - x.n) : 0), 0) + (freiIn(e.inv.rucksack) + (k >= hat ? 1 : 0)) * (G.stapel || 1);
  if (raum < summe) return "Dein Rucksack ist voll – für die Splitter ist kein Platz.";
  if (k >= hat) e.inv.rucksack[i] = null; /* #220: Lücke */ else (f as { n: number }).n = hat - k;
  einlegen(e, "splitter", summe); geaendert(sb, nutzer, e); return { g, n: k, splitter: summe }; }
/* ───────── Handel zwischen Spielern (#65) ───────── */
/** Ein Posten im Angebot: Gegenstand, Menge, Daten (dieselben wie im Rucksack) */
export interface Posten { g: string; n: number; d?: Daten }
/** Wie viele davon (genau mit diesen Daten) liegen im Rucksack? */
const zaehlen = (inv: Inv, g: string, d?: Daten): number => inv.rucksack.reduce((s, f) => s + (f && fachG(f) === g && datenGleich(fachD(f), d) ? fachN(f) : 0), 0);
/** Ein Angebot prüfen: alles handelbar und im Rucksack vorhanden (Splitter extra). Zurück: Fehlertext oder null */
export function angebotPruefen(nutzer: string, posten: Posten[], splitter: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar.";
  const summe = new Map<string, Posten>(); for (const p of posten) { if (!GEGENSTAENDE[p.g] || !(p.n >= 1)) return "Das gibt es nicht."; if (!handelbar(p.g, p.d)) return `${anzeigeName(p.g, p.d)} ist nicht handelbar.`;
    const k = p.g + "|" + JSON.stringify(p.d || {}), x = summe.get(k); if (x) x.n += p.n; else summe.set(k, { ...p }); }
  for (const p of summe.values()) if (zaehlen(e.inv, p.g, p.d) < p.n) return `So viel ${anzeigeName(p.g, p.d)} hast du nicht.`;
  if (splitter < 0 || !Number.isInteger(splitter)) return "Ungültige Menge."; if (splitter > zaehlen(e.inv, "splitter")) return "So viele Splitter hast du nicht."; return null; }
/** Aus einer Kopie des Inventars nehmen (hinten zuerst). Zurück: ob alles da war */
function wegnehmen(e: Eintrag, g: string, n: number, d?: Daten): boolean { let rest = n;
  for (let i = e.inv.rucksack.length - 1; i >= 0 && rest > 0; i--) { const f = e.inv.rucksack[i]; if (!f || fachG(f) !== g || !datenGleich(fachD(f), d)) continue; const k = Math.min(fachN(f), rest); rest -= k;
    if (k >= fachN(f)) e.inv.rucksack[i] = null; else (f as { n: number }).n -= k; } return rest === 0; }
/** Freie Rucksackfächer nach dem Tausch, wenn dieser Spieler gibt und bekommt (für die Anzeige und die Prüfung) – null: passt nicht */
function nachTausch(e: Eintrag, gibt: Posten[], gibtS: number, bekommt: Posten[], bekommtS: number): Eintrag | null { const k: Eintrag = { ...e, inv: kopie(e.inv), hoerer: new Set() };
  for (const p of gibt) if (!wegnehmen(k, p.g, p.n, p.d)) return null; if (gibtS && !wegnehmen(k, "splitter", gibtS)) return null;
  for (const p of bekommt) if (einlegen(k, p.g, p.n, p.d) < p.n) return null; if (bekommtS && einlegen(k, "splitter", bekommtS) < bekommtS) return null; return k; }
/** Passt der Tausch in beide Rucksäcke? Zurück: wer keinen Platz hat (a/b) oder null */
export function tauschPasst(a: string, b: string, la: Posten[], sa: number, lb: Posten[], sb2: number): "a" | "b" | null { const ea = je.get(a), eb = je.get(b); if (!ea || !eb) return "a";
  return !nachTausch(ea, la, sa, lb, sb2) ? "a" : !nachTausch(eb, lb, sb2, la, sa) ? "b" : null; }
/** Freie Fächer im Rucksack */
export const freiePlaetze = (nutzer: string): number => freieFaecher(nutzer);
/** Der Tausch in einem Schritt: beide Angebote noch einmal prüfen, auf Kopien rechnen, dann beide Inventare zugleich ersetzen – alles oder nichts.
 *  Zurück: Fehlertext oder null */
export function handelTauschen(sb: Sb, a: string, b: string, la: Posten[], sa: number, lb: Posten[], sb2: number): string | null {
  const ea = je.get(a), eb = je.get(b); if (!ea || !eb || a === b) return "Der Handel geht nicht.";
  const fa = angebotPruefen(a, la, sa) || angebotPruefen(b, lb, sb2); if (fa) return fa;
  const na = nachTausch(ea, la, sa, lb, sb2), nb = nachTausch(eb, lb, sb2, la, sa); if (!na || !nb) return "Für den Tausch fehlt Platz im Rucksack.";
  ea.inv = na.inv; eb.inv = nb.inv; geaendert(sb, a, ea); geaendert(sb, b, eb); return null; }
/** Einen Trank aus Fach i nehmen (eins vom Stapel). Zurück: die Trank-Art (VERBRAUCH) oder null */
export function trankNehmen(sb: Sb, nutzer: string, i: number): string | null { const e = je.get(nutzer); if (!e) return null; const f = istFach(i) ? e.inv.rucksack[i] : null; if (!f || istSchein(fachD(f))) return null; const G = GEGENSTAENDE[fachG(f)];
  if (!G || !G.trank) return null; if (typeof f !== "string" && f.n > 1) f.n--; else e.inv.rucksack[i] = null; geaendert(sb, nutzer, e); return G.trank; }
/** Einen genommenen Trank zurücklegen (das Trinken ging nicht) */
export function trankZurueck(sb: Sb, nutzer: string, g: string): void { aufnehmen(sb, nutzer, g, 1); }

/* ───────── Berufe (Holzfällerei …): XP im Inventar ───────── */
/** Ladungen (Wegstein …) – Zahl im Inventar, höchstens LADUNG_MAX */
export function ladungen(nutzer: string, g: string): number { const e = je.get(nutzer); return (e && e.inv.ladungen && e.inv.ladungen[g]) || 0; }
/** Höchstzahl Ladungen (der Wegstein mit Splitterkern fasst LADUNG_MAX_KERN) */
export function ladungMax(nutzer: string, g: string): number { const e = je.get(nutzer); return g === "wegstein" && e && (e.inv.merker || []).includes(KERN_MERKER) ? LADUNG_MAX_KERN : LADUNG_MAX; }
/** Ein Merker im Inventar (einmalige Dinge: Splitterkern eingesetzt …) */
export const merkerHat = (nutzer: string, m: string): boolean => { const e = je.get(nutzer); return Boolean(e && (e.inv.merker || []).includes(m)); };
export function merkerDazu(sb: Sb, nutzer: string, m: string): boolean { const e = je.get(nutzer); if (!e || (e.inv.merker || []).includes(m)) return false; e.inv.merker = [...(e.inv.merker || []), m]; geaendert(sb, nutzer, e); return true; }
/** n Ladungen dazu (gekappt bei ladungMax). Zurück: wie viele wirklich dazukamen */
export function ladungenDazu(sb: Sb, nutzer: string, g: string, n: number): number { const e = je.get(nutzer); if (!e || !(n > 0)) return 0;
  const l = e.inv.ladungen || (e.inv.ladungen = {}), vorher = l[g] || 0, neu = Math.min(ladungMax(nutzer, g), vorher + Math.floor(n)); l[g] = neu; geaendert(sb, nutzer, e); return neu - vorher; }
/** eine Ladung verbrauchen. Zurück: ob eine da war */
/** Laufende Wirkungen (abgelaufene fallen weg) */
export function wirkungenVon(nutzer: string): Wirkung[] { const e = je.get(nutzer); return e ? wirkungenAktiv(e.inv.wirkungen) : []; }
/** Eine Wirkung beginnen (ersetzt eine laufende derselben Art, z. B. Essen). Zurück: die laufenden Wirkungen */
export function wirkungSetzen(sb: Sb, nutzer: string, id: string): Wirkung[] { const e = je.get(nutzer); if (!e) return [];
  const w = wirkungDazu(e.inv.wirkungen, id); if (w.length) e.inv.wirkungen = w; else delete e.inv.wirkungen; geaendert(sb, nutzer, e); return wirkungenAktiv(e.inv.wirkungen); }
/** Trank-Platz leeren (Lindentau stark, #133: hebt Nebenwirkungen auf) */
export function trankWirkungWeg(sb: Sb, nutzer: string): Wirkung[] { const e = je.get(nutzer); if (!e) return []; const w = wirkungenAktiv(e.inv.wirkungen).filter((x) => x.art !== "trank");
  if (w.length) e.inv.wirkungen = w; else delete e.inv.wirkungen; geaendert(sb, nutzer, e); return w; }
/* ───────── Geladene Waffen (Phase 5b): Ladungen an der angelegten Waffe (angelegtD.waffe.ladungen) ───────── */
/** Die angelegte Waffe und ihre Ladungen (null: keine Waffe) */
export function waffeLadung(nutzer: string): { g: string; n: number; art?: LadungArt } | null { const e = je.get(nutzer); const g = e && e.inv.angelegt.waffe; if (!e || !g) return null; const d = e.inv.angelegtD && e.inv.angelegtD.waffe;
  return { g, n: (d && d.ladungen) || 0, ...(d && d.ladungen && d.ladungArt ? { art: d.ladungArt } : {}) }; }
/** n Ladungen dazu (höchstens WAFFE_LADUNG_MAX). Zurück: wie viele wirklich dazukamen */
export function waffeLadenDazu(sb: Sb, nutzer: string, n: number, art?: LadungArt): number { const e = je.get(nutzer); if (!e || !e.inv.angelegt.waffe || !(n > 0)) return 0;
  const D = e.inv.angelegtD || (e.inv.angelegtD = {}), d = D.waffe || (D.waffe = {}), vorher = d.ladungen || 0; if (vorher > 0 && (d.ladungArt || undefined) !== art) return 0; /* #180: eine Art je Waffe – erst entladen */
  const neu = Math.min(WAFFE_LADUNG_MAX, vorher + Math.floor(n)); d.ladungen = neu; if (art) d.ladungArt = art; else delete d.ladungArt;
  { const G = GEGENSTAENDE[e.inv.angelegt.waffe]; if (G && G.passiv && neu > vorher) d.gebunden = true; } /* #151: Laden bindet die Waffe der Stufe 70 – auch leer bleibt sie gebunden */
  geaendert(sb, nutzer, e); return neu - vorher; }
/** Entladen (nur am Bindestein): die Ladungen verfallen. Zurück: wie viele es waren */
export function waffeEntladen(sb: Sb, nutzer: string): number { const e = je.get(nutzer), d = e && e.inv.angelegtD && e.inv.angelegtD.waffe; if (!e || !d || !d.ladungen) return 0;
  const n = d.ladungen; delete d.ladungen; delete d.ladungArt; if (!Object.keys(d).length) delete e.inv.angelegtD!.waffe; if (e.inv.angelegtD && !Object.keys(e.inv.angelegtD).length) delete e.inv.angelegtD; geaendert(sb, nutzer, e); return n; }
/** Ein Angriff mit der geladenen Waffe: eine Ladung weg (auch bei einem Fehlschlag). Zurück: übrige Ladungen (-1: war nicht geladen).
 *  Gemeldet (Kampfwerte, Browser) wird nur, wenn die letzte Ladung verbraucht ist – gespeichert wird immer */
export function waffeLadungVerbrauchen(sb: Sb, nutzer: string): number { const e = je.get(nutzer), d = e && e.inv.angelegtD && e.inv.angelegtD.waffe; if (!e || !d || !d.ladungen) return -1;
  d.ladungen--; if (d.ladungen > 0) { merken(sb, nutzer, e); return d.ladungen; } delete d.ladungen; delete d.ladungArt; if (!Object.keys(d).length) delete e.inv.angelegtD!.waffe; if (e.inv.angelegtD && !Object.keys(e.inv.angelegtD).length) delete e.inv.angelegtD; geaendert(sb, nutzer, e); return 0; }
/** Admin-Werkzeug „Ladungen auffüllen“ (Nutzer 17.12., nur Admin-Welt – prüft server/src/welt.ts): angelegte ladbare Waffe auf WAFFE_LADUNG_MAX (Art bleibt),
 *  Wegstein auf ladungMax (wenn man einen hat), jeder Reise-Schmuck (angelegt, Rucksack, Bank) auf voll. Zurück: was aufgefüllt wurde (für die Meldung) */
export function ladungenAuffuellen(sb: Sb, nutzer: string): string[] { const e = je.get(nutzer); if (!e) return []; const aus: string[] = [];
  { const g = e.inv.angelegt.waffe, G = g ? GEGENSTAENDE[g] : undefined;
    if (g && G && G.waffe && (WAFFE_LADEN[G.seltenheit] || G.spezial || G.passiv)) { const D = e.inv.angelegtD || (e.inv.angelegtD = {}), d = D.waffe || (D.waffe = {});
      if ((d.ladungen || 0) < WAFFE_LADUNG_MAX) { d.ladungen = WAFFE_LADUNG_MAX; if (G.passiv) d.gebunden = true; aus.push(`${G.name}: ${WAFFE_LADUNG_MAX} Ladungen`); } } }
  for (const g of LADBAR) if (anzahlVon(nutzer, g) > 0 || (e.inv.ladungen && e.inv.ladungen[g])) { const l = e.inv.ladungen || (e.inv.ladungen = {}), m = ladungMax(nutzer, g);
    if ((l[g] || 0) < m) { l[g] = m; aus.push(`${GEGENSTAENDE[g] ? GEGENSTAENDE[g].name : g}: ${m} Ladungen`); } }
  let reise = 0;
  for (const p of ALLE_PLAETZE) { const g = e.inv.angelegt[p], R = g ? REISE_SCHMUCK[g] : undefined; if (!g || !R) continue; const D = e.inv.angelegtD || {};
    if (reiseRest(g, D[p]) < R.ladungen) { (e.inv.angelegtD = { ...D })[p] = reiseDaten(g, D[p], R.ladungen)!; reise++; } }
  e.inv.rucksack = e.inv.rucksack.map((f) => { if (!f) return f; const g = fachG(f), R = REISE_SCHMUCK[g]; if (!R || istSchein(fachD(f)) || reiseRest(g, fachD(f)) >= R.ladungen) return f; reise++; return { g, n: fachN(f), d: reiseDaten(g, fachD(f), R.ladungen)! }; });
  if (e.inv.bank) e.inv.bank = e.inv.bank.map((b) => { const R = REISE_SCHMUCK[b[0]]; if (!R || b[1] < 1 || reiseRest(b[0], b[2]) >= R.ladungen) return b; reise++; return [b[0], b[1], reiseDaten(b[0], b[2], R.ladungen)!]; });
  if (reise) aus.push(`Reise-Schmuck: ${reise} Stück voll`);
  if (aus.length) geaendert(sb, nutzer, e); return aus; }
export function ladungAbziehen(sb: Sb, nutzer: string, g: string): boolean { const e = je.get(nutzer); if (!e || !e.inv.ladungen || !(e.inv.ladungen[g] > 0)) return false;
  e.inv.ladungen[g]--; if (!e.inv.ladungen[g]) delete e.inv.ladungen[g]; geaendert(sb, nutzer, e); return true; }
export function berufXp(nutzer: string, beruf: string): number { const e = je.get(nutzer); return (e && e.inv.berufe && e.inv.berufe[beruf]) || 0; }
export function berufXpDazu(sb: Sb, nutzer: string, beruf: string, n: number): number { statXp(nutzer, beruf, n); /* #217 */ const e = je.get(nutzer); if (!e || !(n > 0)) return berufXp(nutzer, beruf);
  const b = e.inv.berufe || (e.inv.berufe = {}); b[beruf] = Math.min(200_000_000, Math.round((b[beruf] || 0) + n)); geaendert(sb, nutzer, e); return b[beruf]; }
/* ───────── #170 Skilling-Pets (shared/pets.ts): Gegenstand im Rucksack (KANON fd1014fd0); pets = die je gefundenen (je Beruf nur eins), petAktiv = wer gerade folgt ───────── */
const petImRucksack = (e: Eintrag, id: string): boolean => e.inv.rucksack.some((f) => nutzG(f) === petGegenstand(id));
const petIrgendwo = (e: Eintrag, id: string): boolean => petImRucksack(e, id) || bankVon(e).some((b) => b[0] === petGegenstand(id) && b[1] > 0);
/** Folgen nur, solange der Gegenstand im Rucksack ist (in die Bank gelegt: es geht mit) */
/** Wer ein Pet vor dem Umbau (nur im Spielerstand) gefunden hat, bekommt es einmal als Gegenstand – in den Rucksack, sonst in die Bank */
function petNachreichen(e: Eintrag): boolean { let neu = false; for (const id of e.inv.pets || []) if (!petIrgendwo(e, id) && petGeben(e, id)) neu = true; petPruefen(e); return neu; }
function petPruefen(e: Eintrag): void { if (e.inv.petAktiv && !petImRucksack(e, e.inv.petAktiv)) delete e.inv.petAktiv; }
/** Ein gefundenes Pet als Gegenstand geben: in den Rucksack, ist er voll, in die Bank */
function petGeben(e: Eintrag, id: string): "rucksack" | "bank" | null { const g = petGegenstand(id); if (einlegen(e, g, 1)) return "rucksack";
  const B = bankVon(e), fach = B.find((b) => b[0] === g); if (fach) { fach[1] += 1; return "bank"; } if (B.length < BANK_PLAETZE) { B.push([g, 1]); e.inv.bank = B; return "bank"; } return null; }
export const petsVon = (nutzer: string): string[] => { const e = je.get(nutzer); return (e && e.inv.pets) || []; };
export const petAktiv = (nutzer: string): string | undefined => { const e = je.get(nutzer); if (!e) return undefined; petPruefen(e); return e.inv.petAktiv || undefined; };
/** Ein Pet gefunden: als Gegenstand in den Rucksack (voll: in die Bank); liegt es im Rucksack, folgt es gleich. Zurück: wohin, oder null, wenn schon gefunden */
export function petDazu(sb: Sb, nutzer: string, id: string): "rucksack" | "bank" | null { const e = je.get(nutzer); if (!e || !(id in PETS)) return null; const l = e.inv.pets || (e.inv.pets = []); if (l.includes(id)) return null;
  const wo = petGeben(e, id); if (!wo) return null; l.push(id); if (wo === "rucksack") e.inv.petAktiv = id; geaendert(sb, nutzer, e); return wo; }
/** Folgen lassen (id) oder wegschicken (null) – folgen geht nur aus dem Rucksack. Zurück: Fehlertext oder null */
export function petAktivSetzen(sb: Sb, nutzer: string, id: string | null): string | null { const e = je.get(nutzer); if (!e) return "Ohne Konto keine Begleiter.";
  if (id !== null && !(e.inv.pets || []).includes(id) && petImRucksack(e, id)) e.inv.pets = [...(e.inv.pets || []), id]; /* #180: als Beute bekommen (Rabenküken) – der Gegenstand ist untauschbar, wer ihn trägt, hat das Pet gefunden */
  if (id !== null && !(e.inv.pets || []).includes(id)) return "Diesen Begleiter hast du noch nicht gefunden.";
  if (id !== null && !petImRucksack(e, id)) return "Der Begleiter muss in deinem Rucksack sein, damit er dir folgt.";
  if (id === null) delete e.inv.petAktiv; else e.inv.petAktiv = id; geaendert(sb, nutzer, e); return null; }
/** Gegenstände, die der Held trägt (Rucksack und angelegt) – für Werkzeuge */
/** Hat man es irgendwo – Rucksack, angelegt oder in der Bank (Questgegenstände zurückgeben, wenn verloren) */
export function besitztIrgendwo(nutzer: string, g: string): boolean { const e = je.get(nutzer); return Boolean(e && (besitzt(nutzer).includes(g) || (e.inv.bank || []).some(([b, n]) => b === g && n > 0))); }
export function besitzt(nutzer: string): string[] { const e = je.get(nutzer); if (!e) return []; return [...kompakt(e.inv.rucksack).filter((f) => !istSchein(fachD(f))).map(fachG) /* Lagerscheine sind kein Werkzeug */, ...Object.values(e.inv.angelegt).filter((g): g is string => Boolean(g))]; }
/** Freie Rucksackfächer */
export function freieFaecher(nutzer: string): number { const e = je.get(nutzer); return e ? freiIn(e.inv.rucksack) : 0; }

/* ───────── Bank (shared/bank.ts) – Nähe zum Schalter prüft welt.ts ───────── */
/** Reiter aufräumen: nur Gegenstände, die in der Bank liegen; leere Reiter fallen weg, die folgenden rücken auf (1, 2, 3 … ohne Lücke) */
function reiterOrdnen(inv: Inv): void { const t = inv.bankTabs; if (!t) return; const B = inv.bank || [];
  for (const g of Object.keys(t)) if (!B.some((b) => b[0] === g)) delete t[g];
  const benutzt = [...new Set(Object.values(t))].sort((a, b) => a - b), neu = new Map(benutzt.map((n, i) => [n, i + 1]));
  for (const g of Object.keys(t)) t[g] = neu.get(t[g])!; if (!Object.keys(t).length) delete inv.bankTabs; }
/** Einen Gegenstand der Bank in einen Reiter legen (0 = ohne Reiter). Ein neuer Reiter ist die nächste freie Nummer */
export function bankReiter(sb: Sb, nutzer: string, g: string, tab: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar.";
  if (!bankVon(e).some((b) => b[0] === g)) return "Das liegt nicht in deiner Bank."; if (!Number.isInteger(tab) || tab < 0 || tab > BANK_REITER) return "Diesen Reiter gibt es nicht.";
  const t = (e.inv.bankTabs = e.inv.bankTabs || {}), anzahl = new Set(Object.values(t)).size; if (tab > anzahl + 1 || (tab === anzahl + 1 && anzahl >= BANK_REITER)) return "Mehr Reiter gehen nicht.";
  if (tab === 0) delete t[g]; else t[g] = tab; reiterOrdnen(e.inv); geaendert(sb, nutzer, e); return null; }
const bankVon = (e: Eintrag): BankFach[] => (e.inv.bank = e.inv.bank || []);
/** Einzahlen: n Stück von g aus dem Rucksack (alle Fächer, hinten zuerst) in die Bank; n ≤ 0 = alle. Zurück: Fehlertext oder null */
export function bankEinzahlen(sb: Sb, nutzer: string, g: string, n: number, tab = 0): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar.";
  const neu = !bankVon(e).some((b) => b[0] === g), r = einzahlen(e, g, n); if (r !== null) return r;
  if (neu && Number.isInteger(tab) && tab >= 1 && tab <= BANK_REITER && new Set(Object.values(e.inv.bankTabs || {})).has(tab)) { (e.inv.bankTabs = e.inv.bankTabs || {})[g] = tab; } /* neu Eingezahltes landet im offenen Reiter */
  geaendert(sb, nutzer, e); return null; }
function einzahlen(e: Eintrag, g: string, n: number): string | null { const hat = e.inv.rucksack.reduce((s, f) => s + (gVon(f) === g ? nVon(f) : 0), 0); if (!hat) return "Das hast du nicht im Rucksack.";
  const B = bankVon(e), fach = B.find((b) => b[0] === g); if (!fach && B.length >= BANK_PLAETZE) return "Deine Bank ist voll.";
  const menge = Math.min(n > 0 ? n : hat, hat, BANK_MAX - (fach ? fach[1] : 0)); if (menge <= 0) return "Davon passt nichts mehr in die Bank.";
  /* je Fach mit seinen Daten (Phase 5a): gleiche Daten landen im selben Bankfach; neue Fächer nur, solange Platz ist */
  let rest = menge; for (let i = e.inv.rucksack.length - 1; i >= 0 && rest > 0; i--) { const f = e.inv.rucksack[i]; if (!f || fachG(f) !== g) continue; const d = ohneSchein(fachD(f)) /* Etappe 1: die Bank löst Lagerscheine auf */, ziel = B.find((b) => b[0] === g && datenGleich(b[2], d));
    const platz = ziel ? -1 : B.findIndex((b) => b[0] === g && b[1] === 0); /* #117: ein Platzhalter nimmt den Gegenstand an seinem Platz auf */
    if (!ziel && platz < 0 && B.length >= BANK_PLAETZE) continue; const k = Math.min(fachN(f), rest, BANK_MAX - (ziel ? ziel[1] : 0)); if (k <= 0) continue; rest -= k;
    if (k >= fachN(f)) e.inv.rucksack[i] = null; else (f as { g: string; n: number }).n -= k; if (ziel) ziel[1] += k; else if (platz >= 0) B[platz] = d ? [g, k, { ...d }] : [g, k]; else B.push(d ? [g, k, { ...d }] : [g, k]); }
  return rest >= menge ? "Deine Bank ist voll." : null; }
/** Abheben: n Stück von g aus der Bank in den Rucksack (n ≤ 0 = alle, so viele passen). Zurück: Fehler-/Hinweistext oder null */
/** fach: Index des Bankfachs (gleicher Gegenstand mit verschiedenen Daten, z. B. zwei geladene Waffen) – sonst das erste mit g */
export function bankAbheben(sb: Sb, nutzer: string, g: string, n: number, fach?: number, alsSchein = false): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar.";
  const B = bankVon(e), i = fach !== undefined && Number.isInteger(fach) && B[fach] && B[fach][0] === g && B[fach][1] > 0 ? fach : B.findIndex((b) => b[0] === g && b[1] > 0); if (i < 0) return "Das liegt nicht in deiner Bank.";
  const scheinAn = lagerscheinAn(process.env.LAGERSCHEIN, weltVonKennung(nutzer)); /* Etappe 1: Server-Umgebung LAGERSCHEIN=an/aus schlägt ETAPPE1_AN */
  if (alsSchein && scheinAn && !scheinMoeglich(g, B[i][2])) return `${GEGENSTAENDE[g].name} kann kein Lagerschein werden.`;
  const schein = alsSchein && scheinAn, will = Math.min(n > 0 ? n : B[i][1], B[i][1]), k = einlegen(e, g, will, schein ? { ...(B[i][2] || {}), schein: true } : B[i][2]); if (!k) return "Dein Rucksack ist voll."; /* Etappe 1: „als Lagerschein abheben“ (Schalter aus: wie bisher) */
  B[i][1] -= k; if (B[i][1] <= 0) { if (e.inv.bankPlatzhalter && !B.some((b, j) => j !== i && b[0] === g)) B[i] = [g, 0]; /* #117: Platzhalter bleibt stehen */ else { B.splice(i, 1); reiterOrdnen(e.inv); } } geaendert(sb, nutzer, e); return k < will ? "Nicht alles passte in den Rucksack." : null; }
/** Beute in Rucksack oder Bank (Lichtkiste, Lagerscheine-Konzept 30.11.: große Mengen nicht stapelnder Dinge als Lagerschein, wo die an sind; Wahl „Alles in die Bank“).
 *  Passt in den Rucksack nicht alles, geht der Rest in die Bank. Zurück: { rucksack, bank } – wie viele wohin kamen (Rest: passte nirgends) */
export function beuteLegen(sb: Sb, nutzer: string, g: string, n: number, inBank = false): { rucksack: number; bank: number } { const e = je.get(nutzer), G = GEGENSTAENDE[g]; if (!e || !G || n < 1) return { rucksack: 0, bank: 0 };
  let r = 0; if (!inBank) { const schein = !G.stapel && n > 1 && lagerscheinAn(process.env.LAGERSCHEIN, weltVonKennung(nutzer)) && scheinMoeglich(g); r = einlegen(e, g, n, schein ? { schein: true } : undefined); }
  let b = 0; if (r < n) { const B = bankVon(e), fach = B.find((x) => x[0] === g && !x[2]), platz = fach ? -1 : B.findIndex((x) => x[0] === g && x[1] === 0);
    if (fach || platz >= 0 || B.length < BANK_PLAETZE) { b = Math.min(n - r, BANK_MAX - (fach ? fach[1] : 0)); if (b > 0) { if (fach) fach[1] += b; else if (platz >= 0) B[platz] = [g, b]; else B.push([g, b]); } else b = 0; } }
  if (r || b) geaendert(sb, nutzer, e); return { rucksack: r, bank: b }; }
/** Etappe 1, Lagerschein einlösen (lagerscheine.md, Nutzer 30.11.): „benutzen auf“ Bankschalter, Bankkiste oder Bankmitarbeiter → „Wie viele umwandeln?“.
 *  n Stück (≤ 0 = alle) des Scheins im Fach werden echte Gegenstände im Rucksack; reicht der Platz nicht, wird umgewandelt, was passt, der Rest bleibt Schein.
 *  Zurück: { k: umgewandelt, text: Fehler-/Hinweistext oder null } */
export function scheinEinloesen(sb: Sb, nutzer: string, fach: number, n: number): { k: number; text: string | null } { const e = je.get(nutzer); if (!e) return { k: 0, text: "Kein Inventar." };
  const R = e.inv.rucksack, f = istFach(fach) ? R[fach] : null; if (!f || !istSchein(fachD(f))) return { k: 0, text: "Das ist kein Lagerschein." };
  const g = fachG(f), n0 = fachN(f), d = ohneSchein(fachD(f)), will = Math.min(n > 0 ? n : n0, n0), vorher = R.map((x) => (x && typeof x !== "string" ? { ...x, ...(x.d ? { d: { ...x.d } } : {}) } : x));
  let k = 0;
  if (will >= n0) { R[fach] = null; k = einlegen(e, g, will, d); if (k < will) { e.inv.rucksack = vorher.slice(); k = 0; } } /* alles: das Fach des Scheins wird frei; passt nicht alles, zurück und nur einen Teil */
  if (!k) { const R2 = e.inv.rucksack, S2 = R2[fach] as { g: string; n: number }, m = Math.min(will, fachN(S2) - 1); if (m > 0) { S2.n -= m; k = einlegen(e, g, m, d); S2.n += m - k; } }
  if (!k) return { k: 0, text: "Dein Rucksack ist voll." };
  geaendert(sb, nutzer, e); /* wie Abheben: kein „aufgenommen“ für Quests */
  return { k, text: k < will ? `Nur ${k} umgewandelt – zu wenig Platz im Rucksack. Der Rest bleibt Lagerschein.` : null }; }
/* ───────── Handelskontor (server/src/markt.ts) ───────── */
/** Handelbare Stück von g im Rucksack (auch Lagerscheine; nichts Gebundenes, Geladenes) */
export function marktVorrat(nutzer: string, g: string): number { const e = je.get(nutzer); if (!e) return 0;
  return e.inv.rucksack.reduce((n, f) => n + (f && fachG(f) === g && handelbar(g, ohneSchein(fachD(f))) && !ohneSchein(fachD(f)) ? fachN(f) : 0), 0); }
/** n Stück von g für einen Verkaufsauftrag aus dem Rucksack nehmen (Lagerscheine zuerst, dann hinten zuerst). Zurück: ob es reichte (sonst bleibt alles, wie es war) */
export function marktEntnehmen(sb: Sb, nutzer: string, g: string, n: number): boolean { const e = je.get(nutzer); if (!e || n < 1 || marktVorrat(nutzer, g) < n) return false;
  const R = e.inv.rucksack, passt = (f: Fach | null): f is Fach => Boolean(f && fachG(f) === g && !ohneSchein(fachD(f)) && handelbar(g));
  const reihe = R.map((f, i) => i).filter((i) => passt(R[i])).sort((a, b) => Number(istSchein(fachD(R[b]!))) - Number(istSchein(fachD(R[a]!))) || b - a);
  let rest = n; for (const i of reihe) { if (!rest) break; const f = R[i]!, k = Math.min(fachN(f), rest); rest -= k; if (k >= fachN(f)) R[i] = null; else (f as { n: number }).n -= k; }
  geaendert(sb, nutzer, e); return true; }
/** Aus der Ablage des Kontors in den Rucksack: große Mengen nicht stapelnder Dinge als Lagerschein, wo Lagerscheine an sind. Zurück: wie viele hineinpassten */
export function marktInRucksack(sb: Sb, nutzer: string, g: string, n: number): number { const e = je.get(nutzer), G = GEGENSTAENDE[g]; if (!e || !G || n < 1) return 0;
  const schein = !G.stapel && n > 1 && lagerscheinAn(process.env.LAGERSCHEIN, weltVonKennung(nutzer)) && scheinMoeglich(g);
  const k = einlegen(e, g, n, schein ? { schein: true } : undefined); if (k) geaendert(sb, nutzer, e); return k; }
/** Aus der Ablage direkt in die Bank (wie Einzahlen, ohne Rucksack). Zurück: wie viele hineinpassten */
export function marktInBank(sb: Sb, nutzer: string, g: string, n: number): number { const e = je.get(nutzer); if (!e || !GEGENSTAENDE[g] || n < 1) return 0;
  const B = bankVon(e), fach = B.find((b) => b[0] === g && !b[2]), platz = fach ? -1 : B.findIndex((b) => b[0] === g && b[1] === 0);
  if (!fach && platz < 0 && B.length >= BANK_PLAETZE) return 0; const k = Math.min(n, BANK_MAX - (fach ? fach[1] : 0)); if (k <= 0) return 0;
  if (fach) fach[1] += k; else if (platz >= 0) B[platz] = [g, k]; else B.push([g, k]); geaendert(sb, nutzer, e); return k; }
/** Alles einzahlen: den ganzen Rucksack oder die ganze angelegte Ausrüstung. Zurück: Fehler-/Hinweistext oder null */
export function bankAlles(sb: Sb, nutzer: string, was: "rucksack" | "ausruestung"): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; let fehler: string | null = null, etwas = false;
  if (was === "rucksack") { for (const g of [...new Set(kompakt(e.inv.rucksack).map(fachG))]) { const r = einzahlen(e, g, 0); if (r) fehler = r; else etwas = true; } if (!etwas && !fehler) return "Dein Rucksack ist leer."; }
  else { for (const id of ALLE_PLAETZE) { const g = e.inv.angelegt[id]; if (!g) continue; const d = e.inv.angelegtD && e.inv.angelegtD[id], B = bankVon(e), fach = B.find((b) => b[0] === g && b[1] > 0 && datenGleich(b[2], d)), platz = fach ? -1 : B.findIndex((b) => b[0] === g && b[1] === 0);
      if (!fach && platz < 0 && B.length >= BANK_PLAETZE) { fehler = "Deine Bank ist voll."; continue; } if (fach) fach[1] = Math.min(BANK_MAX, fach[1] + 1); else if (platz >= 0) B[platz] = d ? [g, 1, { ...d }] : [g, 1]; else B.push(d ? [g, 1, { ...d }] : [g, 1]); delete e.inv.angelegt[id];
      if (e.inv.angelegtD) { delete e.inv.angelegtD[id]; if (!Object.keys(e.inv.angelegtD).length) delete e.inv.angelegtD; } etwas = true; }
    if (!etwas && !fehler) return "Du trägst nichts, was man einzahlen könnte."; }
  if (etwas) geaendert(sb, nutzer, e); return fehler; }

/* ───────── #117: Reihenfolge und Platzhalter der Bank ───────── */
/** Zwei Felder der Bank tauschen ihre Plätze (Ziehen in der Bank). a, b: Index im Bankfach-Feld */
export function bankTauschen(sb: Sb, nutzer: string, a: number, b: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; const B = bankVon(e);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= B.length || b >= B.length) return "Dieses Feld gibt es nicht."; if (a === b) return null;
  [B[a], B[b]] = [B[b], B[a]]; geaendert(sb, nutzer, e); return null; }
/** Platzhalter an oder aus (Schalter in der Bank). Aus: bestehende Platzhalter bleiben, bis man sie entfernt */
export function bankPlatzhalterSetzen(sb: Sb, nutzer: string, an: boolean): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar.";
  if (an) e.inv.bankPlatzhalter = true; else delete e.inv.bankPlatzhalter; geaendert(sb, nutzer, e); return null; }
/** Platzhalter entfernen: ein Feld (Index) oder alle (fach undefined) */
export function bankPlatzhalterEntfernen(sb: Sb, nutzer: string, fach?: number): string | null { const e = je.get(nutzer); if (!e) return "Kein Inventar."; const B = bankVon(e);
  if (fach !== undefined) { if (!Number.isInteger(fach) || !B[fach] || B[fach][1] !== 0) return "Hier ist kein Platzhalter."; B.splice(fach, 1); }
  else { const vor = B.length; e.inv.bank = B.filter((b) => b[1] > 0); if (e.inv.bank.length === vor) return "Es gibt keine Platzhalter."; }
  reiterOrdnen(e.inv); geaendert(sb, nutzer, e); return null; }

/* ───────── Boden ───────── */
export interface BodenDing { id: number; g: string; n: number; ort: string; x: number; y: number; besitzer: string; offenAb: number; bis: number; /** Daten je Exemplar (Phase 5a) */ d?: Daten; /** A3: gehört zu diesem Todeshaufen („Alles nehmen“) */ haufen?: number; /** Weltzustand und Tod je Welt (07.12.): liegt nur in der Welt, in der es fiel (weltzuordnung.ts) */ welt: string }
const boden = new Map<number, BodenDing>(); let nr = 1;
const FALLEN_ZEIT = { privat: 60_000, offen: 10 * 60_000 };
export const LOOT = { privat: 30_000, offen: 5 * 60_000 }, FALLEN = FALLEN_ZEIT, /** Questlohn, der nicht mehr in den Rucksack passte (#77, Entscheidung des Nutzers): dieselben Zeiten wie Fallengelassenes; Gebundenes sieht dabei nie ein anderer (bodenDazu: nur für den Besitzer, verschwindet nach privat + offen) */ QUESTLOHN = { privat: FALLEN_ZEIT.privat, offen: FALLEN_ZEIT.offen }, AUFHEBEN_WEIT = 0; /* Feldabstand: man muss auf dem Feld des Gegenstands stehen */
/** Etwas auf den Boden legen. besitzer "": sofort für alle sichtbar */
export function bodenDazu(ort: string, x: number, y: number, g: string, n: number, besitzer: string, zeiten: { privat: number; offen: number }, jetzt = Date.now(), d?: Daten, haufen?: number): BodenDing | null {
  if (!GEGENSTAENDE[g] || n < 1 || !Number.isFinite(x) || !Number.isFinite(y)) return null; const nurSelbst = Boolean(besitzer && (GEGENSTAENDE[g].untauschbar || (d && d.gebunden))) /* nicht tauschbar (Quest): sieht nie jemand anderes, liegt aber genauso lange */, offenAb = nurSelbst ? Number.MAX_SAFE_INTEGER : besitzer ? jetzt + zeiten.privat : jetzt;
  const dd = datenFuer(g, d), b: BodenDing = { id: nr++, g, n: Math.floor(n), ort, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, besitzer, offenAb, bis: nurSelbst ? jetzt + zeiten.privat + zeiten.offen : offenAb + zeiten.offen, ...(dd ? { d: dd } : {}), ...(haufen ? { haufen } : {}), welt: weltVonNutzer(besitzer) }; boden.set(b.id, b); return b; }
const sichtbar = (d: BodenDing, nutzer: string, jetzt: number) => jetzt < d.bis && d.welt === weltVonNutzer(nutzer) /* nur in der eigenen Welt */ && (jetzt >= d.offenAb || (nutzer !== "" && d.besitzer === nutzer));
/** So weit (Weltfelder) sieht man Gegenstände am Boden – unabhängig von Regionsgrenzen (seit 26.11.2026) */
export const BODEN_SICHT = 40;
/** Was dieser Spieler am Boden sieht: in der offenen Welt alles im Umkreis seiner Weltstelle (wo), sonst (ohne Stelle) in seiner Region */
export function bodenSicht(ort: string, nutzer: string, jetzt = Date.now(), wo?: { x: number; y: number }): { i: number; g: string; n: number; x: number; y: number; h?: number }[] {
  const aus: { i: number; g: string; n: number; x: number; y: number; h?: number }[] = [];
  for (const d of boden.values()) if ((wo ? Math.max(Math.abs(d.x - wo.x), Math.abs(d.y - wo.y)) <= BODEN_SICHT : d.ort === ort) && sichtbar(d, nutzer, jetzt)) aus.push({ i: d.id, g: d.g, n: d.n, x: d.x, y: d.y, ...(d.haufen ? { h: d.haufen } : {}) /* A3: Todeshaufen */ }); return aus; }
/** Aufheben: nur was man sieht und auf dessen Feld man steht (Feldabstand ≤ AUFHEBEN_WEIT). Zurück: Fehlertext oder null */
export function bodenAufheben(sb: Sb, nutzer: string, ort: string, id: number, x: number | undefined, y: number | undefined, jetzt = Date.now()): string | null {
  const d = boden.get(id); if (!d || !sichtbar(d, nutzer, jetzt) || (x === undefined && d.ort !== ort)) return "Das liegt hier nicht (mehr)."; /* über Regionsgrenzen hinweg: es zählt nur der Abstand (unten) */
  if (x === undefined || y === undefined || Math.max(Math.abs(Math.floor(d.x) - Math.floor(x)), Math.abs(Math.floor(d.y) - Math.floor(y))) > AUFHEBEN_WEIT) return "Stell dich auf das Feld, um es aufzuheben.";
  if (!je.get(nutzer)) return "Kein Inventar."; const k = aufnehmen(sb, nutzer, d.g, d.n, true, d.d); if (!k) return "Der Rucksack ist voll.";
  if (k < d.n) { d.n -= k; return "Der Rucksack ist voll – ein Teil bleibt liegen."; }
  if (k >= d.n) boden.delete(id); else d.n -= k; return null; }
/** Abgelaufenes wegräumen (einmal je Sekunde) */
/** A3 Tod (shared/tod.ts): Ladungen der „(s)“-Waffen leeren, dann aufteilen – was fällt, verlässt das Inventar und kommt zurück (für den Todeshaufen) */
export function todAnwenden(sb: Sb, nutzer: string, art: TodArt): { g: string; n: number; d?: Daten }[] { const e = je.get(nutzer); if (!e || art === "sicher") return [];
  const I = e.inv; let geaendertJa = false; /* die Ladung geht verloren, die Waffe bleibt (Kanon) */
  for (const d of Object.values(I.angelegtD || {})) if (d && d.ladungen) { delete d.ladungen; geaendertJa = true; }
  for (const f of I.rucksack) if (f && typeof f !== "string" && f.d && f.d.ladungen) { delete f.d.ladungen; geaendertJa = true; }
  /* Etappe 1, Lagerschein beim Tod (Nutzer 01.12.): ein Schein ist kein Platz mit Gesamtwert, sondern zählt Stück für Stück –
     er geht mit höchstens TOD.behalten Einzelstücken in die Rangliste, behalten wird nur, was davon unter die wertvollsten fällt; der Rest fällt immer */
  const scheinI = new Set<number>(), plaetze: TodPlatz[] = [...(Object.keys(I.angelegt) as Platz[]).filter((p) => I.angelegt[p]).map((p) => ({ g: I.angelegt[p]!, n: 1, d: I.angelegtD && I.angelegtD[p], angelegt: p })),
    ...I.rucksack.flatMap((f, i): TodPlatz[] => { if (!f) return []; const d = typeof f === "string" ? undefined : f.d;
      if (istSchein(d)) { scheinI.add(i); return Array.from({ length: Math.min(fachN(f), TOD.behalten) }, () => ({ g: fachG(f), n: 1, d, i })); }
      return [{ g: fachG(f), n: fachN(f), d, i }]; })];
  const { bleibt, faellt: faellt0 } = todAufteilen(plaetze, art);
  const behalten = new Map<number, number>(); for (const p of bleibt) if (p.i !== undefined && scheinI.has(p.i)) behalten.set(p.i, (behalten.get(p.i) || 0) + 1);
  const faellt: TodPlatz[] = faellt0.filter((p) => p.i === undefined || !scheinI.has(p.i));
  for (const i of scheinI) { const f = I.rucksack[i]!, k = behalten.get(i) || 0, weg = fachN(f) - k; if (weg > 0) faellt.push({ g: fachG(f), n: weg, d: fachD(f), i }); }
  if (!faellt.length) { if (geaendertJa) geaendert(sb, nutzer, e); return []; }
  for (const p of faellt) if (p.angelegt) { delete I.angelegt[p.angelegt as Platz]; if (I.angelegtD) delete I.angelegtD[p.angelegt as Platz]; }
  for (const p of faellt) if (p.i !== undefined) { if (scheinI.has(p.i) && (behalten.get(p.i) || 0) > 0) (I.rucksack[p.i] as { n: number }).n = behalten.get(p.i)!; else I.rucksack[p.i] = null; } /* #220: was fällt, lässt eine Lücke; der Rest bleibt in seinem Fach (Schein: der behaltene Teil) */
  geaendert(sb, nutzer, e); return faellt.map((p) => ({ g: p.g, n: p.n, ...(p.d && Object.keys(p.d).length ? { d: { ...p.d } } : {}) })); }
/** A3: zu welchem Todeshaufen gehört dieses Boden-Ding (oder undefined)? */
export const bodenHaufen = (id: number): number | undefined => { const d = boden.get(id); return d ? d.haufen : undefined; };
/** A3: liegt von diesem Todeshaufen noch etwas? */
export function haufenLiegt(h: number, jetzt = Date.now()): boolean { for (const d of boden.values()) if (d.haufen === h && jetzt < d.bis) return true; return false; }
export function bodenAufraeumen(jetzt = Date.now()): void { for (const [id, d] of boden) if (jetzt >= d.bis) boden.delete(id); }
/** Für Prüfungen */
export const bodenAlle = (): BodenDing[] => [...boden.values()];

/* ───────── Etappe 1: Reise-Schmuck (shared/schmuck.ts) – Ladungen am Exemplar (Daten.reise) ───────── */
/** Eine Ladung verbrauchen: angelegt (platz) oder aus Rucksackfach (fach). Zurück: { g, rest } oder Fehlertext */
export function reiseNehmen(sb: Sb, nutzer: string, wo: { platz?: unknown; fach?: unknown }): { g: string; rest: number } | string { const e = je.get(nutzer); if (!e) return "Kein Inventar.";
  if (typeof wo.platz === "string") { const p = wo.platz as Platz, g = e.inv.angelegt[p]; if (!g || !reiseErlaubt(g, GEGENSTAENDE[g])) return "Da trägst du nichts, mit dem man reisen kann.";
    const D = e.inv.angelegtD || {}, rest = reiseRest(g, D[p]); if (rest <= 0) return `${GEGENSTAENDE[g].name} ist leer – lade es am Bindestein auf.`;
    const d = reiseDaten(g, D[p], rest - 1); if (d) (e.inv.angelegtD = { ...D })[p] = d; else if (e.inv.angelegtD) { delete e.inv.angelegtD[p]; if (!Object.keys(e.inv.angelegtD).length) delete e.inv.angelegtD; }
    geaendert(sb, nutzer, e); return { g, rest: rest - 1 }; }
  const f = istFach(wo.fach) ? e.inv.rucksack[wo.fach as number] : null, g = f ? fachG(f) : ""; if (!f || !reiseErlaubt(g, GEGENSTAENDE[g]) || istSchein(fachD(f))) return "Damit kann man nicht reisen.";
  const rest = reiseRest(g, fachD(f)); if (rest <= 0) return `${GEGENSTAENDE[g].name} ist leer – lade es am Bindestein auf.`;
  const d = reiseDaten(g, fachD(f), rest - 1); e.inv.rucksack[wo.fach as number] = d ? { g, n: 1, d } : g; geaendert(sb, nutzer, e); return { g, rest: rest - 1 }; }
/** Braucht ein Exemplar von g (angelegt oder im Rucksack) eine Ladung? (nur lesen – vor dem Verbrauch der Zutaten) */
export function reiseBraucht(nutzer: string, g: string): boolean { const e = je.get(nutzer), R = REISE_SCHMUCK[g]; if (!e || !R) return false;
  return ALLE_PLAETZE.some((p) => e.inv.angelegt[p] === g && reiseRest(g, (e.inv.angelegtD || {})[p]) < R.ladungen) || e.inv.rucksack.some((f) => f && fachG(f) === g && !istSchein(fachD(f)) && reiseRest(g, fachD(f)) < R.ladungen); }
/** Eine Ladung aufladen (Bindestein): zuerst das angelegte Stück, sonst das erste im Rucksack, das nicht voll ist. Zurück: neue Ladungen oder -1 (keins, das Ladung braucht) */
export function reiseLaden(sb: Sb, nutzer: string, g: string): number { const e = je.get(nutzer), R = REISE_SCHMUCK[g]; if (!e || !R) return -1;
  for (const p of ALLE_PLAETZE) if (e.inv.angelegt[p] === g) { const D = e.inv.angelegtD || {}, rest = reiseRest(g, D[p]); if (rest >= R.ladungen) continue;
    const d = reiseDaten(g, D[p], rest + 1); if (d) (e.inv.angelegtD = { ...D })[p] = d; else if (e.inv.angelegtD) { delete e.inv.angelegtD[p]; if (!Object.keys(e.inv.angelegtD).length) delete e.inv.angelegtD; }
    geaendert(sb, nutzer, e); return rest + 1; }
  for (let i = 0; i < e.inv.rucksack.length; i++) { const f = e.inv.rucksack[i]; if (!f || fachG(f) !== g || istSchein(fachD(f))) continue; const rest = reiseRest(g, fachD(f)); if (rest >= R.ladungen) continue;
    const d = reiseDaten(g, fachD(f), rest + 1); e.inv.rucksack[i] = d ? { g, n: 1, d } : g; geaendert(sb, nutzer, e); return rest + 1; }
  return -1; }

/** Hat der Spieler ein Stück g mit Ladung (angelegt oder im Rucksack)? Für „entladen“ am Bindestein (Nutzer 16.12.) */
export function reiseHatLadung(nutzer: string, g: string): boolean { const e = je.get(nutzer); if (!e || !REISE_SCHMUCK[g]) return false;
  return ALLE_PLAETZE.some((p) => e.inv.angelegt[p] === g && reiseRest(g, (e.inv.angelegtD || {})[p]) > 0) || e.inv.rucksack.some((f) => f && fachG(f) === g && !istSchein(fachD(f)) && reiseRest(g, fachD(f)) > 0); }
/** Entladen: zuerst das angelegte Stück, sonst das erste geladene im Rucksack – Ladungen auf 0 (dann handelbar). Zurück: true, wenn eins entladen wurde */
export function reiseEntladen(sb: Sb, nutzer: string, g: string): boolean { const e = je.get(nutzer); if (!e || !REISE_SCHMUCK[g]) return false;
  for (const p of ALLE_PLAETZE) if (e.inv.angelegt[p] === g) { const D = e.inv.angelegtD || {}; if (reiseRest(g, D[p]) <= 0) continue;
    (e.inv.angelegtD = { ...D })[p] = reiseDaten(g, D[p], 0)!; geaendert(sb, nutzer, e); return true; }
  for (let i = 0; i < e.inv.rucksack.length; i++) { const f = e.inv.rucksack[i]; if (!f || fachG(f) !== g || istSchein(fachD(f)) || reiseRest(g, fachD(f)) <= 0) continue;
    e.inv.rucksack[i] = { g, n: 1, d: reiseDaten(g, fachD(f), 0)! }; geaendert(sb, nutzer, e); return true; }
  return false; }

/* ───────── Etappe 1: Jagdaufträge (shared/jagd.ts, server/src/jagd.ts) ───────── */
export function jagdVon(nutzer: string): { stand?: JagdStand; marken: number } | null { const e = je.get(nutzer); return e ? { stand: e.inv.jagd ? { ...e.inv.jagd } : undefined, marken: e.inv.jagdmarken || 0 } : null; }
/** Auftrag setzen (undefined: keiner) */
export function jagdSetzen(sb: Sb, nutzer: string, stand: JagdStand | undefined): boolean { const e = je.get(nutzer); if (!e) return false; if (stand) e.inv.jagd = { ...stand }; else delete e.inv.jagd; geaendert(sb, nutzer, e); return true; }
/** 19.12.: die festen Angebote einer Tafel (Kopie) oder undefined */
export function jagdAngeboteVon(nutzer: string, tafel: string): JagdAngebot[] | undefined { const e = je.get(nutzer), L = e && e.inv.jagdAngebote && e.inv.jagdAngebote[tafel]; return L ? L.map((a) => ({ ...a, lohn: { ...a.lohn }, regionen: [...a.regionen] })) : undefined; }
/** Angebote einer Tafel setzen; liste undefined: die der Tafel weg; tafel null: alle weg (nach der Annahme eines Auftrags) */
export function jagdAngeboteSetzen(sb: Sb, nutzer: string, tafel: string | null, liste?: JagdAngebot[]): boolean { const e = je.get(nutzer); if (!e) return false;
  if (tafel === null) delete e.inv.jagdAngebote; else { const A = { ...(e.inv.jagdAngebote || {}) }; if (liste && liste.length) A[tafel] = liste.map((a) => ({ ...a })); else delete A[tafel]; if (Object.keys(A).length) e.inv.jagdAngebote = A; else delete e.inv.jagdAngebote; }
  geaendert(sb, nutzer, e); return true; }
/** Jagdmarken ändern (n < 0: abziehen; nicht unter 0). Zurück: neuer Stand oder -1 (zu wenige / kein Inventar) */
export function jagdmarkenDazu(sb: Sb, nutzer: string, n: number): number { const e = je.get(nutzer); if (!e) return -1; const neu = (e.inv.jagdmarken || 0) + Math.round(n); if (neu < 0) return -1;
  if (neu) e.inv.jagdmarken = neu; else delete e.inv.jagdmarken; geaendert(sb, nutzer, e); return neu; }

let meldenAufgabe: (nutzer: string, text: string) => void = () => {};
export function aufgabenMeldung(f: typeof meldenAufgabe): void { meldenAufgabe = f; }

/** Nur abgeschlossene Serveraktionen zählen. Ohne Tat: Stand anzeigen und fälligen Lohn erneut versuchen.
 * Fortschritt, Zahlung und Rucksack bilden einen Inventarstand ohne asynchrone Unterbrechung. */
export function zeitaufgaben(sb: Sb, nutzer: string, tat?: Tat, menge = 1): void {
  const e = je.get(nutzer);
  if (!e || !Number.isSafeInteger(menge) || menge < 1) return;
  const jetzt = Date.now(), liste = spielschalter(undefined, jetzt).aufgaben || [];
  const texte: string[] = [];
  let geaendertStand = false;
  for (const a of liste) {
    if (tat && tat !== a.tat) continue;
    const start = periode(a, jetzt);
    if (start === undefined) continue;
    const alt = e.inv.zeitaufgaben?.[a.id];
    if (alt && alt[0] > start) continue; // Kein Zurückdrehen der Uhr
    const stand: [number, number, boolean] = alt?.[0] === start ? alt : [start, 0, false];
    if (stand[2] && tat) continue;
    if (tat && stand[1] < a.ziel) {
      stand[1] = Math.min(a.ziel, stand[1] + menge);
      (e.inv.zeitaufgaben ??= {})[a.id] = stand;
      geaendertStand = true;
    }
    const titel = (a.tage === 1 ? "Tag" : "Saison") + " · " + a.titel;
    if (!stand[2] && stand[1] >= a.ziel) {
      // Erst auf einer Kopie einlegen. Passt nur ein Teil, bleibt die gesamte Belohnung offen.
      const probe = { ...e, inv: kopie(e.inv) };
      if (einlegen(probe, "splitter", a.splitter) === a.splitter) {
        e.inv.rucksack = probe.inv.rucksack;
        stand[2] = true;
        geaendertStand = true;
        texte.push(titel + ": +" + a.splitter + " Splitter.");
      } else texte.push(titel + ": Rucksack voll. Mach Platz und tippe /aufgaben.");
    } else if (!tat) texte.push(titel + (stand[2] ? " · erledigt" : " · " + a.tat + " " + stand[1] + "/" + a.ziel + " · " + a.splitter + " Splitter"));
  }
  if (geaendertStand) geaendert(sb, nutzer, e);
  if (!tat && !texte.length) texte.push("Aktuell sind keine Tages- oder Saisonaufgaben aktiv.");
  for (const text of texte) meldenAufgabe(nutzer, text);
}
