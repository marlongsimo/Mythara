/*
 * Mythara Echtzeit – der Spielserver. Er rechnet die Partie (20 Schritte je Sekunde) und schickt Zustände.
 * Der Client schickt nur Eingaben. Jede Verbindung bekommt ihre eigene Partie: den Riss (PvE) oder einen Kampagnenkampf.
 *
 * Kampagnenkämpfe (?kampf=<karte>&ort=<ort>): Der Spieler muss angemeldet sein. Die erste Nachricht ist {t:"anmeldung", token}; der Server prüft das Token
 * bei Supabase, liest die Stufen der Helden und rechnet den Kampf. Erfahrung und Seelensplitter zählt allein der Server und bucht sie über rpg_echtzeit_gutschrift
 * (Migration 035) schon während des Kampfes zwischendurch (nur die Differenz, {t:"gebucht", ep, seelen}); beim Verlassen ({t:"verlassen"} oder Trennung)
 * bucht er den Rest und schickt {t:"gutschrift", ep, seelen} zurück.
 *
 * Geheime Schlüssel gehören ausschließlich in die Umgebung dieses Servers (SUPABASE_SERVICE_KEY), nie in den Browser.
 */
import { morvathProbe } from "./morvath";
import { zeitaufgaben } from "./inventar";
import { eventErtrag, spielschalter } from "./spielschalter";
import { createHash } from "node:crypto";
import { teilAn } from "../../shared/etappen";
import { ETAPPE1_GEGNER } from "../../shared/etappe1_gegner";
import { LP_REGEN_SEK, maxLp, SKILLS, levelAus, heldenlevel } from "../../shared/kampfwerte";
import { SPRINT_TICK, erholungJeTick } from "../../shared/sprint";
import { deltaVon, zdPacken, type DeltaStand } from "../../shared/zdelta";
import { appSteuerung } from "./appsteuerung";
import { werkstattAnfrage } from "./werkstatt";
import { ANPASSUNG_MELDUNGEN } from "../../shared/config";
import { ANPASSUNG_MELDUNGEN_LAEDEN } from "../../shared/laeden";
import { ANPASSUNG_MELDUNGEN_REGELN } from "../../shared/regeln";
for (const m of [...ANPASSUNG_MELDUNGEN, ...ANPASSUNG_MELDUNGEN_LAEDEN, ...ANPASSUNG_MELDUNGEN_REGELN]) console.warn("Anpassung:", m.pfad, "–", m.text.split(" | ")[0]); /* Werkstatt-Anpassungen: Fehler und Warnungen ins Log */
import { SERVER_KANN } from "./auftrag";
import { SPEZ_ALLE_S, SPEZ_PLUS, istSpezial } from "../../shared/spezial";
import { wirkungenAktiv } from "../../shared/wirkungen";
import { createServer } from "node:http";
import { gaesteErlaubt, GAESTE_TEXT } from "../../shared/gaeste";
import { WebSocketServer, WebSocket } from "ws";
import { TICK, ZUSTAND_JE, PROTOKOLL, taktSetzen, SPIEL_TICK, HELDEN, MONSTER, K, setzeStaerke, STAERKE, HELDENSTUFE, HELDENEP, stufeAusEp } from "../../shared/config";
import { Sim, Eingabe, angriffVerzoegern } from "../../shared/sim";
import { setzeKarte, karteNehmen, GRUNDKARTE } from "../../shared/karte";
import { KARTEN, FEIN, darfKaempfen, ORTSTUFE, STRECKEN, WELTZONEN, WELTZONE, WELTGEBIETE, weltRegionBei } from "../../shared/karten";
import { anNutzer, weltAnAlle, weltChatAnAlle, weltAlleTrennen, stufeVon, adminInWelt, weltVon, reiseZielOffen, stelleAusSimMit, heldImTakt, startStelleErlaubt, serverStelleVon, nahAnTuer } from "./welt";
import { planLaden, planSetzen, planSpeichern, planVon, updateStand, updateTakt, zeitpunktAus, instanzenGesperrt } from "./update";
import { handelAlleAbbrechen } from "./handel";
import { inventareAlleSichern, aufnehmen as invAufnehmen } from "./inventar";
import { tempoMal } from "../../shared/wirkungen";
import { todAn, todArtBei, todBuchen, haufenVon, meldungMerken } from "./tod";
import { herkunftMelden, herkunftTabelle } from "./herkunft";
import { statStarten, statZaehlen, statXp, statBuchen, statBildzeitBuchen, toeterVon } from "./statistik";
import { weltVerbindung, wegsteinZielNehmen, streuenMit, stelleMerken , aussehenJe, imKampfPruefer, heilenMit, trankExtraMit, kampfTaktMit, laufenMit, auftragStop, weltOnline, adminOnline, istAdmin, stufeSetzen, belegtAbweisen, systemAn, VOLLES_LEBEN } from "./welt";
import * as Sitz from "./sitz";
import { trankHeilungBei } from "../../shared/gegenstaende";
import { HeldV1, heldV1Lesen, angelegtPruefen, kampfwerteVon, v1Takt, stilPruefen } from "./kampfv1";
import { sichtbarAngelegt, angSchluessel } from "./mitspieler";
import { besitzt as besitztInv, berufXp as berufXpInv, berufXpDazu as berufXpDazuInv, berufVorteil as berufVorteilInv } from "./inventar";
import { BEILE, BERUF } from "../../shared/holz";
import { SPITZHACKEN, BERUF_BERG } from "../../shared/bergbau";
import { etappeFuer } from "../../shared/etappen";
import { inventarLaden, inventarHoeren, inventarVon, bodenDazu, bedingungErfuellt, LOOT, waffeLadungVerbrauchen, hat as invHat, abgeben, berufXp, merkerDazu, merkerHat } from "./inventar";
import { geladen as istGeladen, beuteAufloesen, GEGENSTAENDE } from "../../shared/gegenstaende";
import { erlegt, xpLiveSetzen, heldXpSetzen, getroffen, zielscheibeFrei, schalter, regionGesperrt, jagdQuest } from "./quests";
import { sonderVon } from "../../shared/schmuck";
import { jagdEinrichten, jagdAbschuss, jagdTypVon } from "./jagd";
import { sammelbuchEinrichten, sammelFund } from "./sammelbuch";
import { angriffeHolen } from "./questmotor"; /* Folge.angriff (E3) */
import { weltJeSpieler, instanzAus, bossSieg } from "./bosse";
import { BOSSE } from "../../shared/bosse";
import { GLOCKE, WIND, glockeLaeutet, glockeStunde, boeeNr } from "../../shared/weltereignisse";
import { ZIELSCHEIBE_BIS } from "../../shared/sim";
import { levelAus as levelVon } from "../../shared/kampfwerte";
/* Spieltakt (Wunsch des Nutzers 07.12.): SPIELTAKT=an → die Simulation rechnet 2 Schritte je Sekunde (ein Schritt je Spiel-Tick) und schickt 2 Zustände je Sekunde.
   Muss vor dem Zonentakt unten gesetzt sein (setInterval liest TICK beim Start). */
/* Übergang (09.12.): der Schalter hieß früher anders („O-S-R-S“ vor _TAKT bzw. _TAKT_WELTEN) – bis alle Server mit dem neuen Workflow ausgespielt sind, gilt der alte Name weiter. Danach streichen. */
const ALTNAME = ["O", "S", "R", "S"].join("");
const taktSchalter = (name: string): string | undefined => process.env["SPIEL" + name] ?? process.env[ALTNAME + "_" + name];
if (taktSchalter("TAKT") === "an") { taktSetzen(SPIEL_TICK); console.log("Spieltakt: " + SPIEL_TICK + " Schritte je Sekunde"); }
/** Zähler „alle 0,5 s“ im Zonentakt (vorher fest n % 10 bei 20 Schritten) */
const HALBE_SEK = Math.max(1, Math.round(TICK / 2));
/** Kampagnenkämpfe (alte Helden, eigene Sim je Platz) rechnen immer mit 20 Schritten je Sekunde */
const KAMPAGNE_TICK = 20;
/** Spieltakt nur in einzelnen Welten (Render, Wunsch des Nutzers 07.12.): SPIELTAKT_WELTEN=admin → die Zonen der Admin-Welt rechnen 2 Schritte/s, Riftmere 1 bleibt unverändert */
const TAKT_WELTEN = new Set((taktSchalter("TAKT_WELTEN") || "").split(",").map((x) => x.trim()).filter(Boolean));
import { MoorleichenBlick, einschlaegeEinrichten } from "./moorleiche";
import { ADMIN_PROZESS, adminRest } from "./adminschutz";
import { weiche, virtuell, sichernAlle } from "./adminstand";

/** Schalter, die Gegner kennen (MonsterDef.aggressivNach, #81) */
const SCHALTER_GEGNER = [...new Set([...Object.values(MONSTER).map((m) => m.aggressivNach && m.aggressivNach.schalter), ...Object.values(BOSSE).flatMap((B) => B.phasen.flatMap((p) => (p.heilorte || []).map((h) => h.ausser)))].filter((s): s is string => Boolean(s)))]; /* auch Heilort.ausser (Becken getrübt) */
/** Verkleidung (#49): Gegenstände, die Gegner friedlich machen (MonsterDef.friedlichMit) */
/** Funde, die im Chat gemeldet werden (beute.md „Seltene Funde sichtbar machen“) */
const SELTENER_FUND = new Set(["episch", "legendaer", "mythisch"]);
/** Glocke (#102): in welcher Stunde ein Konto sie zuletzt gehört hat (einmal je Stunde ein Text) */
const glockeGehoert = new Map<string, number>();
const VERKLEIDUNG = new Set(Object.values(MONSTER).flatMap((m) => m.friedlichMit || []));
const PORT = Number(process.env.PORT) || 8787, MAX = Number(process.env.MAX_SPIELER) || 150, RUHE_MS = 5.5 * 60 * 1000; /* Inaktivität: der Browser meldet nach 5 Minuten ohne Eingabe selbst ab, der Server nach 5½ als Sicherheitsnetz */
/* Abbruch im Kampf: Wer die Verbindung verliert, das Spiel schließt oder sich abmeldet, solange er kämpft, dessen Held bleibt stehen und wehrt sich –
   bis 10 Sekunden ohne Kampf vergangen sind, höchstens 60 Sekunden. Am Gebietsrand (Wechsel ins Nachbargebiet) und ohne Kampf geht er sofort. */
/* für Tests über die Umgebung einstellbar (#27) */
const KAMPF_RUHE_MS = Number(process.env.KAMPF_RUHE_MS) || 10000, HAENGEN_MS = Number(process.env.HAENGEN_MS) || 60000, RAND = 2.5;
/* Von welchen Seiten aus verbunden werden darf (Komma-getrennt). Leer = alle, nur für Tests gedacht. */
/** Godot-App (Leitstelle 11.12.): Herkunft der App-Seite, fest erlaubt – die Umgebungsvariable bleibt unverändert */
const GODOT_APP = "riftmere://app";
/* Erlaubte Seiten: aus ERLAUBTE_HERKUNFT (Render) – riftmere.de (seit 25.11.2026) und die alte Adresse gelten immer, damit der Umzug nicht an der Render-Einstellung hängt */
const HERKUNFT = [...new Set([...(process.env.ERLAUBTE_HERKUNFT || "https://mythara-dungeon.de,http://localhost:8765").split(","), "https://riftmere.de", "https://www.riftmere.de", "https://mythara-dungeon.de", GODOT_APP].map((s) => s.trim()).filter(Boolean))];
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, ""), SB_KEY = process.env.SUPABASE_SERVICE_KEY || "";
/* Stufe der Aufgabe je Ort – wie im Client (kampagne.ts) */

/** Ein Kampagnenkampf eines Spielers. Gebucht wird zwischendurch, immer nur die Differenz zum schon Gebuchten (siehe buchen). */
interface Kampf { karte: string; ort: string; team: string[]; nutzer: string; ep: number; fertig: boolean; gesiegt: boolean;
  gebuchtEp: number; gebuchtS: number; /* schon in der Datenbank */ bucht: boolean; nochmal: boolean; ende: boolean; seit: number; geaendert: number; letzterEp: number; letzterS: number; stand: object | null; wartende: (() => void)[] }
const neuerKampf = (karte: string, ort: string, team: string[]): Kampf => ({ karte, ort, team, nutzer: "", ep: 0, fertig: false, gesiegt: false, gebuchtEp: 0, gebuchtS: 0, bucht: false, nochmal: false, ende: false, seit: Date.now(), geaendert: 0, letzterEp: 0, letzterS: 0, stand: null, wartende: [] });
/** Zwischenbuchung: so lange nach der letzten neuen Beute Ruhe, spätestens so lange nach der letzten Buchung (Millisekunden) */
const BUCHUNG_RUHE = Number(process.env.BUCHUNG_RUHE_MS) || 5000, BUCHUNG_SPAETESTENS = Number(process.env.BUCHUNG_SPAETESTENS_MS) || 30000;
/** höchstens so viele aufgehobene Ereignisse je Zuschauer (ältere fallen weg) */
const EV_OFFEN_MAX = 400;
interface Platz { bild2?: boolean; moorleichen?: MoorleichenBlick; /** Kampf-Prüfung 17.12.: Ereignisse ausgelassener Takte (volle Leitung) – gehen mit dem nächsten gesendeten Zustand hinaus, damit kein Treffer, Tod oder Spezial verloren geht */ evOffen?: unknown[]; /** Bandbreite: der Browser versteht Änderungen (?zd=1, shared/zdelta.ts); was ihm zuletzt geschickt wurde (null = nächstes Mal Grundstand) */ zd?: boolean; /** Stufe 2 (?zd=2): verlustfrei verpackt, mit Typliste dieser Verbindung */ zd2?: boolean; dTy?: Map<string, number>; dStand?: DeltaStand | null; /** Zielscheibe: letzter Hinweis */ zielHinweis?: number; /** A3 Tod: für diesen Helden (heldId) schon gebucht */ todFuer?: number; ws: WebSocket; sim: Sim | null; zuletzt: number; /** absichtlich abgereist: tp = Teleport (neu in der Waldmark), tor = Tür/Untergrund (neu am Ziel) – der Held ist sofort weg */ abreise?: "tp" | "tor"; /** zuletzt an alle gemeldete Heldenstufe (Namensschild) */ lvGemeldet?: number; /** zuletzt gemeldete sichtbare Ausrüstung (mitspieler.ts) */ angGemeldet?: string; fenster: number; zahl: number; kampf?: Kampf;
  /* Koop: beim Anführer die Mitspieler, beim Mitspieler der Platz des Anführers und die Kennung seines Helden */ mit?: Set<Platz>; haupt?: Platz; heldId?: number; raum?: string;
  /* gemeinsamer Start: warten, bis die erwarteten Mitspieler da sind (höchstens bis „bis“), dann ab „los“ herunterzählen */ start?: { bis: number; erwartet: number; los: number; zuletzt: string };
  /* gemeinsame Kampfwelt (Strecken wie der Waldweg): die Zone, in der sein Held steht */ zone?: Zone; name?: string; zoneWeg?: boolean; /** Inventar-Hörer abmelden */ invAus?: () => void; /** vorverbunden, noch nicht im Gebiet */ vorbereitet?: { typ: string; ep: number; name: string };
  /** Kampfregeln v1: der eigene Held (Skill-XP, Ausrüstung) – ohne eigenen Helden die alten Kampfwerte */ v1?: HeldV1; v1T?: number; /** Eingaben vor dem Betreten der Zone (Autoangriff, Sprint) */ nachher?: Eingabe[]; /** Stil, den der Browser gemeldet hat, bevor der Held geladen war */ stilVorab?: unknown;
  /** zuletzt im Kampf (ms); Verbindung weg, Held bleibt noch (seit, ms); ersetzt = übernommen oder ins Nachbargebiet gewechselt: beim Schließen sofort weg */ kampfZ?: number; haengt?: number; ersetzt?: boolean }
