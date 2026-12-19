/*
 * Riftmere – Jagdaufträge (Etappe 1, Vorgabe des Nutzers 02.12.; hinter ETAPPE1_AN, Server-Umgebung JAGD=an/aus).
 *  – An einer Jagdtafel (daneben die Jagdmeisterin) würfelt der Server 3 Aufträge passend zum Heldenlevel: Gegner aus den Lagern der Welt,
 *    in Regionen, die der Spieler betreten darf, keine Bosse. Man wählt einen; immer nur ein Auftrag zugleich.
 *  – Menge je Gegner: MonsterDef.jagd {min, max} (Integration), sonst aus der Stufe. Jeder Held mit Schaden am Gegner zählt (auch in der Gruppe).
 *  – Kampf-XP: jeder Treffer am Auftragsgegner gibt JAGD_XP_MAL (×1,5) Kampf-XP, sofort wie normale Kampf-XP (shared/jagdxp.ts, Simulation).
 *  – Abschluss beim letzten Abschuss: Splitter und Jagdmarken (Konto-Zähler im Inventar, kein Rucksackplatz) – kein XP-Bonus am Ende (Nutzer 02.12.).
 *  – Mit offenem Auftrag öffnet die Tafel den Dialog der Jagdmeisterin: tauschen gegen ABBRUCH_MARKEN oder nach ABBRUCH_FREI_MS kostenlos, danach neue Angebote.
 *  – Abbruch kostet ABBRUCH_MARKEN; wer weniger hat, bricht nach ABBRUCH_FREI_MS kostenlos ab.
 * Der Stand liegt im Inventar (inv.jagd, inv.jagdmarken) und wird mit ihm gespeichert.
 */
import { teilAn } from "./etappen";
import { MONSTER, type MonsterDef } from "./config";
import { SKILL_MAX } from "./kampfwerte";
import { BOSSE } from "./bosse";
import { WELTKAMPF } from "./weltzonen";
import { ETAPPE1_AN } from "./etappe1";

export const JAGD_AN = ETAPPE1_AN;
export const jagdAn = (env?: string, welt?: string): boolean => teilAn(1, env, welt); /* Etappen je Welt (etappen.ts) */
/** So nah muss man an der Tafel stehen (Felder) */
export const TAFEL_WEIT = 3;
/** Angebote je Besuch an der Tafel */
export const ANGEBOTE = 3;
/** Passend zum Heldenlevel: Stufe des Gegners zwischen Level − UNTER und Level + UEBER */
export const UNTER = 15, UEBER = 5;
export { JAGD_XP_MAL } from "./jagdxp";
/** Angebote bevorzugt aus der Umgebung der Tafel (Nutzer 02.12.; das Level-Fenster bleibt, ferne Arten kommen seltener, aber noch vor). 0 = aus; sonst Gewicht ~ 1 / (1 + Entfernung / NAEHE_WEITE)^NAEHE_GEWICHT */
export const NAEHE_GEWICHT = 2, NAEHE_WEITE = 300; /* freigegeben vom Nutzer 02.12. */
/** Abbruch: kostet so viele Marken; ohne genug Marken kostenlos nach dieser Zeit */
export const ABBRUCH_MARKEN = 5, ABBRUCH_FREI_MS = 60 * 60 * 1000;
/** Die Jagdtafeln (Integration trägt die Stellen ein: Weidenhain, Grauwacht, Glutbrunn – Kennungen jagdtafel_weidenhain/_grauwacht/_glutbrunn wie in quest_jagd.ts) */
export interface Jagdtafel { id: string; name: string; region: string; x: number; y: number }
export const JAGD_TAFELN: Jagdtafel[] = [
  /* Stellen von Welt (02.12.), daneben je die Jagdmeisterin: Runa Eschwald 6458,5|6690,5 · Thora Brenner 6710,5|5754,5 · Kaja Hornfeld 7152,5|6956,5 */
  { id: "jagdtafel_weidenhain", name: "Jagdtafel von Weidenhain", region: "weidenhain", x: 6460.5, y: 6690.5 },
  { id: "jagdtafel_grauwacht", name: "Jagdtafel von Grauwacht", region: "fl_201_169", x: 6712.5, y: 5754.5 },
  { id: "jagdtafel_glutbrunn", name: "Jagdtafel von Glutbrunn", region: "fl_216_211", x: 7154.5, y: 6956.5 },
];
export const jagdtafel = (id: string): Jagdtafel | undefined => JAGD_TAFELN.find((t) => t.id === id);
/** Jagdmarken-Laden bei den Jagdmeisterinnen neben den Tafeln (Entscheidung des Nutzers 16.12.). Erweiterbar: weitere Waren einfach hier anhängen.
 *  etappe: nur in Welten, in denen diese Etappe an ist (die Handschuhe brauchen den Platz „haende“ – Etappe 2). Preis: Handschuhe so viel, wie man in
 *  8–10 Aufträgen verdient – Aufträge passend zum Level der Handschuhe (Gegner Stufe 20–39) bringen je 2 Marken (jagdLohn), also 20. */
