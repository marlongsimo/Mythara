/*
 * Riftmere – Jagdaufträge auf dem Server (Etappe 1, shared/jagd.ts; hinter ETAPPE1_AN, Umgebung JAGD=an/aus).
 * Nachrichten (welt.ts): {t:"jagd", tat:"tafel", id} → Angebote, oder mit offenem Auftrag der Dialog der Jagdmeisterin; {t:"jagd", tat:"tauschen", id} (im Dialog bestätigt:
 * abbrechen gegen Marken bzw. kostenlos nach 1 h, dann Angebote); {t:"jagd", tat:"waehlen", nr}; {t:"jagd", tat:"abbrechen"}; {t:"jagd", tat:"stand"}.
 * 19.12. (Wunsch des Nutzers): Die Angebote je Tafel bleiben fest (im Inventar gespeichert, auch über einen Neustart), bis ein Auftrag angenommen wird;
 *   {t:"jagd", tat:"neu", id:<Tafel>} würfelt sie gegen Jagdmarken neu (Kosten: shared/regeln.ts REGELN.jagd.neuKosten, in der Werkstatt anpassbar).
 * Antworten: {t:"jagd", angebote, tafel, neuKosten, marken} · {t:"jagd", dialog:"schonAuftrag", tafel, auftrag, kosten, abbruchFrei, marken, genug} · {t:"jagd", auftrag, marken} (Stand)
 * Laden der Jagdmeisterin (Nutzer 16.12.): {t:"jagd", tat:"laden", id:<Tafel>} → {t:"jagd", laden:{tafel, waren:[{id, name, preis}], marken}};
 *   {t:"jagd", tat:"kaufen", id:<Tafel>, ware} → {t:"jagd", gekauft:{id, name, preis}, marken} (danach der Stand) oder {t:"jagd", fehler}.
 * · {t:"jagd", abschuss:{typ, ist, soll}} · {t:"jagd", fertig:{typ, n, lohn}} · {t:"jagd", abgebrochen, kosten} · {t:"jagd", fehler}.
 * Kampf-XP ×1,5 je Treffer am Auftragsgegner rechnet die Simulation (jagdTyp am Helden; index.ts setzt ihn über auftrag()).
 * Abschüsse meldet index.ts (jeder Held mit Schaden am Gegner, auch in der Gruppe).
 */
type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
import { eventErtrag, spielschalter } from "./spielschalter";
import { weltVonKennung, etappeFuer } from "../../shared/etappen";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { jagdVon, jagdSetzen, jagdAngeboteVon, jagdAngeboteSetzen, jagdmarkenDazu, aufnehmen, bodenDazu, platzFuer, QUESTLOHN } from "./inventar";
import { jagdAn, jagdtafel, jagdAngebote, jagdLohn, abbruchPruefen, JAGD_LADEN, JAGD_LADEN_WEIT, TAFEL_WEIT, ABBRUCH_MARKEN, ABBRUCH_FREI_MS, type JagdAngebot, type JagdLohn } from "../../shared/jagd";
import { MONSTER } from "../../shared/config";
import { REGELN } from "../../shared/regeln";
import { weltRegionBei } from "../../shared/karten";

export interface JagdHilfen { sb: Sb; senden(nutzer: string, m: object): void; /** Heldenlevel (Kampf) */ level(nutzer: string): number; /** darf der Spieler in die Region? */ frei(nutzer: string, region: string): boolean;
  /** Der Auftrag hat sich geändert (typ: Gegnerart, undefined: keiner) – index.ts setzt ihn am Helden in der Simulation (×1,5 Kampf-XP) */ auftrag(nutzer: string, typ?: string): void; /** Questmotor (Ereignisse jagd_angenommen, jagd_fertig) */ quest?(nutzer: string, art: "jagd_angenommen" | "jagd_fertig"): void; zufall?: () => number; jetzt?: () => number }
let H: JagdHilfen | null = null;
export function jagdEinrichten(h: JagdHilfen): void { H = h; }
const an = (nutzer: string): boolean => jagdAn(process.env.JAGD, weltVonKennung(nutzer)); /* Etappen je Welt (shared/etappen.ts) */
/** Die zuletzt geöffnete Tafel je Spieler (gewählt wird per Nummer aus deren gespeicherten Angeboten – die App kann keinen eigenen Auftrag erfinden) */
const zuletzt = new Map<string, string>();
const jetzt = (): number => (H && H.jetzt ? H.jetzt() : Date.now());