/** Eine gemeinsame Kampfwelt: eine Simulation für alle Spieler dort; Gegner kehren zurück, EP nach Schadensanteil (shared/sim.ts, Sim.welt) */
interface Zone { /** #212: Welt der Zone ("admin" = Filmstudio, eigene Zonen, nichts zählt); leer = Riftmere 1 */ welt?: string; karte: string; sim: Sim; spieler: Set<Platz>; leerSeit: number; /** Wind (#102): Nummer der letzten Böe */ boee?: number }
const zonen = new Map<string, Zone>();
/** Lebenspunkte eines Kontos zwischen den Kampfgebieten (sonst wäre man nach jedem Betreten wieder voll): beim Verlassen gemerkt, beim Betreten plus Regeneration (1 LP je 50 s) */
const lebenJe = new Map<string, { lp: number; zeit: number }>();
/** Laufenergie je Konto (Sprint, shared/sprint.ts): beim Verlassen gemerkt, beim Betreten mit der Erholung seither wieder gesetzt – Teleport, Neuladen oder ein anderes Gerät füllen sie nicht auf */
const ausdauerJe = new Map<string, { wert: number; zeit: number }>();
/** Etappe 1: Spezialangriffe an (Umgebung SPEZIAL=an/aus, sonst Etappe 1 je Welt) – und die Spezialenergie je Konto, wie die Laufenergie über Wechsel und Neuladen gemerkt (+10 % je 30 s seither) */
const SPEZIAL_ENV = process.env.SPEZIAL; /* an/aus übersteuert für alle Welten, sonst gilt Etappe 1 je Welt */
const spezJe = new Map<string, { wert: number; zeit: number }>();
/** Kämpft dieses Konto gerade? (Freunde-Teleport): im Einzelkampf gebunden oder ein lebender Gegner hat den Helden im Ziel */
stelleAusSimMit((nutzer) => { for (const Z of zonen.values()) { const U = KARTEN[Z.karte] && KARTEN[Z.karte].ursprung; if (!U) continue; for (const p of Z.spieler) {
  if (!p.kampf || p.kampf.nutzer !== nutzer || !p.heldId || p.zoneWeg) continue; const h = Z.sim.nach(p.heldId); if (h && !h.tot) return { x: U[0] + h.x, y: U[1] + h.y }; } } return null; }); /* Position nur vom Server (16.12.) */
imKampfPruefer((nutzer) => { for (const Z of zonen.values()) for (const p of Z.spieler) { if (!p.kampf || p.kampf.nutzer !== nutzer || !p.heldId) continue; const h = Z.sim.nach(p.heldId); if (!h || h.tot) continue;
  if ((h.kampfMit && (h.kampfBis || 0) > Z.sim.zeit) || Z.sim.wesen.some((w) => !w.held && !w.tot && w.zielId === h.id)) return true; } return false; });
/** Trank trinken (welt.ts „inv“ trinken): im Kampfgebiet heilt der Held in der Simulation, sonst die gemerkten Lebenspunkte (lebenJe bzw. Migration 046).
 *  Nie über das maximale Leben; bei vollem Leben bleibt der Trank im Rucksack. */
/* Quest-XP (schon in der Datenbank gebucht): auch dem laufenden Helden dazu – Level, Kampfwerte und Namensschild sofort neu, ohne doppelte Buchung (h.xp ist der Gesamtstand, h.offen bleibt) */
xpLiveSetzen((nutzer, xp) => { for (const Z of zonen.values()) for (const p of Z.spieler) { if (!p.v1 || !p.kampf || p.kampf.nutzer !== nutzer || !p.heldId || p.zoneWeg) continue;
  for (const k of SKILLS) p.v1.xp[k] += Number(xp[k as keyof typeof xp]) || 0; Z.sim.kampfwerteSetzen(p.heldId, kampfwerteVon(p.v1)); namenMelden(Z); console.log("Welt: Quest-XP live für", p.name || "?"); } });
/* Quest-Bedingungen (Skill-Level, Heldenlevel): die Kampf-XP des geladenen Helden */
heldXpSetzen((nutzer) => { for (const Z of zonen.values()) for (const p of Z.spieler) if (p.v1 && p.kampf && p.kampf.nutzer === nutzer && !p.zoneWeg) return p.v1.xp; return undefined; });
/* Kräuterkunde (#133): Atemtrank gibt sofort Ausdauer, Moorfeuer (stark) kostet LP beim Trinken – am Helden der Kampfwelt */
trankExtraMit((nutzer, ausdauer, kostet) => { for (const Z of zonen.values()) for (const p of Z.spieler) { if (!p.kampf || p.kampf.nutzer !== nutzer || !p.heldId) continue; const h = Z.sim.nach(p.heldId); if (!h || h.tot) continue;
  if (ausdauer && h.ausdauer) h.ausdauer.wert = h.ausdauer.wert + ausdauer; if (kostet) h.lp = Math.max(1, h.lp - kostet); return; } });
/* Teleport-Streuung (welt.ts, Bot-Schutz): in der offenen Kampfwelt würfeln, mit ihren Gegnern */
streuenMit((x, y) => { const K = KARTEN.welt, U = K && K.ursprung; if (!U) return { x, y }; const Z = zonen.get("welt");
  const sim = (Z || zoneHolen("welt", "welt")).sim; /* keine offene Welt: jetzt eröffnen (der Held kommt gleich hinein) */ const q = sim.ankunftStreuen({ x: x - U[0], y: y - U[1] }); return { x: q.x + U[0], y: q.y + U[1] }; });
/* Sammelbuch (shared/sammelbuch.ts, Migration 058): erster Fund im Chat, Altbestand einmal je Konto (Merker) */
if (!ADMIN_PROZESS) sammelbuchEinrichten({ sb, ansage: (nutzer, text) => systemAn(nutzer, text), merker: (nutzer, m) => merkerDazu(sb, nutzer, m), merkerHat });
/* Jagdaufträge (Etappe 1, server/src/jagd.ts): Heldenlevel aus dem geladenen Helden; der Auftrag kommt an den Helden in der Simulation (×1,5 Kampf-XP je Treffer am Auftragsgegner) */
jagdEinrichten({ sb, senden: (nutzer, m) => anNutzer(nutzer, m), frei: (nutzer, region) => !regionGesperrt(nutzer, region),
  level: (nutzer) => { for (const Z of zonen.values()) for (const p of Z.spieler) if (p.v1 && p.kampf && p.kampf.nutzer === nutzer && !p.zoneWeg) return heldenlevel(p.v1.xp); return stufeVon(nutzer) || 1; },
  quest: (nutzer, art) => jagdQuest(nutzer, art),
  auftrag: (nutzer, typ) => { for (const Z of zonen.values()) for (const p of Z.spieler) if (p.kampf && p.kampf.nutzer === nutzer && p.heldId && !p.zoneWeg) Z.sim.jagdSetzen(p.heldId, typ); } });
/* Zustände der Kampfwelt an die Browser: gesendet bzw. weggelassen (Puffer der Verbindung voll, ≥ 64 KB) – jede Minute in die Statistik (art „netz“, Wache: rpg_stat_tag) */
const ZUSTAENDE = { gesendet: 0, uebersprungen: 0 };
setInterval(() => { if (ZUSTAENDE.gesendet) statZaehlen("netz", "z_gesendet", 0, ZUSTAENDE.gesendet); if (ZUSTAENDE.uebersprungen) { statZaehlen("netz", "z_uebersprungen", 0, ZUSTAENDE.uebersprungen); console.log("Netz: Zustände weggelassen (Puffer voll):", ZUSTAENDE.uebersprungen, "von", ZUSTAENDE.gesendet + ZUSTAENDE.uebersprungen); } ZUSTAENDE.gesendet = 0; ZUSTAENDE.uebersprungen = 0; }, 60_000).unref();
laufenMit((nutzer, x, y) => { for (const Z of zonen.values()) for (const p of Z.spieler) { if (!p.kampf || p.kampf.nutzer !== nutzer || !p.heldId) continue; const h = Z.sim.nach(p.heldId), U = Z.sim.ursprung || [0, 0]; if (!h || h.tot) return "kein";
  Z.sim.eingabe({ t: "lauf", x: x - U[0], y: y - U[1] }, p.heldId); return h.pfad.length || Math.hypot(h.x - (x - U[0]), h.y - (y - U[1])) < 0.8 ? "ok" : "weg"; } return "kein"; }); /* Server-Auftrag (17.12., welt.ts/auftrag.ts) */
kampfTaktMit((nutzer) => { for (const Z of zonen.values()) for (const p of Z.spieler) { if (!p.kampf || p.kampf.nutzer !== nutzer || !p.heldId) continue; const h = Z.sim.nach(p.heldId); if (h && !h.tot) angriffVerzoegern(h); return; } });
/** Etappe 1, Berserker-Amulett: solange getragen heilt Essen weniger (Tränke, Gebete nicht) */
const essenMal = (nutzer: string, v: { art: string }): number => { if (v.art !== "Essen") return 1; const iv = inventarVon(nutzer); return 1 - (sonderVon(iv ? iv.angelegt : undefined).essenWeniger || 0); };
heilenMit(async (nutzer, v) => {
  for (const Z of zonen.values()) for (const p of Z.spieler) { if (!p.kampf || p.kampf.nutzer !== nutzer || !p.heldId || p.zoneWeg) continue; const h = Z.sim.nach(p.heldId); if (!h || h.tot) continue;
    const n = Math.floor(trankHeilungBei(v, h.lp, h.max) * essenMal(nutzer, v)); if (n <= 0) return { fehler: VOLLES_LEBEN };
    return { n, lp: Math.min(h.max, h.lp + n), max: h.max, anwenden: () => { h.lp = Math.min(h.max, h.lp + n); } }; }
  let r: { lp_stand?: { lp?: number; z?: number } | null; skill_lp?: number } | undefined;
  try { r = ((await sb(`/rest/v1/rpg_held?user_id=eq.${nutzer}&select=*`)) as typeof r[])[0]; } catch { return { fehler: "Gerade nicht möglich." }; }
  const max = maxLp(Number(r && r.skill_lp) || 0), ls = r && r.lp_stand, L = lebenJe.get(nutzer) || (ls && typeof ls.lp === "number" && typeof ls.z === "number" ? { lp: ls.lp, zeit: ls.z * 1000 } : undefined);
  const jetzt = L ? Math.min(max, L.lp + Math.floor((Date.now() - L.zeit) / 1000 / LP_REGEN_SEK)) : max;
  const n = Math.floor(trankHeilungBei(v, jetzt, max) * essenMal(nutzer, v)); if (n <= 0) return { fehler: VOLLES_LEBEN };
  return { n, lp: jetzt + n, max, anwenden: () => { const neu = Math.min(max, jetzt + n), voll = neu >= max; if (voll) lebenJe.delete(nutzer); else lebenJe.set(nutzer, { lp: neu, zeit: Date.now() });
    void sb("/rest/v1/rpc/rpg_held_lp_setzen", { method: "POST", body: JSON.stringify({ p_user: nutzer, p_lp: voll ? null : neu }) }).catch((e) => console.error("LP speichern:", (e as Error).message)); } }; });
/** Die gemeinsame Zone eines Gebiets holen – beim ersten Mal eröffnen (die Karte setzen, Gegner an ihre Lager) */
function zoneHolen(karte: string, ort: string, welt = ""): Zone { const key = welt ? karte + "@" + welt : karte; /* #212: Admin-Welt mit eigenen Zonen */ let Z = zonen.get(key); if (Z) return Z; const eigen = Boolean(KARTEN[karte] && KARTEN[karte].ursprung); /* Weltzonen: Gegner mit ihren eigenen Werten (Kampfregeln v1) */
  setzeKarte(KARTEN[karte], FEIN); setzeStaerke(ORTSTUFE[ort] || 1, 1); for (const k of Object.keys(HELDENSTUFE)) delete HELDENSTUFE[k]; for (const k of Object.keys(HELDENEP)) delete HELDENEP[k];
    Z = { karte, sim: Sim.welt((Date.now() ^ (Math.random() * 1e9)) >>> 0, undefined, eigen), spieler: new Set(), leerSeit: Date.now() /* ohne Spieler (Teleport-Streuung) schließt sie nach 2 min */ }; { const U = KARTEN[karte] && KARTEN[karte].ursprung; if (U) { Z.sim.ursprung = [U[0], U[1]]; const sim = Z.sim; if (WIND.regionen.length) sim.windBei = (x, y) => WIND.regionen.includes(weltRegionBei(U[0] + x, U[1] + y)); } } /* Instanzen, Türen, Heilorte stehen in Weltfeldern */
  if (welt && TAKT_WELTEN.has(welt)) Z.sim.taktSetzen(SPIEL_TICK); /* Spieltakt nur in diesen Welten (Riftmere 1 bleibt bei TICK) */
  einschlaegeEinrichten(Z.sim, ADMIN_PROZESS, welt);
  if (welt) Z.welt = welt; /* #212 Admin-Welt: seit Migration 061 eigener Spielstand – Beute, XP, Splitter, Siege und (seit 07.12.) der Tod zählen dort, am Boden der Admin-Welt */
  Z.sim.beuteDrei = teilAn(1, process.env.BEUTE_DREI, welt); /* Beute in höchstens drei Würfen: nur in den Welten der Etappe 1 */
  Z.sim.spezialAn = teilAn(1, SPEZIAL_ENV, welt); /* Spezialangriffe je Welt (Etappe 1) */
  Z.sim.spezialOhneLadung = welt === "admin"; /* Nutzer 17.12.: Admin-Welt – Spezialangriff auch ohne Ladung (sonst nur mit geladener Waffe) */
  if (teilAn(1, undefined, welt)) for (const g of ETAPPE1_GEGNER) if (g.karte === karte || (karte === "welt" && WELTGEBIETE.has(g.karte))) Z.sim.etappeGegner(g.art, g.x, g.y); /* Etappe 1: Sandfürst und Turmmeister nur in den Welten der Etappe; die offene Welt ist EINE Zone „welt“ (die Gebiete der Weltzonen liegen darin), nicht eine Zone je Gebiet */
  zonen.set(key, Z); console.log("Welt: Zone", key, "eröffnet"); return Z; }