export interface JagdWare { id: string; preis: number; etappe?: number }
export const JAGD_PREIS_HANDSCHUHE = 20;
/** Amulett des Tapferen (Nutzer 16.12.): doppelter Handschuh-Preis, Etappe 1 */
export const JAGD_PREIS_TAPFER = 40;
export const JAGD_LADEN: JagdWare[] = [...["haende_staerke", "haende_waldlaeufer", "haende_magie"].map((id) => ({ id, preis: JAGD_PREIS_HANDSCHUHE, etappe: 2 })), { id: "amulett_tapfer", preis: JAGD_PREIS_TAPFER, etappe: 1 }];
/** So nah muss man an der Tafel stehen, um bei der Jagdmeisterin daneben zu kaufen (Felder) */
export const JAGD_LADEN_WEIT = TAFEL_WEIT + 2;
/** Der laufende Auftrag (im Inventar) */
export interface JagdStand { typ: string; soll: number; ist: number; /** angenommen (ms) */ seit: number }
export interface JagdLohn { splitter: number; marken: number }
export interface JagdAngebot { nr: number; typ: string; name: string; stufe: number; n: number; lohn: JagdLohn; /** Regionen, in denen die Art lebt */ regionen: string[] }

const stufeVon = (D: MonsterDef): number => Math.max(1, Math.round(D.stufe ?? D.planStufe ?? 1));
/** Höchstes Heldenlevel (alle Kampf-Skills auf SKILL_MAX; gleiche Formel wie heldenlevel/gegnerStufe) */
export const HELD_MAX = Math.floor(0.25 * 2 * SKILL_MAX + 0.325 * 2 * SKILL_MAX);
/** Stufe für das Level-Fenster: wer stärker ist als jeder Held, zählt wie HELD_MAX – sonst käme er nie an die Tafel (Bugfix 09.12.: Eisgolem, Stufe 131) */
export const fensterStufe = (D: MonsterDef): number => Math.min(stufeVon(D), HELD_MAX);
/** Kommt diese Gegnerart als Auftrag in Frage? (kein Boss, keine Zielscheibe, nicht fest, nicht ausgeschlossen) */
export function jagdbar(typ: string): boolean { const D = MONSTER[typ]; return Boolean(D && !D.boss && !BOSSE[typ] && !D.zielscheibe && !D.fest && !D.unsichtbar && !(D.jagd && D.jagd.aus) && D.lp > 0); }
/** Wo die Art in der Welt lebt (Regionen mit einem Lager dieser Art) */
export const JAGD_REGIONEN: Map<string, string[]> = (() => { const m = new Map<string, string[]>();
  for (const z of WELTKAMPF) for (const l of z.lager) { const r = m.get(l.art) || []; if (!r.includes(z.region)) r.push(z.region); m.set(l.art, r); } return m; })();
/** Menge je Auftrag: aus dem Gegner-Eintrag, sonst aus der Stufe (niedrig 10–20, mittel 15–30, hoch 20–40) */
export function jagdSpanne(typ: string): [number, number] { const D = MONSTER[typ], J = D && D.jagd; if (J && J.min >= 1 && J.max >= J.min) return [Math.floor(J.min), Math.floor(J.max)];
  const s = D ? stufeVon(D) : 1; return s < 20 ? [10, 20] : s < 50 ? [15, 30] : [20, 40]; }
/** Lohn für einen Auftrag über n Abschüsse */
export function jagdLohn(typ: string, n: number): JagdLohn { const D = MONSTER[typ], s = D ? stufeVon(D) : 1, J = D && D.jagd;
  const je = J && J.splitter !== undefined ? J.splitter : 1 + Math.floor(s / 5);
  const marken = J && J.marken !== undefined ? J.marken : Math.min(5, 1 + Math.floor(s / 20));
  return { splitter: Math.max(0, Math.round(je * n)), marken: Math.max(0, Math.round(marken)) }; }
/** Die passenden Arten für einen Helden: level = Heldenlevel, frei(region) = darf er dorthin */
export function jagdKandidaten(level: number, frei: (region: string) => boolean): string[] {
  return [...JAGD_REGIONEN.entries()].filter(([typ, reg]) => jagdbar(typ) && reg.some(frei) && (() => { const s = fensterStufe(MONSTER[typ]); return s >= level - UNTER && s <= level + UEBER; })()).map(([typ]) => typ).sort(); }
/** Mitte jeder Region (Weltfelder) – für die Nähe zur Tafel */
const REGION_MITTE = new Map(WELTKAMPF.map((z) => [z.region, { x: z.x0 + z.b / 2, y: z.y0 + z.h / 2 }]));
/** Wie stark eine Art bei der Auswahl zählt: 1, oder (Nähe an) nach Entfernung ihrer nächsten Region zur Tafel */
export function jagdGewicht(typ: string, tafel?: { x: number; y: number }, gewicht = NAEHE_GEWICHT, weite = NAEHE_WEITE): number {
  if (!tafel || !gewicht) return 1; const d = Math.min(...(JAGD_REGIONEN.get(typ) || []).map((r) => { const m = REGION_MITTE.get(r); return m ? Math.hypot(m.x - tafel.x, m.y - tafel.y) : Infinity; }));
  return Number.isFinite(d) ? 1 / Math.pow(1 + d / weite, gewicht) : 0.001; }
