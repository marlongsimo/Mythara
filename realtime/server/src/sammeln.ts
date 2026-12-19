/*
 * Mythara Echtzeit – Sammelberufe auf dem Server (Holzfällerei: holz.ts, Bergbau: bergbau.ts). Der Server ist die einzige Wahrheit:
 *   · „start“: Nähe zum Ziel, Level, bestes benutzbares Werkzeug (Rucksack oder Hand), Ziel noch da, Platz im Rucksack.
 *   · Im Takt ein Versuch (hiebChance): Erfolg → ein Stück (stapelt nicht) + XP, mit 25 % dazu 5–15 Splitter; danach ist das Ziel mit seiner
 *     Erschöpfungschance leer (Stumpf bzw. leere Ader) – für alle, bis es nachwächst.
 *   · Aktiver Moment (Kernschlag / Riss): nach einem erfolgreichen Versuch manchmal ein Fenster (Nutzer 02.12.: nicht nach Fehlschlägen); wer darin antippt, bekommt zwei Stücke und 50 % mehr XP.
 *   · Abbruch: weggegangen, Rucksack voll, Ziel leer, anderes Ziel („stop“) oder Verbindung weg.
 * Die XP liegen im Inventar des Helden (inventar.ts → berufe.<beruf>), wie die Bank – keine neue Tabelle.
 * Weltzustand je Welt (Entscheidung des Nutzers 07.12., KANON): leere und wandernde Stellen gelten nur in der Welt, in der es passiert ist
 * (Riftmere 1 = "beta", Riftmere Admin = "admin", später weitere). Welt eines Spielers aus seiner Kennung (admin:<uuid>); Meldungen nur an dieselbe Welt.
 */
import { zeitaufgaben } from "./inventar";
import { eventErtrag, spielschalter } from "./spielschalter";
import { nebenan } from "../../shared/nebenan";
import { levelAus } from "../../shared/kampfwerte";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { hiebChance, koederFuer, wanderFaktor, MITTEN_CHANCE, SammelArt, SammelWerkzeug, SPLITTER_CHANCE, SPLITTER_MIN, SPLITTER_MAX } from "../../shared/sammeln";
import { berufVorteil, aufnehmen, abgeben, anzahlVon, berufXp, berufXpDazu, besitzt, freieFaecher, platzFuer, petsVon, petDazu } from "./inventar";
import { petFuerBeruf, petChance, petAnsage } from "../../shared/pets";
import { sammelPet } from "./sammelbuch";
import { weltVonNutzer, WELT_HIER } from "./weltzuordnung";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export interface SammelSpieler { nutzer: string; gast: boolean; wx?: number; wy?: number }
export interface SammelZiel { id: string; art: string; x: number; y: number }
/** Was einen Sammelberuf ausmacht; Nachrichten an den Browser: { t, tat: start | hieb | <ertrag> | <moment> | stop | nein } und { t: <liste>, weg } */
export interface SammelBeruf {
  beruf: string; t: string; liste: string; arten: Record<string, SammelArt>; ziel: (id: string) => SammelZiel | undefined; werkzeuge: SammelWerkzeug[];
  /** #214: nur von den vier angrenzenden Feldern (N, O, S, W) – Holzfällen, Bergbau; sonst Abstand bis weit */ nurNebenan?: boolean;
  taktMs: number; weit: number; momentChance: number; momentMs: number; tatErtrag: string; tatMoment: string; grundLeer: string;
  texte: { ohneWerkzeug: string; werkzeugLevel: (level: number) => string; weg: (a: SammelArt) => string; level: (a: SammelArt) => string; gast: string; unbekannt: string; nah: string };
  /** nur Tests: Umgebungsvariablen <ENV>_KERN (Chance des Moments) und <ENV>_FALL (Faktor auf die Erschöpfung, 0 = nie leer) */
  env: string;
  /** ohne Werkzeug sammeln (Pflücken) und ohne Splitter-Wurf */ ohneWerkzeug?: boolean; ohneSplitter?: boolean;
  /** Wandernde Stellen (Fischen, Würmer): je Gruppe sind nur „aktiv“ Ziele da; ist eine Stelle leer gefischt oder nach „ms“, zieht sie zu einer anderen der Gruppe */
  wandern?: { ziele: () => SammelZiel[]; gruppe: (id: string) => string; aktiv: (gruppe: string) => number; ms: number };
  /** Text, wenn der Köder fehlt (SammelArt.koeder) */ ohneKoeder?: (a: SammelArt) => string;
  /** Seltener Fund je Stück (Süden #126, der alte Hecht): Gegenstand, Questziel („sammeln“) und Text – oder null */ selten?: (nutzer: string, zielId: string) => { g: string; ziel: string; text: string } | null;
  /** Darf dieser Spieler hier sammeln? (Fischen: Wehrkolk erst mit Quest-Schalter) Zurück: Fehlertext oder null */ erlaubt?: (nutzer: string, ziel: SammelZiel) => string | null;
}
interface Sitzung { s: SammelSpieler; ziel: SammelZiel; naechst: number; momentBis: number; stufe: number; /** #180-Nachtrag: Stücke in dieser Sitzung (mitten im Wurf weiter erst nach dem ersten) */ gefangen?: number }
type Senden = (s: SammelSpieler, m: object) => void;