/** Einen Spieler in die gemeinsame Welt eines Gebiets setzen (die Zone entsteht beim ersten Spieler) – jede Person nur einmal */
function zoneBetreten(p: Platz, karte: string, ort: string, typ: string, epWert: number, name: string, wo?: { x: number; y: number }): void {
  const nutzer = p.kampf && p.kampf.nutzer;
  if (ADMIN_PROZESS && (!nutzer || weltVon(nutzer) !== "admin")) { p.ws.close(4403, "Admin-Welt getrennt"); return; }
  const Z = zoneHolen(karte, ort, nutzer ? weltVon(nutzer) : ""); /* #212: Admins in der Admin-Welt bekommen eigene Zonen */
  /* Jede Person nur einmal (das neue Gerät übernimmt). Im selben Gebiet übernimmt die neue Verbindung den stehenden Helden samt Leben, Stelle und Kampf –
     so rettet Neu-Einloggen nicht aus dem Kampf. In einem anderen Gebiet: ein stehender (abgebrochener) Held geht jetzt, eine offene Verbindung am Gebietsrand
     ist der eigene Wechsel ins Nachbargebiet (die alte Verbindung schließt gleich selbst), jede andere offene ist ein anderes Gerät und wird abgemeldet. */
  /* Wegstein (welt.ts): der Server hat das Ziel gesetzt – der alte Held geht (kein Übernehmen samt alter Stelle), der neue beginnt am Ziel */
  const weg = nutzer ? wegsteinZielNehmen(nutzer) : null;
  /* Position nur vom Server (16.12.): eine Stelle der App gilt nur nah an der letzten Serverstelle oder am Ziel einer Tür, an der der Held stand – sonst die Serverstelle */
  { const K = KARTEN[karte]; if (!weg && wo && nutzer && K && K.ursprung && !startStelleErlaubt(nutzer, K.ursprung[0] + wo.x, K.ursprung[1] + wo.y)) { const P = serverStelleVon(nutzer);
      console.log("Welt:", name || "?", "Startpunkt der App verworfen", P ? "– Serverstelle" : "– Startplatz"); wo = P ? { x: P.x - K.ursprung[0], y: P.y - K.ursprung[1] } : undefined; } }
  if (nutzer) for (const Z2 of zonen.values()) for (const q of [...Z2.spieler]) { if (q === p || !q.kampf || q.kampf.nutzer !== nutzer) continue;
    const offen = q.ws.readyState === WebSocket.OPEN, h = q.heldId ? Z2.sim.nach(q.heldId) : undefined;
    if (Z2 === Z && h && !h.tot && !q.zoneWeg && !weg) { uebernehmen(q, p, Z, typ, name); return; }
    if (Z2 !== Z && offen && amRand(q)) { q.ersetzt = true; continue; }
    if (Z2 !== Z && h && !h.tot && !q.zoneWeg && !weg && Date.now() - (q.kampfZ || 0) < KAMPF_RUHE_MS && !nahAnTuer(nutzer)) { /* Sicherheit 16.12.: mitten im Kampf nicht per Gebietswechsel entkommen – der alte Held bleibt, die neue Verbindung wartet */
      console.log("Welt:", name || "?", "Gebietswechsel im Kampf abgelehnt"); try { p.ws.close(4409, "noch im kampf"); } catch { /* zu */ } return; }
    q.ersetzt = true; zoneVerlassen(q); if (offen) try { q.ws.close(4409, "anderswo angemeldet"); } catch { /* zu */ } }
  { const t = weg, K = KARTEN[karte]; /* Wegstein: der Server setzt die Position (welt.ts), nicht der Browser – in der gemeinsamen Kampfwelt (ohne weltRegion) oder im Gebiet des Ziels */
    if (t && K && K.ursprung && (!K.weltRegion || K.weltRegion === t.region)) { wo = { x: t.x - K.ursprung[0], y: t.y - K.ursprung[1] }; void stelleMerken({ sb }, nutzer as string, t.region, t.x, t.y); /* das Gehen des alten Helden hat seine alte Stelle gemerkt */ } }
  p.dStand = null; /* neue Zone: Grundstand */ p.moorleichen = undefined; p.zone = Z; p.heldId = Z.sim.beitreten(typ, epWert, wo, p.v1 ? kampfwerteVon(p.v1) : undefined); if (nutzer) Z.sim.jagdSetzen(p.heldId, jagdTypVon(nutzer)); /* Jagdauftrag (Etappe 1) */ { const a = p.kampf && p.kampf.nutzer ? ausdauerJe.get(p.kampf.nutzer) : undefined, h = Z.sim.nach(p.heldId) as { ausdauer?: { wert: number }; ausdauerDa?: boolean; kw?: { skills: { geschick?: number } } } | undefined;
    if (a && h && h.ausdauer) { const g = levelAus((h.kw && h.kw.skills.geschick) || 0, "geschick"), ticks = Math.floor((Date.now() - a.zeit) / 1000 / SPRINT_TICK); h.ausdauer.wert = Math.min(100, a.wert + ticks * erholungJeTick(g) / 100); h.ausdauerDa = true; /* der Browser darf sie nicht mehr setzen */ }
    { const s0 = p.kampf && p.kampf.nutzer ? spezJe.get(p.kampf.nutzer) : undefined, w = Z.sim.nach(p.heldId); if (s0 && w && w.spezE !== undefined) w.spezE = Math.min(100, s0.wert + Math.floor((Date.now() - s0.zeit) / 1000 / SPEZ_ALLE_S) * SPEZ_PLUS); } } p.v1T = Date.now(); p.name = name; if (p.kampf) p.kampf.team = [typ]; Z.spieler.add(p); Z.leerSeit = 0;
  if (p.nachher) { for (const e of p.nachher) try { Z.sim.eingabe(e, p.heldId); } catch { /* egal */ } p.nachher = undefined; } /* Autoangriff und Sprint von vor dem Betreten */
  { const L = nutzer && p.v1 ? lebenJe.get(nutzer) || (p.v1.lpStand ? { lp: p.v1.lpStand.lp, zeit: p.v1.lpStand.z * 1000 } : undefined) : undefined, h = Z.sim.nach(p.heldId); /* aus dem Speicher, sonst aus der Datenbank (Migration 046) */
    if (L && h) h.lp = Math.max(1, Math.min(h.max, L.lp + Math.floor((Date.now() - L.zeit) / 1000 / LP_REGEN_SEK))); }
  console.log("Welt:", name, "betritt", karte, "·", Z.spieler.size, "dort"); namenMelden(Z); }
/** Neues Gerät im selben Gebiet: die neue Verbindung steuert ab jetzt den Helden der alten (Leben, Stelle, Kampf bleiben). Die alte bucht ab und wird abgemeldet. */
function uebernehmen(alt: Platz, p: Platz, Z: Zone, typ: string, name: string): void { const nutzer = (p.kampf && p.kampf.nutzer) || "", id = alt.heldId as number;
  if (alt.v1 && nutzer) { v1Takt(sb, nutzer, alt.v1, Z.sim, id, true); if (p.v1) for (const k of SKILLS) p.v1.xp[k] = Math.max(p.v1.xp[k], alt.v1.xp[k]); } /* Skill-XP der alten Verbindung buchen; die neue rechnet ab dem höheren Stand weiter */
  void buchen(alt, true); if (alt.invAus) { alt.invAus(); alt.invAus = undefined; }
  alt.zoneWeg = true; alt.ersetzt = true; Z.spieler.delete(alt); if (alt.ws.readyState === WebSocket.OPEN) try { alt.ws.close(4409, "anderswo angemeldet"); } catch { /* zu */ }
  p.moorleichen = undefined; p.zone = Z; p.heldId = id; p.v1T = Date.now(); p.name = name; p.kampfZ = alt.kampfZ; if (p.kampf) p.kampf.team = [typ]; if (p.v1) Z.sim.kampfwerteSetzen(id, kampfwerteVon(p.v1));
  if (p.nachher) { for (const e of p.nachher) try { Z.sim.eingabe(e, id); } catch { /* egal */ } p.nachher = undefined; }
  Z.spieler.add(p); Z.leerSeit = 0; console.log("Welt:", name, "übernimmt den Helden auf einem neuen Gerät in", Z.karte); namenMelden(Z); }
/** Steht der Held am Rand seines Gebiets (Wechsel ins Nachbargebiet)? */
function amRand(q: Platz): boolean { const Z = q.zone, K0 = Z && KARTEN[Z.karte], wz = Z && Z.karte === "welt" ? WELTZONE : K0 && K0.weltRegion ? WELTZONEN[K0.weltRegion] : undefined, h = Z && q.heldId ? Z.sim.nach(q.heldId) : undefined;
  if (!wz || !h) return true; return h.x < RAND || h.y < RAND || h.x > wz.b - RAND || h.y > wz.h - RAND; }
/** Verbindung weg: im Kampf (oder bis vor 10 s) bleibt der Held noch stehen; sonst sofort raus */
function sollHaengen(p: Platz): boolean { const Z = p.zone; if (!Z || !p.heldId || p.zoneWeg || p.ersetzt) return false; const h = Z.sim.nach(p.heldId); if (!h || h.tot) return false;
  return Date.now() - (p.kampfZ || 0) < KAMPF_RUHE_MS && !amRand(p); }
/** Einen Spieler aus seiner gemeinsamen Welt nehmen (genau einmal): Stelle merken, Gutschrift anstoßen, Held sofort weg */
function zoneVerlassen(p: Platz): void { const Z = p.zone; if (!Z || !p.heldId || p.zoneWeg) return; p.zoneWeg = true; if (p.invAus) { p.invAus(); p.invAus = undefined; } const K0 = KARTEN[Z.karte], h = Z.sim.nach(p.heldId);
  if (p.kampf && p.kampf.nutzer && K0 && K0.ursprung && h) { /* wer hier aufhört, beginnt wieder hier – wer gefallen ist, in der Waldmark */ const wx = K0.ursprung[0] + h.x, wy = K0.ursprung[1] + h.y;
    void (h.tot || p.abreise === "tp" ? stelleMerken({ sb }, p.kampf.nutzer, "waldmark", null, null) : stelleMerken({ sb }, p.kampf.nutzer, K0.weltRegion || weltRegionBei(wx, wy), Math.round(wx * 100) / 100, Math.round(wy * 100) / 100)); }
  void buchen(p, true); /* liest EP und Splitter sofort, bucht dann im Hintergrund */
  if (p.v1 && p.kampf && p.kampf.nutzer) v1Takt(sb, p.kampf.nutzer, p.v1, Z.sim, p.heldId, true); /* die letzten Skill-XP */
  if (p.v1 && p.kampf && p.kampf.nutzer && h) { const n = p.kampf.nutzer, voll = h.tot || h.lp >= h.max; if (voll) lebenJe.delete(n); else lebenJe.set(n, { lp: h.lp, zeit: Date.now() }); /* gefallen: in der Waldmark wieder voll */
    void sb("/rest/v1/rpc/rpg_held_lp_setzen", { method: "POST", body: JSON.stringify({ p_user: n, p_lp: voll ? null : Math.round(h.lp) }) }).catch((e) => console.error("LP speichern (Migration 046 eingespielt?):", (e as Error).message)); } /* bleibt auch über einen Neustart */
  if (p.kampf && p.kampf.nutzer && h && h.ausdauer) ausdauerJe.set(p.kampf.nutzer, { wert: h.ausdauer.wert, zeit: Date.now() });
  if (p.kampf && p.kampf.nutzer && h && h.spezE !== undefined) spezJe.set(p.kampf.nutzer, { wert: h.spezE, zeit: Date.now() });
  Z.sim.verlassen(p.heldId); Z.spieler.delete(p); if (!Z.spieler.size) Z.leerSeit = Date.now(); namenMelden(Z); }
/** Sichtbare Ausrüstung eines Spielers für die Mitspieler (Wort des Nutzers 11.12.) */
const angVon = (q: Platz): ReturnType<typeof sichtbarAngelegt> => { const iv = q.kampf && q.kampf.nutzer ? inventarVon(q.kampf.nutzer) : undefined; return sichtbarAngelegt(iv ? iv.angelegt : q.v1 ? q.v1.angelegt : undefined); };
function namenMelden(Z: Zone) { const m = JSON.stringify({ t: "namen", liste: [...Z.spieler].map((q) => { const w = Z.sim.nach(q.heldId || 0) as { stufe?: number } | undefined; const a = q.kampf && q.kampf.nutzer ? aussehenJe.get(q.kampf.nutzer) : undefined; const st = (w && w.stufe) || 1; q.lvGemeldet = st; if (q.kampf && q.kampf.nutzer) stufeSetzen(q.kampf.nutzer, st); const ang = angVon(q); q.angGemeldet = angSchluessel(ang); return { id: q.heldId, name: q.name || "Wanderer", stufe: st, ...(a ? { a } : {}), ang }; }) });
  for (const q of Z.spieler) if (q.ws.readyState === WebSocket.OPEN) q.ws.send(m); }
const plaetze = new Set<Platz>();
/* ---------- Koop-Gruppen: nur im Arbeitsspeicher, über einen Code aus sechs Buchstaben. Der Anführer spielt die Kampagne, bis zu zwei Mitspieler kommen in seine Kämpfe. ---------- */
interface Warter { ws: WebSocket; nutzer: string; name: string; held: string; bereit?: boolean }
interface Raum { code: string; fuehrer: string; fuehrerName: string; warten: Set<Warter>; /** Sicherheit 16.12.: alle, die je im Wartebereich waren */ dabei?: Set<string>; kampf: Platz | null; zuletzt: number;
  /* gemeinsames Dorf: wo die Gruppe ist und der Questfortschritt (Merker) des Anführers – Mitspieler sehen und ändern denselben */ ort: string | null; merker: Record<string, true>;
  /* Aufbruchslager: Vor dem gemeinsamen Aufbruch wählt jeder seinen Helden (keiner doppelt) und meldet sich bereit */ lager: string | null }
const raeume = new Map<string, Raum>();
const CODE = /^[A-Z]{6}$/;
function gruppeMelden(R: Raum) { const m = JSON.stringify({ t: "gruppe", code: R.code, fuehrer: R.fuehrerName, mitglieder: [...R.warten].map((w) => ({ name: w.name, held: w.held, fuehrer: w.nutzer === R.fuehrer, bereit: Boolean(w.bereit) })), lager: R.lager, kampf: R.kampf && R.kampf.kampf ? { ort: R.kampf.kampf.ort, karte: R.kampf.kampf.karte } : null });
  for (const w of R.warten) if (w.ws.readyState === WebSocket.OPEN) w.ws.send(m); }
/** Der Sim des Anführers sagt: hier geht es los – die wartenden Mitspieler kommen nach */
function losMelden(R: Raum, ort: string, karte: string) { for (const w of R.warten) if (w.nutzer !== R.fuehrer && w.ws.readyState === WebSocket.OPEN) w.ws.send(JSON.stringify({ t: "los", ort, kampf: karte })); gruppeMelden(R); }
setInterval(() => { const jetzt = Date.now(); for (const [c, R] of raeume) if (!R.warten.size && !R.kampf && jetzt - R.zuletzt > 30 * 60 * 1000) raeume.delete(c); }, 60000);

/* ---------- Supabase (nur mit dem geheimen Schlüssel aus der Umgebung) ---------- */
/** Alle Zugriffe gehen durch die Weiche der Admin-Welt (adminstand.ts): Kennungen „admin:<uuid>“ erreichen das echte Konto nie */
function sb(pfad: string, init: RequestInit = {}): Promise<unknown> { return sbWeiche(pfad, init); }
const sbWeiche = weiche(ADMIN_PROZESS ? adminRest(sbRoh) : sbRoh);
async function sbRoh(pfad: string, init: RequestInit = {}): Promise<unknown> {
  const r = await fetch(SB_URL + pfad, { ...init, headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "content-type": "application/json", ...(init.headers || {}) } /* der Geheimschlüssel in beiden Köpfen: nur so arbeitet die Datenbank mit Server-Rechten (sonst als „anon“) */, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("Supabase " + r.status + " " + (await r.text()).slice(0, 200)); if (r.status === 204) return null; const t = await r.text(); return t ? JSON.parse(t) : null; /* 201 mit „return=minimal“ (rpg_admin_stand): leerer Inhalt */
}
/** Wer ist angemeldet? Prüft das Token des Spielers bei Supabase. Gäste (anonyme Anmeldung) zählen nicht. */
async function nutzerAus(token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9._-]{20,4000}$/.test(token)) return null;
  const r = await fetch(SB_URL + "/auth/v1/user", { ...(ADMIN_PROZESS ? { redirect: "error" as const } : {}), headers: { apikey: SB_KEY, Authorization: "Bearer " + token }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) return null; const u = (await r.json()) as { id?: string; is_anonymous?: boolean; created_at?: string };
  if (!u.id || u.is_anonymous) return null;
  return u.id;
}
async function epLesen(nutzer: string): Promise<Record<string, number>> {
  const z = (await sb(`/rest/v1/rpg_echtzeit_werte?user_id=eq.${nutzer}&select=ep`)) as { ep: Record<string, number> }[]; return (z[0] && z[0].ep) || {};
}
async function siegeLesen(nutzer: string): Promise<Set<string>> {
  const z = (await sb(`/rest/v1/rpg_echtzeit_siege?user_id=eq.${nutzer}&select=ort,kampf`)) as { ort: string; kampf: string }[]; return new Set(z.map((q) => q.ort + "/" + q.kampf));
}
/** Sieg eintragen, sobald alle Gegner besiegt sind (einmal je Kampf) */
async function siegEintragen(p: Platz): Promise<void> { const k = p.kampf; if (!k || k.gesiegt) return; k.gesiegt = true;
  try { await sb("/rest/v1/rpc/rpg_echtzeit_sieg", { method: "POST", body: JSON.stringify({ p_user: k.nutzer, p_ort: k.ort, p_kampf: k.karte }) }); if (p.ws.readyState === WebSocket.OPEN) p.ws.send(JSON.stringify({ t: "sieg", ort: k.ort, kampf: k.karte })); }
  catch (e) { console.error("Sieg nicht eingetragen:", (e as Error).message); k.gesiegt = false; /* beim nächsten Schritt noch einmal */ } }
