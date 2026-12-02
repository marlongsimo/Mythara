/*
 * Riftmere – Jagdaufträge auf dem Server (Etappe 1, shared/jagd.ts; hinter ETAPPE1_AN, Umgebung JAGD=an/aus).
 * Nachrichten (welt.ts): {t:"jagd", tat:"tafel", id} → Angebote; {t:"jagd", tat:"waehlen", nr}; {t:"jagd", tat:"abbrechen"}; {t:"jagd", tat:"stand"}.
 * Antworten: {t:"jagd", angebote, tafel} · {t:"jagd", auftrag, marken} (Stand) · {t:"jagd", abschuss:{typ, ist, soll}} · {t:"jagd", fertig:{typ, n, lohn}} · {t:"jagd", fehler}.
 * Abschüsse meldet index.ts (jeder Held mit Schaden am Gegner, auch in der Gruppe).
 */
type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
import { jagdVon, jagdSetzen, jagdmarkenDazu, aufnehmen, bodenDazu, QUESTLOHN } from "./inventar";
import { jagdAn, jagdtafel, jagdAngebote, jagdLohn, abbruchPruefen, TAFEL_WEIT, type JagdAngebot, type JagdLohn } from "../../shared/jagd";
import { MONSTER } from "../../shared/config";
import { weltRegionBei } from "../../shared/karten";

export interface JagdHilfen { sb: Sb; senden(nutzer: string, m: object): void; /** Heldenlevel (Kampf) */ level(nutzer: string): number; /** darf der Spieler in die Region? */ frei(nutzer: string, region: string): boolean;
  /** Bonus-Kampf-XP gutschreiben (verteilt wie im Kampf) */ xp(nutzer: string, xp: number): void; zufall?: () => number; jetzt?: () => number }
let H: JagdHilfen | null = null;
export function jagdEinrichten(h: JagdHilfen): void { H = h; }
const an = (): boolean => jagdAn(process.env.JAGD);
/** Die zuletzt gezeigten Angebote je Spieler (gewählt wird per Nummer – der Browser kann keinen eigenen Auftrag erfinden) */
const angebote = new Map<string, { tafel: string; liste: JagdAngebot[]; bis: number }>();
const jetzt = (): number => (H && H.jetzt ? H.jetzt() : Date.now());

/** Stand an den Browser (nach dem Laden, nach jeder Änderung) */
export function jagdStand(nutzer: string): object | null { const j = jagdVon(nutzer); if (!j) return null; const s = j.stand, D = s && MONSTER[s.typ];
  return { t: "jagd", auftrag: s ? { typ: s.typ, name: D ? D.name : s.typ, soll: s.soll, ist: s.ist, seit: s.seit } : null, marken: j.marken, abbruchFrei: s ? !abbruchPruefen(s, 0, jetzt()).fehler : false }; }
const stand = (nutzer: string): void => { const m = jagdStand(nutzer); if (m && H) H.senden(nutzer, m); };
const fehler = (nutzer: string, text: string): string => { if (H) H.senden(nutzer, { t: "jagd", fehler: text }); return text; };

/** An der Tafel: 3 Angebote würfeln. wo: Stelle des Spielers (Weltfelder). Zurück: Fehlertext oder null */
export function jagdTafel(nutzer: string, id: string, wo: { x?: number; y?: number }): string | null { if (!H) return "Die Jagd ist nicht eingerichtet.";
  if (!an()) return fehler(nutzer, "Die Jagdtafel ist noch leer.");
  const T = jagdtafel(id); if (!T) return fehler(nutzer, "Diese Tafel gibt es nicht.");
  if (wo.x === undefined || wo.y === undefined || Math.hypot(wo.x - T.x, wo.y - T.y) > TAFEL_WEIT) return fehler(nutzer, "Geh näher an die Jagdtafel.");
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar.");
  if (j.stand) { stand(nutzer); return fehler(nutzer, `Du jagst schon: noch ${j.stand.soll - j.stand.ist} × ${MONSTER[j.stand.typ] ? MONSTER[j.stand.typ].name : j.stand.typ}.`); }
  const liste = jagdAngebote(H.level(nutzer), (r) => H!.frei(nutzer, r), H.zufall); if (!liste.length) return fehler(nutzer, "Für dich hängt gerade nichts an der Tafel.");
  angebote.set(nutzer, { tafel: id, liste, bis: jetzt() + 10 * 60 * 1000 }); H.senden(nutzer, { t: "jagd", tafel: id, angebote: liste }); return null; }