/** Quest-Ziele (SammelArt.quest): quests.ts setzt, ob man darf und was ein Stück bewirkt */
export const SAMMEL_QUEST = { pruefen: (_nutzer: string, _art: string, _quest: string): string | null => "Das geht noch nicht.", ertrag: (_nutzer: string, _art: string, _quest: string): void => { /* quests.ts */ } };
/** Zufall (für Tests austauschbar) */
export let wuerfel = Math.random; export function wuerfelSetzen(f: () => number): void { wuerfel = f; }

/** Alle Sammelberufe nach ihrer Nachricht (holz, berg, fisch …) – für den Server-Auftrag (auftrag.ts: Standplatz an der Sammelstelle) */
export const SAMMEL_BERUFE = new Map<string, SammelBeruf>();
export function sammelBeruf(B: SammelBeruf) { SAMMEL_BERUFE.set(B.t, B);
  let sb: Sb = async () => null, senden: Senden = () => {}, alle: () => Iterable<SammelSpieler> = () => [];
  const sitzungen = new Map<SammelSpieler, Sitzung>();
  /* Weltzustand je Welt: leer (bis wann), ruhend = wandernde Stelle gerade nicht da, naechster Wechsel je Gruppe, Faktor je Stelle */
  interface WeltZustand { leer: Map<string, number>; ruhend: Set<string>; wechselJe: Map<string, number>; verteilt: boolean; faktorJe: Map<string, number> }
  const welten = new Map<string, WeltZustand>(), STANDARD_WELT = WELT_HIER;
  const zu = (w: string = STANDARD_WELT): WeltZustand => { let Z = welten.get(w); if (!Z) { Z = { leer: new Map(), ruhend: new Set(), wechselJe: new Map(), verteilt: false, faktorJe: new Map() }; welten.set(w, Z); } return Z; };
  const weltVon = (s: SammelSpieler): string => weltVonNutzer(s.nutzer);
  /** #180-Nachtrag: Faktor auf fall je Stelle (neu gewürfelt, wenn sie aktiv wird) – unregelmäßiges Weiterziehen */
  const faktor = (id: string, w: string = STANDARD_WELT): number => { const F = zu(w).faktorJe; let f = F.get(id); if (f === undefined) { f = wanderFaktor(wuerfel()); F.set(id, f); } return f; };
  /* Takt für Tests einstellbar (<ENV>_TAKT_MS, #27) – im Spiel gilt der Wert des Berufs */
  const TAKT_MS = process.env[B.env + "_TAKT_MS"] !== undefined ? Number(process.env[B.env + "_TAKT_MS"]) : B.taktMs;
  const WANDER_MS = process.env[B.env + "_WANDER_MS"] !== undefined ? Number(process.env[B.env + "_WANDER_MS"]) : B.wandern ? B.wandern.ms : 0;
  function verteilen(jetzt: number, w: string = STANDARD_WELT): void { const Z = zu(w); if (Z.verteilt || !B.wandern) return; Z.verteilt = true; const W = B.wandern;
    const gruppen = new Map<string, string[]>(); for (const z of W.ziele()) { const g = W.gruppe(z.id); gruppen.set(g, [...(gruppen.get(g) || []), z.id]); }
    for (const [g, ids] of gruppen) { const mix = [...ids].sort(() => wuerfel() - 0.5); mix.slice(W.aktiv(g)).forEach((id) => Z.ruhend.add(id)); Z.wechselJe.set(g, jetzt + WANDER_MS * (0.5 + wuerfel())); } }
  /** Stelle id zieht weiter (in Welt w): sie ruht, eine ruhende derselben Gruppe kommt dafür */
  function weiterziehen(id: string, jetzt: number, w: string = STANDARD_WELT): void { if (!B.wandern) return; const W = B.wandern, g = W.gruppe(id), Z = zu(w);
    const frei = W.ziele().filter((z) => W.gruppe(z.id) === g && Z.ruhend.has(z.id) && z.id !== id); Z.ruhend.add(id);
    if (frei.length) { const neu = frei[Math.floor(wuerfel() * frei.length)].id; Z.ruhend.delete(neu); Z.faktorJe.delete(neu); } else { Z.ruhend.delete(id); Z.faktorJe.delete(id); } /* die neue Stelle würfelt ihren Faktor */
    Z.wechselJe.set(g, jetzt + WANDER_MS * (0.5 + wuerfel()));
    for (const [o, z] of [...sitzungen]) if (weltVon(o) === w && Z.ruhend.has(z.ziel.id)) stop(o, B.grundLeer); }
  const MOMENT = process.env[B.env + "_KERN"] !== undefined ? Number(process.env[B.env + "_KERN"]) : B.momentChance;
  const FAKTOR = process.env[B.env + "_FALL"] !== undefined ? Number(process.env[B.env + "_FALL"]) : 1;
  const PET_ZWANG = process.env.PET_CHANCE !== undefined ? Number(process.env.PET_CHANCE) : -1; /* #170: nur für Tests – feste Chance je Abbau statt petChance */
  const level = (nutzer: string): number => levelAus(berufXp(nutzer, B.beruf));
  const daNoch = (id: string, jetzt = Date.now(), w: string = STANDARD_WELT) => { verteilen(jetzt, w); const Z = zu(w); return !(Z.leer.get(id)! > jetzt) && !Z.ruhend.has(id); };
  /** Die leeren Ziele einer Welt (für die Anzeige): [id, Sekunden bis nachgewachsen] – ohne Welt: Riftmere 1 */
  const erschoepfte = (jetzt = Date.now(), w: string = STANDARD_WELT): [string, number][] => { verteilen(jetzt, w); const Z = zu(w); return [...[...Z.leer].filter(([, bis]) => bis > jetzt).map(([id, bis]) => [id, Math.ceil((bis - jetzt) / 1000)] as [string, number]), ...[...Z.ruhend].map((id) => [id, 0] as [string, number])]; };
  /** Stand an alle Spieler dieser Welt */
  const allenMelden = (w: string = STANDARD_WELT) => { const m = { t: B.liste, weg: erschoepfte(Date.now(), w) }; for (const s of alle()) if (weltVon(s) === w) senden(s, m); };
  /** Bestes Werkzeug, das man mit diesem Level benutzen darf (Rucksack oder Hand) */
  const bestes = (nutzer: string, L: number, A?: SammelArt) => { const hat = new Set(besitzt(nutzer)); let st = -1; for (const w of B.werkzeuge) if (hat.has(w.g) && w.level <= L && (!A || !A.werkzeug || A.werkzeug === w.g)) st = Math.max(st, w.stufe); return st; };
  const nah = (s: SammelSpieler, z: SammelZiel) => s.wx !== undefined && s.wy !== undefined && (B.nurNebenan ? nebenan(s.wx, s.wy, z.x, z.y) : Math.hypot(s.wx - z.x, s.wy - z.y) <= B.weit);

  function stop(s: SammelSpieler, grund = ""): void { const z = sitzungen.get(s); if (!z) return; sitzungen.delete(s); senden(s, { t: B.t, tat: "stop", id: z.ziel.id, grund }); }
  /** Mit dem Sammeln beginnen. Zurück: Fehlertext oder null */
  function start(s: SammelSpieler, id: string): string | null {
    if (s.gast) return B.texte.gast;
    const z = B.ziel(id); if (!z) return B.texte.unbekannt; const A = B.arten[z.art];
    if (!nah(s, z)) return B.texte.nah;
    if (!daNoch(id, Date.now(), weltVon(s))) return B.texte.weg(A);
    if (B.erlaubt) { const e = B.erlaubt(s.nutzer, z); if (e) return e; }
    const L = level(s.nutzer); if (L < A.level) return B.texte.level(A);
    if (A.quest) { const f = SAMMEL_QUEST.pruefen(s.nutzer, z.art, A.quest); if (f) return f; } /* Questziel: nur mit dem Auftrag */
    const st = B.ohneWerkzeug ? 0 : bestes(s.nutzer, L, A);
    if (st < 0) { const passend = B.werkzeuge.filter((w) => !A.werkzeug || w.g === A.werkzeug), hat = passend.filter((w) => besitzt(s.nutzer).includes(w.g)); return hat.length ? B.texte.werkzeugLevel(Math.min(...hat.map((w) => w.level))) : B.texte.ohneWerkzeug; }
    if (koederFuer(A, (g) => anzahlVon(s.nutzer, g)) === "fehlt") return B.ohneKoeder ? B.ohneKoeder(A) : "Dir fehlt der Köder.";
    if (freieFaecher(s.nutzer) <= 0) return "Dein Rucksack ist voll.";
    sitzungen.set(s, { s, ziel: z, naechst: Date.now() + TAKT_MS, momentBis: 0, stufe: st });
    senden(s, { t: B.t, tat: "start", id, werkzeug: B.ohneWerkzeug ? undefined : B.werkzeuge.find((w) => w.stufe === st && (!A.werkzeug || w.g === A.werkzeug))!.g }); return null;
  }
  /** Ein Stück (beim Moment zwei): Rucksack, XP, Splitter-Wurf, Erschöpfung. Zurück: ob es weitergeht */
  function ernten(z: Sitzung, moment: boolean, jetzt: number): boolean {
    const { s, ziel } = z, A = B.arten[ziel.art], G = GEGENSTAENDE[A.ertrag]; let stuecke = 0, splitter = 0; const bonus = spielschalter();
    for (let i = 0; i < (moment ? 2 : 1); i++) { const K = koederFuer(A, (g) => anzahlVon(s.nutzer, g)); if (K === "fehlt") break; if (!aufnehmen(sb, s.nutzer, A.ertrag, 1)) break; stuecke++; if (K) abgeben(sb, s.nutzer, K.g);
      if (!B.ohneSplitter && wuerfel() < SPLITTER_CHANCE) { const n = SPLITTER_MIN + Math.floor(wuerfel() * (SPLITTER_MAX - SPLITTER_MIN + 1)); if (platzFuer(s.nutzer, "splitter")) splitter += aufnehmen(sb, s.nutzer, "splitter", eventErtrag(n, bonus.lohnMal)); } }
    if (!stuecke) { stop(s, koederFuer(A, (g) => anzahlVon(s.nutzer, g)) === "fehlt" ? "koeder" : "voll"); return false; }
    if (!A.quest) zeitaufgaben(sb, s.nutzer, "sammeln", stuecke);
    z.gefangen = (z.gefangen || 0) + stuecke;
    const vorher = level(s.nutzer), xp = eventErtrag(A.xp * stuecke * (moment ? 1.5 : 1), bonus.xpMal); berufXpDazu(sb, s.nutzer, B.beruf, Math.round(xp * berufVorteil(s.nutzer, B.beruf).xpMal * 100) / 100); /* Etappe 2: Teile der Skilling-Bosse +0,5 % je Teil */ const nachher = level(s.nutzer);
    senden(s, { t: B.t, tat: B.tatErtrag, id: ziel.id, g: A.ertrag, name: G ? G.name : A.ertrag, n: stuecke, xp, splitter, [B.tatMoment]: moment, level: nachher, aufstieg: nachher > vorher ? nachher : 0 });
    { const P = petFuerBeruf(B.beruf); /* #170: Skilling-Pet – je abgebautem Stück ein Wurf, Chance nach der Stufe der Ressource; je Beruf nur eins */
      if (P && !A.quest && !petsVon(s.nutzer).includes(P.id)) for (let i = 0; i < stuecke; i++) if (wuerfel() < (PET_ZWANG >= 0 ? PET_ZWANG : petChance(A.level))) {
        const wo = petDazu(sb, s.nutzer, P.id); if (wo) { sammelPet(s.nutzer, P.id); /* Sammelbuch */ senden(s, { t: "pet", tat: "fund", id: P.id, wo }); /* wo: rucksack (folgt gleich) oder bank (Rucksack voll) */ const text = petAnsage((s as { name?: string }).name || "Jemand", P); for (const o of alle()) if (weltVon(o) === weltVon(s)) senden(o, { t: "chat", kanal: "system", text, zeit: Date.now() }); } /* Ansage nur in derselben Welt */ break; } }
    if (!A.quest) for (let i = 0; i < stuecke; i++) SAMMEL_QUEST.ertrag(s.nutzer, ziel.art, ""); /* Quests mit „anzahl“ (2 Flachs, 4 Kupfer …): jedes Stück zählt */
    if (B.selten) for (let i = 0; i < stuecke; i++) { const R = B.selten(s.nutzer, ziel.id); if (R && aufnehmen(sb, s.nutzer, R.g, 1)) { if (R.ziel) SAMMEL_QUEST.ertrag(s.nutzer, R.ziel, ""); senden(s, { t: "chat", kanal: "system", text: R.text, zeit: Date.now() }); break; } } /* #126: seltener Fang */
    if (A.quest) { SAMMEL_QUEST.ertrag(s.nutzer, ziel.art, A.quest); stop(s, "fertig"); return false; } /* Questziel: ein Stück, fertig – das Ziel bleibt für andere stehen */
    const w = weltVon(s), Z = zu(w);
    if (B.wandern && wuerfel() < A.fall * faktor(ziel.id, w) * FAKTOR) { weiterziehen(ziel.id, jetzt, w); allenMelden(w); return false; } /* #180-Nachtrag: je Stelle 6–20 % (bei fall 0,12) */
    if (!B.wandern && wuerfel() < A.fall * FAKTOR) { Z.leer.set(ziel.id, jetzt + A.nachwachsen * 1000); /* #180-Nachtrag: wandernde Stellen werden nicht leer, sie ziehen weiter (oben) – vorher kam hier ein zweiter Wurf dazu (≈ 23 % statt 12 %) */ for (const [o, x] of [...sitzungen]) if (x.ziel.id === ziel.id && weltVon(o) === w) stop(o, B.grundLeer); allenMelden(w); return false; }
    if (freieFaecher(s.nutzer) <= 0) { stop(s, "voll"); return false; }
    if (koederFuer(A, (g) => anzahlVon(s.nutzer, g)) === "fehlt") { stop(s, "koeder"); return false; }
    return true;
  }
  /** Der aktive Moment (Kernschlag / Riss) wurde angetippt */
  function moment(s: SammelSpieler): void { const z = sitzungen.get(s); if (!z) return; const jetzt = Date.now();
    if (!z.momentBis || jetzt > z.momentBis + 300 /* Laufzeit */) { z.momentBis = 0; return; }
    z.momentBis = 0; if (ernten(z, true, jetzt)) z.naechst = jetzt + TAKT_MS; }
  /** Takt: alle 100 ms (vom Weltserver gerufen) */
  function takt(jetzt = Date.now()): void {
    if (!welten.size) zu(); /* Riftmere 1 gibt es immer (wie bisher: Wandern läuft auch ohne Spieler) */
    for (const [w, Z] of welten) { let nach = false; for (const [id, bis] of [...Z.leer]) if (bis <= jetzt) { Z.leer.delete(id); nach = true; }
      if (B.wandern && WANDER_MS > 0) { verteilen(jetzt, w); const W = B.wandern; for (const [g, bis] of [...Z.wechselJe]) { if (jetzt < bis) continue;   /* eine Stelle der Gruppe zieht weiter */
        const da = W.ziele().filter((z) => W.gruppe(z.id) === g && !Z.ruhend.has(z.id)); if (da.length) weiterziehen(da[Math.floor(wuerfel() * da.length)].id, jetzt, w); else Z.wechselJe.set(g, jetzt + WANDER_MS); nach = true; } }
      if (nach) allenMelden(w); }
    for (const [s, z] of [...sitzungen]) {
      if (!nah(s, z.ziel)) { stop(s, "weg"); continue; }
      if (z.momentBis && jetzt > z.momentBis + 300) z.momentBis = 0;
      if (jetzt < z.naechst) continue; z.naechst = jetzt + TAKT_MS;
      const A = B.arten[z.ziel.art]; senden(s, { t: B.t, tat: "hieb", id: z.ziel.id });
      let erfolg = false; /* Entscheidung des Nutzers 02.12.: der Moment kommt nur nach einem erfolgreichen Versuch (sonst machte er bei hohen Stufen bis zu 2/3 der XP aus) */
      { const K = koederFuer(A, (g) => anzahlVon(s.nutzer, g)), bonus = K && K !== "fehlt" ? K.bonus : 0; /* #180: besserer Köder – etwas mehr Fang */
        if (wuerfel() < Math.min(0.95, hiebChance(level(s.nutzer) + berufVorteil(s.nutzer, B.beruf).stufen, A, z.stufe) * (1 + bonus))) { if (!ernten(z, false, jetzt)) continue; erfolg = true; }
        else if (B.wandern && z.gefangen && wuerfel() < MITTEN_CHANCE * FAKTOR) { /* erst nach dem ersten Fang an dieser Stelle */ const w = weltVon(s); weiterziehen(z.ziel.id, jetzt, w); allenMelden(w); continue; } } /* #180-Nachtrag: mitten im Wurf weiter */
      if (erfolg && !z.momentBis && wuerfel() < MOMENT) { z.momentBis = jetzt + B.momentMs; senden(s, { t: B.t, tat: B.tatMoment, id: z.ziel.id, ms: B.momentMs }); }
    }
  }
  return {
    einrichten(o: { sb: Sb; senden: Senden; alle: () => Iterable<SammelSpieler> }): void { sb = o.sb; senden = o.senden; alle = o.alle; },
    start, stop, moment, takt, erschoepfte, level,
    weg: (s: SammelSpieler): void => { sitzungen.delete(s); },
    aktiv: (s: SammelSpieler): string | null => (sitzungen.get(s) ? sitzungen.get(s)!.ziel.id : null),
    zuruecksetzen: (): void => { welten.clear(); sitzungen.clear(); },
    /** nur Tests und Anzeige: die gerade ruhenden (nicht vorhandenen) Stellen einer Welt (ohne: Riftmere 1) */ ruhende: (w: string = STANDARD_WELT): string[] => { verteilen(Date.now(), w); return [...zu(w).ruhend]; },
    /** nur Tests: Faktor der Weiterzieh-Chance dieser Stelle (#180-Nachtrag) */ faktor,
  };
}