/** EP und Seelensplitter in die Datenbank buchen: nur, was seit der letzten Buchung dazugekommen ist – so wird nichts doppelt gebucht.
 *  Mitten im Kampf ruft der Takt das von selbst auf (nach BUCHUNG_RUHE ohne neue Beute, spätestens nach BUCHUNG_SPAETESTENS); stirbt der Server, fehlt höchstens der letzte Rest.
 *  Schlägt eine Buchung fehl, bleibt der Betrag offen und geht mit der nächsten mit. schluss: Der Kampf ist vorbei – dann noch einmal alles Offene (mit bis zu drei Versuchen)
 *  und der Spieler bekommt {t:"gutschrift", ep, seelen} mit den Werten aus der Datenbank. Zwischenbuchungen meldet der Server als {t:"gebucht", ep, seelen}. */
async function buchen(p: Platz, schluss = false): Promise<void> {
  const sim = p.sim || (p.haupt && p.haupt.sim) || (p.zone && p.zone.sim), k = p.kampf; if (!k || !sim || !k.nutzer) return;
  if (schluss) { if (k.ende) return; k.ende = true; k.fertig = true; /* ab jetzt zählt nichts mehr dazu */ }
  if (k.bucht) { if (!schluss) return; k.nochmal = true; return new Promise<void>((ok) => k.wartende.push(ok)); } /* läuft gerade eine: danach den Rest */
  const ep = k.ep - k.gebuchtEp, seelen = seelenVon(p, sim) - k.gebuchtS, sende = (o: object) => { if (p.ws.readyState === WebSocket.OPEN) p.ws.send(JSON.stringify(o)); };
  const fertig = (o: object) => { if (k.ende) { sende({ t: "gutschrift", ...o }); for (const w of k.wartende.splice(0)) w(); } };
  if (ep <= 0 && seelen <= 0) { fertig(k.stand || { leer: true }); return; }
  k.bucht = true; k.seit = Date.now(); const epHeld: Record<string, number> = {}; for (const h of k.team) epHeld[h] = ep; let ok = false;
  for (let versuch = 0; versuch < (k.ende ? 3 : 1) && !ok; versuch++) {
    if (versuch) await new Promise((r) => setTimeout(r, 1500 * versuch));
    try { const r = await sb("/rest/v1/rpc/rpg_echtzeit_gutschrift", { method: "POST", body: JSON.stringify({ p_user: k.nutzer, p_ep: epHeld, p_seelen: seelen, p_kampf: k.ort + "/" + k.karte }) });
      k.gebuchtEp += ep; k.gebuchtS += seelen; k.stand = r as object; ok = true; if (!k.ende) sende({ t: "gebucht", ...(r as object) }); }
    catch (e) { console.error("Gutschrift fehlgeschlagen (bleibt offen):", (e as Error).message, ep, "EP", seelen, "Splitter"); }
  }
  k.bucht = false;
  if (k.nochmal || (k.ende && ok && (k.ep > k.gebuchtEp || seelenVon(p, sim) > k.gebuchtS))) { k.nochmal = false; return buchen(p); } /* inzwischen kam der Schluss oder neue Beute */
  if (k.ende) { if (ok) fertig(k.stand as object); else { console.error("Gutschrift endgültig fehlgeschlagen:", k.nutzer, k.ort + "/" + k.karte, k.ep - k.gebuchtEp, "EP", seelenVon(p, sim) - k.gebuchtS, "Splitter"); fertig({ fehler: true }); } }
}
/** Im Takt: Ist seit einer Weile Ruhe nach neuer Beute (oder lange nicht gebucht), zwischendurch buchen */
/** Seelensplitter eines Spielers: in der gemeinsamen Welt nur die selbst aufgehobenen, sonst alle des Kampfes */
const seelenVon = (q: Platz, sim: Sim): number => (q.zone && q.heldId ? sim.splitterVon(q.heldId) : sim.splitter);
function zwischenbuchen(q: Platz, sim: Sim, jetzt: number): void { const k = q.kampf; if (!k || k.ende || k.bucht || !k.nutzer) return; const sp = seelenVon(q, sim);
  if (k.ep !== k.letzterEp || sp !== k.letzterS) { k.letzterEp = k.ep; k.letzterS = sp; k.geaendert = jetzt; }
  if ((k.ep > k.gebuchtEp || sp > k.gebuchtS) && (jetzt - k.geaendert >= BUCHUNG_RUHE || jetzt - k.seit >= BUCHUNG_SPAETESTENS)) void buchen(q); }

/* ---------- Konto löschen (Willkommensseite → Einstellungen): nur mit gültiger Anmeldung UND dem Passwort; dann löscht der Server das Konto bei Supabase
   (Admin-Schnittstelle, nur mit dem geheimen Schlüssel hier auf dem Server). Alle Tabellen hängen mit „on delete cascade“ am Konto – es verschwinden nur die Daten dieses Kontos. */
const loeschVersuche = new Map<string, number[]>(); /* je Konto: Zeitpunkte der Fehlversuche (höchstens 5 in 15 Minuten) */
async function kontoLoeschen(token: string, passwort: string): Promise<{ code: number; text: string }> {
  if (ADMIN_PROZESS) return { code: 403, text: "Kontoverwaltung gesperrt." };
  if (!SB_URL || !SB_KEY) return { code: 503, text: "Der Server ist nicht eingerichtet." };
  if (!/^[A-Za-z0-9._-]{20,4000}$/.test(token) || typeof passwort !== "string" || !passwort || passwort.length > 200) return { code: 400, text: "Bitte melde dich an und gib dein Passwort ein." };
  const r = await fetch(SB_URL + "/auth/v1/user", { headers: { apikey: SB_KEY, Authorization: "Bearer " + token }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) return { code: 401, text: "Deine Anmeldung ist abgelaufen. Bitte melde dich neu an." };
  const u = (await r.json()) as { id?: string; email?: string; is_anonymous?: boolean }; if (!u.id || u.is_anonymous || !u.email) return { code: 401, text: "Nur angemeldete Konten können gelöscht werden." };
  const jetzt = Date.now(), alt = (loeschVersuche.get(u.id) || []).filter((t) => jetzt - t < 15 * 60 * 1000); if (alt.length >= 5) return { code: 429, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
  const pr = await fetch(SB_URL + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: SB_KEY, "content-type": "application/json" }, body: JSON.stringify({ email: u.email, password: passwort }), signal: AbortSignal.timeout(8000) });
  if (!pr.ok) { alt.push(jetzt); loeschVersuche.set(u.id, alt); return { code: 403, text: "Das Passwort stimmt nicht." }; }
  const d = await fetch(SB_URL + "/auth/v1/admin/users/" + encodeURIComponent(u.id), { method: "DELETE", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }, signal: AbortSignal.timeout(10000) });
  if (!d.ok) { console.error("Konto löschen:", d.status, (await d.text()).slice(0, 200)); return { code: 502, text: "Das Konto konnte gerade nicht gelöscht werden. Versuch es gleich noch einmal." }; }
  loeschVersuche.delete(u.id); console.log("Konto gelöscht (auf Wunsch des Spielers)"); return { code: 200, text: "Dein Konto ist gelöscht." }; }
/* ───────── #209 Update-Ablauf: Plan setzen (POST /update, Schlüssel UPDATE_SCHLUESSEL), Countdown, Live-Gang ───────── */
const UPDATE_SCHLUESSEL = process.env.UPDATE_SCHLUESSEL || "";
/** angefangene Durchgänge erstatten: wer in einer Instanz mit Eintritt steht, bekommt den Eintritt zurück */
function durchgaengeErstatten(): number { let n = 0;
  for (const Z of zonen.values()) for (const q of Z.spieler) { const nu = q.kampf && q.kampf.nutzer, key = q.heldId ? Z.sim.instanzVon(q.heldId) : undefined, I = key ? instanzAus(key) : null;
    if (nu && I && I.def.eintritt && I.nutzer === nu && I.fassung !== "leer") { invAufnehmen(sb, nu, I.def.eintritt, 1); systemAn(nu, `Update: ${(GEGENSTAENDE[I.def.eintritt] || { name: I.def.eintritt }).name} zurück – der Durchgang zählt nicht.`); n++; } }
  return n; }
async function liveGehen(): Promise<void> { if (!ADMIN_PROZESS) { void statBuchen(sb); void statBildzeitBuchen(sb); } /* #217: Zähler (und Bildzeiten, 056) vor dem Neustart buchen */
  const erstattet = durchgaengeErstatten(), handel = handelAlleAbbrechen("Der Handel ist abgebrochen – Riftmere wird aktualisiert. Ihr behaltet beide eure Sachen.");
  const gesichert = SB_URL && SB_KEY ? await inventareAlleSichern(sb) : 0; if (SB_URL && SB_KEY) await sichernAlle(); /* Admin-Welt: eigene Spielstände (Migration 061) */
  const welt = weltAlleTrennen(4503, "update"); let kampf = 0;
  for (const Z of zonen.values()) for (const q of Z.spieler) { try { q.ws.close(4503, "update"); kampf++; } catch { /* zu */ } }
  for (const p of plaetze) { try { p.ws.close(4503, "update"); kampf++; } catch { /* zu */ } }
  console.log(`Update: live – ${erstattet} Durchgänge erstattet, ${handel} Handel abgebrochen, ${gesichert} Inventare gesichert, ${welt} Welt- und ${kampf} Kampfverbindungen getrennt`); }