/** 3 Angebote würfeln (verschiedene Arten). zufall: [0, 1); naehe: Tafel und Gewicht (vorbereitet, Standard aus) */
export function jagdAngebote(level: number, frei: (region: string) => boolean, zufall: () => number = Math.random, naehe?: { tafel: { x: number; y: number }; gewicht?: number; weite?: number }, /** 19.12. Neuwürfeln: diese Arten möglichst nicht wieder */ ohne: string[] = []): JagdAngebot[] {
  const alle = jagdKandidaten(level, frei), rest = alle.filter((t) => !ohne.includes(t));
  const k = (rest.length >= ANGEBOTE ? rest : alle).map((typ) => ({ typ, w: jagdGewicht(typ, naehe && naehe.tafel, naehe && naehe.gewicht !== undefined ? naehe.gewicht : NAEHE_GEWICHT, naehe && naehe.weite) })), aus: JagdAngebot[] = [];
  while (k.length && aus.length < ANGEBOTE) { const summe = k.reduce((n, x) => n + x.w, 0); let r = zufall() * summe, i = 0; while (i < k.length - 1 && r >= k[i].w) { r -= k[i].w; i++; }
    const typ = k.splice(i, 1)[0].typ, [a, b] = jagdSpanne(typ), n = a + Math.floor(zufall() * (b - a + 1));
    aus.push({ nr: aus.length + 1, typ, name: MONSTER[typ].name, stufe: stufeVon(MONSTER[typ]), n, lohn: jagdLohn(typ, n), regionen: (JAGD_REGIONEN.get(typ) || []).filter(frei) }); }
  return aus; }
/** Abbruch: Fehlertext oder null; kosten = wie viele Marken er kostet */
export function abbruchPruefen(stand: JagdStand | undefined, marken: number, jetzt = Date.now()): { fehler: string | null; kosten: number } {
  if (!stand) return { fehler: "Du hast gerade keinen Jagdauftrag.", kosten: 0 };
  if (marken >= ABBRUCH_MARKEN) return { fehler: null, kosten: ABBRUCH_MARKEN };
  if (jetzt - stand.seit >= ABBRUCH_FREI_MS) return { fehler: null, kosten: 0 };
  const min = Math.ceil((stand.seit + ABBRUCH_FREI_MS - jetzt) / 60000); return { fehler: `Abbrechen kostet ${ABBRUCH_MARKEN} Jagdmarken – oder warte noch ${min} Minute${min === 1 ? "" : "n"}, dann geht es kostenlos.`, kosten: 0 }; }
/** Gespeicherten Stand prüfen (aus dem Inventar) */
export function jagdStandPruefen(v: unknown): JagdStand | undefined { const o = v as Partial<JagdStand> | null; if (!o || typeof o !== "object" || typeof o.typ !== "string" || !MONSTER[o.typ]) return undefined;
  const soll = Math.floor(Number(o.soll)), ist = Math.floor(Number(o.ist)), seit = Number(o.seit); if (!(soll >= 1 && soll <= 1000) || !(ist >= 0) || !Number.isFinite(seit)) return undefined;
  return { typ: o.typ, soll, ist: Math.min(ist, soll), seit }; }

/** 19.12. (Wunsch des Nutzers): Die Angebote je Tafel bleiben fest, bis ein Auftrag angenommen oder gegen Marken neu gewürfelt wird – sie liegen im Inventar (JSON).
 *  Gespeicherte Angebote beim Laden prüfen: unbekannte Arten und kaputte Einträge fallen weg; höchstens 12 Tafeln mit je 6 Angeboten. */
export function jagdAngebotePruefen(v: unknown): Record<string, JagdAngebot[]> | undefined { if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const aus: Record<string, JagdAngebot[]> = {}, ganz = (x: unknown, a: number, b: number) => typeof x === "number" && Number.isInteger(x) && x >= a && x <= b;
  for (const [tafel, liste] of Object.entries(v as Record<string, unknown>).slice(0, 12)) { if (tafel.length > 40 || !Array.isArray(liste)) continue;
    const L = liste.slice(0, 6).filter((a): a is JagdAngebot => { const o = a as Partial<JagdAngebot>; return !!o && typeof o === "object" && typeof o.typ === "string" && !!MONSTER[o.typ] && ganz(o.nr, 0, 99) && ganz(o.n, 1, 10000)
      && !!o.lohn && ganz(o.lohn.splitter, 0, 1e7) && ganz(o.lohn.marken, 0, 1e7) && typeof o.name === "string" && typeof o.stufe === "number" && Array.isArray(o.regionen); })
      .map((a) => ({ nr: a.nr, typ: a.typ, name: String(a.name).slice(0, 60), stufe: a.stufe, n: a.n, lohn: { splitter: a.lohn.splitter, marken: a.lohn.marken }, regionen: a.regionen.slice(0, 200).map((r) => String(r).slice(0, 40)) }));
    if (L.length) aus[tafel] = L; }
  return Object.keys(aus).length ? aus : undefined; }