/** Stand an den Browser (nach dem Laden, nach jeder Änderung) */
export function jagdStand(nutzer: string): object | null { const j = jagdVon(nutzer); if (!j) return null; const s = j.stand, D = s && MONSTER[s.typ];
  return { t: "jagd", auftrag: s ? { typ: s.typ, name: D ? D.name : s.typ, soll: s.soll, ist: s.ist, seit: s.seit } : null, marken: j.marken, abbruchFrei: s ? !abbruchPruefen(s, 0, jetzt()).fehler : false }; }
const stand = (nutzer: string): void => { const m = jagdStand(nutzer); if (m && H) H.senden(nutzer, m); };
const fehler = (nutzer: string, text: string): string => { if (H) H.senden(nutzer, { t: "jagd", fehler: text }); return text; };

/** An der Tafel: 3 Angebote würfeln. wo: Stelle des Spielers (Weltfelder). Zurück: Fehlertext oder null */
export function jagdTafel(nutzer: string, id: string, wo: { x?: number; y?: number }): string | null { if (!H) return "Die Jagd ist nicht eingerichtet.";
  if (!an(nutzer)) return fehler(nutzer, "Die Jagdtafel ist noch leer.");
  const T = jagdtafel(id); if (!T) return fehler(nutzer, "Diese Tafel gibt es nicht.");
  if (wo.x === undefined || wo.y === undefined || Math.hypot(wo.x - T.x, wo.y - T.y) > TAFEL_WEIT) return fehler(nutzer, "Geh näher an die Jagdtafel.");
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar.");
  if (j.stand) { const p = abbruchPruefen(j.stand, j.marken, jetzt()), D = MONSTER[j.stand.typ]; /* Nutzer 02.12.: statt der Angebote der Dialog der Jagdmeisterin (Texte: Quests, quest_jagd.ts) */
    H.senden(nutzer, { t: "jagd", dialog: "schonAuftrag", tafel: id, auftrag: { typ: j.stand.typ, name: D ? D.name : j.stand.typ, soll: j.stand.soll, ist: j.stand.ist, seit: j.stand.seit },
      kosten: ABBRUCH_MARKEN, marken: j.marken, genug: j.marken >= ABBRUCH_MARKEN, abbruchFrei: !abbruchPruefen(j.stand, 0, jetzt()).fehler, freiAb: j.stand.seit + ABBRUCH_FREI_MS, geht: !p.fehler }); return null; }
  return anbieten(nutzer, id); }
/** Die Angebote der Tafel schicken: die gespeicherten, sonst (oder mit neu) 3 frisch würfeln und speichern */
function anbieten(nutzer: string, id: string, neu = false): string | null { if (!H) return null; const T = jagdtafel(id);
  const alt = jagdAngeboteVon(nutzer, id); let liste = neu ? undefined : alt;
  if (!liste) { liste = jagdAngebote(H.level(nutzer), (r) => H!.frei(nutzer, r), H.zufall, T ? { tafel: T } : undefined, neu && alt ? alt.map((a) => a.typ) : []); /* neu gewürfelt: andere Arten, wenn es genug gibt */ if (!liste.length) return fehler(nutzer, "Für dich hängt gerade nichts an der Tafel.");
    jagdAngeboteSetzen(H.sb, nutzer, id, liste); }
  zuletzt.set(nutzer, id); const j = jagdVon(nutzer);
  H.senden(nutzer, { t: "jagd", tafel: id, angebote: liste, neuKosten: REGELN.jagd.neuKosten, marken: j ? j.marken : 0 }); return null; }
/** 19.12.: Angebote gegen Jagdmarken neu würfeln (nur ohne laufenden Auftrag). Zurück: Fehlertext oder null */
export function jagdNeu(nutzer: string, id: string, wo: { x?: number; y?: number }): string | null { if (!H) return "Die Jagd ist nicht eingerichtet."; if (!an(nutzer)) return fehler(nutzer, "Die Jagdtafel ist noch leer.");
  const T = jagdtafel(id); if (!T) return fehler(nutzer, "Diese Tafel gibt es nicht.");
  if (wo.x === undefined || wo.y === undefined || Math.hypot(wo.x - T.x, wo.y - T.y) > TAFEL_WEIT) return fehler(nutzer, "Geh näher an die Jagdtafel.");
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar."); if (j.stand) return fehler(nutzer, "Du hast schon einen Jagdauftrag.");
  const k = Math.max(0, Math.round(REGELN.jagd.neuKosten)); if (j.marken < k) return fehler(nutzer, `Neu würfeln kostet ${k} Jagdmarken – du hast ${j.marken}.`);
  if (k && jagdmarkenDazu(H.sb, nutzer, -k) < 0) return fehler(nutzer, "Dafür hast du nicht genug Jagdmarken.");
  const f = anbieten(nutzer, id, true); if (f && k) jagdmarkenDazu(H.sb, nutzer, k); /* nichts gewürfelt: Marken zurück */
  if (!f) stand(nutzer); return f; }