if (!ADMIN_PROZESS) setInterval(() => { updateTakt({ anAlle: (m) => { weltAnAlle(m); }, chatAlle: (t) => weltChatAnAlle(t), liveGehen: () => { void liveGehen().catch((e) => console.error("Update:", (e as Error).message)); } }); }, 1000);
if (!ADMIN_PROZESS && SB_URL && SB_KEY) statStarten(sb); /* #217 Spielerstatistik: alle 5 Minuten gebündelt buchen */
if (!ADMIN_PROZESS && SB_URL && SB_KEY) void planLaden(sb).catch((e) => console.error("Update-Plan laden (Migration 054 eingespielt?):", (e as Error).message));
/** GET /update: der Plan (öffentlich – die Willkommensseite kann ihn zeigen). POST /update { um: "19:00" | ISO | ms, text } bzw. { absagen: true } mit Schlüssel */
function updateAnfrage(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse): void {
  const kopf = { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" };
  const antwort = (code: number, o: object) => { res.writeHead(code, kopf); res.end(JSON.stringify(o)); };
  const zeigen = () => { const p = planVon(); return { plan: p ? { um: p.um, zeit: new Date(p.um).toISOString(), text: p.text } : null, stand: updateStand(), sperre: instanzenGesperrt(), jetzt: Date.now() }; };
  if (req.method === "GET") { antwort(200, zeigen()); return; }
  if (req.method !== "POST") { antwort(405, { ok: false }); return; }
  if (!UPDATE_SCHLUESSEL || String(req.headers.authorization || "") !== "Bearer " + UPDATE_SCHLUESSEL) { antwort(401, { ok: false, text: "Schlüssel fehlt oder stimmt nicht." }); return; }
  let b = ""; req.on("data", (c) => { b += c; if (b.length > 2000) req.destroy(); });
  req.on("end", () => { let e: { um?: unknown; text?: unknown; absagen?: unknown } = {}; try { e = JSON.parse(b || "{}"); } catch { antwort(400, { ok: false, text: "Kein JSON." }); return; }
    const p = e.absagen ? null : (() => { const um = zeitpunktAus(e.um); return um === null ? undefined : { um, text: String(e.text || "") }; })();
    if (p === undefined) { antwort(400, { ok: false, text: "Zeitpunkt fehlt oder ist unlesbar (z. B. \"19:00\" oder eine ISO-Zeit)." }); return; }
    const f = planSetzen(p); if (f) { antwort(400, { ok: false, text: f }); return; }
    console.log(p ? `Update geplant: ${new Date(p.um).toISOString()}${p.text ? " – " + p.text : ""}` : "Update abgesagt");
    const fertig = () => antwort(200, { ok: true, ...zeigen() });
    if (!ADMIN_PROZESS && SB_URL && SB_KEY) planSpeichern(sb, p).then(fertig).catch((x) => { console.error("Update-Plan speichern (Migration 054 eingespielt?):", (x as Error).message); antwort(200, { ok: true, gemerkt: false, ...zeigen() }); }); else fertig(); }); }
const http = createServer((req, res) => { // Lebenszeichen für den Anbieter
  if (ADMIN_PROZESS && !["/", "/health", "/app.json", "/gaeste", "/konto/belegt", "/konto/welten"].includes((req.url || "").split("?")[0])) {
    res.writeHead(403, { "cache-control": "no-store" }); res.end(); return;
  }
  if (req.url === "/update") { updateAnfrage(req, res); return; }
  if (req.url === "/herkunft" || req.url === "/herkunft/auswertung") { /* Herkunftszählung (herkunft.ts, Auftrag 09.12.): Besuch oder Klick über einen Werbelink bzw. Tabelle für Admins */
    const herkunft = String(req.headers.origin || ""), erlaubt = !HERKUNFT.length || HERKUNFT.includes(herkunft);
    const kopf = { "content-type": "application/json", "cache-control": "no-store", ...(erlaubt ? { "access-control-allow-origin": herkunft, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, OPTIONS", vary: "Origin" } : {}) };
    if (req.method === "OPTIONS") { res.writeHead(erlaubt ? 204 : 403, kopf); res.end(); return; }
    if (req.method !== "POST" || !erlaubt) { res.writeHead(403, kopf); res.end(JSON.stringify({ ok: false })); return; }
    let b = ""; req.on("data", (c) => { b += c; if (b.length > 2000) req.destroy(); });
    req.on("end", () => { let e: { q?: unknown; klick?: unknown; tage?: unknown } = {}; try { e = JSON.parse(b || "{}"); } catch { /* leer */ }
      if (req.url === "/herkunft") { const adresse = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim(); /* nur für die Bremse im Speicher */
        res.writeHead(204, kopf); res.end(); herkunftMelden(e, adresse); return; }
      if (!SB_URL || !SB_KEY) { res.writeHead(503, kopf); res.end(JSON.stringify({ ok: false })); return; }
      nutzerAus(String(req.headers.authorization || "").replace(/^Bearer /, "")).then(async (nutzer) => {
        if (!nutzer || !(await istAdmin(sb, nutzer))) { res.writeHead(403, kopf); res.end(JSON.stringify({ ok: false })); return; }
        const tage = Math.max(1, Math.min(400, Math.round(Number(e.tage)) || 60)), von = new Date(Date.now() - tage * 864e5).toISOString().slice(0, 10);
        const zeilen = (await sb(`/rest/v1/rpg_stat_tag?art=in.(herkunft_besuch,herkunft_klick)&tag=gte.${von}&select=art,schluessel,anzahl`)) as { art: string; schluessel: string; anzahl: number }[];
        res.writeHead(200, kopf); res.end(JSON.stringify({ ok: true, von, tabelle: herkunftTabelle(zeilen || []) })); })
        .catch(() => { res.writeHead(503, kopf); res.end(JSON.stringify({ ok: false })); }); });
    return; }
  if (req.url?.startsWith("/werkstatt/") && werkstattAnfrage(req, res)) return; /* Werkstatt-Schnittstelle (18.12., server/src/werkstatt.ts): Werte, Prüfung – nur mit Schlüssel */
  if (req.url === "/app.json" || req.url?.startsWith("/app.json?")) { /* App-Steuerung beim Start (17.12., server/src/appsteuerung.ts): Wartung, Mindestversion, Hinweis – ohne Build änderbar */
    res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" }); res.end(JSON.stringify(appSteuerung())); return; }
  if (req.url === "/gaeste") { /* Schalter Gastzugang (shared/gaeste.ts): darf man als Gast spielen? Die Anmeldeseite blendet „Als Gast spielen“ sonst aus */
    res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" }); res.end(JSON.stringify({ an: !ADMIN_PROZESS && gaesteErlaubt(process.env.GAESTE), text: GAESTE_TEXT })); return; }
  if (req.url === "/konto/welten") { /* Willkommensseite „Welt wählen“: Welten mit Spielerzahl; die Admin-Welt steht nur in der Antwort für Konten in rpg_admins (Server prüft Token und Tabelle) */
    const herkunft = String(req.headers.origin || ""), erlaubt = !HERKUNFT.length || HERKUNFT.includes(herkunft);
    const kopf = { "content-type": "application/json", "cache-control": "no-store", ...(erlaubt ? { "access-control-allow-origin": herkunft, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, OPTIONS", vary: "Origin" } : {}) };
    if (req.method === "OPTIONS") { res.writeHead(erlaubt ? 204 : 403, kopf); res.end(); return; }
    const welten = (admin: boolean) => [...(ADMIN_PROZESS ? [] : [{ id: "beta", name: "Riftmere 1", online: weltOnline() }]), ...(admin ? [{ id: "admin", name: "Riftmere Admin", online: adminOnline() }] : [])];
    if (req.method !== "POST" || !erlaubt) { res.writeHead(403, kopf); res.end(JSON.stringify({ ok: false })); return; }
    if (!SB_URL || !SB_KEY) { res.writeHead(200, kopf); res.end(JSON.stringify({ ok: true, admin: false, welten: welten(false) })); return; }
    nutzerAus(String(req.headers.authorization || "").replace(/^Bearer /, "")).then(async (nutzer) => {
      const admin = nutzer ? await istAdmin(sb, nutzer) : false; /* Gäste und unbekannte Tokens: nie Admin */
      res.writeHead(200, kopf); res.end(JSON.stringify({ ok: true, admin, welten: welten(admin) })); })
      .catch(() => { res.writeHead(503, kopf); res.end(JSON.stringify({ ok: false })); });
    return; }
  if (req.url === "/konto/belegt") { /* „Ins Spiel“ auf der Willkommensseite: ist das Konto schon auf einem anderen Gerät? (nur fragen, nichts nehmen) */
    const herkunft = String(req.headers.origin || ""), erlaubt = !HERKUNFT.length || HERKUNFT.includes(herkunft);
    const kopf = { "content-type": "application/json", ...(erlaubt ? { "access-control-allow-origin": herkunft, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, OPTIONS", vary: "Origin" } : {}) };
    if (req.method === "OPTIONS") { res.writeHead(erlaubt ? 204 : 403, kopf); res.end(); return; }
    if (req.method !== "POST" || !erlaubt || !SB_URL || !SB_KEY) { res.writeHead(403, kopf); res.end(JSON.stringify({ ok: false })); return; }
    let b = ""; req.on("data", (c) => { b += c; if (b.length > 2000) req.destroy(); });
    req.on("end", () => { let g: unknown = ""; try { g = (JSON.parse(b || "{}") as { geraet?: unknown }).geraet; } catch { /* leer */ }
      nutzerAus(String(req.headers.authorization || "").replace(/^Bearer /, "")).then(async (nutzer) => {
        if (!nutzer) { res.writeHead(401, kopf); res.end(JSON.stringify({ ok: false })); return; }
        if (ADMIN_PROZESS && !(await istAdmin(sb, nutzer))) { res.writeHead(403, kopf); res.end(JSON.stringify({ ok: false })); return; }
        const r = Sitz.belegt(nutzer, Sitz.geraetVon(g)); res.writeHead(200, kopf); res.end(JSON.stringify({ ok: true, belegt: r.belegt, rest: r.belegt && r.rest !== null ? Math.ceil(r.rest / 1000) : null })); })
        .catch(() => { res.writeHead(503, kopf); res.end(JSON.stringify({ ok: false })); }); });
    return; }
  if (req.url === "/konto/loeschen") { /* nur von den eigenen Seiten (Herkunft wie beim Spiel) */
    const herkunft = String(req.headers.origin || ""), erlaubt = !HERKUNFT.length || HERKUNFT.includes(herkunft);
    const kopf = { "content-type": "application/json", ...(erlaubt ? { "access-control-allow-origin": herkunft, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, OPTIONS", vary: "Origin" } : {}) };
    if (req.method === "OPTIONS") { res.writeHead(erlaubt ? 204 : 403, kopf); res.end(); return; }
    if (req.method !== "POST" || !erlaubt) { res.writeHead(403, kopf); res.end(JSON.stringify({ ok: false, text: "Nicht erlaubt." })); return; }
    let b = ""; req.on("data", (c) => { b += c; if (b.length > 4000) req.destroy(); });
    req.on("end", () => { let pw = ""; try { pw = String((JSON.parse(b || "{}") as { passwort?: string }).passwort || ""); } catch { /* leer */ }
      const token = String(req.headers.authorization || "").replace(/^Bearer /, "");
      kontoLoeschen(token, pw).then((e) => { res.writeHead(e.code, kopf); res.end(JSON.stringify({ ok: e.code === 200, text: e.text })); })
        .catch((x) => { console.error("Konto löschen:", (x as Error).message); res.writeHead(500, kopf); res.end(JSON.stringify({ ok: false, text: "Fehler beim Löschen. Versuch es gleich noch einmal." })); }); });
    return; }
  res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end(JSON.stringify({ ok: true, dienst: "mythara-echtzeit", ...(ADMIN_PROZESS ? {admin_isoliert: true, admin_online: adminOnline()} : {}), stand: (process.env.RENDER_GIT_COMMIT || "lokal").slice(0, 8) /* welcher Commit läuft (Render setzt die Variable selbst) */, handwerk: true, protokoll: PROTOKOLL, spieler: plaetze.size, welten: ADMIN_PROZESS ? [] : [{ id: "beta", name: "Riftmere 1", online: weltOnline() }] /* Weltenwahl auf der Willkommensseite (bisher nur eine Welt) */, kampagnen: Boolean(SB_URL && SB_KEY) }));
});
/** Komprimierung der Verbindung (permessage-deflate): packt jede Nachricht vor dem Senden, der Browser entpackt von selbst. Ändert nichts an Regeln, Takt oder Schaden.
 *  Einstellbar über Render (Notschalter: WS_KOMPRESSION=aus): Schwelle (Bytes, darunter nicht packen), Stufe 1–9 (1 = schnell, schont den halben Kern), Kontext-Übernahme (ja = bessere Packrate, mehr Speicher je Verbindung). */
function kompression(): false | { threshold: number; zlibDeflateOptions: { level: number; memLevel: number; windowBits: number }; serverNoContextTakeover: boolean; clientNoContextTakeover: boolean; concurrencyLimit: number } {
  if (process.env.WS_KOMPRESSION === "aus") return false;
  const n = (k: string, v: number) => (process.env[k] !== undefined && process.env[k] !== "" ? Number(process.env[k]) : v), kontext = (process.env.WS_KOMPR_KONTEXT || "nein") === "ja", fenster = n("WS_KOMPR_FENSTER", 12);
  return { threshold: n("WS_KOMPR_SCHWELLE", 256), zlibDeflateOptions: { level: n("WS_KOMPR_STUFE", 1), memLevel: n("WS_KOMPR_SPEICHER", 5), windowBits: fenster },
    serverNoContextTakeover: !kontext, clientNoContextTakeover: true /* Eingaben des Browsers sind klein: nichts merken */, concurrencyLimit: 10 /* serverMaxWindowBits bewusst nicht ausgehandelt: Safari am iPhone kommt mit kleinen Fenstern in der Aushandlung nicht überall zurecht; die Packstufe nutzt das kleine Fenster trotzdem, der Browser entpackt mit 15 */ }; }
/** Rückstau beim Packen begrenzen: Das Packen läuft in Hintergrundfäden, die Nachrichten warten dabei im Speicher. Beim Ansturm (alle melden sich gleichzeitig an) wüchse das ohne Grenze auf einem halben Kern bis zum Speicherlimit.
 *  Warten schon mehr als WS_KOMPR_STAU Bytes auf das Packen, geht die nächste Nachricht ungepackt hinaus (größer, aber sofort und ohne Speicher). */
const STAU_MAX = process.env.WS_KOMPR_STAU !== undefined ? Number(process.env.WS_KOMPR_STAU) : 4_000_000; let stauBytes = 0, stauUngepackt = 0;
if (process.env.WS_KOMPRESSION !== "aus" && STAU_MAX > 0) { const senden = WebSocket.prototype.send as (this: WebSocket, d: unknown, o?: unknown, cb?: unknown) => void;
  (WebSocket.prototype as unknown as { send: unknown }).send = function (this: WebSocket, d: unknown, o?: unknown, cb?: unknown) {
    if (typeof o === "function") { cb = o; o = undefined; } const opt = { ...((o as object) || {}) } as { compress?: boolean }, n = typeof d === "string" ? d.length : (d as { length?: number })?.length || 0;
    if (opt.compress === undefined && n >= 256) { if (stauBytes > STAU_MAX) { opt.compress = false; stauUngepackt++; } else { stauBytes += n; const fertig = cb as ((e?: Error) => void) | undefined; cb = (e?: Error) => { stauBytes -= n; if (fertig) fertig(e); }; } }
    return senden.call(this, d, opt, cb); }; }
if (process.env.SPEICHER_LOG) setInterval(() => { const m = process.memoryUsage(); console.log("SPEICHER rss", Math.round(m.rss / 1e6), "heap", Math.round(m.heapUsed / 1e6), "stau", stauBytes, "ungepackt", stauUngepackt); }, 1000);
const KOMPR = kompression(); console.log("Komprimierung der Verbindung:", KOMPR ? JSON.stringify({ schwelle: KOMPR.threshold, stufe: KOMPR.zlibDeflateOptions.level, speicher: KOMPR.zlibDeflateOptions.memLevel, fenster: KOMPR.zlibDeflateOptions.windowBits, kontext: !KOMPR.serverNoContextTakeover }) : "aus");
const wss = new WebSocketServer({ server: http, maxPayload: 65536, perMessageDeflate: KOMPR, verifyClient: (info: { origin: string }) => { const ok = !HERKUNFT.length || HERKUNFT.includes(info.origin); if (!ok) console.log("Verbindung abgelehnt: Herkunft", info.origin); return ok; } });
/* Ein Fehler in einer einzelnen Partie darf nicht den ganzen Server beenden: melden und weiterlaufen */
process.on("uncaughtException", (e) => console.error("Unerwarteter Fehler:", e && (e as Error).stack || e));
process.on("unhandledRejection", (e) => console.error("Unerwarteter Fehler (Zusage):", e && (e as Error).stack || e));

/** Eine Kampfverbindung (eigener WebSocket oder – Zonen Stufe 3 – ein Kanal über die Welt-Verbindung, kanal.ts) */
function kampfVerbindung(ws: WebSocket, req: { url?: string }, kanalNutzer?: string): void {
  if (plaetze.size >= MAX) { ws.close(1013, "voll"); return; }
  const url = new URL(req.url || "/", "http://x"), held0 = url.searchParams.get("held") || "schildwaechter", held = HELDEN[held0] ? held0 : "schildwaechter", mit = (url.searchParams.get("mit") || "").split(",").filter((x) => HELDEN[x] && x !== held).slice(0, 2);
  const karte = url.searchParams.get("kampf") || "", ort = url.searchParams.get("ort") || "", raum = (url.searchParams.get("raum") || "").toUpperCase(), mitglied = url.searchParams.get("mitglied") === "1";
  if (ADMIN_PROZESS && (url.searchParams.get("warte") === "1" || (!karte && url.searchParams.get("welt") !== "1"))) {
    ws.close(4403, "Admin-Welt erforderlich"); return;
  }
  if (url.searchParams.get("warte") === "1") { warten(ws, raum, url.searchParams.get("fuehrer") === "1"); return; } /* Wartebereich einer Koop-Gruppe */
  if (url.searchParams.get("welt") === "1") { if (!SB_URL || !SB_KEY) { ws.close(4400, "welt nicht eingerichtet"); return; } /* gemeinsame Welt: wer ist wo (welt.ts) */
    weltVerbindung(ws, url, { nutzerAus, sb, epLesen, gruppeHat: (c, n) => { const R = raeume.get(c); return Boolean(R && [...R.warten].some((w) => w.nutzer === n)); },
      kanalAuf: (k, q, adminNutzer) => { const u = new URLSearchParams(q); if (u.has("welt") || u.has("warte") || !u.get("kampf")) { k.close(4400, "kanal"); return; } kampfVerbindung(k as unknown as WebSocket, { url: "/?" + q }, adminNutzer); } }); return; }
  const p: Platz = { ws, bild2: ADMIN_PROZESS && url.searchParams.get("bild") === "2", sim: null, zuletzt: Date.now(), fenster: Date.now(), zahl: 0, zd: (url.searchParams.get("zd") === "1" || url.searchParams.get("zd") === "2") && process.env.ZDELTA !== "aus", zd2: url.searchParams.get("zd") === "2" && process.env.ZDELTA !== "aus" && process.env.ZDELTA2 !== "aus" /* Notschalter Stufe 2: ZDELTA2=aus */ /* Notschalter: ZDELTA=aus → wieder Vollzustände */ }; plaetze.add(p);
  console.log("Verbindung:", karte ? `Kampf ${ort}/${karte}` : "Riss", "· Held", held, "· Begleiter", mit.length);
  const los = () => ws.send(JSON.stringify({ t: "hallo", protokoll: PROTOKOLL, tick: TICK, kann: SERVER_KANN })); /* Merkmale neuer Server (17.12., server/src/auftrag.ts) */
  if (!karte) { karteNehmen(GRUNDKARTE); Object.assign(STAERKE, { lp: 1, schaden: 1, beute: null, ep: 0 }); for (const k of Object.keys(HELDENSTUFE)) delete HELDENSTUFE[k]; for (const k of Object.keys(HELDENEP)) delete HELDENEP[k]; p.sim = new Sim(held, (Date.now() ^ (Math.random() * 1e9)) >>> 0, mit); p.sim.taktSetzen(KAMPAGNE_TICK); /* Spieltakt gilt nur für die Welt */ los(); }
  else if (!KARTEN[karte] || !ORTSTUFE[ort] || !SB_URL || !SB_KEY) { console.log("Kampf abgelehnt: unbekannt oder Supabase nicht eingerichtet"); ws.close(4400, "kampf unbekannt"); plaetze.delete(p); return; }
  const frist = karte ? setTimeout(() => { if (!p.sim) { console.log("Kampf abgelehnt: keine Anmeldung binnen 10 s"); ws.close(4401, "keine anmeldung"); } }, 10000) : null;
  ws.on("message", async (roh) => {
    const jetzt = Date.now(); if (jetzt - p.fenster > 1000) { p.fenster = jetzt; p.zahl = 0; } if (++p.zahl > K.EINGABEN_JE_SEK) return; // zu viele Eingaben: verwerfen
    let e: Eingabe & { token?: string }; try { e = JSON.parse(String(roh)); } catch { return; } p.zuletzt = jetzt;
    if (ADMIN_PROZESS && p.kampf?.nutzer && weltVon(p.kampf.nutzer) !== "admin") { ws.close(4403, "Admin-Welt getrennt"); return; }
    if (p.vorbereitet && (e as { t: string }).t === "betreten") { const v = p.vorbereitet, m = e as unknown as { x?: number; y?: number }; p.vorbereitet = undefined; /* an der Grenze: jetzt hinein, an der Stelle, an der der Held die Grenze überschreitet */
      const wo = Number.isFinite(m.x) && Number.isFinite(m.y) ? { x: Number(m.x), y: Number(m.y) } : undefined; if (KARTEN[karte] && KARTEN[karte].ursprung) zoneBetreten(p, karte, ort, v.typ, v.ep, v.name, wo); return; }
    if (karte && !p.sim && !p.haupt && !p.zone) { /* Kampagnenkampf: zuerst die Anmeldung */
      /* Einstellungen, die der Browser gleich nach dem „hallo“ schickt (Stil, Autoangriff, Sprint), nicht verwerfen: merken und beim Betreten der Zone anwenden */
      { const t = (e as { t: string }).t; if (t === "stil") { p.stilVorab = (e as { stil?: unknown }).stil; if (p.v1) p.v1.stil = stilPruefen(p.stilVorab); return; }
        if (t === "auto" || t === "sprint") { p.nachher = (p.nachher || []).filter((x) => (x as { t: string }).t !== t).concat([e]); return; } }
      if ((e as { t: string }).t !== "anmeldung" || p.kampf) return; p.kampf = neuerKampf(karte, ort, [held, ...mit]);
      try { let nutzer = await nutzerAus(String(e.token || "")); if (!nutzer) { console.log("Kampf abgelehnt: Anmeldung von Supabase nicht bestätigt"); ws.close(4401, "anmeldung ungueltig"); return; }
        if ((kanalNutzer !== undefined && kanalNutzer !== virtuell(nutzer)) ||
            ((ADMIN_PROZESS || kanalNutzer !== undefined || url.searchParams.get("weltid") === "admin") && weltVon(virtuell(nutzer)) !== "admin")) {
          ws.close(4403, "aktive Admin-Welt erforderlich"); return;
        }
        { const g = Sitz.geraetVon((e as { geraet?: unknown }).geraet), b = Sitz.belegt(nutzer, g); /* Ein Konto, ein Gerät (sitz.ts): wer zuerst spielt, bleibt */
          if (b.belegt || !Sitz.nehmen(nutzer, g, ws)) { console.log("Kampf abgelehnt: Konto ist auf einem anderen Gerät"); belegtAbweisen(ws, b.belegt ? b.rest : null); return; }
          ws.once("close", (_c: number, grund: Buffer) => Sitz.los(ws, String(grund) === "abmelden")); }
        if (weltVon(virtuell(nutzer)) === "admin") nutzer = virtuell(nutzer); /* Admin-Welt (Migration 061): eigener Spielstand – dieselbe Kennung wie die Weltverbindung */
        p.kampf.nutzer = nutzer; const [ep, siege] = await Promise.all([epLesen(nutzer), siegeLesen(nutzer)]);
        if (ADMIN_PROZESS && weltVon(nutzer) !== "admin") { ws.close(4403, "Admin-Welt getrennt"); return; }
        if (STRECKEN.has(karte)) { /* gemeinsame Kampfwelt: alle Spieler auf dieser Strecke teilen sich Simulation und Gegner */
          const [aktiv, profil, v1] = await Promise.all([sb(`/rest/v1/rpg_echtzeit_aktiver_held?user_id=eq.${nutzer}&select=held`).catch(() => []) as Promise<{ held: string }[]>, sb(`/rest/v1/rpg_profiles?user_id=eq.${nutzer}&select=handle`).catch(() => []) as Promise<{ handle: string }[]>, heldV1Lesen(sb, nutzer)]);
          if (v1) { if ((e as { angelegt?: unknown }).angelegt !== undefined) v1.angelegt = angelegtPruefen((e as { angelegt?: unknown }).angelegt, v1.waffe); if (p.stilVorab !== undefined) { v1.stil = stilPruefen(p.stilVorab); p.stilVorab = undefined; } p.v1 = v1; } /* Stil, der während des Ladens kam, gilt (sonst stand Akkurat im Browser, gerechnet wurde Ausgewogen) */ /* Kampfregeln v2: eigener Held mit Skill-XP und geprüfter Ausrüstung */
          if (v1) { const iv = await inventarLaden(sb, nutzer); if (iv && p.v1) { p.v1.angelegt = { ...iv.inv.angelegt }; p.v1.wirkungen = wirkungenAktiv(iv.inv.wirkungen); p.v1.geladen = istGeladen(iv.inv.angelegtD && iv.inv.angelegtD.waffe); p.v1.gruen = Boolean(iv.inv.angelegtD && iv.inv.angelegtD.waffe && iv.inv.angelegtD.waffe.ladungArt === "gruen"); /* #180 */ /* die Ausrüstung kommt aus dem Server-Inventar (Migration 043) */
            p.invAus = inventarHoeren(nutzer, (inv) => { if (!p.v1) return; p.v1.angelegt = { ...inv.angelegt }; p.v1.wirkungen = wirkungenAktiv(inv.wirkungen); p.v1.geladen = istGeladen(inv.angelegtD && inv.angelegtD.waffe); p.v1.gruen = Boolean(inv.angelegtD && inv.angelegtD.waffe && inv.angelegtD.waffe.ladungArt === "gruen"); if (p.zone && p.heldId) p.zone.sim.kampfwerteSetzen(p.heldId, kampfwerteVon(p.v1)); }); } }
          const typ = aktiv[0] && HELDEN[aktiv[0].held] ? aktiv[0].held : held, name = (profil[0] && profil[0].handle) || "Wanderer";
          /* Während auf die Datenbank gewartet wurde, kann die Seite schon wieder weg sein (Neuladen): dann keinen Helden mehr hineinsetzen – er bliebe sonst als Geist stehen */
          if (ws.readyState !== WebSocket.OPEN || !plaetze.has(p)) { console.log("Welt: Anmeldung verworfen – Verbindung schon zu"); return; }
          if (frist) clearTimeout(frist);
          /* Vorverbinden (?warten=1): die offene Welt meldet sich schon an, wenn der Held sich der Grenze nähert – betreten wird erst mit „betreten“, ohne Wartezeit */
          Sitz.drin(ws);
          if (url.searchParams.get("warten") === "1") { p.vorbereitet = { typ, ep: Number(ep[typ]) || 0, name }; los(); console.log("Welt:", name, "bereit an der Grenze von", karte); return; }
          const lx = Number(url.searchParams.get("lx")), ly = Number(url.searchParams.get("ly")), wo = KARTEN[karte].ursprung && Number.isFinite(lx) && Number.isFinite(ly) && url.searchParams.has("lx") ? { x: lx, y: ly } : undefined; /* Kampfzone der offenen Welt: dort hinein, wo man steht */
          zoneBetreten(p, karte, ort, typ, Number(ep[typ]) || 0, name, wo); if (ws.readyState === WebSocket.OPEN) los(); return; }
        if (mitglied) { /* Koop-Mitspieler: in den laufenden Kampf des Anführers; der Fortschritt zählt auch für ihn */
          const R = raeume.get(raum), H = R && R.kampf; if (!R || !H || !H.sim || !H.kampf || H.kampf.karte !== karte || H.kampf.ort !== ort || H.kampf.fertig) { console.log("Koop abgelehnt: kein laufender Kampf in", raum); ws.close(4404, "kein gemeinsamer kampf"); return; }
          if (!nutzer || !(R.dabei && R.dabei.has(nutzer))) { console.log("Koop abgelehnt: nicht in der Gruppe", raum); ws.close(4403, "nicht in der gruppe"); return; } /* Sicherheit 16.12.: nur, wer im Wartebereich war */
          if ((H.mit || new Set()).size >= 2) { ws.close(4409, "gruppe voll"); return; }
          const id = H.sim.uebernehmen(held); if (!id) { ws.close(4409, "kein platz"); return; } const typ = (H.sim.nach(id) as { typ: string }).typ; H.sim.setzeErfahrung(typ, Number(ep[typ]) || 0);
          p.haupt = H; p.heldId = id; p.kampf.team = [typ]; (H.mit = H.mit || new Set()).add(p); Sitz.drin(ws); if (frist) clearTimeout(frist); console.log("Koop: Mitspieler kommt dazu", ort + "/" + karte, typ); if (ws.readyState === WebSocket.OPEN) los(); return; }
        if (!darfKaempfen(siege, ort, karte)) { console.log("Kampf abgelehnt: noch nicht freigeschaltet", ort, karte, [...siege].join(",")); ws.close(4403, "noch nicht freigeschaltet"); return; } /* Reihenfolge: erst der Kampf davor, erst die Kampagne davor */
        const R = raum && CODE.test(raum) ? raeume.get(raum) : undefined, gruppe = R && R.fuehrer === nutzer ? R : undefined, menschen = gruppe ? Math.min(3, [...gruppe.warten].filter((w) => w.nutzer !== nutzer).length + 1) : 1;
        setzeKarte(KARTEN[karte], FEIN); setzeStaerke(ORTSTUFE[ort], Math.max(1 + mit.length, menschen)); /* die Gegner richten sich nach der ganzen Gruppe */ for (const k of Object.keys(HELDENSTUFE)) delete HELDENSTUFE[k]; for (const k of Object.keys(HELDENEP)) delete HELDENEP[k]; for (const [h, v] of Object.entries(ep)) { HELDENEP[h] = Number(v) || 0; HELDENSTUFE[h] = stufeAusEp(HELDENEP[h]); }
        p.sim = new Sim(held, (Date.now() ^ (Math.random() * 1e9)) >>> 0, mit); p.sim.taktSetzen(KAMPAGNE_TICK); /* Spieltakt gilt nur für die Welt */ Sitz.drin(ws); if (frist) clearTimeout(frist); console.log("Kampf beginnt:", ort + "/" + karte, gruppe ? "(Koop " + gruppe.code + ")" : ""); if (ws.readyState === WebSocket.OPEN) los();
        if (gruppe) { gruppe.kampf = p; p.raum = gruppe.code; gruppe.zuletzt = Date.now(); const erwartet = [...gruppe.warten].filter((w) => w.nutzer !== nutzer).length; if (erwartet) p.start = { bis: Date.now() + 20000, erwartet, los: 0, zuletzt: "" }; losMelden(gruppe, ort, karte); }
      } catch (err) { console.error("Anmeldung fehlgeschlagen [Schlüssel in Render: " + SCHLUESSELART + "]:", (err as Error).message); ws.close(4503, "anmeldung nicht moeglich"); }
      return; }
    if ((e as { t: string }).t === "film_spezial") { /* #212 Filmmodus: Spezialangriff für die Kamera – nur Admins in der Admin-Welt mit Etappe 1; { id } = Spezialangriff (Leiste voll, immer bereit), { id: null } = wieder aus */
      const nu = p.kampf && p.kampf.nutzer; if (!nu || !adminInWelt(nu) || !p.zone || !p.heldId || !p.zone.sim.spezialAn) return; const h = p.zone.sim.nach(p.heldId); if (!h) return;
      const id = (e as { id?: unknown }).id; if (id === null || id === undefined || id === "") { h.filmSpezial = undefined; h.spezMark = false; console.log("Film: Spezial aus"); return; }
      if (!istSpezial(id)) return; h.filmSpezial = id; h.spezE = 100; console.log("Film: Spezial", id); return; }
    if ((e as { t: string }).t === "film_unverwundbar" || (e as { t: string }).t === "film_angriff") { /* #212 Filmmodus: nur Admins in der Admin-Welt; { an } schaltet ein oder aus */
      const nu = p.kampf && p.kampf.nutzer; if (!nu || !adminInWelt(nu) || !p.zone || !p.heldId) return; const h = p.zone.sim.nach(p.heldId); if (!h) return;
      const an = (e as { an?: unknown }).an === true; if ((e as { t: string }).t === "film_unverwundbar") { h.filmGott = an || undefined; if (an) h.lp = h.max; } else { h.filmAngriff = an || undefined; if (!an) h.zielId = 0; }
      console.log("Film:", (e as { t: string }).t, an ? "an" : "aus"); return; }
    if ((e as { t: string }).t === "film_statisten" || (e as { t: string }).t === "film_statisten_weg") { /* #212 Filmmodus: Statisten nur für Admins – ohne Beute, XP und Wertung (sim.ts statisten) */
      const nu = p.kampf && p.kampf.nutzer; if (!nu || !adminInWelt(nu) || !p.zone || !p.heldId) return; const h = p.zone.sim.nach(p.heldId); if (!h) return;
      if ((e as { t: string }).t === "film_statisten_weg") { const n = p.zone.sim.statistenWeg(); console.log("Film: Statisten weg", n); return; }
      const m = e as { art?: unknown; anzahl?: unknown }, ids = p.zone.sim.statisten(String(m.art || ""), { x: h.x, y: h.y }, Number(m.anzahl) || 1); console.log("Film: Statisten", String(m.art), ids.length); return; }
    if ((e as { t: string }).t === "da") return; /* Lebenszeichen des Browsers (es gab Eingaben, etwa im Chat): zählt gegen die Inaktivität */
    if ((e as { t: string }).t === "verlassen") { void buchen(p, true); return; }
    if ((e as { t: string }).t === "abreise") { if (p.zone && p.heldId && !p.zoneWeg) { const nu = p.kampf && p.kampf.nutzer, h = p.zone.sim.nach(p.heldId);
      if (nu && h && !h.tot && Date.now() - (p.kampfZ || 0) < KAMPF_RUHE_MS && !reiseZielOffen(nu) && !((e as { tp?: unknown }).tp === false && nahAnTuer(nu))) { console.log("Welt:", p.name || "?", "abreise im Kampf abgelehnt"); return; } /* an einer Tür: hindurch */ /* Sicherheit 16.12.: kein Entkommen kurz vor dem Tod; Reisen, die der Server erlaubt hat, gehen */
      p.abreise = (e as { tp?: unknown }).tp === false ? "tor" : "tp"; zoneVerlassen(p); } return; } /* Teleport: Held sofort aus der Kampfwelt, neu beginnt er in der Waldmark */
    if ((e as { t: string }).t === "stil") { /* v3: Angriffsstil gewählt (Index der Kampfart, 1 = Standard) – Kampfwerte neu */
      if (p.v1) { p.v1.stil = stilPruefen((e as { stil?: unknown }).stil); if (p.zone && p.heldId) p.zone.sim.kampfwerteSetzen(p.heldId, kampfwerteVon(p.v1)); } else p.stilVorab = (e as { stil?: unknown }).stil; /* Held lädt noch: merken */ return; }
    if ((e as { t: string }).t === "ausruestung") { /* v1: anderes angelegt – Kampfwerte neu (nur eigene Gegenstände, siehe kampfv1.ts) */
      if (p.v1 && p.kampf && p.kampf.nutzer && inventarVon(p.kampf.nutzer)) return; /* mit Server-Inventar zählt dessen Ausrüstung, nicht die Meldung des Browsers */
      if (p.v1) { p.v1.angelegt = angelegtPruefen((e as { angelegt?: unknown }).angelegt, p.v1.waffe); console.log(`Welt: Ausrüstung ${p.name || "?"}: waffe=${p.v1.angelegt.waffe || "-"} nebenhand=${p.v1.angelegt.nebenhand || "-"}`); if (p.zone && p.heldId) p.zone.sim.kampfwerteSetzen(p.heldId, kampfwerteVon(p.v1)); } return; }
    if ((e as { t: string }).t === "arbeit") { /* Etappe 2: Schlag für die Berufsphase eines Skilling-Bosses – Berufslevel und Werkzeug prüft der Server, nicht der Browser */
      const n = p.kampf && p.kampf.nutzer; if (!n || !etappeFuer(2, n)) return; const hat = new Set(besitztInv(n)), holz = BEILE.some((b) => hat.has(b.g)), berg = SPITZHACKEN.some((b) => hat.has(b.g)), beruf = (e as { beruf?: unknown }).beruf;
      const ok = beruf === BERUF ? holz : beruf === BERUF_BERG ? berg : false; if (!ok) return; (e as { lv?: number }).lv = levelAus(berufXpInv(n, beruf as string)); }
    { const t = (e as { t: string }).t; if ((t === "lauf" || t === "ziel") && p.kampf && p.kampf.nutzer) auftragStop(p.kampf.nutzer); } /* Server-Auftrag (17.12.): selbst laufen oder ein Ziel wählen beendet ihn */
    try { if (p.sim) p.sim.eingabe(e); else if (p.haupt && p.haupt.sim && p.heldId) p.haupt.sim.eingabe(e, p.heldId); else if (p.zone && p.heldId) p.zone.sim.eingabe(e, p.heldId); } catch (err) { console.error("Eingabe:", (err as Error).message); }
  });
  const weg = () => { if (!plaetze.has(p)) return; plaetze.delete(p); if (frist) clearTimeout(frist);
    if (!ADMIN_PROZESS && sollHaengen(p)) { p.haengt = Date.now(); console.log("Welt:", p.name || "?", "Verbindung weg im Kampf – der Held bleibt noch stehen"); return; } /* gebucht und entfernt wird in der Zonen-Runde */
    void buchen(p, true); /* wer die Seite schließt, bekommt trotzdem, was er erkämpft hat */
    if (p.haupt) { p.haupt.mit?.delete(p); if (p.haupt.sim && p.heldId) p.haupt.sim.freigeben(p.heldId); } /* sein Held kämpft als Begleiter weiter */
    zoneVerlassen(p); /* sein Held verschwindet aus der gemeinsamen Welt, die Stelle wird gemerkt, gutgeschrieben wird trotzdem */
    if (p.mit) for (const m of p.mit) { void buchen(m, true).finally(() => { if (m.ws.readyState === WebSocket.OPEN) { m.ws.send(JSON.stringify({ t: "koopende" })); m.ws.close(4410, "anfuehrer weg"); } }); }
    if (p.raum) { const R = raeume.get(p.raum); if (R && R.kampf === p) { R.kampf = null; R.zuletzt = Date.now(); gruppeMelden(R); } } }; ws.on("close", weg); ws.on("error", weg);
}
/* Sicherheit 16.12.: Verbindungen je Adresse zählen (Freigabe des Nutzers: zuerst nur protokollieren). Mehr als VERBINDUNGEN_JE_IP offene Verbindungen
   einer Adresse ergeben eine Zeile im Protokoll (Adresse nur als kurzer Prüfwert). Abgewiesen wird niemand (Nutzer 16.12.: Abweisen später).
   Adresse: letzter Eintrag von X-Forwarded-For (den hängt der Proxy an; frühere kann der Client fälschen), sonst die Gegenstelle. Riss-Verbindungen (ohne Kampf und Welt) werden eigens gezählt. */
const IP_MAX = Number(process.env.VERBINDUNGEN_JE_IP) || 30;
const jeIp = new Map<string, { n: number; riss: number }>();
export function adresseVon(req: { headers?: Record<string, string | string[] | undefined>; socket?: { remoteAddress?: string } }): string {
  const f = req.headers && req.headers["x-forwarded-for"], teile = String(Array.isArray(f) ? f[f.length - 1] : f || "").split(","), letzt = teile[teile.length - 1].trim(); return letzt || (req.socket && req.socket.remoteAddress) || "?"; }
const pruefwert = (ip: string): string => createHash("sha256").update("riftmere:" + ip).digest("hex").slice(0, 10);
wss.on("connection", (ws, req) => { const ip = adresseVon(req as unknown as Parameters<typeof adresseVon>[0]), u = new URL(req.url || "/", "http://x"), riss = !u.searchParams.get("kampf") && u.searchParams.get("welt") !== "1" && u.searchParams.get("warte") !== "1";
  const e = jeIp.get(ip) || { n: 0, riss: 0 }; e.n++; if (riss) e.riss++; jeIp.set(ip, e);
  ws.once("close", () => { const x = jeIp.get(ip); if (!x) return; x.n--; if (riss) x.riss--; if (x.n <= 0) jeIp.delete(ip); });
  if (e.n > IP_MAX) { if (e.n === IP_MAX + 1 || e.n % 10 === 0) console.log("Viele Verbindungen von einer Adresse:", pruefwert(ip), e.n, "offen, davon Riss", e.riss, "– nur gemeldet");}
  kampfVerbindung(ws, req); });

/** Wartebereich: erste Nachricht {t:"anmeldung", token, name, held}. Der Anführer gründet die Gruppe (fuehrer=1), andere treten mit dem Code bei. */
function warten(ws: WebSocket, code: string, fuehrer: boolean) {
  if (!CODE.test(code) || !SB_URL || !SB_KEY) { ws.close(4400, "code ungueltig"); return; } let w: Warter | null = null, R: Raum | undefined;
  const frist = setTimeout(() => { if (!w) ws.close(4401, "keine anmeldung"); }, 10000);
  let fenster = Date.now(), zahl = 0;
  ws.on("message", async (roh) => { const jetzt = Date.now(); if (jetzt - fenster > 1000) { fenster = jetzt; zahl = 0; } if (++zahl > 40) return;
    let e: { t?: string; token?: string; name?: string; held?: string; ja?: boolean; ort?: string | null; merker?: unknown; x?: number; y?: number; f?: number; l?: number; id?: string; setzt?: string; kampf?: string }; try { e = JSON.parse(String(roh)); } catch { return; }
    if (w && R) { dorf(R, w, e); return; } if (w) return; if (e.t !== "anmeldung") return;
    const nutzer = await nutzerAus(String(e.token || "")).catch(() => null); if (!nutzer) { ws.close(4401, "anmeldung ungueltig"); return; } clearTimeout(frist);
    const name = String(e.name || "Held").replace(/[<>&"]/g, "").slice(0, 24) || "Held", held = HELDEN[String(e.held)] ? String(e.held) : "schildwaechter";
    R = raeume.get(code); if (fuehrer) { if (R && R.fuehrer !== nutzer) { ws.close(4409, "code vergeben"); return; } if (!R) { R = { code, fuehrer: nutzer, fuehrerName: name, warten: new Set(), kampf: null, zuletzt: Date.now(), ort: null, merker: {}, lager: null }; raeume.set(code, R); } }
    else if (!R) { ws.close(4404, "gruppe unbekannt"); return; }
    for (const o of [...R.warten]) if (o.nutzer === nutzer) { R.warten.delete(o); try { o.ws.close(1000, "neu verbunden"); } catch { /* schon zu */ } } /* dieselbe Person nur einmal */
    if (new Set([...R.warten].map((o) => o.nutzer).concat(nutzer)).size > 3) { ws.close(4409, "gruppe voll"); return; }
    const vergeben = new Set([...R.warten].map((o) => o.held)); let held2 = held; if (vergeben.has(held2)) held2 = Object.keys(HELDEN).find((k) => !vergeben.has(k)) || held2; /* jeder Held nur einmal */
    w = { ws, nutzer, name, held: held2 }; R.warten.add(w); (R.dabei = R.dabei || new Set()).add(nutzer); R.zuletzt = Date.now(); console.log("Koop: Gruppe", code, fuehrer ? "gegründet" : "beigetreten", "·", R.warten.size, "da"); gruppeMelden(R);
    if (!fuehrer && R.kampf && R.kampf.kampf && !R.kampf.kampf.fertig) ws.send(JSON.stringify({ t: "los", ort: R.kampf.kampf.ort, kampf: R.kampf.kampf.karte })); /* Kampf läuft schon: gleich dazu */
    else if (!fuehrer && R.ort) ws.send(JSON.stringify({ t: "ort", ort: R.ort, merker: R.merker })); /* die Gruppe ist in einem Dorf: mitreisen */ });
  const weg = () => { clearTimeout(frist); if (R && w) { R.warten.delete(w); R.zuletzt = Date.now(); gruppeMelden(R); const m = JSON.stringify({ t: "weg", n: w.name }); for (const o of R.warten) if (o.ws.readyState === WebSocket.OPEN) o.ws.send(m); } }; ws.on("close", weg); ws.on("error", weg);
  const lebt = setInterval(() => { if (ws.readyState !== WebSocket.OPEN) { clearInterval(lebt); return; } try { ws.ping(); } catch { /* zu */ } }, 25000);
}

/** Gemeinsamer Start: Solange Mitspieler fehlen (höchstens 20 s), steht der Kampf; dann 3 Sekunden Countdown. Meldet allen den Stand. */
function startHalt(p: Platz, jetzt: number): boolean { const s = p.start!; const da = p.mit ? p.mit.size : 0;
  if (!s.los) { if (da < s.erwartet && jetzt < s.bis) { const t = `Warte auf deine Mitspieler … ${da} / ${s.erwartet} da (noch ${Math.ceil((s.bis - jetzt) / 1000)} s)`; startMelden(p, t); return true; } s.los = jetzt + 3000; }
  if (jetzt < s.los) { startMelden(p, `Alle bereit – los in ${Math.ceil((s.los - jetzt) / 1000)} …`); return true; }
  startMelden(p, ""); p.start = undefined; return false; }
function startMelden(p: Platz, text: string) { const s = p.start; if (!s || s.zuletzt === text) return; s.zuletzt = text; const m = JSON.stringify({ t: "koopstart", text });
  for (const q of [p, ...(p.mit || [])]) if (q.ws.readyState === WebSocket.OPEN) q.ws.send(m); }

const MERK = /^[a-z][a-z0-9_]{0,39}$/, ORTNAME = /^[a-z]{2,20}$/;
/** Das gemeinsame Dorf: Ort wechseln (Anführer), Fortschritt teilen, Positionen, Gespräche und Türen an die anderen weitergeben */
function dorf(R: Raum, w: Warter, e: { t?: string; ort?: string | null; merker?: unknown; x?: number; y?: number; f?: number; l?: number; id?: string; setzt?: string; kampf?: string }) {
  const an = (m: object, auch = false) => { const s = JSON.stringify(m); for (const o of R.warten) if ((auch || o !== w) && o.ws.readyState === WebSocket.OPEN) o.ws.send(s); };
  const fuehrer = w.nutzer === R.fuehrer; R.zuletzt = Date.now();
  if (e.t === "lager" && fuehrer) { R.lager = typeof e.ort === "string" && ORTNAME.test(e.ort) ? e.ort : null; for (const o of R.warten) o.bereit = false; gruppeMelden(R); return; }
  if (e.t === "held" && typeof (e as { held?: string }).held === "string" && HELDEN[(e as { held: string }).held]) { const h = (e as { held: string }).held; if ([...R.warten].some((o) => o !== w && o.held === h)) return; /* jeder Held nur einmal */ w.held = h; w.bereit = false; gruppeMelden(R); return; }
  if (e.t === "bereit") { w.bereit = Boolean((e as { ja?: boolean }).ja); gruppeMelden(R); return; }
  if (e.t === "ort" && fuehrer) { R.lager = null; const ort = typeof e.ort === "string" && ORTNAME.test(e.ort) ? e.ort : null; const neu = ort !== R.ort; R.ort = ort;
    if (ort && e.merker && typeof e.merker === "object") { const m: Record<string, true> = neu ? {} : R.merker; for (const k of Object.keys(e.merker as object).slice(0, 200)) if (MERK.test(k) && (e.merker as Record<string, unknown>)[k] === true) m[k] = true; R.merker = m; }
    if (!ort) R.merker = {}; an({ t: "ort", ort: R.ort, merker: R.merker }); }
  else if (e.t === "merker" && R.ort && typeof e.setzt === "string" && MERK.test(e.setzt)) { R.merker[e.setzt] = true; an({ t: "merker", merker: R.merker }, true); }
  else if (e.t === "pos" && R.ort) { const z = (v: unknown) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 20000; if (!z(e.x) || !z(e.y)) return; an({ t: "pos", n: w.name, held: w.held, x: Math.round(e.x as number), y: Math.round(e.y as number), f: e.f ? 1 : 0, l: e.l ? 1 : 0 }); }
  else if (e.t === "sage" && R.ort && typeof e.id === "string" && MERK.test(e.id) && typeof e.setzt === "string" && MERK.test(e.setzt)) an({ t: "sage", von: w.name, id: e.id, setzt: e.setzt });
  else if (e.t === "tuer" && R.ort && typeof e.kampf === "string" && MERK.test(e.kampf)) { const s = JSON.stringify({ t: "tuer", kampf: e.kampf, von: w.name }); for (const o of R.warten) if (o.nutzer === R.fuehrer && o.ws.readyState === WebSocket.OPEN) o.ws.send(s); }
}

let n = 0;
setInterval(() => {
  n++; const jetzt = Date.now();
  if (ADMIN_PROZESS) for (const p of plaetze) {
    if (p.kampf?.nutzer && weltVon(p.kampf.nutzer) !== "admin") {
      zoneVerlassen(p);
      if (p.ws.readyState === WebSocket.OPEN) p.ws.close(4403, "Admin-Welt getrennt");
    }
  }
  for (const [key, Z] of zonen) { /* gemeinsame Kampfwelten: ein Schritt für alle, jeder bekommt seinen Blick und nur seine EP */
    if (!Z.spieler.size) { if (Z.leerSeit && jetzt - Z.leerSeit > 120000) { zonen.delete(key); console.log("Welt: Zone", key, "geschlossen"); } continue; }
    if (n % HALBE_SEK === 0 && WIND.regionen.length) { const b = boeeNr(jetzt); if (Z.boee !== b) { if (Z.boee !== undefined) Z.sim.boee(WIND.vorlauf, WIND.dauer, WIND.minder); Z.boee = b; } } /* Wind (#102): Böe nach der Uhr */
    { const je = Math.max(1, Math.round(Z.sim.dt * TICK)); if (n % je !== 0) continue; } /* Spieltakt je Welt: eine 2-Hz-Zone rechnet und sendet nur jeden je-ten Zonentakt */
    const bonus = spielschalter(undefined, jetzt);
    Z.sim.eventXpMal = bonus.xpMal ?? 1;
    try { Z.sim.schritt(); } catch (err) { console.error("Welt-Schritt:", (err as Error).stack); continue; }
    const z = Z.sim.zustand(); let stufe = false; const studio = Boolean(Z.welt); /* #212 Admin-Welt (Migration 061): Beute auf den Boden der Admin-Welt (Weltzustand je Welt, 07.12.), kein Sammelbuch, keine Statistik; Quests, Jagd, Ladungen, Bosse und Tod zählen im Admin-Stand */
    { const K0 = KARTEN[Z.karte]; if (K0 && K0.ursprung) for (const ev of z.ev) if (ev.a === "beute") { /* Beute auf den Boden der Region: 30 s nur für den Besitzer, dann 5 min für alle */
      const q = [...Z.spieler].find((o) => o.heldId === ev.besitzer), besitzer = (q && q.kampf && q.kampf.nutzer) || "";
      if (studio && !besitzer) continue; /* Ohne Besitzer könnte Admin-Beute der regulären Welt zugeordnet werden. */
      for (const [g0, menge, nur] of ev.g) { if (nur && !(besitzer && bedingungErfuellt(besitzer, nur))) continue; const g = beuteAufloesen(g0); if (!g || !GEGENSTAENDE[g]) continue; /* „@selten“ … : eine zufällige Ausrüstung dieser Stufe */
        const n = g === "splitter" && !nur ? eventErtrag(menge, bonus.lohnMal) : menge;
        bodenDazu(K0.weltRegion || weltRegionBei(K0.ursprung[0] + ev.x, K0.ursprung[1] + ev.y), K0.ursprung[0] + ev.x, K0.ursprung[1] + ev.y, g, n, besitzer, LOOT); /* Reise-Schmuck fällt leer: ohne Merker (Nutzer 16.12.) */
        if (besitzer && !studio) sammelFund(besitzer, g, n); /* Sammelbuch: zählt ab dem Fall (nicht in der Admin-Welt) */
        if (besitzer && SELTENER_FUND.has(GEGENSTAENDE[g].seltenheit)) systemAn(besitzer, `Seltener Fund: ${n > 1 ? n + " × " : ""}${GEGENSTAENDE[g].name}!`); } } } /* beute.md: seltene Funde im Chat */ /* die eine Kampfwelt: Region nach der Stelle */ /* bedingte Beute nur, wenn der Bezwinger die Bedingung erfüllt */
    for (const ev of z.ev) if (ev.a === "treffer") { /* Zielscheibe: Treffer zählen für Quests; wer über Fernkampf 10 ist (oder sie nicht freigeschaltet hat), lernt nichts */
      const q = [...Z.spieler].find((o) => o.heldId === ev.von), nutzer = q && q.kampf && q.kampf.nutzer; if (!q || !nutzer) continue; getroffen(nutzer, ev.typ, ev.art);
      if (jetzt - (q.zielHinweis || 0) > 60000) { const frei = zielscheibeFrei(nutzer), h = q.heldId ? Z.sim.nach(q.heldId) : undefined, fern = h && h.kw ? levelVon(h.kw.skills.fernkampf || 0, "fernkampf") : 0;
        const t = !frei ? "Die Wachen lassen hier nur üben, wer für sie arbeitet." : ev.art !== "fern" ? "An der Zielscheibe übt man mit Pfeil und Bogen." : fern >= ZIELSCHEIBE_BIS ? "Hier lernst du nichts mehr." : "";
        if (t) { q.zielHinweis = jetzt; systemAn(nutzer, t); } } }
    { const U = KARTEN[Z.karte] && KARTEN[Z.karte].ursprung; for (const ev of z.ev) if (ev.a === "beteiligt") for (const id of ev.ids) { const q = [...Z.spieler].find((o) => o.heldId === id), nutzer = q && q.kampf && q.kampf.nutzer; if (nutzer) jagdAbschuss(nutzer, ev.typ, U ? { x: ev.x + U[0], y: ev.y + U[1] } : undefined); } } /* Jagdaufträge (Etappe 1) */
    for (const ev of z.ev) if (ev.a === "arbeit") { const q = [...Z.spieler].find((o) => o.heldId === ev.besitzer), nutzer = q && q.kampf && q.kampf.nutzer; if (nutzer) berufXpDazuInv(sb, nutzer, ev.beruf, eventErtrag(ev.xp, bonus.xpMal) * berufVorteilInv(nutzer, ev.beruf).xpMal); } /* Etappe 2: Berufs-XP je Schlag der Berufsphase */
    for (const ev of z.ev) if (ev.a === "erlegt") { const q = [...Z.spieler].find((o) => o.heldId === ev.besitzer), nutzer = q && q.kampf && q.kampf.nutzer; if (nutzer) { erlegt(nutzer, ev.typ); zeitaufgaben(sb, nutzer, "besiegen"); } } /* Quests: Siege zählen (Quest 02: Mooshocker) */
    for (const ev of z.ev) if (ev.a === "hieb") { const q = [...Z.spieler].find((o) => o.heldId === ev.id); if (q && q.v1 && q.v1.geladen && q.kampf && q.kampf.nutzer) waffeLadungVerbrauchen(sb, q.kampf.nutzer); } /* Phase 5b: jeder Angriff mit geladener Waffe kostet eine Ladung, auch ein Fehlschlag */
    for (const ev of z.ev) if (ev.a === "welle") { const I = instanzAus(ev.instanz); if (I && I.def.welle) erlegt(I.nutzer, I.def.welle); } /* Instanz: eine Welle ist gefallen (B4: Versammlungshalle) */
    for (const ev of z.ev) if (ev.a === "boss") for (const id of ev.ids) { const q = [...Z.spieler].find((o) => o.heldId === id), nutzer = q && q.kampf && q.kampf.nutzer; /* Bosszähler und Bestzeit je Konto (Migration 050) */
      if (nutzer && !studio) statZaehlen("boss_sieg", ev.typ, ev.sek); /* #217 – ohne die Admin-Welt */
      if (nutzer) void bossSieg(sb, nutzer, ev.typ, ev.sek).then((t) => systemAn(nutzer, t)).catch((e) => console.error("Bosszähler:", (e as Error).message)); }
    for (const q of [...Z.spieler]) { if (q.heldId && Z.sim.imKampf(q.heldId)) q.kampfZ = jetzt;
      if (q.heldId && q.todFuer !== q.heldId && q.kampf && q.kampf.nutzer && todAn()) { /* Entscheidung des Nutzers 07.12.: auch in der Admin-Welt – Sachen fallen aus dem Admin-Stand auf den Boden der Admin-Welt */ const h = Z.sim.nach(q.heldId), K0 = KARTEN[Z.karte], nu = q.kampf.nutzer; /* A3 Tod: einmal je gefallenem Helden */
        if (h && h.tot && K0 && K0.ursprung && inventarVon(nu)) { q.todFuer = q.heldId; if (!studio) statZaehlen("tod", toeterVon(h, Z.sim.wesen)); /* #217 – die Admin-Welt zählt nicht in der Statistik */ const r = todArtBei(h, Z.sim.wesen, [K0.ursprung[0], K0.ursprung[1]]), b = todBuchen(sb, nu, r.art, r.x, r.y);
          if (!systemAn(nu, b.text)) meldungMerken(nu, b.text); anNutzer(nu, { t: "todeshaufen", liste: haufenVon(nu), ...(b.haufen ? { neu: b.haufen.id } : {}) }); } }
      if (n % HALBE_SEK === 0 && q.heldId && q.kampf) { const h = Z.sim.nach(q.heldId); if (h) { h.zielscheibeFrei = zielscheibeFrei(q.kampf.nutzer); { const nu = q.kampf.nutzer, gl = glockeLaeutet(Date.now()) && schalter(nu, GLOCKE.schalter); if (SCHALTER_GEGNER.length || gl || h.schalterAn) h.schalterAn = [...SCHALTER_GEGNER.filter((s) => schalter(nu, s)), ...(gl ? [GLOCKE.friedlich] : [])]; /* Glocke (#102): eine Minute friedlich */
          if (gl && glockeGehoert.get(nu) !== glockeStunde(Date.now())) { glockeGehoert.set(nu, glockeStunde(Date.now())); const K1 = KARTEN[Z.karte], wr = K1 && K1.ursprung ? weltRegionBei(K1.ursprung[0] + h.x, K1.ursprung[1] + h.y) : ""; if (GLOCKE.regionen.includes(wr)) systemAn(nu, GLOCKE.text); } }
        { const Iw = inventarVon(q.kampf.nutzer); h.tempoMal = Iw ? tempoMal(Iw.wirkungen) : 1; } /* #180 Leichtfuß: schneller laufen */
        if (VERKLEIDUNG.size) { const I = inventarVon(q.kampf.nutzer); h.angelegt = I ? Object.values(I.angelegt).filter((g): g is string => Boolean(g) && VERKLEIDUNG.has(g!)) : []; } } } /* Verkleidung (#49): was der Held angelegt hat (nur, was Gegner kennen) */ /* Zielscheibe und Gegner-Schalter (#81): alle 1 s nach dem Queststand */
      if (n % HALBE_SEK === 0 && q.heldId && q.kampf && q.kampf.nutzer && !q.zoneWeg) { const h = Z.sim.nach(q.heldId), K0 = KARTEN[Z.karte], nu = q.kampf.nutzer; /* Instanzen und Türen je Spieler (shared/boss.ts) nach seinem Queststand */
        if (h && !h.tot && K0 && K0.ursprung) heldImTakt(nu, K0.ursprung[0] + h.x, K0.ursprung[1] + h.y); /* Position nur vom Server: Stelle merken, gesperrte Regionen */
        if (h && !h.tot && K0 && K0.ursprung) for (const A of angriffeHolen(nu)) Z.sim.angreifer(A.art, { x: A.x - K0.ursprung[0], y: A.y - K0.ursprung[1] }, q.heldId); /* Folge.angriff (E3): die Figur wird Gegner */
        if (h && !h.tot && K0 && K0.ursprung) { const t = weltJeSpieler(Z.sim, q.heldId, nu, K0.ursprung[0] + h.x, K0.ursprung[1] + h.y, (s) => schalter(nu, s) /* Admin-Welt: bossSchalter in bosse.ts */, { hat: (g) => invHat(nu, g), abgeben: (g) => abgeben(sb, nu, g), beruf: (b) => levelVon(berufXp(nu, b)) }); if (t) systemAn(nu, t); } } /* #167: Zunft-Türen nach Berufsstufe */
      if (q.ws.readyState === WebSocket.CLOSING || q.ws.readyState === WebSocket.CLOSED) { /* Sicherheitsnetz: keine Helden ohne Verbindung – außer im Kampf, dann bis 10 s Ruhe, höchstens 60 s */
        const h = q.heldId ? Z.sim.nach(q.heldId) : undefined;
        if (!q.haengt || !h || h.tot || q.ersetzt || jetzt - (q.kampfZ || 0) >= KAMPF_RUHE_MS || jetzt - q.haengt >= HAENGEN_MS) { if (q.haengt) console.log("Welt:", q.name || "?", "verlässt die Welt nach dem Kampf"); zoneVerlassen(q); continue; } }
      else if (jetzt - q.zuletzt > RUHE_MS) { Sitz.abmelden(q.ws); q.ws.close(1000, "ruhe"); continue; } /* Zwangsabmeldung: das Konto ist frei */
      if (q.kampf && !q.kampf.fertig) for (const ev of z.ev) { if (ev.a === "ep" && ev.id === q.heldId) q.kampf.ep += ev.n; if (ev.a === "stufe") stufe = true; }
      const blick = ADMIN_PROZESS && Z.welt === "admin" ? (q.moorleichen ??= new MoorleichenBlick()) : undefined;
      blick?.schritt(z.ev);
      if (q.ws.readyState === WebSocket.OPEN) { if (q.ws.bufferedAmount < 65536) { let sz = Z.sim.sichtFuer(z, q.heldId || 0);
        if (q.evOffen) { sz = { ...sz, ev: [...q.evOffen, ...sz.ev] as typeof sz.ev }; q.evOffen = undefined; }
        if (blick) sz = blick.ausgabe(sz, jetzt, Z.sim, q.bild2);
        if (blick && q.kampf?.nutzer && weltVon(q.kampf.nutzer) === "admin") sz = morvathProbe.ausgabe(sz, q.kampf.nutzer, jetzt);
        if (q.zd) { const r = deltaVon(sz, q.dStand || null); if (!q.dStand || !q.dTy) q.dTy = new Map(); q.dStand = r.stand; q.ws.send(JSON.stringify({ t: "zd", z: q.zd2 ? zdPacken(r.d, q.dTy) : r.d })); } else q.ws.send(JSON.stringify({ t: "z", z: sz })); ZUSTAENDE.gesendet++; } else { ZUSTAENDE.uebersprungen++; q.dStand = null; { const ev = Z.sim.sichtFuer(z, q.heldId || 0).ev; if (ev.length) q.evOffen = [...(q.evOffen || []), ...ev].slice(-EV_OFFEN_MAX); } /* Kampf-Prüfung 17.12.: Ereignisse aufheben */ /* ausgelassen: als Nächstes wieder der Grundstand */ } } zwischenbuchen(q, Z.sim, jetzt); /* Zähler: Zustände wegen vollem Puffer weggelassen (Bugs 02.12.) */
      if (q.v1 && q.heldId && q.kampf && q.kampf.nutzer && jetzt - (q.v1T || 0) >= 1000) { q.v1T = jetzt; v1Takt(sb, q.kampf.nutzer, q.v1, Z.sim, q.heldId); } /* Skill-XP: Level prüfen, alle 10 s buchen */
      if (q.heldId && q.lvGemeldet !== undefined) { const w = Z.sim.nach(q.heldId) as { stufe?: number } | undefined; if (w && (w.stufe || 1) !== q.lvGemeldet) stufe = true; } /* Heldenlevel gestiegen (Skills): Namensschilder sofort neu */
      if (q.angGemeldet !== undefined && angSchluessel(angVon(q)) !== q.angGemeldet) stufe = true; /* An- oder Ausziehen: Mitspieler sehen die neue Ausrüstung (nur bei Änderung) */ }
    if (stufe) namenMelden(Z); }
  for (const p of plaetze) {
    if (jetzt - p.zuletzt > RUHE_MS) { Sitz.abmelden(p.ws); p.ws.close(1000, "ruhe"); continue; } // wer lange nichts tut, gibt den Platz frei
    if (!p.sim) continue;
    if (p.start && startHalt(p, jetzt)) { if (n % ZUSTAND_JE === 0 && p.ws.readyState === WebSocket.OPEN) { const z = p.sim.zustand(); p.ws.send(JSON.stringify({ t: "z", z })); if (p.mit) for (const m of p.mit) if (m.ws.readyState === WebSocket.OPEN) m.ws.send(JSON.stringify({ t: "z", z: { ...z, ich: p.sim.ichVon(m.heldId || 0) } })); } continue; } /* gemeinsamer Start: noch steht alles */
    try { for (let i = Math.max(1, Math.round(1 / TICK / p.sim.dt)); i > 0; i--) p.sim.schritt(); /* Spieltakt: Kampagnenkämpfe behalten 20 Schritte/s – mehrere je Zonentakt */ } catch (err) { console.error("Schritt:", (err as Error).stack); p.ws.close(1011, "fehler"); plaetze.delete(p); continue; }
    if (n % ZUSTAND_JE === 0 && p.ws.readyState === WebSocket.OPEN && p.ws.bufferedAmount < 65536) { const z = p.sim.zustand();
      if (p.kampf && !p.kampf.fertig) for (const ev of z.ev) if (ev.a === "ep") p.kampf.ep += ev.n; /* Erfahrung zählt der Server selbst mit */
      if (p.kampf && !p.kampf.gesiegt && z.phase === "sieg") void siegEintragen(p);
      p.ws.send(JSON.stringify({ t: "z", z }));
      if (p.mit) for (const m of p.mit) { if (m.kampf && !m.kampf.fertig) for (const ev of z.ev) if (ev.a === "ep") m.kampf.ep += ev.n; if (m.kampf && !m.kampf.gesiegt && z.phase === "sieg") void siegEintragen(m);
        if (m.ws.readyState === WebSocket.OPEN && m.ws.bufferedAmount < 65536) m.ws.send(JSON.stringify({ t: "z", z: { ...z, ich: p.sim.ichVon(m.heldId || 0) } })); m.zuletzt = jetzt; } }
    zwischenbuchen(p, p.sim, jetzt); if (p.mit) for (const m of p.mit) zwischenbuchen(m, p.sim, jetzt); /* Zwischenbuchungen, auch ohne Zustandsmeldung */
  }
}, 1000 / TICK);

const SCHLUESSELART = SB_KEY.startsWith("sb_secret_") ? "Geheimschlüssel (sb_secret_…)" : SB_KEY.startsWith("eyJ") ? "service_role-Schlüssel (JWT)" : SB_KEY.startsWith("sb_publishable_") ? "FALSCH: das ist der öffentliche Schlüssel (sb_publishable_…) – gebraucht wird der geheime (sb_secret_…)" : SB_KEY ? "unbekannte Form" : "fehlt";
http.listen(PORT, () => { console.log("SUPABASE_SERVICE_KEY:", SCHLUESSELART); console.log(`Mythara Echtzeit läuft auf Port ${PORT} (${TICK} Schritte je Sekunde, Kampagnen ${SB_URL && SB_KEY ? "an" : "aus – SUPABASE_URL/SUPABASE_SERVICE_KEY fehlen"})`); });