/** Ein Angebot annehmen (Nummer aus den zuletzt gezeigten). Zurück: Fehlertext oder null */
export function jagdWaehlen(nutzer: string, nr: unknown): string | null { if (!H) return "Die Jagd ist nicht eingerichtet."; if (!an()) return fehler(nutzer, "Die Jagdtafel ist noch leer.");
  const A = angebote.get(nutzer), a = A && A.bis > jetzt() ? A.liste.find((x) => x.nr === nr) : undefined; if (!a) return fehler(nutzer, "Dieser Auftrag hängt nicht mehr an der Tafel – schau noch einmal nach.");
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar."); if (j.stand) return fehler(nutzer, "Du hast schon einen Jagdauftrag.");
  angebote.delete(nutzer); jagdSetzen(H.sb, nutzer, { typ: a.typ, soll: a.n, ist: 0, seit: jetzt() }); stand(nutzer); return null; }
/** Abbrechen: kostet Marken (oder nach einer Stunde kostenlos). Zurück: Fehlertext oder null */
export function jagdAbbrechen(nutzer: string): string | null { if (!H) return "Die Jagd ist nicht eingerichtet.";
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar."); const p = abbruchPruefen(j.stand, j.marken, jetzt()); if (p.fehler) return fehler(nutzer, p.fehler);
  if (p.kosten && jagdmarkenDazu(H.sb, nutzer, -p.kosten) < 0) return fehler(nutzer, "Dafür hast du nicht genug Jagdmarken.");
  jagdSetzen(H.sb, nutzer, undefined); H.senden(nutzer, { t: "jagd", abgebrochen: true, kosten: p.kosten }); stand(nutzer); return null; }
/** Ein Abschuss (index.ts: jeder Held mit Schaden). wo: Stelle des Gegners (Weltfelder) – dort landet Lohn, der nicht mehr in den Rucksack passt.
 *  Zurück: der Lohn, wenn der Auftrag damit fertig ist */
export function jagdAbschuss(nutzer: string, typ: string, wo?: { x: number; y: number }): JagdLohn | null { if (!H || !an()) return null;
  const j = jagdVon(nutzer); if (!j || !j.stand || j.stand.typ !== typ) return null; const s = { ...j.stand, ist: j.stand.ist + 1 };
  if (s.ist < s.soll) { jagdSetzen(H.sb, nutzer, s); H.senden(nutzer, { t: "jagd", abschuss: { typ, ist: s.ist, soll: s.soll } }); return null; }
  /* fertig: Lohn sofort (wie Slayer in OSRS) */
  const L = jagdLohn(typ, s.soll); jagdSetzen(H.sb, nutzer, undefined);
  if (L.splitter) { const k = aufnehmen(H.sb, nutzer, "splitter", L.splitter); if (k < L.splitter && wo) bodenDazu(weltRegionBei(wo.x, wo.y), wo.x, wo.y, "splitter", L.splitter - k, nutzer, QUESTLOHN); }
  if (L.marken) jagdmarkenDazu(H.sb, nutzer, L.marken); if (L.xp) H.xp(nutzer, L.xp);
  H.senden(nutzer, { t: "jagd", fertig: { typ, name: MONSTER[typ] ? MONSTER[typ].name : typ, n: s.soll, lohn: L } }); stand(nutzer); return L; }
/** Nur für Tests */
export function jagdVergessen(): void { angebote.clear(); }