/** Im Dialog bestätigt: den laufenden Auftrag abgeben (Marken oder kostenlos nach 1 h) und gleich neue Angebote. Zurück: Fehlertext oder null */
export function jagdTauschen(nutzer: string, id: string, wo: { x?: number; y?: number }): string | null { if (!H) return "Die Jagd ist nicht eingerichtet."; if (!an(nutzer)) return fehler(nutzer, "Die Jagdtafel ist noch leer.");
  const T = jagdtafel(id); if (!T) return fehler(nutzer, "Diese Tafel gibt es nicht.");
  if (wo.x === undefined || wo.y === undefined || Math.hypot(wo.x - T.x, wo.y - T.y) > TAFEL_WEIT) return fehler(nutzer, "Geh näher an die Jagdtafel.");
  const f = jagdAbbrechen(nutzer); if (f) return f; return anbieten(nutzer, id); }
/** Ein Angebot annehmen (Nummer aus den zuletzt gezeigten). Zurück: Fehlertext oder null */
export function jagdWaehlen(nutzer: string, nr: unknown): string | null { if (!H) return "Die Jagd ist nicht eingerichtet."; if (!an(nutzer)) return fehler(nutzer, "Die Jagdtafel ist noch leer.");
  const t = zuletzt.get(nutzer), L = t ? jagdAngeboteVon(nutzer, t) : undefined, a = L ? L.find((x) => x.nr === nr) : undefined; if (!a) return fehler(nutzer, "Dieser Auftrag hängt nicht mehr an der Tafel – schau noch einmal nach.");
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar."); if (j.stand) return fehler(nutzer, "Du hast schon einen Jagdauftrag.");
  zuletzt.delete(nutzer); jagdAngeboteSetzen(H.sb, nutzer, null); /* angenommen: alle Tafeln würfeln beim nächsten Mal neu */ jagdSetzen(H.sb, nutzer, { typ: a.typ, soll: a.n, ist: 0, seit: jetzt() }); H.auftrag(nutzer, a.typ); if (H.quest) H.quest(nutzer, "jagd_angenommen"); stand(nutzer); return null; }
/** Abbrechen: kostet Marken (oder nach einer Stunde kostenlos). Zurück: Fehlertext oder null */
export function jagdAbbrechen(nutzer: string): string | null { if (!H) return "Die Jagd ist nicht eingerichtet.";
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar."); const p = abbruchPruefen(j.stand, j.marken, jetzt()); if (p.fehler) return fehler(nutzer, p.fehler);
  if (p.kosten && jagdmarkenDazu(H.sb, nutzer, -p.kosten) < 0) return fehler(nutzer, "Dafür hast du nicht genug Jagdmarken.");
  jagdSetzen(H.sb, nutzer, undefined); H.auftrag(nutzer, undefined); H.senden(nutzer, { t: "jagd", abgebrochen: true, kosten: p.kosten }); stand(nutzer); return null; }
/** Ein Abschuss (index.ts: jeder Held mit Schaden). wo: Stelle des Gegners (Weltfelder) – dort landet Lohn, der nicht mehr in den Rucksack passt.
 *  Zurück: der Lohn, wenn der Auftrag damit fertig ist */
export function jagdAbschuss(nutzer: string, typ: string, wo?: { x: number; y: number }): JagdLohn | null { if (!H || !an(nutzer)) return null;
  const j = jagdVon(nutzer); if (!j || !j.stand || j.stand.typ !== typ) return null; const s = { ...j.stand, ist: j.stand.ist + 1 };
  if (s.ist < s.soll) { jagdSetzen(H.sb, nutzer, s); H.senden(nutzer, { t: "jagd", abschuss: { typ, ist: s.ist, soll: s.soll } }); return null; }
  /* fertig: Lohn sofort (wie ein Kopfgeldauftrag): Splitter und Marken – die Kampf-XP gab es schon je Treffer (×1,5) */
  const basis = jagdLohn(typ, s.soll), mal = spielschalter().lohnMal;
  const L = { splitter: eventErtrag(basis.splitter, mal), marken: eventErtrag(basis.marken, mal) }; jagdSetzen(H.sb, nutzer, undefined);
  if (L.splitter) { const k = aufnehmen(H.sb, nutzer, "splitter", L.splitter); if (k < L.splitter && wo) bodenDazu(weltRegionBei(wo.x, wo.y), wo.x, wo.y, "splitter", L.splitter - k, nutzer, QUESTLOHN); }
  if (L.marken) jagdmarkenDazu(H.sb, nutzer, L.marken); H.auftrag(nutzer, undefined);
  if (H.quest) H.quest(nutzer, "jagd_fertig");
  H.senden(nutzer, { t: "jagd", fertig: { typ, name: MONSTER[typ] ? MONSTER[typ].name : typ, n: s.soll, lohn: L } }); stand(nutzer); return L; }
/** Gegnerart des laufenden Auftrags (index.ts beim Betreten der Kampfwelt) */
export function jagdTypVon(nutzer: string): string | undefined { if (!an(nutzer)) return undefined; const j = jagdVon(nutzer); return j && j.stand ? j.stand.typ : undefined; }
/** Nur für Tests */
export function jagdVergessen(): void { zuletzt.clear(); }

/* ───────── Laden der Jagdmeisterin (Jagdmarken, shared/jagd.ts JAGD_LADEN) ───────── */
const waren = (nutzer: string) => JAGD_LADEN.filter((w) => GEGENSTAENDE[w.id] && (!w.etappe || etappeFuer(w.etappe, nutzer)));
function amLaden(nutzer: string, id: string, wo: { x?: number; y?: number }): string | null {
  if (!an(nutzer)) return "Die Jagdmeisterin hat noch nichts für dich."; const T = jagdtafel(id); if (!T) return "Diese Tafel gibt es nicht.";
  if (wo.x === undefined || wo.y === undefined || Math.hypot(wo.x - T.x, wo.y - T.y) > JAGD_LADEN_WEIT) return "Geh näher an die Jagdmeisterin."; return null; }
/** Waren und Marken zeigen. Zurück: Fehlertext oder null */
export function jagdLaden(nutzer: string, id: string, wo: { x?: number; y?: number }): string | null { if (!H) return "Die Jagd ist nicht eingerichtet.";
  const f = amLaden(nutzer, id, wo); if (f) return fehler(nutzer, f); const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar.");
  H.senden(nutzer, { t: "jagd", laden: { tafel: id, waren: waren(nutzer).map((w) => ({ id: w.id, name: GEGENSTAENDE[w.id].name, preis: w.preis })), marken: j.marken } }); return null; }
/** Eine Ware gegen Jagdmarken kaufen. Zurück: Fehlertext oder null */
export function jagdKaufen(nutzer: string, id: string, ware: string, wo: { x?: number; y?: number }): string | null { if (!H) return "Die Jagd ist nicht eingerichtet.";
  const f = amLaden(nutzer, id, wo); if (f) return fehler(nutzer, f); const W = waren(nutzer).find((w) => w.id === ware); if (!W) return fehler(nutzer, "Das hat die Jagdmeisterin nicht.");
  const j = jagdVon(nutzer); if (!j) return fehler(nutzer, "Kein Inventar."); if (j.marken < W.preis) return fehler(nutzer, `Dafür brauchst du ${W.preis} Jagdmarken – du hast ${j.marken}.`);
  if (!platzFuer(nutzer, W.id)) return fehler(nutzer, "Dein Rucksack ist voll.");
  if (jagdmarkenDazu(H.sb, nutzer, -W.preis) < 0) return fehler(nutzer, "Dafür hast du nicht genug Jagdmarken.");
  if (!aufnehmen(H.sb, nutzer, W.id, 1)) { jagdmarkenDazu(H.sb, nutzer, W.preis); return fehler(nutzer, "Dein Rucksack ist voll."); }
  H.senden(nutzer, { t: "jagd", gekauft: { id: W.id, name: GEGENSTAENDE[W.id].name, preis: W.preis }, marken: j.marken - W.preis }); stand(nutzer); return null; }
