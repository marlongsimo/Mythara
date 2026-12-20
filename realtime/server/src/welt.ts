/*
 * Mythara Echtzeit – die gemeinsame Welt (MMO-Schicht): Wer ist wo, mit welchem Helden, auf welcher Stufe; Chat; Heldenwechsel.
 * Verbindung: ?welt=1&ort=<ort>, erste Nachricht {t:"anmeldung", token, held?, raum?}. Ohne Token: als Gast (sichtbar, aber ohne Chat und ohne gespeicherten Helden).
 * Chat: öffentlich (am Ort, mit Sprechblase), Gruppe, Flüstern an einen Spieler (überall). Jede Nachricht trägt die Kennung des Absenders (i).
 * Name, aktiver Held und Stufe bestimmt der Server (Supabase: rpg_profiles, rpg_echtzeit_aktiver_held aus Migration 038, rpg_echtzeit_werte).
 * Den Helden wechseln darf man nur in der Waldmark (der Basis). Alles andere liegt nur im Arbeitsspeicher (Positionen, Chat).
 * Der Kampf selbst bleibt in index.ts; diese Schicht zeigt nur, wer unterwegs ist.
 * Gemerkte Stelle: Spielerkonten melden mit „pos“ auch Weltfelder (wx, wy); beim Gehen (und alle zwei Minuten) speichert der Server sie
 * (rpg_echtzeit_position, Migration 039) und schickt sie beim nächsten Anmelden mit „ich“ (pos) zurück – auch auf einem anderen Gerät.
 */
import { morvathProbe } from "./morvath";
import { zeitaufgaben, aufgabenMeldung } from "./inventar";
import { botAktion, botSitzung } from "./botmerker";
import { uebersetzen, istSprache, istVorlage, type Sprache } from "../../shared/sprache";
import { spielerDeltaVon, sQuelle, type SQuelle, type SEintrag } from "../../shared/spielerdelta";
import { weltZuordnungSetzen, WELT_HIER, NUR_ADMIN_WELT, weltVonNutzer } from "./weltzuordnung";
import { teilAn, weltVonKennung, etappenIn } from "../../shared/etappen";
import { steinFreiStand } from "../../shared/splitternetzfrei";
import { statAktiv, statSitzung, statSitzungEnde, statLadezeit, statBildzeit } from "./statistik";
import { handelNachricht, handelTakt, handelWeg, handelEinrichten } from "./handel";
import { ladenVerkauf } from "./verkauf";
import { arbeitPruefen, type Arbeit } from "../../shared/arbeit";
import { gaesteErlaubt, GAESTE_TEXT, GAESTE_CODE } from "../../shared/gaeste";
import { istSchein } from "../../shared/lagerschein";
import { REISE_SCHMUCK, reiseStelle } from "../../shared/schmuck";
import { splitternetzAn, splitterstein, steinGesetzt, steinMerker, bindenPruefen, STEIN_PREIS, type Splitterstein } from "../../shared/splitternetz";
import { Kanal, kanalRahmen } from "./kanal";
import { WebSocket } from "ws";
import { HELDEN, stufeAusEp } from "../../shared/config";
import { heldenlevel, skillXpPruefen, levelAus } from "../../shared/kampfwerte";
import { ORTREIHE, weltRegionBei } from "../../shared/karten";
import { WELTREGIONEN, WELT_TUEREN } from "../../shared/weltzonen";
import { adminZiele, adminZiel } from "../../shared/adminziele";
import { auftragEinrichten, SERVER_KANN } from "./auftrag";
import { fensterEinrichten, type FensterDef } from "./fenster";
import { aktionenEinrichten } from "./aktionen";
import { ADMIN_AKTIONEN, adminAktion } from "../../shared/adminaktionen";
import { echt, virtuell, istVirtuell, standLaden, standSetzen } from "./adminstand";
import { VOREINSTELLUNGEN, voreinstellung, setzen as standWertSetzen, ueberblick, type Voreinstellung, type Setzen } from "./adminvoreinstellung";
import { inventarVergessen, inventarFrisch } from "./inventar";
import { staendeVergessen } from "./questmotor";
import { Held, heldPruefen, satzVon } from "../../shared/aussehen";
import { questsLaden, questHoeren, reden, antworten, abholen, gespraechEnde, dingTat, untersucht, betreten, regionGesperrt, punkte, questStand, schalter } from "./quests";
import { wegZiel, reisePauseMs, reiseKampfGesperrt, REISE_SPERRE_MS, HEIM, type WegZiel } from "../../shared/wegstein";
import { wegzielFrei, QUESTS } from "../../shared/quests";
import { NPC_ORTE } from "../../shared/npc_orte";
import { faehreAnfrage } from "./faehre";
import { schiffAnfrage } from "./schiffe";
import { KENNUNG_MAX, TYP_MAX } from "../../shared/questbau";
import { merkerHat, merkerDazu, bezahlen, abgeben, reiseNehmen, ladungenAuffuellen } from "./inventar";
import { SALON, salonPruefen, amSalon } from "../../shared/salon";
import { spielschalter } from "./spielschalter";
import { anmeldungZu, updateStand, ankuendigung } from "./update";
/** #207: wer gerade im Salon bezahlt (nicht zweimal gleichzeitig) */
const salonLaeuft = new Set<string>();
import { ANKERHOLM } from "../../shared/ankerholm";
import { haufenVon, meldungNehmen, haufenLeer } from "./tod";
import { bodenHaufen, haufenLiegt } from "./inventar";
import { questDef } from "../../shared/quests";
import { bossWahlSetzen, adminBossFassungSetzen } from "./bosse";
import { anzahlVon as invAnzahl, ladungen as invLadungen, ladungAbziehen, reisekarteFrei, reisekarteNutzen , petAktiv, petAktivSetzen } from "./inventar";
import { aufnehmen, trankWirkungWeg, inventarLaden, inventarHoeren, inventarSichern, inventarVon, anlegen, ablegen, herausnehmen, tauschen, tauschenKompakt, fachAusBefehl, invFuerBrowser, bodenDazu, bodenAufheben, bodenSicht, bodenAufraeumen, FALLEN, kaufen, trankNehmen, wirkungSetzen, bankEinzahlen, bankReiter, bankAbheben, bankAlles, scheinEinloesen, bankTauschen, bankPlatzhalterSetzen, bankPlatzhalterEntfernen } from "./inventar";
import { marktEinrichten, marktNachricht, marktAnmelden } from "./markt";
import { nahAnBank, nahAnBankkiste, KISTE_TATEN, BANK_MAX } from "../../shared/bank";
import { holzEinrichten, holzStart, holzStop, holzKern, holzTakt, holzWeg, gefaellte } from "./holz";
import { bergEinrichten, bergStart, bergStop, bergRiss, bergTakt, bergWeg, leereAdern } from "./bergbau";
import { pflanzenEinrichten, pflueckStart, pflueckStop, pflueckTakt, pflueckWeg, abgeerntete } from "./pflanzen";
import { lichterEinrichten, lichtStart, lichtStop, lichtTakt, lichtWeg, verloschene } from "./lichter";
import { krautEinrichten, krautStart, krautStop, krautTau, krautTakt, krautWeg, abgeschnittene } from "./kraeuter";
import { fischEinrichten, fischStart, fischStop, fischTakt, fischWeg, fischMoment, leereFangstellen, wurmEinrichten, wurmStart, wurmStop, wurmTakt, wurmWeg, leereWurmstellen } from "./fischen";
import { jagdTafel, jagdWaehlen, jagdAbbrechen, jagdLaden, jagdNeu, jagdKaufen, jagdStand, jagdTauschen } from "./jagd";
import { sammelbuchAnmelden } from "./sammelbuch";
import { gruenderPruefen, gruenderText, istGruenderGegenstand } from "./gruender";
import { GRUENDER } from "../../shared/pets";
import { jagdAn } from "../../shared/jagd";
import { grotteEinrichten, grotteUhr, grotteNachricht, grotteWeg } from "./grotte";
import { handwerkEinrichten, handwerkStart, handwerkStop, handwerkGlut, handwerkTakt, handwerkWeg, handwerkWahl } from "./handwerk";
import { GEGENSTAENDE, VERBRAUCH, Verbrauch, fachG, fachD, anforderungFehlt, type Platz } from "../../shared/gegenstaende";
import { LAEDEN, LadenId, KAUF_WEIT, WAEHRUNG, ladenOffen } from "../../shared/laeden";
import { HEILSTELLEN } from "../../shared/heilstellen";
import { filtern } from "./wortfilter";
import * as Sitz from "./sitz";
import { aussehenNachricht } from "./aussehen";
/** Das Aussehen der Spieler je Konto (für die Kampfgebiete: dort zeigt der Server es den anderen Helden) */
export const aussehenJe = new Map<string, Held>();

export interface WeltHilfen { nutzerAus(token: string): Promise<string | null>; sb(pfad: string, init?: RequestInit): Promise<unknown>; epLesen(nutzer: string): Promise<Record<string, number>>; gruppeHat(code: string, nutzer: string): boolean; /** Zonen Stufe 3: Kampfkanal über diese Verbindung öffnen (kanal.ts) */ kanalAuf?(k: Kanal, q: string, adminNutzer?: string): void }
interface Spieler { /** Position nur vom Server (16.12.): Region, in der zuletzt „zurück“ gemeldet wurde, und die letzte freie Stelle */ sperreGemeldet?: string; frei?: { x: number; y: number; region: string };
  /** #212: Admin (rpg_admins) – Filmmodus und Film-Befehle */ admin?: boolean; /** #212: in der Admin-Welt „Riftmere Admin“ (Filmstudio: eigene Zonen, nichts zählt) */ welt?: "admin"; /** arbeitet gerade (#67, shared/arbeit.ts) */ w?: Arbeit; id: number; ws: WebSocket; nutzer: string; gast: boolean; name: string; held: string; /** gewähltes Aussehen und Startwaffe (Heldeneditor) */ a?: Held; stufe: number; ort: string; x: number; y: number; b: number; l: number; lp: number; max: number; raum: string;
  chat: number[]; /** Seitenkennung des Geräts (ein Konto spielt nur auf einem Gerät) */ geraet?: string; /** wen er zuletzt in Sichtweite hatte (Ids) */ sichtKey?: string; /** Namen, die dieser Spieler blockiert hat (seine Nachrichten sieht er nicht) */ blockiert?: Set<string>; geaendert: boolean; zuletzt: number; wx?: number; wy?: number; gemerkt?: string; /** Inventar: abmelden vom Hörer; zuletzt geschickter Boden */ invAus?: () => void; boden?: string; /** Quests: abmelden vom Hörer */ questAus?: () => void }
/** Orte der gemeinsamen Welt: die Basis, die Dörfer der Kampagnen und die Strecken */
/* Alle Regionen der Welt kommen automatisch aus werkzeug/weltzonen.py (WELTREGIONEN) – neue Gebiete muss niemand von Hand eintragen */
export const WELTORTE = new Set([...WELTREGIONEN, ...ORTREIHE]);
/** Gemerkte Stelle für „ich“: Region, Weltfelder und wann sie gespeichert wurde (zeit, ms nach Serveruhr) */
export const stellePos = (r: { region?: unknown; x?: unknown; y?: unknown; updated_at?: unknown }): { region: string; x: number | null; y: number | null; zeit?: number } => { const z = typeof r.updated_at === "string" ? Date.parse(r.updated_at) : NaN; return { region: String(r.region || ""), x: typeof r.x === "number" ? r.x : null, y: typeof r.y === "number" ? r.y : null, ...(Number.isFinite(z) ? { zeit: z } : {}) }; };
/** Die Stelle eines Spielerkontos speichern (Weltfelder; x/y null = Start der Region) */
export function stelleMerken(H: Pick<WeltHilfen, "sb">, nutzer: string, region: string, x: number | null, y: number | null): Promise<unknown> {
  if (x === null || y === null) serverStelle.delete(nutzer); /* Tod, Reise: keine Stelle mehr (Position nur vom Server) */
  return H.sb("/rest/v1/rpc/rpg_echtzeit_position_setzen", { method: "POST", body: JSON.stringify({ p_user: nutzer, p_region: region, p_x: x, p_y: y }) }).catch((e) => console.error("Stelle merken:", (e as Error).message)); }
/** Holz, Bergbau, Pflücken, Handwerk: es läuft immer nur eins */
const alleStop = (s: Spieler) => { holzStop(s); bergStop(s); pflueckStop(s); lichtStop(s); fischStop(s); wurmStop(s); krautStop(s); handwerkStop(s); };
const spieler = new Set<Spieler>(); let naechste = 1, holzBereit = false;
/** Heim-Teleport: je Konto höchstens alle 5 Minuten (der Server merkt sich die Zeit – Browser-Speicher löschen oder ein anderes Gerät helfen nicht) */
/** Wie viele gerade in der Welt sind (Weltenwahl auf der Willkommensseite) */
export const weltOnline = (): number => { let n = 0; for (const s of spieler) if (s.welt !== "admin") n++; return n; }; /* Riftmere 1 ohne die Admin-Welt */
/** Wie viele gerade in der Admin-Welt sind (nur Admins bekommen die Zahl zu sehen, /konto/welten) */
export const adminOnline = (): number => { let n = 0; for (const s of spieler) if (s.welt === "admin") n++; return n; };
/** Eine Systemzeile an einen Spieler (z. B. aus der Kampfwelt) */
/** A3: eine Nachricht an alle Welt-Verbindungen dieses Kontos (Todeshaufen für die Karte) */
export function anNutzer(nutzer: string, m: object): void { for (const s of spieler) if (s.nutzer === nutzer) senden(s, m); }
/* ───────── #209 Update: an alle, Chat an alle, alle trennen ───────── */
export function weltAnAlle(m: object): number { for (const s of spieler) senden(s, m); return spieler.size; }
export function weltChatAnAlle(text: string): void { const zeit = Date.now(); for (const s of spieler) senden(s, { t: "chat", kanal: "system", text, zeit }); }
/** alle Verbindungen schließen (die close-Behandlung speichert Inventar und Stelle) */
export function weltAlleTrennen(code: number, grund: string): number { const alle = [...spieler]; for (const s of alle) { try { s.ws.close(code, grund); } catch { /* zu */ } } return alle.length; }
/** #212: die Admin-Welt (Filmstudio) und was dort erlaubt ist – alles andere (Handel, Bank, Laden, Sammeln, Handwerk, Quests, Teleport …) lehnt der Server ab */
export const WELT_ADMIN = "admin" as const;
const ADMIN_WELT_ERLAUBT = new Set(["auftrag", "fenster", "aktionen", "aktion", "admin_ziele", "admin_teleport", "admin_aktionen", "admin_aktion", "pos", "chat", "ort", "ladezeit", "bildzeit", "dialogzu", "untersucht", "blockiert", "freunde", "zufreund", "freundanfrage", "pet", "leben"]);
ADMIN_WELT_ERLAUBT.add("admin_stand"); /* Migration 061: Spielstand der Admin-Welt wählen und setzen */
/* Migration 061: mit eigenem Spielstand ist in der Admin-Welt erlaubt, was nur den eigenen Stand ändert (Laden, Bank, Inventar, Quests, Handel unter Admins, Reisen, Handwerk, Etappe 1 …).
   Seit 07.12. (Weltzustand je Welt) auch Sammeln und Bodenbeute: Bäume, Adern, Pflanzen, Lichter, Fanggründe, Kräuter, Wurmäcker und der Boden gelten nur in der eigenen Welt */
for (const t of ["aufheben", "berg", "fisch", "holz", "kraut", "licht", "pflanze", "wurm" /* Weltzustand je Welt (Entscheidung des Nutzers 07.12.): Sammeln und Bodenbeute nur in der eigenen Welt */, "abholen", "antwort", "bank", "beten", "bosswahl", "faehre", "handel", "handwerk", "grotte", "held", "inv", "jagd", "kaufen", "verkaufen", "qding", "rede", "salon", "schiff", "schmuck", "splitterstein", "teleport", "wegstein"]) ADMIN_WELT_ERLAUBT.add(t);
/** #212: In welcher Welt ist dieses Konto? (für die Kampfzonen: eigene Zonen der Admin-Welt) */
weltZuordnungSetzen((nutzer) => { for (const s of spieler) if (s.nutzer === nutzer) return s.welt === WELT_ADMIN ? "admin" : WELT_HIER; return undefined; }); /* Tod und Weltzustand je Welt (weltzuordnung.ts) */
export function weltVon(nutzer: string): "admin" | "" { for (const s of spieler) if (s.nutzer === nutzer && s.welt === WELT_ADMIN && s.admin && s.ws.readyState === WebSocket.OPEN) return WELT_ADMIN; return ""; }
/** #212: Ist dieses Konto gerade als Admin in der Welt angemeldet (Freigabe beim Anmelden geprüft)? Für Film-Befehle über den Kampfkanal */
export function adminInWelt(nutzer: string): boolean { for (const s of spieler) if (s.nutzer === nutzer && s.admin && s.ws.readyState === WebSocket.OPEN) return true; return false; }
/** #212: Ist dieses Konto Admin (Tabelle rpg_admins, wie rpg_ist_admin)? Einmal je Anmeldung; bei Fehlern nein */
export async function istAdmin(sb: WeltHilfen["sb"], nutzer: string): Promise<boolean> { nutzer = echt(nutzer); /* auch für die Kennung der Admin-Welt */ if (!/^[0-9a-f-]{36}$/i.test(nutzer)) return false;
  const r = await sb("/rest/v1/rpg_admins?select=user_id&user_id=eq." + nutzer).catch(() => null); return Array.isArray(r) && r.some(zeile => zeile?.user_id === nutzer); }
aufgabenMeldung(systemAn);
export function systemAn(nutzer: string, text: string): number { let n = 0; for (const s of spieler) if (s.nutzer === nutzer) { senden(s, { t: "chat", kanal: "system", text, zeit: Date.now() }); n++; } return n; }
/* Regel des Nutzers (16.12., Build 114: Osthof-NPCs antworteten nicht): wer „Sprechen“ zeigt, bekommt IMMER eine Antwort. Lehnt der Questmotor ab
   (keine Questfigur, noch nicht geladen), kommt statt nur einer Chatzeile ein kurzer Dialog mit „Auf Wiedersehen.“ – im Format der Quest-Dialoge. Auch „zu weit weg“ ist ein kurzer Satz (16.12.) */
const NOT_TSCHUESS = "tschuess";
const NOT_SAETZE = ["Schön, dich zu sehen. Pass gut auf dich auf da draußen.", "Ein ruhiger Tag heute. Möge es so bleiben.", "Grüß dich, Wanderer. Viel los in Riftmere in letzter Zeit."];
const NOT_NAEHER = "Komm ein Stück näher, dann können wir reden.";
/** eigene Sätze der Figur, wenn die Welt welche hat (npc_orte „sprueche“, #616): { id: "Satz" | ["Satz", …] } – sonst die allgemeinen */
function spruecheVon(id: string): string[] { const g = (NPC_ORTE as unknown as Record<string, unknown>).sprueche; const v = g && typeof g === "object" ? (g as Record<string, unknown>)[id] : undefined;
  const l = Array.isArray(v) ? v : typeof v === "string" ? [v] : v && typeof v === "object" && Array.isArray((v as { saetze?: unknown }).saetze) ? (v as { saetze: unknown[] }).saetze : [];
  return l.filter((t): t is string => typeof t === "string" && t.length > 0); }
function figurName(id: string): string { for (const q of QUESTS) for (const f of q.figuren || []) if (f.id === id) return f.name;
  for (const g of Object.values(NPC_ORTE as unknown as Record<string, unknown>)) if (g && typeof g === "object" && !Array.isArray(g)) { const e = (g as Record<string, { name?: unknown }>)[id]; if (e && typeof e.name === "string") return e.name; }
  return ""; }
/** Hotfix Build 114 (16.12.): die App liest zeilen, antworten und name auf oberster Ebene – der Server schickt sie zusätzlich dort (unter „dialog“ bleiben sie für das Web) */
function dialogOben(d: unknown): Record<string, unknown> { if (!d || typeof d !== "object") return {}; const D = d as Record<string, unknown>, o: Record<string, unknown> = {};
  for (const k of ["zeilen", "antworten", "name"]) if (D[k] !== undefined) o[k] = D[k]; return o; }
function notDialog(npc: string, fehler: string): { npc: string; name: string; zeilen: { wer: string; text: string }[]; antworten: { id: string; text: string }[] } {
  const name = figurName(npc), h = [...npc].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const eig = spruecheVon(npc), text = /^Geh näher/.test(fehler) ? NOT_NAEHER : eig.length ? eig[h % eig.length] : NOT_SAETZE[h % NOT_SAETZE.length];
  return { npc, name, zeilen: [{ wer: name, text }], antworten: [{ id: NOT_TSCHUESS, text: "Auf Wiedersehen." }] }; }
export const TELEPORT_PAUSE_MS = Number(process.env.TELEPORT_PAUSE_MS || 5 * 60 * 1000); const teleportZuletzt = new Map<string, number>();
/** Entscheidung des Nutzers 16.12.: Heim-Teleport erst HEIM_KAMPF_RUHE_MS nach dem letzten Kampf – immer, unabhängig von Etappe 1 (Wegstein, Splitternetz, Schmuck: wie bisher) */
export const HEIM_KAMPF_RUHE_MS = Number(process.env.HEIM_KAMPF_RUHE_MS || 15_000); const kampfZuletzt = new Map<string, number>();
/** Wann war dieses Konto zuletzt im Kampf? (alle 0,5 s nachgesehen, dazu bei jeder Teleport-Frage) */
function kampfMerken(nutzer: string, jetzt = Date.now()): void { if (kampfPruefer(nutzer)) kampfZuletzt.set(nutzer, jetzt); }
setInterval(() => { const jetzt = Date.now(); for (const s of spieler) if (!s.gast && s.nutzer) kampfMerken(s.nutzer, jetzt);
  for (const [n, t] of kampfZuletzt) if (jetzt - t > HEIM_KAMPF_RUHE_MS * 4) kampfZuletzt.delete(n); }, 500).unref();
/** Restzeit bis zum Heim-Teleport wegen Kampf (ms, 0 = frei) */
export function heimKampfRest(nutzer: string, jetzt = Date.now()): number { kampfMerken(nutzer, jetzt); const t = kampfZuletzt.get(nutzer); return t === undefined ? 0 : Math.max(0, t + HEIM_KAMPF_RUHE_MS - jetzt); }
/* Wegstein (shared/wegstein.ts, Phase 3a): eigene Abklingzeit; das Ziel merkt sich der Server 2 min lang (bis die neue Kampfverbindung steht) – die Kampfwelt (index.ts zoneBetreten) setzt den Helden dorthin,
   nicht an die Stelle, die der Browser meldet */
/** Abklingzeit von Wegstein, Splitternetz und Schmuck – je Anfrage gelesen, damit der Schalter REISE_OHNE_PAUSE ohne Neustart der Logik greift */
export const wegsteinPause = (nutzer?: string): number => reisePauseMs(process.env.REISE_OHNE_PAUSE, process.env.WEGSTEIN_PAUSE_MS, weltVonKennung(nutzer)); /* Etappen je Welt */ const wegsteinZuletzt = new Map<string, number>();
/** Teleport-Streuung (Schutz gegen Bots, Nutzer 02.12.): Wegstein/Splitternetz, Reise-Schmuck, Heim, Wachtsiegel und Freund landen zufällig im Bereich 4 × 6 um die Ankunft
 *  (shared/sim.ts ankunftStreuen über den Spielserver, streuenMit). Fähre, Schiffe und Quest-Ankünfte landen genau. Server-Umgebung TELEPORT_STREUEN=aus schaltet es ab. */
const STREUEN = process.env.TELEPORT_STREUEN !== "aus";
/* ───────── Position nur vom Server (Nutzer 16.12.) ─────────
   Die Weltstelle eines Spielers kommt aus der Server-Simulation (sein Held in der Kampfwelt; index.ts meldet sie), nicht aus der Meldung der App („pos“ dient nur
   noch der Anzeige für andere). Ohne Held gilt die letzte Stelle, die der Server kennt (Simulation, Reise, gespeicherte Stelle beim Anmelden). */
/** NUR FÜR TESTS: POSITION_APP=1 – die Stelle der App gilt wie früher (die Welt-Tests stellen Spieler per „pos“ an Orte; test/parallel.mjs setzt es). Nie im Betrieb setzen. */
const POSITION_APP = process.env.POSITION_APP === "1"; if (POSITION_APP) console.warn("ACHTUNG: POSITION_APP=1 – die Position der App gilt (nur für Tests)");
let stelleAusSim: (nutzer: string) => { x: number; y: number } | null = () => null;
export function stelleAusSimMit(f: typeof stelleAusSim): void { stelleAusSim = f; }
const serverStelle = new Map<string, { x: number; y: number }>();
/** Die letzte Weltstelle eines Kontos, die der Server kennt (für den Startpunkt beim Betreten der Kampfwelt, index.ts) */
export function serverStelleVon(nutzer: string): { x: number; y: number } | null { return serverStelle.get(nutzer) || null; }
/** Türen, Treppen, Höhleneingänge (Weltdaten, weltzonen.py): von der Tür (x, y, Radius) zum Ziel – ein Sprung dorthin ist erlaubt, wenn der Held an der Tür stand */
export function nahAnTuer(nutzer: string): boolean { const P = serverStelle.get(nutzer); return Boolean(P && WELT_TUEREN.some((t) => Math.hypot(t[0] - P.x, t[1] - P.y) <= t[2] + TUER_SPIEL)); }
const TUER_SPIEL = 4, START_SPIEL = 8, ZIEL_SPIEL = 3;
/** Darf ein Held an dieser Weltstelle die Kampfwelt betreten (ohne Reiseziel des Servers)? Ja, wenn sie nah an der letzten Serverstelle liegt
 *  (Neuverbinden, Anmelden an der gespeicherten Stelle) oder das Ziel einer Tür ist, an der er stand. */
export function startStelleErlaubt(nutzer: string, x: number, y: number): boolean { if (POSITION_APP) return true; const P = serverStelle.get(nutzer); if (!P) return false;
  if (Math.hypot(x - P.x, y - P.y) <= START_SPIEL) return true;
  return WELT_TUEREN.some((t) => Math.hypot(t[0] - P.x, t[1] - P.y) <= t[2] + TUER_SPIEL && Math.hypot(t[3] - x, t[4] - y) <= ZIEL_SPIEL); }
/** Stelle des Spielers aus der Simulation übernehmen (vor jeder Nachricht der Welt-Verbindung) */
function stelleAuffrischen(s: Spieler): void { if (s.gast || POSITION_APP) return; const q = stelleAusSim(s.nutzer); if (!q) return;
  s.wx = Math.round(q.x * 100) / 100; s.wy = Math.round(q.y * 100) / 100; serverStelle.set(s.nutzer, { x: s.wx, y: s.wy }); }
/** Zonentakt (index.ts, alle 0,5 s): Stelle des Helden merken und gesperrte Regionen prüfen – wer in einer gesperrten Region steht, reist zurück */
export function heldImTakt(nutzer: string, x: number, y: number): void { if (POSITION_APP) return; serverStelle.set(nutzer, { x, y });
  const region = weltRegionBei(x, y);
  for (const s of spieler) { if (s.nutzer !== nutzer || s.gast) continue; s.wx = Math.round(x * 100) / 100; s.wy = Math.round(y * 100) / 100;
    const sp = region ? regionGesperrt(nutzer, region) : null;
    if (!sp) { s.sperreGemeldet = undefined; continue; } if (s.sperreGemeldet === region || !weltH) continue; s.sperreGemeldet = region;
    const z: { x: number; y: number; region?: string } = sp.zurueck || (s.frei ? { x: s.frei.x, y: s.frei.y, region: s.frei.region } : { x: HEIM.x, y: HEIM.y, region: HEIM.region });
    alleStop(s); const q = teleportZiel(weltH, nutzer, z.x, z.y, z.region || weltRegionBei(z.x, z.y)); s.wx = q.x; s.wy = q.y;
    senden(s, { t: "zurueck", x: q.x, y: q.y, text: (sp.zurueck && sp.zurueck.text) || "Dorthin kannst du noch nicht." }); console.log("Welt:", s.name, "in gesperrter Region", region, "– zurück"); }
  for (const s of spieler) if (s.nutzer === nutzer && !s.gast && !s.sperreGemeldet) s.frei = { x, y, region }; }
let weltH: WeltHilfen | null = null;
/** Sicherheit 16.12.: wer gerade isst oder trinkt (die Heilung wartet auf die Datenbank) */
const trinktGerade = new Set<string>();
const wegsteinZiele = new Map<string, { x: number; y: number; region: string; bis: number }>();
/** Ziel eines Teleports (Wegstein, Freund, Heim) setzen: die Kampfwelt setzt den Helden dorthin, die Stelle ist gemerkt */
/** #190 Ankerholm: läuft die Insel-Quest noch (neue Figur mit Merker, Lohn noch nicht abgeholt)? Dann kein Teleport, Wegstein, „zu Freund“, und beim Anmelden ans Feuer */
/** Etappe 1: ist dieser Splitterstein für den Spieler frei? (Quest, gebunden oder Übergang vom alten Wegstein-Ziel) */
function steinFreiFuer(nutzer: string, st: Splitterstein): boolean { return steinFreiStand(st, (id) => questStand(nutzer, id), (m) => merkerHat(nutzer, m)); } /* shared/splitternetzfrei.ts – gleich im Browser */
export function ankerholmLaeuft(nutzer: string): boolean { return merkerHat(nutzer, ANKERHOLM.merker) && questStand(nutzer, ANKERHOLM.quest) !== "fertig"; }
const INSEL_TEXT = "Von Ankerholm kommst du nur mit der Seeschwalbe weg – hilf erst der Mannschaft.";
function teleportZiel(H: Pick<WeltHilfen, "sb">, nutzer: string, x0: number, y0: number, region: string, streuen = false): { x: number; y: number } {
  const q = streuen && STREUEN && streuung ? streuung(x0, y0) : { x: x0, y: y0 }, x = q.x, y = q.y; /* Bot-Schutz: zufällig im Bereich 4 × 6 (shared/sim.ts ankunftStreuen) – Antwort und Stelle nehmen die gestreute */
  wegsteinZiele.set(nutzer, { x, y, region, bis: Date.now() + 120_000 }); serverStelle.set(nutzer, { x, y }); void stelleMerken(H, nutzer, region, x, y); return q; }
/** Teleport-Streuung: der Spielserver (index.ts) würfelt die Ankunft in der Kampfwelt (Weltfelder rein, Weltfelder raus) */
let streuung: ((x: number, y: number) => { x: number; y: number }) | null = null;
export function streuenMit(f: typeof streuung): void { streuung = f; }
/** Teleport-Ziel dieses Kontos abholen (einmal, höchstens 2 min alt) */
/** Hat der Server gerade ein Reiseziel für dieses Konto gesetzt (Wegstein, Heim, Freund …)? Nur nachsehen, nicht abholen (index.ts: abreise im Kampf) */
export function reiseZielOffen(nutzer: string): boolean { const z = wegsteinZiele.get(nutzer); return Boolean(z && z.bis > Date.now()); }
export function wegsteinZielNehmen(nutzer: string): { x: number; y: number; region: string } | null { const z = wegsteinZiele.get(nutzer); wegsteinZiele.delete(nutzer); return z && z.bis > Date.now() ? z : null; }
setInterval(() => { holzTakt(); bergTakt(); pflueckTakt(); lichtTakt(); fischTakt(); wurmTakt(); krautTakt(); handwerkTakt(); }, 100); /* Holzfällerei und Bergbau: Schläge im Takt, nachwachsende Bäume und Adern */
/* ---------- Freunde (Migration 047: rpg_freunde_von – nur der Server) ----------
   „freunde“: Liste mit online / im Kampf / zuletzt online · „zufreund“: Teleport zu einem Freund (nur wenn er online ist, nicht im Kampf steht
   und sein Gebiet für einen selbst schon freigeschaltet ist) · „freundanfrage“: dem anderen Bescheid geben (die Anfrage selbst stellt der Browser
   mit rpg_request_friend / rpg_answer_friend, Migration 003). Fremde Stellen gibt der Server nur an Freunde heraus. */
let kampfPruefer: (nutzer: string) => boolean = () => false;
/* #65: der Handel kennt die Spieler der Welt über ihren Namen (nur echte Konten), ihre Stelle und ob sie kämpfen */
marktEinrichten({ senden: (x, m) => senden(x as Spieler, m), alleVon: (nutzer) => [...spieler].filter((o) => o.nutzer === nutzer), imKampf: (nutzer) => kampfPruefer(nutzer) }); /* Handelskontor (server/src/markt.ts) */
handelEinrichten({ senden: (x, m) => senden(x as Spieler, m), istDa: (x) => spieler.has(x as Spieler), finde: (name) => { for (const o of spieler) if (!o.gast && o.name === name) return o; return null; }, imKampf: (nutzer) => kampfPruefer(nutzer) });
/** Heilen (Trank): der Kampfserver kennt die Lebenspunkte (im Kampfgebiet in der Simulation, sonst gemerkt). Zurück: Fehler oder Menge mit anwenden() */
export type Heilung = { fehler: string } | { n: number; lp: number; max: number; anwenden: () => void };
let heiler: (nutzer: string, v: Verbrauch) => Promise<Heilung> = async () => ({ fehler: "Gerade nicht möglich." });
export function heilenMit(f: typeof heiler): void { heiler = f; }
/** Trank ohne Heilung (#133): Ausdauer sofort dazu, LP-Kosten – index.ts setzt es am Helden der Kampfwelt um */
let trankExtra: (nutzer: string, ausdauer: number, kostet: number) => void = () => {};
export function trankExtraMit(f: typeof trankExtra): void { trankExtra = f; }
/** Essen: höchstens ein Bissen je 3 Ticks (1,5 s) */
/** Text des Heilers bei vollem Leben (index.ts heilenMit) */ export const VOLLES_LEBEN = "Du hast schon volles Leben.";
const BISSEN_MS = 1500, bissenZuletzt = new Map<string, number>();
/** Tränke im Kampf: eine eigene Sperre von 3 Ticks, getrennt vom Essen (Essen und Trank im selben Takt gehen) – außerhalb des Kampfs keine */
const TRANK_MS = 1500, trankZuletzt = new Map<string, number>();
/** Essen oder Trank im Kampf: den nächsten Angriff des Helden verschieben (index.ts → shared/sim.ts angriffVerzoegern) */
let kampfTakt: (nutzer: string) => void = () => {};
export function kampfTaktMit(f: typeof kampfTakt): void { kampfTakt = f; }
/** Server-Auftrag (17.12.): den Helden in der Kampfwelt zu einer Weltstelle laufen lassen (index.ts) – "kein": nicht in der Kampfwelt, "weg": kein Weg */
let laufen: (nutzer: string, x: number, y: number) => "ok" | "kein" | "weg" = () => "kein";
export function laufenMit(f: typeof laufen): void { laufen = f; }
const auftraege = auftragEinrichten<Spieler>({ senden: (s, m) => senden(s, m), laufen: (n, x, y) => laufen(n, x, y), imKampf: (n) => kampfPruefer(n) });
setInterval(() => auftraege.takt(), 250);
/** Server-Fenster (17.12.): die App zeichnet, der Server beschreibt und bekommt die Antwort (server/src/fenster.ts) */
export const fensterW = fensterEinrichten<Spieler>({ senden: (s, m) => senden(s, m) });
setInterval(() => fensterW.takt(), 500);
/** Aktionsmenü vom Server (17.12.): Liste je Ziel, die Wahl führt der Server aus – als Nachricht wie von der App oder als Auftrag */
const aktionenW = aktionenEinrichten<Spieler>({ senden: (s, m) => senden(s, m), inv: (s) => (s.gast ? null : inventarVon(s.nutzer)),
  nachricht: (s, m) => { s.ws.emit("message", Buffer.from(JSON.stringify(m))); }, auftrag: (s, a) => auftraege.auftrag(s, a), fenster: (s, f) => { fensterW.zeigen(s, f, {}); } }); /* 18.12.: „Info“ öffnet ein Server-Fenster */
/** Beispiel-Fenster mit allen Bausteinen (Admin-Werkzeug „Server-Fenster ausprobieren“) */
export function fensterProbe(): FensterDef { return { id: "probe", titel: "Server-Fenster | Server window", breite: "mittel", teile: [
  { art: "text", text: "So sieht ein Fenster aus, das der Server beschreibt. | This window is described by the server.", stil: "hinweis" },
  { art: "bild", ding: "ring_waage", hoehe: 64 }, { art: "trenner" },
  { art: "liste", id: "wahl", wahl: true, eintraege: [{ id: "a", text: "Erste Wahl | First choice" }, { id: "b", text: "Zweite Wahl | Second choice", rechts: "×2" }] },
  { art: "eingabe", id: "menge", text: "Menge | Amount", wert: 1, zahl: true, min: 1, max: 99 },
  { art: "knopf", id: "ok", text: "Übernehmen | Apply", stil: "haupt" }
  ], seiten: [[
  { art: "text", stil: "hinweis", text: "Übernehmen zeigt die Auswahl im Systemchat. Zurück führt wieder zur Eingabe. | Apply displays your selection in system chat. Back returns to the form." },
  { art: "reihe", teile: [{ art: "knopf", id: "bestaetigen", text: "Übernehmen | Apply", stil: "haupt" }, { art: "knopf", id: "ab", text: "Schließen | Close", stil: "neben", zu: true }] }]] }; }
/** Der Spieler läuft selbst oder wählt ein Ziel (index.ts): ein laufender Auftrag endet */
export function auftragStop(nutzer: string): void { auftraege.stop(nutzer); }
/** Heilende Stellen: wann zuletzt gebetet (Stelle:Konto → Zeit) */
const gebetet = new Map<string, number>();
/** index.ts meldet, wie man erkennt, ob ein Konto gerade kämpft (Einzelkampf gebunden oder ein Gegner hat es im Ziel) */
export function imKampfPruefer(f: (nutzer: string) => boolean): void { kampfPruefer = f; }
type Freund = { user_id: string; handle: string; zuletzt: string | null };
const freundeJe = new Map<string, { t: number; liste: Freund[] }>();
async function freundeVon(H: Pick<WeltHilfen, "sb">, nutzer: string, frisch = false): Promise<Freund[]> {
  const c = freundeJe.get(nutzer); if (c && !frisch && Date.now() - c.t < 30_000) return c.liste;
  const r = await H.sb("/rest/v1/rpc/rpg_freunde_von", { method: "POST", body: JSON.stringify({ p_user: nutzer }) }).catch((e) => { console.error("Freunde laden (Migration 047 eingespielt?):", (e as Error).message); return null; });
  const liste = Array.isArray(r) ? (r as Freund[]).filter((f) => f && typeof f.user_id === "string" && typeof f.handle === "string") : c ? c.liste : [];
  freundeJe.set(nutzer, { t: Date.now(), liste }); return liste; }
const onlineKonto = (nutzer: string): Spieler | undefined => [...spieler].find((o) => !o.gast && o.nutzer === nutzer);
const gebietName = (ort: string) => ort.charAt(0).toUpperCase() + ort.slice(1);
const MAX_WELT = Number(process.env.MAX_WELT || 150); /* so viele gleichzeitig in der Welt */
const zahl = (v: unknown, max = 20000) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max;
/** Chattext säubern: keine Steuerzeichen, keine spitzen Klammern, höchstens 160 Zeichen */
export const saeubern = (t: unknown): string => String(t ?? "").replace(/[\u0000-\u001f\u007f-\u009f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
/* Sprache je Verbindung (Deutsch als Schlüssel, shared/sprache): der Browser nennt sie in der Anmeldung; ohne Angabe bleibt es Deutsch */
const sprachen = new WeakMap<WebSocket, Sprache>();
/** Chat-Texte werden hier in die Sprache des Empfängers gesetzt; ein Text kann auch eine Vorlage mit Werten sein */
function inSprache(m: object, sp: Sprache): object { const c = m as { t?: string; text?: unknown }; if (c.t !== "chat" || (typeof c.text !== "string" && !istVorlage(c.text))) return m; return { ...c, text: istVorlage(c.text) ? uebersetzen(c.text.__t, sp, c.text.w) : uebersetzen(c.text as string, sp) }; }
const senden = (s: Spieler, m: object): boolean => { if (s.ws.readyState === WebSocket.OPEN && s.ws.bufferedAmount < 262144) { s.ws.send(JSON.stringify(inSprache(m, sprachen.get(s.ws) || "de"))); return true; } return false; };
// Aktive Events einmal je Verbindung im vorhandenen Systemchat ankündigen.
const eventGesehen = new WeakMap<Spieler, string>();
setInterval(() => {
  if (!spieler.size) return;
  const { eventText, xpMal, lohnMal } = spielschalter();
  const text = eventText?.split(" | ").map((teil, i) => teil + (xpMal ? " · XP ×" + xpMal : "")
    + (lohnMal ? (i ? " · Rewards ×" : " · Lohn ×") + lohnMal : "")).join(" | ");
  for (const s of spieler) {
    if (!text) eventGesehen.delete(s);
    else if (eventGesehen.get(s) !== text && senden(s, { t: "chat", kanal: "system", text, zeit: Date.now() }))
      eventGesehen.set(s, text);
  }
}, 5000).unref();

/** Verbindungen, die die Spielerliste als Änderung wollen (?sd=1); stand = was ihnen zuletzt gesendet wurde (null = nächstes Mal Grundstand). Notschalter: SPIELERD=aus */
const SD = new WeakMap<WebSocket, { stand: Map<number, Map<string, string>> | null; online?: number }>();
/** Ein Konto spielt nur auf einem Gerät: siehe sitz.ts (Kontosperre) */
/** Abgelehnt, weil das Konto auf einem anderen Gerät ist: der Browser zeigt „Es ist aktuell schon ein Gerät in Riftmere“ (rest: Sekunden bis zur Freigabe nach einem Verbindungsabbruch) */
export function belegtAbweisen(ws: WebSocket, rest: number | null): void { try { ws.close(4410, "bereits angemeldet" + (rest !== null ? ";rest=" + Math.ceil(rest / 1000) : "")); } catch { /* zu */ } }
/** Heldenstufe eines Kontos hat sich im Kampf geändert (Skills): in der Welt übernehmen, damit Mitspieler und Spielerliste sie gleich sehen */
/** Heldenlevel, das der Spieler zuletzt gemeldet bekam (aus der Kampfwelt) – für Jagdaufträge, wenn er gerade nicht in ihr steht */
export function stufeVon(nutzer: string): number | undefined { for (const s of spieler) if (s.nutzer === nutzer && s.stufe) return s.stufe; return undefined; }
export function stufeSetzen(nutzer: string, stufe: number): void { for (const s of spieler) if (s.nutzer === nutzer && s.stufe !== stufe) { s.stufe = stufe; s.geaendert = true; senden(s, { t: "stufe", stufe }); } }
/** Hat der Empfänger o den Absender s blockiert? */
const sperrt = (o: Spieler, s: Spieler) => Boolean(o.blockiert && o.blockiert.has(s.name));
const amOrt = (ort: string) => [...spieler].filter((s) => s.ort === ort);
/** Wie weit (Weltfelder) man andere Spieler sieht und ihren Chat in der Nähe hört – über Regionsgrenzen hinweg (seit 26.11.2026) */
export const SICHT_WEIT = 40;
/** Sehen sich a und b? In der offenen Welt nach Abstand der Weltstellen, an Orten ohne Weltstelle (alte Karten) nach gleichem Ort */
const sehen = (a: Spieler, b: Spieler): boolean => a.wx !== undefined && a.wy !== undefined && b.wx !== undefined && b.wy !== undefined && WELTREGIONEN.includes(a.ort) && WELTREGIONEN.includes(b.ort)
  ? Math.max(Math.abs(a.wx - b.wx), Math.abs(a.wy - b.wy)) <= SICHT_WEIT && a.welt === b.welt : a.ort === b.ort && a.welt === b.welt; /* #212: Admin-Welt und Riftmere 1 sehen sich nicht */
const nahBei = (a: Spieler) => [...spieler].filter((o) => o === a || sehen(a, o));
function system(ort: string, text: string, ausser?: Spieler) { for (const s of amOrt(ort)) if (s !== ausser && (!ausser || s.welt === ausser.welt)) senden(s, { t: "chat", kanal: "system", text, zeit: Date.now() }); }

/** Bot-Markierung (16.12.): diese Nachrichten zählen als Aktion (Sammeln, Handwerk) */
const BOT_TATEN = new Set(["holz", "berg", "kraut", "fisch", "wurm", "licht", "pflanze", "handwerk"]);
export function weltVerbindung(ws: WebSocket, url: URL, H: WeltHilfen): void {
  const welten = url.searchParams.getAll("weltid");
  const weltWahl = welten[0] === WELT_ADMIN;
  if (welten.length > 1 || (NUR_ADMIN_WELT && !weltWahl)) { ws.close(4403, "welt nicht erlaubt"); return; }
  let anmeldungLaeuft = false;
  weltH = H;
  if (url.searchParams.get("sd") === "1" && process.env.SPIELERD !== "aus") SD.set(ws, { stand: null });
  if (!holzBereit) { holzBereit = true; holzEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler }); bergEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler });
    pflanzenEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler }); lichterEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler }); fischEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler }); krautEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler }); wurmEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), alle: () => spieler }); handwerkEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m) }); grotteEinrichten({ sb: H.sb, senden: (x, m) => senden(x as Spieler, m), versetzen: (x, px, py) => { const sp = x as Spieler; alleStop(sp); teleportZiel(H, sp.nutzer, px, py, weltRegionBei(px, py)); sp.wx = px; sp.wy = py; senden(sp, { t: "zurueck", x: px, y: py }); } }); grotteUhr(); } /* Holzfällerei (holz.ts): einmal einrichten */
  const ort = url.searchParams.get("ort") || ""; if (!WELTORTE.has(ort)) { ws.close(4400, "ort unbekannt"); return; } if (spieler.size >= MAX_WELT) { ws.close(1013, "voll"); return; }
  let ladezeitDa = false, bildzeitZuletzt = 0, bildzeitEnde = false; let s: Spieler | null = null; const frist = setTimeout(() => { if (!s) ws.close(4401, "keine anmeldung"); }, 20000); /* 20 s: die 3D-Welt verbindet schon beim Laden (Ladezeit 01.12.), schwache Geräte stehen beim Übersetzen der Shader kurz still */ let fenster = Date.now(), n = 0;
  const kanal: { k: Kanal | null } = { k: null }; /* Zonen Stufe 3: die Kampfwelt als Kanal dieser Verbindung */
  ws.on("message", async (roh) => {
    { const t = String(roh); if (t === '{"t":"puls"}') { if (ws.readyState === WebSocket.OPEN) ws.send('{"t":"puls"}'); return; } /* Wachhund des Browsers: sofort antworten, zählt nicht als Aktivität */
      if (kanalRahmen(ws, t, kanal, (k, q) => {
        // Auch verzögert geöffnete Kanäle brauchen die bestätigte, noch offene Admin-Sitzung.
        if (weltWahl && (!s || !spieler.has(s) || s.welt !== WELT_ADMIN || !s.admin || !istVirtuell(s.nutzer) || ws.readyState !== WebSocket.OPEN)) {
          k.close(4403, "admin-anmeldung erforderlich"); return;
        }
        if (H.kanalAuf) H.kanalAuf(k, q, weltWahl ? s?.nutzer : undefined); else k.close(4400, "kein kanal"); })) { if (s) s.zuletzt = Date.now(); return; } } /* vor dem Überflutungsschutz: Kampfeingaben haben ihren eigenen */
    const jetzt = Date.now(); if (jetzt - fenster > 1000) { fenster = jetzt; n = 0; } if (++n > 30) return; /* Schutz vor Überflutung */
    let e: { wahl?: unknown; alle?: unknown; platzhalter?: unknown; typ?: string; ziel?: string; rezept?: string; tab?: unknown; fach?: unknown; j?: unknown; nach?: unknown; laden?: string; g?: string; anName?: string; namen?: unknown; ort?: unknown; geraet?: string; wieder?: boolean; n?: string; menge?: unknown; was?: string; angenommen?: boolean; t?: string; token?: string; held?: string; aussehen?: unknown; raum?: string; x?: number; y?: number; wx?: number; wy?: number; b?: number; l?: number; lp?: number; max?: number; kanal?: string; text?: string; an?: number; tat?: string; i?: number; platz?: string; id?: number; ids?: number[]; npc?: string; a?: string };
    try { e = JSON.parse(String(roh)); } catch { return; }
    if (!s) {
      // Das nächste message-Ereignis kann bereits während der ersten Tokenprüfung eintreffen.
      if (e?.t !== "anmeldung" || anmeldungLaeuft || ws.readyState !== WebSocket.OPEN) return;
      anmeldungLaeuft = true;
      if (weltWahl && (typeof e.token !== "string" || !e.token.trim())) { ws.close(4403, "admin-anmeldung erforderlich"); return; }
      if (istSprache((e as { sprache?: unknown }).sprache)) sprachen.set(ws, (e as { sprache: Sprache }).sprache);
      if (anmeldungZu()) { try { ws.send(JSON.stringify(updateStand())); ws.close(4503, "update"); } catch { /* zu */ } return; } /* #209: der Live-Gang läuft – erst mit dem neuen Stand wieder anmelden */
      if (!e.token) { /* Gast: sichtbar mit selbst gewähltem Helden, ohne Stufe, ohne Chat und ohne Speichern */
        if (!gaesteErlaubt(process.env.GAESTE)) { try { ws.send(JSON.stringify({ t: "gast_aus", text: GAESTE_TEXT })); ws.close(GAESTE_CODE, "gaeste aus"); } catch { /* zu */ } return; } /* Schalter Gastzugang (shared/gaeste.ts) */
        const a = heldPruefen(e.aussehen), held = a ? satzVon(a) : HELDEN[String(e.held)] ? String(e.held) : "schildwaechter"; /* Gäste: Aussehen vom Gerät, geprüft */
        s = { id: naechste++, ws, nutzer: "", gast: true, a: a || undefined, name: "Gast " + (1000 + Math.floor(Math.random() * 9000)), held, stufe: 0, ort, x: 0, y: 0, b: 0, l: 0, lp: 0, max: 0, raum: "", chat: [], geaendert: true, zuletzt: jetzt };
        clearTimeout(frist); spieler.add(s); statAktiv(null); /* #217: Gäste nur gebündelt */ senden(s, { t: "ich", id: s.id, kann: SERVER_KANN, name: s.name, held: s.held, stufe: 0, ort, gast: true }); { const u = updateStand(), a = ankuendigung(); if (u) senden(s, u); if (a) senden(s, { t: "chat", kanal: "system", text: a, zeit: jetzt }); } /* #209: läuft der Countdown, gleich mitteilen */ console.log("Welt: Gast in", ort, "·", spieler.size, "unterwegs"); return; }
      let nutzer = await H.nutzerAus(String(e.token || "")).catch(() => null); if (!nutzer) { ws.close(4401, "anmeldung ungueltig"); return; }
      if (ws.readyState !== WebSocket.OPEN) return;
      // Rechte vor Sitzreservierung und jeglichem Laden des Spielstands prüfen. Kein Wechsel ins echte Konto.
      if (weltWahl && !await istAdmin(H.sb, nutzer)) { ws.close(4403, "admin-recht erforderlich"); return; }
      if (ws.readyState !== WebSocket.OPEN) return;
      /* Ein Konto, ein Gerät: Den Sitz mit der echten Konto-ID reservieren. */
      { const g = Sitz.geraetVon(e.geraet), b = Sitz.belegt(nutzer, g); if (b.belegt || !Sitz.nehmen(nutzer, g, ws)) { console.log("Welt: Anmeldung abgelehnt – Konto ist auf einem anderen Gerät"); belegtAbweisen(ws, b.belegt ? b.rest : null); return; }
        e.geraet = g; ws.once("close", (_c: number, grund: Buffer) => Sitz.los(ws, String(grund) === "abmelden")); }
      if (ws.readyState !== WebSocket.OPEN) return; /* während der Anmeldung schon wieder zu */
      /* Admin-Welt (Migration 061): ein Admin spielt dort unter „admin:<uuid>“ – alles Weitere (Held, Inventar, Quests, Stelle …) liest und schreibt die Weiche im eigenen Spielstand */
      if (weltWahl) {
        nutzer = virtuell(nutzer);
        // Bei Lesefehlern nie mit einem vermeintlich leeren Inventar weiterarbeiten.
        try { await standLaden(nutzer); }
        catch { ws.close(1011, "admin-stand nicht erreichbar"); return; }
        if (ws.readyState !== WebSocket.OPEN) return;
      }
      if (![...spieler].some((o) => o.nutzer === nutzer)) await inventarFrisch(H.sb, nutzer); /* Tod und Weltwechsel (07.12.): Inventar frisch aus dem Konto – kein alter Stand aus einer anderen Welt */
      if (ws.readyState !== WebSocket.OPEN) return;
      const [profil, aktiv, ep, stelle] = await Promise.all([
        H.sb(`/rest/v1/rpg_profiles?user_id=eq.${nutzer}&select=handle`).catch(() => []) as Promise<{ handle: string }[]>,
        H.sb(`/rest/v1/rpg_echtzeit_aktiver_held?user_id=eq.${nutzer}&select=held`).catch(() => null) as Promise<{ held: string }[] | null>, H.epLesen(nutzer).catch(() => ({})), H.sb(`/rest/v1/rpg_echtzeit_position?user_id=eq.${nutzer}&select=region,x,y,updated_at`).catch(() => []) as Promise<{ region: string; x: number | null; y: number | null }[]>]);
      /* der eigene Held (Migration 040): Aussehen und Startwaffe; die Startwaffe bestimmt den Ausrüstungssatz. Fehlt er im Konto (Migration noch nicht da), gilt das Aussehen vom Gerät */
      let hl = 0; /* Kampfregeln v2 (Migration 042): Heldenlevel aus den vier Skills */
      const eigen = heldPruefen(await H.sb(`/rest/v1/rpg_held?user_id=eq.${nutzer}&select=*`).then((r) => { const z = (r as { geschlecht: string; frisur: string; bart: string; haarfarbe: string; hautfarbe: string; oberteil?: string; waffe: string; skill_geschick?: number; skill_staerke?: number; skill_fernkampf?: number; skill_magie?: number; skill_lp?: number; skill_defense?: number }[])[0];
        if (z) hl = heldenlevel(skillXpPruefen({ geschick: z.skill_geschick, staerke: z.skill_staerke, fernkampf: z.skill_fernkampf, magie: z.skill_magie, lp: z.skill_lp, defense: z.skill_defense }));
        return z ? { aussehen: { g: z.geschlecht, frisur: z.frisur, bart: z.bart, haar: z.haarfarbe, haut: z.hautfarbe, oberteil: z.oberteil }, waffe: z.waffe } : null; }).catch(() => null)) || heldPruefen(e.aussehen);
      if (ws.readyState !== WebSocket.OPEN) return;
      let held = eigen ? satzVon(eigen) : aktiv && aktiv[0] && HELDEN[aktiv[0].held] ? aktiv[0].held : "";
      if (eigen && aktiv && (!aktiv[0] || aktiv[0].held !== held)) await H.sb("/rest/v1/rpc/rpg_echtzeit_held_setzen", { method: "POST", body: JSON.stringify({ p_user: nutzer, p_held: held }) }).catch((x) => console.error("Held setzen:", (x as Error).message));
      if (eigen) aussehenJe.set(nutzer, eigen);
      if (!held) { held = HELDEN[String(e.held)] ? String(e.held) : "schildwaechter"; /* noch nie gewählt: der Wunsch des Spielers gilt als erste Wahl */
        if (aktiv) await H.sb("/rest/v1/rpc/rpg_echtzeit_held_setzen", { method: "POST", body: JSON.stringify({ p_user: nutzer, p_held: held }) }).catch((x) => console.error("Held setzen:", (x as Error).message)); }
      if (ws.readyState !== WebSocket.OPEN) return; /* während der Abfragen geschlossen (Neuladen): nicht als Geist hineinsetzen */
      for (const o of [...spieler]) if (o.nutzer === nutzer) { spieler.delete(o); try { o.ws.close(4409, "anderswo angemeldet"); } catch { /* zu */ } } /* jede Person nur einmal in der Welt (hierher kommt nur dasselbe Gerät, etwa ein zweiter Tab – andere weist der Sitz ab) */
      const raum = typeof e.raum === "string" && /^[A-Z]{6}$/.test(e.raum) && H.gruppeHat(e.raum, nutzer) ? e.raum : "";
      s = { id: naechste++, ws, nutzer, gast: false, geraet: String(e.geraet || "").slice(0, 40) || undefined, a: eigen || undefined, name: (profil[0] && profil[0].handle) || "Wanderer", held, stufe: eigen && hl ? hl : stufeAusEp(Number((ep as Record<string, number>)[held]) || 0), ort, x: 0, y: 0, b: 0, l: 0, lp: 0, max: 0, raum, chat: [], geaendert: true, zuletzt: jetzt };
      if (weltWahl) { s.welt = WELT_ADMIN; s.admin = true; }
      clearTimeout(frist); spieler.add(s); Sitz.drin(ws); if (!istVirtuell(nutzer)) botSitzung(nutzer, true); /* Bot-Markierung (16.12.) */
      if (!POSITION_APP) { const p0 = Array.isArray(stelle) && stelle[0] ? stellePos(stelle[0]) : null; if (p0 && p0.x !== null && p0.y !== null && !serverStelle.has(nutzer)) serverStelle.set(nutzer, { x: p0.x, y: p0.y });
        const P = serverStelle.get(nutzer); if (P) { s.wx = P.x; s.wy = P.y; } } /* Position nur vom Server (16.12.): bis der Held da ist, gilt die gemerkte Stelle */
      if (!istVirtuell(nutzer)) statSitzung(ws, nutzer); /* #217 – Admin-Welt nicht in der Spielerstatistik */ { const u = updateStand(), a = ankuendigung(); if (u) senden(s, u); if (a) senden(s, { t: "chat", kanal: "system", text: a, zeit: jetzt }); } /* #209: läuft der Countdown, gleich mitteilen */ senden(s, { t: "ich", id: s.id, kann: SERVER_KANN, name: s.name, held: s.held, stufe: s.stufe, ort, festerHeld: aktiv !== null, ...(Array.isArray(stelle) && stelle[0] ? { pos: stellePos(stelle[0]) } : {}), jetzt: Date.now() }); /* Position je Konto (Leitstelle 12.12.): mit Zeitpunkt (zeit) und Serveruhr (jetzt) – der Browser nimmt die neuere von Server und Gerät */
      system(ort, `${s.name} ist da.`, s); console.log("Welt:", s.name, "in", ort, "·", spieler.size, "unterwegs");
      { const ich = s; void (weltWahl ? Promise.resolve(true) : istAdmin(H.sb, nutzer)).then((ja) => { if (!ja || !spieler.has(ich)) return; ich.admin = true; senden(ich, { t: "film", erlaubt: true, ...(ich.welt === WELT_ADMIN ? { studio: true } : {}) }); }); } /* #212 Filmmodus: nur Admins (rpg_admins); in der Admin-Welt gleich an */
      senden(s, { t: "weltid", id: s.welt === WELT_ADMIN ? WELT_ADMIN : "beta" }); /* #212: in welcher Welt der Browser wirklich ist */
      senden(s, { t: "etappen", an: etappenIn(s.welt === WELT_ADMIN ? "admin" : "beta") }); /* Etappen je Welt (shared/etappen.ts): welche Etappen in dieser Welt gelten */
      senden(s, aussehenNachricht()); /* Leder-Look für alle: Server-Schalter LEDER=an|aus, Standard an (Nutzer 09.12.) */
      { const ich = s; void inventarLaden(H.sb, nutzer).then((iv) => { if (!iv || !spieler.has(ich)) return; if (spielschalter().aufgaben?.some(a => a.von <= jetzt && jetzt < a.bis)) systemAn(nutzer, "Mit /aufgaben siehst du deine Tages- und Saisonaufgaben."); senden(ich, { t: "inventar", inv: invFuerBrowser(iv.inv) }); if (jagdAn(process.env.JAGD, weltVonKennung(nutzer))) { const j = jagdStand(nutzer); if (j) senden(ich, j); } /* Etappe 1: Jagdauftrag beim Anmelden */ { const wo = gruenderPruefen(H.sb, nutzer); if (wo) { senden(ich, { t: "pet", tat: "fund", id: GRUENDER.pet, wo }); senden(ich, { t: "chat", kanal: "system", text: gruenderText(wo), zeit: Date.now() }); } } /* Gründer-Pet (Schalter GRUENDER) */ void sammelbuchAnmelden(nutzer, inventarVon(nutzer)).catch((e) => console.error("Sammelbuch:", (e as Error).message)); void marktAnmelden(H.sb, nutzer); /* Handelskontor: Meldungen seit dem letzten Mal */ /* Sammelbuch: Stand laden, Altbestand einmal */ ich.invAus = inventarHoeren(nutzer, (inv) => senden(ich, { t: "inventar", inv: invFuerBrowser(inv) })); }); } /* das Inventar gehört dem Server (Migration 043) */
      senden(s, { t: "baeume", weg: gefaellte(undefined, weltVonNutzer(nutzer)) }); /* Holzfällerei: welche Bäume gerade Stumpf sind – in der eigenen Welt (Weltzustand je Welt, 07.12.) */
      { const l = haufenVon(nutzer); if (l.length) senden(s, { t: "todeshaufen", liste: l }); const m = meldungNehmen(nutzer); if (m) senden(s, { t: "chat", kanal: "system", text: m, zeit: jetzt }); } /* A3: eigene Todeshaufen (Karte) und die Todesmeldung, falls sie beim Neuladen nicht ankam */
      senden(s, { t: "adern", weg: leereAdern(undefined, weltVonNutzer(nutzer)) }); /* Bergbau: welche Adern gerade leer sind */
      senden(s, { t: "pflanzen", weg: abgeerntete(undefined, weltVonNutzer(nutzer)) }); senden(s, { t: "lichter", weg: verloschene(undefined, weltVonNutzer(nutzer)) }); senden(s, { t: "fanggruende", weg: leereFangstellen(undefined, weltVonNutzer(nutzer)) }); senden(s, { t: "kraeuter", weg: abgeschnittene(undefined, weltVonNutzer(nutzer)) }); senden(s, { t: "wurmacker", weg: leereWurmstellen(undefined, weltVonNutzer(nutzer)) }); /* Fischen: welche Stellen gerade ruhen */ /* Splitterbinden: verloschene Seelenlichter */ /* Handwerk: welche Flachs- und Hanfpflanzen abgeerntet sind */
      { const ich = s; void questsLaden(H.sb, nutzer).then((q) => { if (!spieler.has(ich)) return; senden(ich, { t: "quests", b: q, punkte: punkte(nutzer) }); ich.questAus = questHoeren(nutzer, (nb, p) => senden(ich, { t: "quests", b: nb, punkte: p }));
        const sp = regionGesperrt(nutzer, ich.ort); if (sp && sp.zurueck) senden(ich, { t: "zurueck", x: sp.zurueck.x, y: sp.zurueck.y, text: sp.zurueck.text });
        void inventarLaden(H.sb, nutzer).then(() => { if (!spieler.has(ich) || !ankerholmLaeuft(nutzer)) return; const [fx, fy] = ANKERHOLM.feuer; /* #190: neue Figur – auf Ankerholm am Feuer der Mannschaft (auch nach dem Tod) */
          teleportZiel(H, nutzer, fx, fy, ANKERHOLM.region); ich.wx = fx; ich.wy = fy; senden(ich, { t: "zurueck", x: fx, y: fy }); }); }); } /* Quests (Migration 045); gesperrte Regionen nur mit Freigabe (QuestDef.freigaben) */
      return; }
    s.zuletzt = jetzt; stelleAuffrischen(s); /* Position nur vom Server (16.12.) */
    if (!s.gast && BOT_TATEN.has(String(e.t))) botAktion(s.nutzer, jetzt); /* Bot-Markierung (16.12.): nur Protokoll */
    if (s.welt === WELT_ADMIN && !ADMIN_WELT_ERLAUBT.has(String(e.t)) && !(e.t === "inv" && (e.tat === "anlegen" || e.tat === "ablegen"))) { senden(s, { t: "chat", kanal: "system", text: "In Riftmere Admin geht das nicht – hier wird nur gefilmt, nichts zählt.", zeit: jetzt }); return; } /* #212: Filmstudio – nichts gelangt in die normale Welt */
    if (e.t === "pos") { if (!zahl(e.x) || !zahl(e.y)) return; s.x = Math.round(e.x as number); s.y = Math.round(e.y as number); if ((s.gast || POSITION_APP) && zahl(e.wx, 1e5) && zahl(e.wy, 1e5) && (e.wx as number) >= 0 && (e.wy as number) >= 0) { s.wx = Math.round((e.wx as number) * 100) / 100; s.wy = Math.round((e.wy as number) * 100) / 100; } s.b = zahl(e.b, 10) ? Math.round((e.b as number) * 100) / 100 : 0; s.l = e.l ? 1 : 0; s.w = s.l ? undefined : arbeitPruefen((e as { w?: unknown }).w); s.geaendert = true; /* #67: Arbeit (geprüft), wer läuft, arbeitet nicht */
      if (!s.gast && s.wx !== undefined && s.wy !== undefined) betreten(s.nutzer, s.ort, s.wx, s.wy); /* Quests: Stelle erreicht / Region betreten */ }
    else if (e.t === "inv") { /* Inventar: anlegen, ablegen, fallen lassen – der Server prüft alles selbst */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Ein Inventar gibt es mit Konto.", zeit: jetzt }); return; }
      let fehler: string | null = null; const fach = fachAusBefehl(s.nutzer, e as { fach?: unknown; i?: unknown }), hatFach = e.fach !== undefined || Number.isInteger(e.i); /* #220: fach (0 … 23) oder alter Index i */
      if (e.tat === "anlegen" && hatFach) { /* Anforderung (Skill-Level) aus den gebuchten XP prüfen */
        const inv = inventarVon(s.nutzer), f = inv && fach >= 0 ? inv.rucksack[fach] : null, G = f ? GEGENSTAENDE[fachG(f)] : undefined;
        if (G && G.anforderung) { const r = ((await H.sb(`/rest/v1/rpg_held?user_id=eq.${s.nutzer}&select=*`).catch(() => [])) as Record<string, unknown>[])[0] || {};
          const xp = skillXpPruefen({ geschick: r.skill_geschick, staerke: r.skill_staerke, fernkampf: r.skill_fernkampf, magie: r.skill_magie, lp: r.skill_lp, defense: r.skill_defense });
          fehler = anforderungFehlt(G, (k) => levelAus(xp[k] || 0, k));
          if (!fehler && inventarVon(s.nutzer)?.rucksack[fach] !== f) fehler = "Der Gegenstand liegt nicht mehr dort."; } /* Sicherheit 16.12.: während des Wartens getauscht – sonst würde ungeprüft angelegt */
        if (!fehler) fehler = anlegen(H.sb, s.nutzer, fach); }
      else if (e.tat === "ablegen" && typeof e.platz === "string") fehler = ablegen(H.sb, s.nutzer, e.platz);
      else if (e.tat === "tauschen") fehler = e.fach !== undefined ? tauschen(H.sb, s.nutzer, Number(e.fach), Number(e.nach)) /* #220: Fach fach ↔ Fach nach (leer: verschieben) */ : tauschenKompakt(H.sb, s.nutzer, Number(e.i), Number(e.j));
      else if (e.tat === "fallen" && hatFach) { const f0 = inventarVon(s.nutzer)?.rucksack[fach]; if (s.wx === undefined || s.wy === undefined) fehler = "Erst ein paar Schritte gehen.";
        else if (f0 && istGruenderGegenstand(fachG(f0))) fehler = "Den Splitterfuchs lässt du nicht zurück."; /* Gründer-Pet: nicht fallen lassen (Leitstelle 03.12.) */
        else { const f = herausnehmen(H.sb, s.nutzer, fach); if (!f) fehler = "Diesen Gegenstand gibt es im Rucksack nicht."; else if ("fehler" in f) fehler = f.fehler; else bodenDazu(s.ort, s.wx, s.wy, f.g, f.n, s.nutzer, FALLEN, Date.now(), f.d); } }
      else if (e.tat === "reisen" && hatFach) { /* #180: einmalige Reise (Wachtsiegel) – prüfen, verbrauchen, versetzen wie Wegstein und Fähre */
        const inv = inventarVon(s.nutzer), f0 = inv && fach >= 0 ? inv.rucksack[fach] : null, f = f0 && !istSchein(fachD(f0)) ? f0 : null /* Etappe 1: Lagerscheine sind nicht benutzbar */, g = f ? fachG(f) : "", R = g && GEGENSTAENDE[g] ? GEGENSTAENDE[g].reise : undefined;
        if (ankerholmLaeuft(s.nutzer)) fehler = INSEL_TEXT; /* auf Ankerholm geht keine Reise */
        else if (!R) fehler = "Damit kann man nicht reisen.";
        else if (kampfPruefer(s.nutzer)) fehler = "Mitten im Kampf geht das nicht.";
        else if (regionGesperrt(s.nutzer, R.region)) fehler = "Dorthin kannst du noch nicht.";
        else if (!abgeben(H.sb, s.nutzer, g)) fehler = "Das Siegel ist nicht mehr da.";
        else { alleStop(s); const q = teleportZiel(H, s.nutzer, R.x, R.y, R.region, true); s.wx = q.x; s.wy = q.y; senden(s, { t: "zurueck", x: q.x, y: q.y, text: R.text || `${GEGENSTAENDE[g].name} – du reist.` }); } }
      else if (e.tat === "trinken" && hatFach) { /* Trank: erst prüfen (volles Leben?), dann aus dem Rucksack nehmen und heilen */
        const inv = inventarVon(s.nutzer), f0 = inv && fach >= 0 ? inv.rucksack[fach] : null, f = f0 && !istSchein(fachD(f0)) ? f0 : null /* Etappe 1: Lagerscheine sind nicht benutzbar */, G = f ? GEGENSTAENDE[fachG(f)] : undefined, V = G && G.trank ? VERBRAUCH[G.trank] : undefined;
        const essen = Boolean(V && V.art === "Essen"), bissen = bissenZuletzt.get(s.nutzer) || 0;
        if (!G || !V) fehler = "Das kann man nicht trinken.";
        else if (trinktGerade.has(s.nutzer)) fehler = essen ? "Du kaust noch." : "Du trinkst noch."; /* Sicherheit 16.12.: zwei Bissen im selben Moment heilten zusammen */
        else if (essen && jetzt - bissen < BISSEN_MS) fehler = "Du kaust noch."; /* Essen: kleine Abklingzeit je Bissen (3 Ticks) */
        else if (!essen && kampfPruefer(s.nutzer) && jetzt - (trankZuletzt.get(s.nutzer) || 0) < TRANK_MS) fehler = "Du trinkst noch."; /* Trank im Kampf: eigene Sperre (3 Ticks) */
        else { trinktGerade.add(s.nutzer); let r0: Awaited<ReturnType<typeof heiler>> | null; try { r0 = !V.heilt.fest && !V.heilt.anteil ? null : await heiler(s.nutzer, V); } finally { trinktGerade.delete(s.nutzer); } /* #133: Tränke ohne Heilung (Atemtrank, Moorfeuer …) gehen auch mit vollem Leben */
          /* Essen mit Wirkung (Fischsuppe …): auch mit vollem Leben – dann nur die Wirkung */
          const r = r0 && "fehler" in r0 && (V.wirkung || V.ausdauer || V.nebenAuf) && r0.fehler === VOLLES_LEBEN ? null : r0;
          if (r && "fehler" in r) fehler = r.fehler;
          else if (trankNehmen(H.sb, s.nutzer, fach) !== G.trank) fehler = "Der Trank ist nicht mehr da.";
          else { if (essen) bissenZuletzt.set(s.nutzer, jetzt); if (r) r.anwenden();
            if (kampfPruefer(s.nutzer)) { if (!essen) trankZuletzt.set(s.nutzer, jetzt); kampfTakt(s.nutzer); } /* im Kampf: kostet 3 Ticks – der nächste Angriff wartet, das Ziel bleibt */
            if (V.ausdauer || V.kostet) trankExtra(s.nutzer, V.ausdauer || 0, V.kostet || 0); /* #133 */
            const wirkungen = V.nebenAuf ? trankWirkungWeg(H.sb, s.nutzer) : V.wirkung ? wirkungSetzen(H.sb, s.nutzer, V.wirkung) : undefined;
            if (V.flaeschchen) aufnehmen(H.sb, s.nutzer, "leeres_flaeschchen", 1); /* das leere Fläschchen kommt zurück */
            senden(s, { t: "getrunken", g: G.id, n: r ? r.n : 0, ...(r ? { lp: r.lp, max: r.max } : {}), ...(wirkungen ? { wirkung: V.wirkung, wirkungen } : {}) }); } } }
      if (fehler) senden(s, { t: "chat", kanal: "system", text: fehler, zeit: jetzt }); }
    else if (e.t === "beten") { /* Heilende Stelle (shared/heilstellen.ts): nur mit Schalter, nah dran, Abklingzeit je Konto */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Beten geht mit Konto (Menü → Anmelden).", zeit: jetzt }); return; }
      const ich = s, St = HEILSTELLEN.find((h) => ich.wx !== undefined && ich.wy !== undefined && Math.hypot(ich.wx - h.x, ich.wy - h.y) <= h.weit); let text = "";
      if (!St) text = "Hier kann man nicht beten.";
      else if (!schalter(s.nutzer, St.schalter)) text = St.zu;
      else { const k = St.id + ":" + s.nutzer, bis = (gebetet.get(k) || 0) + St.abkling - jetzt;
        if (bis > 0) text = `Du hast eben erst gebetet. Komm in ${Math.ceil(bis / 60000)} Minute${Math.ceil(bis / 60000) === 1 ? "" : "n"} wieder.`;
        else { const r = await heiler(s.nutzer, { id: St.id, name: St.name, art: "Gebet", seltenheit: "gewoehnlich", heilt: { fest: 10_000, anteil: 0 }, stapelbar: false, modell: "", werte: [], text: "" });
          if ("fehler" in r) text = St.voll; else { r.anwenden(); gebetet.set(k, jetzt); text = St.geheilt; senden(ich, { t: "getrunken", g: "", n: r.n, lp: r.lp, max: r.max, gebet: true }); } } }
      senden(ich, { t: "chat", kanal: "system", text, zeit: jetzt }); }
    else if (e.t === "salon") { /* #207 Nias Salon (shared/salon.ts): neues Aussehen gegen Splitter – Werte, Klasse, Fortschritt und Startwaffe bleiben */
      const nein = (text: string) => senden(s!, { t: "salon", tat: "nein", text }); const ich = s;
      if (s.gast) { nein("Nias Salon gibt es mit Konto (Menü → Anmelden)."); return; }
      const jetztH = aussehenJe.get(s.nutzer) || s.a; if (!jetztH) { nein("Dein Held ist noch nicht geladen."); return; }
      const p = salonPruefen(jetztH, e.aussehen); if ("fehler" in p) { nein(p.fehler); return; }
      if (!amSalon(s.ort, s.wx, s.wy)) { nein("Geh näher an Nias Salon."); return; }
      if (salonLaeuft.has(s.nutzer)) return; salonLaeuft.add(s.nutzer); const nutzerS = s.nutzer;
      try { const f = bezahlen(H.sb, nutzerS, SALON.waehrung, SALON.preis); if (f) { nein(f); return; } /* der Preis erst beim Bestätigen */
        try { await H.sb("/rest/v1/rpc/rpg_held_aussehen_setzen", { method: "POST", body: JSON.stringify({ p_user: nutzerS, p_aussehen: p.held.aussehen }) }); }
        catch (x) { aufnehmen(H.sb, nutzerS, SALON.waehrung, SALON.preis); /* zurück und melden (speichern, Inventar an den Browser) */ console.error("Salon speichern (Migration 053 eingespielt?):", (x as Error).message);
          nein("Nia kommt gerade nicht an ihren Spiegel – nichts geändert, deine Splitter hast du zurück."); return; }
        aussehenJe.set(nutzerS, p.held); ich.a = p.held; ich.geaendert = true; /* die anderen sehen das neue Aussehen mit der nächsten Runde */
        senden(ich, { t: "salon", tat: "ok", held: p.held, preis: SALON.preis, text: SALON.danach });
      } finally { salonLaeuft.delete(nutzerS); } }
    else if (e.t === "kaufen") { /* Laden: nah am Händler (überall in der Welt), nur was er führt, zum Preis aus shared/laeden.ts */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Einkaufen geht mit Konto (Menü → Anmelden).", zeit: jetzt }); return; }
      const L = LAEDEN[String(e.laden) as LadenId], w = L && L.waren.find((x) => x.g === e.g), nutzerK = s.nutzer; let fehler: string | null = null;
      if (!L || !w) fehler = "Das gibt es hier nicht.";
      else if (!ladenOffen(L, (id) => questStand(nutzerK, id), (x) => schalter(nutzerK, x))) fehler = L.zu || "Hier ist zu.";
      else if (s.wx === undefined || s.wy === undefined || Math.hypot(s.wx - L.x, s.wy - L.y) > KAUF_WEIT) fehler /* Nähe über die Weltstelle; früher zusätzlich „nur in der Waldmark“ (23.11., als es nur dort Händler gab) – in den Hauptstädten ging kein Kauf */ = `Geh näher an den Stand von ${L.haendler}.`;
      else if (!spielschalter().ladenkaeufe) fehler = "Einkäufe bei Händlern sind vorübergehend pausiert.";
      else fehler = kaufen(H.sb, s.nutzer, w.g, w.preis, WAEHRUNG);
      if (fehler) senden(s, { t: "chat", kanal: "system", text: fehler, zeit: jetzt });
      else senden(s, { t: "gekauft", laden: L.id, g: w!.g, preis: w!.preis }); }
    else if (e.t === "verkaufen") { /* #87/#88: an einen Händler verkaufen – nur was er führt (80 %) bzw. beim Trödler alles Handelbare (50 % des Grundwerts) */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Verkaufen geht mit Konto (Menü → Anmelden).", zeit: jetzt }); return; } const nutzerK = s.nutzer;
      if (kampfPruefer(s.nutzer)) { senden(s, { t: "chat", kanal: "system", text: "Mitten im Kampf geht das nicht.", zeit: jetzt }); return; } /* Sicherheit 16.12. */
      const r = ladenVerkauf(H.sb, s.nutzer, e.laden, fachAusBefehl(s.nutzer, e as { fach?: unknown; i?: unknown }) /* #220 */, (e as { n?: unknown }).n, s.wx, s.wy, (id) => questStand(nutzerK, id), (x) => schalter(nutzerK, x));
      if ("fehler" in r) senden(s, { t: "chat", kanal: "system", text: r.fehler, zeit: jetzt }); else { senden(s, { t: "verkauft", ...r }); senden(s, { t: "chat", kanal: "system", text: `Verkauft: ${r.n > 1 ? r.n + " × " : ""}${r.name} für ${r.splitter} Splitter.`, zeit: jetzt }); } }
    else if (e.t === "holz") { /* Holzfällerei (holz.ts): fällen, Kernschlag, aufhören */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = holzStart(s, e.id); if (f) senden(s, { t: "holz", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "kern") holzKern(s); else if (e.tat === "stop") holzStop(s); }
    else if (e.t === "berg") { /* Bergbau (bergbau.ts): abbauen, Riss, aufhören */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = bergStart(s, e.id); if (f) senden(s, { t: "berg", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "riss") bergRiss(s); else if (e.tat === "stop") bergStop(s); }
    else if (e.t === "kraut") { /* Kräuterkunde (kraeuter.ts, #133) */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = krautStart(s, e.id); if (f) senden(s, { t: "kraut", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "tau") krautTau(s);
      else if (e.tat === "stop") krautStop(s); }
    else if (e.t === "fisch") { /* Fischen (fischen.ts) */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = fischStart(s, e.id); if (f) senden(s, { t: "fisch", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "stroemung") fischMoment(s);
      else if (e.tat === "stop") fischStop(s); }
    else if (e.t === "wurm") { /* Würmer graben (fischen.ts) */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = wurmStart(s, e.id); if (f) senden(s, { t: "wurm", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "stop") wurmStop(s); }
    else if (e.t === "licht") { /* Splitterbinden: Seelenlichter einfangen (lichter.ts) */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = lichtStart(s, e.id); if (f) senden(s, { t: "licht", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "stop") lichtStop(s); }
    else if (e.t === "pflanze") { /* Handwerk: Flachs und Hanf pflücken (pflanzen.ts) */
      if (e.tat === "start" && typeof e.id === "string") { alleStop(s); const f = pflueckStart(s, e.id); if (f) senden(s, { t: "pflanze", tat: "nein", id: e.id, text: f }); }
      else if (e.tat === "stop") pflueckStop(s); }
    else if (e.t === "grotte") grotteNachricht(s, e as { tat?: unknown }); /* Lichtergrotte (grotte.ts, Etappe 2) */
    else if (e.t === "handwerk") { /* Handwerk an Esse, Amboss und Werkbank (handwerk.ts) */
      if (e.tat === "start" && typeof e.rezept === "string") { alleStop(s); const f = handwerkStart(s, e.rezept, Number(e.menge) || 1); if (f) senden(s, { t: "handwerk", tat: "nein", rezept: e.rezept, text: f }); }
      else if (e.tat === "benutzen" && typeof e.a === "string" && (e.b === undefined || typeof e.b === "string")) handwerkWahl(s, e.a, e.b || ""); /* ohne b: ein Gegenstand allein (Sehne von Hand) */ /* #221: „Benutzen auf“ → Auswahl fürs Mengenfenster */
      else if (e.tat === "glut") handwerkGlut(s); else if (e.tat === "stop") handwerkStop(s); }
    else if (e.t === "pet") { /* #170: Skilling-Pet rufen oder wegschicken (shared/pets.ts) */
      if (s.gast) return; const id = (e as { id?: unknown }).id, f = petAktivSetzen(H.sb, s.nutzer, e.tat === "rufen" && typeof id === "string" ? id : null);
      if (f) senden(s, { t: "chat", kanal: "system", text: f, zeit: jetzt }); else s.geaendert = true; }
    else if (e.t === "markt") { /* Handelskontor (server/src/markt.ts): Nähe, Konto, Kampf prüft markt.ts */ const ich = s; void marktNachricht(H.sb, ich, e as Record<string, unknown>).then((f) => { if (f && spieler.has(ich)) senden(ich, { t: "chat", kanal: "system", text: f, zeit: Date.now() }); }); }
    else if (e.t === "bank") { /* Bank (shared/bank.ts): nur mit Konto, nur nah an einem Schalter oder Bankmitarbeiter; Mengen prüft inventar.ts */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Eine Bank gibt es mit Konto (Menü → Anmelden).", zeit: jetzt }); return; }
      let fehler: string | null = null; const g = typeof e.g === "string" ? e.g : "", n = Number.isInteger(e.menge) && (e.menge as number) >= 0 && (e.menge as number) <= BANK_MAX ? (e.menge as number) : -1; /* 0 = alle */
      const kiste = s.wx !== undefined && s.wy !== undefined && !nahAnBank(s.ort, s.wx, s.wy) && nahAnBankkiste(s.ort, s.wx, s.wy); /* #167: Bankkiste der Zunft */
      if (s.wx === undefined || s.wy === undefined || (!nahAnBank(s.ort, s.wx, s.wy) && !kiste)) fehler = "Geh näher an einen Bankschalter.";
      else if (kampfPruefer(s.nutzer)) fehler = "Mitten im Kampf geht das nicht."; /* Sicherheit 16.12.: sonst alles einzahlen kurz vor dem Tod */
      else if (kiste && !spielschalter().bankkisten) fehler = "Die Bankkisten sind vorübergehend geschlossen. Geh zu einem Bankschalter.";
      else if ((e.tat === "ein" || e.tat === "alles") && !spielschalter().bankeinzahlungen) fehler = "Bankeinzahlungen sind vorübergehend pausiert.";
      else if (kiste && !KISTE_TATEN.has(String(e.tat))) fehler = "An der Bankkiste kannst du nur ablegen und abheben.";
      else if (e.tat === "ein" && g && n >= 0) fehler = bankEinzahlen(H.sb, s.nutzer, g, n, Number(e.tab) || 0);
      else if (e.tat === "tab" && g) fehler = bankReiter(H.sb, s.nutzer, g, Number(e.tab));
      else if (e.tat === "ab" && g && n >= 0) fehler = bankAbheben(H.sb, s.nutzer, g, n, Number.isInteger(e.fach) ? Number(e.fach) : undefined, (e as { schein?: unknown }).schein === true); /* fach: welches Bankfach (gleicher Gegenstand mit Daten); schein: als Lagerschein (Etappe 1, Schalter aus) */
      else if (e.tat === "alles" && (e.was === "rucksack" || e.was === "ausruestung")) fehler = bankAlles(H.sb, s.nutzer, e.was);
      else if (e.tat === "einloesen" && Number.isInteger(e.fach)) { const r = scheinEinloesen(H.sb, s.nutzer, Number(e.fach), Number.isInteger(e.menge) ? Number(e.menge) : 0); fehler = r.text; } /* Etappe 1: Lagerschein an Schalter, Kiste oder Bankier einlösen, Teilmenge */
      else if (e.tat === "tauschen") fehler = bankTauschen(H.sb, s.nutzer, Number(e.a), Number(e.b)); /* #117: zwei Felder tauschen (Ziehen) */
      else if (e.tat === "platzhalter") fehler = bankPlatzhalterSetzen(H.sb, s.nutzer, e.platzhalter === true); /* #117: Schalter Platzhalter an/aus */
      else if (e.tat === "platzhalter_entfernen") fehler = bankPlatzhalterEntfernen(H.sb, s.nutzer, e.alle === true ? undefined : Number(e.fach)); /* #117: eins oder alle */
      else fehler = "Das versteht die Bank nicht.";
      if (fehler) senden(s, { t: "chat", kanal: "system", text: fehler, zeit: jetzt }); }
    else if (e.t === "aufheben") { if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Zum Aufheben brauchst du ein Konto.", zeit: jetzt }); return; }
      { const x = e.x as number, y = e.y as number; if (zahl(x, 1e6) && zahl(y, 1e6) && s.wx !== undefined && s.wy !== undefined && Math.hypot(x - s.wx, y - s.wy) < 3) { s.wx = x; s.wy = y; } } /* die Stelle beim Aufheben (die letzte „pos“ kann einen Schritt alt sein) */
      const ids = Array.isArray(e.ids) ? e.ids.filter((i) => Number.isInteger(i)).slice(0, 50) : Number.isInteger(e.id) ? [e.id as number] : []; if (!ids.length) return; /* „Alles aufheben“: mehrere auf einmal */
      const haufenIds = new Set(ids.map((id) => bodenHaufen(id as number)).filter((h): h is number => h !== undefined)); /* A3: Todeshaufen, die dabei leer werden */
      let fehler: string | null = null; for (const id of ids) { const f = bodenAufheben(H.sb, s.nutzer, s.ort, id, s.wx, s.wy); if (f) fehler = f; if (f && /voll/.test(f)) break; }
      for (const h of haufenIds) if (!haufenLiegt(h)) { const wer = haufenLeer(h); if (wer) anNutzer(wer, { t: "todeshaufen", liste: haufenVon(wer), leer: h }); } /* ganz aufgehoben: weg von der Karte des Besitzers */
      if (fehler) senden(s, { t: "chat", kanal: "system", text: fehler, zeit: jetzt }); s.boden = ""; }
    else if (e.t === "rede" || e.t === "antwort") { /* Quests: Gespräche nur mit dem, der spricht */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Aufträge gibt es mit Konto (Menü → Anmelden).", zeit: jetzt }); return; }
      const npc = String(e.npc || "").slice(0, KENNUNG_MAX), aw = e.t === "rede" ? reden(s.nutzer, npc, s.wx, s.wy) : await antworten(H.sb, s.nutzer, npc, String(e.a || ""), { x: s.wx, y: s.wy });
      if (aw.fehler && e.t === "rede") { const d = notDialog(npc, aw.fehler); /* auch „Geh näher …“ (Leitstelle 16.12., Build 114: in JEDEM Fall ein kurzes Gespräch) */ senden(s, { t: "dialog", npc, dialog: d, ...dialogOben(d) }); return; } /* Regel des Nutzers 16.12.: jeder ansprechbare NPC sagt IMMER etwas */
      if (aw.fehler && e.t === "antwort" && String(e.a || "") === NOT_TSCHUESS) { senden(s, { t: "dialog", npc, ende: true }); return; } /* „Auf Wiedersehen.“ im Ersatz-Dialog */
      if (aw.fehler) { senden(s, { t: "chat", kanal: "system", text: aw.fehler, zeit: jetzt }); senden(s, { t: "dialog", npc, ende: true }); return; }
      senden(s, { t: "dialog", npc, ...dialogOben((aw as { dialog?: unknown }).dialog), ...aw }); } /* Hotfix Build 114: zeilen/antworten/name auch oben (die App liest sie dort) */
    else if (e.t === "aktionen") { if (s.gast) { senden(s, { t: "aktionen", ziel: (e as { ziel?: unknown }).ziel ?? null, kopf: "", liste: [] }); return; } aktionenW.frage(s, e as { ziel?: unknown }); } /* Aktionsmenü vom Server (17.12., server/src/aktionen.ts) */
    else if (e.t === "aktion") { if (!s.gast) aktionenW.wahl(s, e as { ziel?: unknown; id?: unknown }); }
    else if (e.t === "fenster") { fensterW.antwort(s, e as { id?: unknown; knopf?: unknown; werte?: unknown; zu?: unknown }); } /* Server-Fenster (17.12., server/src/fenster.ts) */
    else if (e.t === "auftrag") { if (s.gast) return; auftraege.auftrag(s, e as { ziel?: unknown; dann?: unknown; stop?: unknown }); } /* Server-Auftrag (17.12.): hinlaufen, dann die Nachricht ausführen (server/src/auftrag.ts) */
    else if (e.t === "admin_ziele" || e.t === "admin_teleport") { /* Admin-Welt (Wunsch des Nutzers 07.12.): Teleport-Menü nur für Admins in Riftmere Admin – Liste und Sprung prüft der Server */
      const t = e.t, nein = (text: string) => senden(s!, { t, ok: false, text });
      if (!s.admin || s.welt !== WELT_ADMIN) { nein("Teleport gibt es nur für Admins in Riftmere Admin."); return; }
      if (t === "admin_ziele") { senden(s, { t, ok: true, liste: adminZiele().map(({ id, name, kategorie, stufe, region }) => ({ id, name, kategorie, region, ...(stufe !== undefined ? { stufe } : {}) })) }); return; }
      const z = adminZiel(String((e as { id?: unknown }).id || "").slice(0, 80)); if (!z) { nein("Dieses Ziel gibt es nicht."); return; }
      alleStop(s); wegsteinZiele.set(s.nutzer, { x: z.x, y: z.y, region: z.region, bis: Date.now() + 120_000 }); s.wx = z.x; s.wy = z.y; /* Kampfwelt holt die Stelle ab; keine gemerkte Stelle (Riftmere 1 bleibt unberührt), keine Pause, keine Ladung */
      senden(s, { t, ok: true, id: z.id, name: z.name, x: z.x, y: z.y, region: z.region }); }
    else if (e.t === "admin_aktionen" || e.t === "admin_aktion") { /* Admin-Werkzeuge (Nutzer 17.12.): Liste und Ausführung vom Server (shared/adminaktionen.ts) – nur Admins in Riftmere Admin */
      const t = e.t, nein = (text: string) => senden(s!, { t, ok: false, text });
      if (!s.admin || s.welt !== WELT_ADMIN) { nein("Werkzeuge gibt es nur für Admins in Riftmere Admin."); return; }
      if (t === "admin_aktionen") { senden(s, { t, ok: true, liste: ADMIN_AKTIONEN }); return; }
      const a = adminAktion(String((e as { id?: unknown }).id || "").slice(0, 60)); if (!a) { nein("Dieses Werkzeug gibt es nicht."); return; }
      if (a.id === "fenster_probe") { const f = fensterProbe(), ich = s; fensterW.zeigen(ich, f, { beiWahl: (w) => senden(ich, { t: "chat", kanal: "system", text: `Fenster: ${w.knopf} ${JSON.stringify(w.werte)}`, zeit: Date.now() }) }); senden(s, { t, ok: true, id: a.id, text: "Fenster geöffnet." }); return; }
      if (a.id === "ladungen_auffuellen") { const was = ladungenAuffuellen(H.sb, s.nutzer); senden(s, { t, ok: true, id: a.id, text: was.length ? "Aufgefüllt: " + was.join(", ") + "." : "Alles ist schon voll." }); return; }
      nein("Dieses Werkzeug gibt es nicht."); }
    else if (e.t === "teleport") { /* fragt vor dem Teleport: erlaubt (und ab jetzt 5 Minuten Pause) oder die Restzeit */
      if (s.gast) { senden(s, { t: "teleport", ok: true, gast: true }); return; }
      if (ankerholmLaeuft(s.nutzer)) { senden(s, { t: "teleport", ok: false, rest: 0, text: INSEL_TEXT }); return; } /* #190 */
      { const rk = heimKampfRest(s.nutzer, jetzt); if (rk > 0) { senden(s, { t: "teleport", ok: false, rest: rk, kampf: true, text: `Du bist noch im Kampf – in ${Math.ceil(rk / 1000)} s geht es.` }); return; } } /* Nutzer 16.12.: erst 15 s nach dem Kampf, immer (auch mit Etappe 1) */
      const rest = (teleportZuletzt.get(s.nutzer) || 0) + TELEPORT_PAUSE_MS - jetzt; if (rest > 0) { senden(s, { t: "teleport", ok: false, rest }); return; }
      alleStop(s); const q = teleportZiel(H, s.nutzer, HEIM.x, HEIM.y, HEIM.region, true); teleportZuletzt.set(s.nutzer, Date.now()); /* die Pause läuft ab dem Sprung (das erste Würfeln kann die Kampfwelt eröffnen) */ /* der Server setzt die Position, nicht der Browser */ senden(s, { t: "teleport", ok: true, x: q.x, y: q.y }); }
    else if (e.t === "dialogzu") gespraechEnde(s.nutzer);
    else if (e.t === "handel") handelNachricht(H.sb, s, e as Record<string, unknown>); /* #65: Handel zwischen Spielern (handel.ts) */
    else if (e.t === "abholen") { /* #77: „Okay“ im Abschlussfenster – der Server bucht den Lohn genau einmal */
      if (s.gast) return; const aid = String((e as { id?: unknown }).id || "").slice(0, KENNUNG_MAX), aq = questDef(aid), am = aq && aq.ankunft; /* Hotfix 09.12.: mit Ankunft (Ankerholm → Waldmark) fällt, was nicht in den Rucksack passt, an der Ankunftsstelle zu Boden – sonst läge es unerreichbar auf der Insel */
      const r = await abholen(H.sb, s.nutzer, aid, am ? { x: am.x, y: am.y } : { x: s.wx, y: s.wy }, String((e as { wahl?: unknown }).wahl || "").slice(0, 40)); /* #146: { t: "abholen", id, wahl: g } */
      if (r.fehler) senden(s, { t: "chat", kanal: "system", text: r.fehler, zeit: jetzt }); senden(s, { t: "abgeholt", ...r });
      { const q = r.abgeholt ? questDef(r.abgeholt) : undefined, A = q && q.ankunft; /* #190: nach dem Abholen an einen festen Punkt (Ankerholm → Waldmark; Bildwechsel im Browser) */
        if (A && !r.schon) { alleStop(s); teleportZiel(H, s.nutzer, A.x, A.y, A.region); s.wx = A.x; s.wy = A.y; senden(s, { t: "zurueck", x: A.x, y: A.y, ...(A.text ? { text: A.text } : {}) }); } } }
    else if (e.t === "qding" || e.t === "untersucht") { /* Questobjekt benutzen (Bruchstelle, Rutenbündel …), Gegner untersuchen – der Server prüft Ort und Entfernung */
      if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Aufträge gibt es mit Konto (Menü → Anmelden).", zeit: jetzt }); return; }
      { const x = e.x as number, y = e.y as number; if (zahl(x, 1e6) && zahl(y, 1e6) && s.wx !== undefined && s.wy !== undefined && Math.hypot(x - s.wx, y - s.wy) < 3) { s.wx = x; s.wy = y; } } /* die Stelle jetzt (die letzte „pos“ kann einen Schritt alt sein) */
      if (e.t === "qding") senden(s, { t: "qtext", text: await dingTat(H.sb, s.nutzer, s.ort, String(e.id || "").slice(0, KENNUNG_MAX), s.wx, s.wy) });
      else if (typeof e.typ === "string" && new RegExp(`^[a-z0-9_]{1,${TYP_MAX}}$`).test(e.typ)) await untersucht(H.sb, s.nutzer, e.typ, s.wx, s.wy); }
    else if (e.t === "leben") { if (!zahl(e.lp, 1e6) || !zahl(e.max, 1e6)) return; s.lp = Math.max(0, Math.round(e.lp as number)); s.max = Math.max(0, Math.round(e.max as number)); s.geaendert = true; }
    else if (e.t === "freunde") { if (s.gast) { senden(s, { t: "freunde", liste: [] }); return; }
      const liste = await freundeVon(H, s.nutzer, true); if (!s) return;
      senden(s, { t: "freunde", liste: liste.map((f) => { const o = onlineKonto(f.user_id); return { n: f.handle, online: Boolean(o), ort: o ? o.ort : undefined, kampf: o ? kampfPruefer(f.user_id) : false, zuletzt: o ? null : f.zuletzt }; }) }); }
    else if (e.t === "schmuck") { /* Etappe 1 (Schalter aus): Reise-Schmuck reiben – angelegt (platz) oder aus dem Rucksack (fach), Ziel wählen, eine Ladung, Sprung wie beim Wegstein */
      const ziel = String(e.ziel || "").slice(0, 40), nein = (text: string, rest = 0) => senden(s!, { t: "schmuck", ok: false, ziel, text, rest });
      if (!teilAn(1, process.env.SCHMUCK, weltVonKennung(s.nutzer))) { nein("Das geht noch nicht."); return; }
      if (s.gast) { nein("Reisen mit Schmuck geht mit Konto (Menü → Anmelden)."); return; }
      if (ankerholmLaeuft(s.nutzer)) { nein(INSEL_TEXT); return; }
      const inv = inventarVon(s.nutzer), f = inv && Number.isInteger(e.fach) ? inv.rucksack[e.fach as number] : null, g = !inv ? "" : typeof e.platz === "string" ? inv.angelegt[e.platz as Platz] || "" : f ? fachG(f) : "";
      const z = g && REISE_SCHMUCK[g] ? REISE_SCHMUCK[g].ziele.find((x) => x.id === ziel) : undefined; if (!z) { nein(g && REISE_SCHMUCK[g] ? "Dorthin führt dieser Schmuck nicht." : "Damit kann man nicht reisen."); return; }
      if (reiseKampfGesperrt(process.env.REISE_OHNE_PAUSE, weltVonKennung(s.nutzer)) && kampfPruefer(s.nutzer)) { nein("Mitten im Kampf schweigt der Schmuck."); return; }
      { const rest = (wegsteinZuletzt.get(s.nutzer) || 0) + wegsteinPause(s.nutzer) - jetzt; if (rest > 0) { nein(wegsteinPause(s.nutzer) <= REISE_SPERRE_MS ? "Du bist noch unterwegs." : `Die Splitter sind noch warm – in ${Math.ceil(rest / 1000)} s geht es wieder.`, rest); return; } }
      const r = reiseNehmen(H.sb, s.nutzer, { platz: e.platz, fach: e.fach }); if (typeof r === "string") { nein(r); return; }
      const nu = s.nutzer, o = reiseStelle(z, (x) => schalter(nu, x)); /* Grauwacht: vor dem Tor, bis die Burg ausgebaut ist */
      wegsteinZuletzt.set(s.nutzer, jetzt); alleStop(s); const q = teleportZiel(H, s.nutzer, o.x, o.y, o.region, true); s.wx = q.x; s.wy = q.y;
      senden(s, { t: "schmuck", ok: true, ziel, name: z.name, x: q.x, y: q.y, region: o.region, g: r.g, rest: r.rest }); }
    else if (e.t === "jagd") { /* Etappe 1: Jagdaufträge (server/src/jagd.ts) – Tafel, Wahl, Abbruch, Stand */
      if (s.gast) { senden(s, { t: "jagd", fehler: "Jagdaufträge gibt es mit Konto (Menü → Anmelden)." }); return; }
      const tat = String((e as { tat?: unknown }).tat || ""); if (tat === "tafel") jagdTafel(s.nutzer, String((e as { id?: unknown }).id || "").slice(0, 40), { x: s.wx, y: s.wy });
      else if (tat === "tauschen") jagdTauschen(s.nutzer, String((e as { id?: unknown }).id || "").slice(0, 40), { x: s.wx, y: s.wy }); else if (tat === "waehlen") jagdWaehlen(s.nutzer, (e as { nr?: unknown }).nr); else if (tat === "abbrechen") jagdAbbrechen(s.nutzer);
      else if (tat === "neu") jagdNeu(s.nutzer, String((e as { id?: unknown }).id || "").slice(0, 40), { x: s.wx, y: s.wy }); /* 19.12.: Angebote gegen Marken neu würfeln */
      else if (tat === "laden") jagdLaden(s.nutzer, String((e as { id?: unknown }).id || "").slice(0, 40), { x: s.wx, y: s.wy }); /* Laden der Jagdmeisterin (Nutzer 16.12.) */
      else if (tat === "kaufen") jagdKaufen(s.nutzer, String((e as { id?: unknown }).id || "").slice(0, 40), String((e as { ware?: unknown }).ware || "").slice(0, 60), { x: s.wx, y: s.wy });
      else if (tat === "stand" && jagdAn(process.env.JAGD, weltVonKennung(s.nutzer))) { const m = jagdStand(s.nutzer); if (m) senden(s, m); } }
    else if (e.t === "splitterstein") { /* Etappe 1 (Entwurf, Schalter aus): am Stein 250 Splitter binden – danach ist er ein Ziel des Wegsteins */
      const id = String((e as { id?: unknown }).id || "").slice(0, 40), nein = (text: string) => senden(s!, { t: "splitterstein", ok: false, id, text });
      if (!splitternetzAn(process.env.SPLITTERNETZ, weltVonKennung(s.nutzer))) { nein("Diesen Stein kennt man noch nicht."); return; }
      if (s.gast) { nein("Splittersteine gibt es mit Konto (Menü → Anmelden)."); return; }
      const st = splitterstein(id), f = bindenPruefen(st, { x: s.wx, y: s.wy }, Boolean(st && steinFreiFuer(s.nutzer, st)), invAnzahl(s.nutzer, "splitter")); if (f) { nein(f); return; }
      const b = bezahlen(H.sb, s.nutzer, "splitter", STEIN_PREIS); if (b) { nein(b); return; }
      merkerDazu(H.sb, s.nutzer, steinMerker(st!.id)); senden(s, { t: "splitterstein", ok: true, id, name: st!.name, text: `Du bindest den Splitterstein ${st!.name}. Dein Wegstein kennt jetzt diesen Ort.` }); }
    else if (e.t === "wegstein") { /* Phase 3a: Reiben → Ziel prüfen, Ladung abziehen, Stelle merken, Position vom Server (der Browser springt nur noch hin) */
      const ziel = String(e.ziel || "").slice(0, 40), nein = (text: string, rest = 0) => { if (s) senden(s, { t: "wegstein", ok: false, ziel, text, rest }); };
      if (s.gast) { nein("Der Wegstein geht mit Konto (Menü → Anmelden)."); return; }
      if (ankerholmLaeuft(s.nutzer)) { nein(INSEL_TEXT); return; } /* #190 */
      const karte = reisekarteFrei(s.nutzer); /* Reisekarte (#102): einmal am Tag ohne Ladung, auch ohne Wegstein */
      if (!karte && invAnzahl(s.nutzer, "wegstein") <= 0) { nein("Du hast keinen Wegstein im Rucksack."); return; }
      const netz = splitternetzAn(process.env.SPLITTERNETZ, weltVonKennung(s.nutzer)), st = netz ? splitterstein(ziel) : undefined; /* Etappe 1 (Entwurf): das Splitternetz statt der alten Ziele */
      const z = netz ? (st && steinGesetzt(st) ? { id: st.id, name: st.name, x: st.x!, y: st.y!, region: st.region, sperre: st.sperre } : undefined) : wegZiel(ziel); if (!z) { nein(st ? st.sperre : "Diesen Ort kennt der Stein nicht."); return; }
      if (netz ? !steinFreiFuer(s.nutzer, st!) : !wegzielFrei((id) => questStand(s!.nutzer, id), z as WegZiel)) { nein(z.sperre); return; }
      if (reiseKampfGesperrt(process.env.REISE_OHNE_PAUSE, weltVonKennung(s.nutzer)) && kampfPruefer(s.nutzer)) { nein("Mitten im Kampf schweigt der Stein."); return; }
      { const rest = (wegsteinZuletzt.get(s.nutzer) || 0) + wegsteinPause(s.nutzer) - jetzt; if (rest > 0) { nein(wegsteinPause(s.nutzer) <= REISE_SPERRE_MS ? "Du bist noch unterwegs." : `Der Stein ist noch warm – in ${Math.ceil(rest / 1000)} s ruft er wieder.`, rest); return; } }
      const frei = karte && reisekarteNutzen(H.sb, s.nutzer);
      if (!frei && !ladungAbziehen(H.sb, s.nutzer, "wegstein")) { nein("Der Wegstein ist leer. Lade ihn am Bindestein an der Linde in Weidenhain – 2 Splitter je Ladung."); return; }
      wegsteinZuletzt.set(s.nutzer, jetzt); alleStop(s); const q = teleportZiel(H, s.nutzer, z.x, z.y, z.region, true); s.wx = q.x; s.wy = q.y;
      senden(s, { t: "wegstein", ok: true, ziel, name: z.name, x: q.x, y: q.y, region: z.region, ladungen: invLadungen(s.nutzer, "wegstein"), ...(frei ? { reisekarte: true } : {}) }); }
    else if (e.t === "admin_stand") { /* Admin-Welt (Migration 061, Wunsch des Nutzers 07.12.): eigenen Spielstand lesen, Voreinstellung wählen, Werte setzen – nur Admins in Riftmere Admin */
      const ich = s, nu = s.nutzer, tat = String((e as { tat?: unknown }).tat || "");
      if (!s.admin || s.welt !== WELT_ADMIN || !istVirtuell(nu)) { senden(s, { t: "admin_stand", ok: false, text: "Den Spielstand gibt es nur für Admins in Riftmere Admin." }); return; }
      if (tat === "bossfassung") { const f = adminBossFassungSetzen(nu, (e as { name?: unknown }).name); /* Bug 08.12.: Boss-Kammern der Admin-Welt – starke oder Quest-Fassung */
        senden(s, { t: "admin_stand", ok: Boolean(f), text: f ? `Boss-Kammern: ${f === "quest" ? "Quest-Fassung" : "starke Fassung"}.` : "Fassung: „stark“ oder „quest“." }); return; }
      void standLaden(nu).then((st) => { if (!spieler.has(ich)) return;
        if (tat === "lesen") { senden(ich, { t: "admin_stand", ok: true, stand: ueberblick(st) }); return; }
        const iv = inventarVergessen(nu); if (iv) st.held.inventar = iv as unknown as Record<string, unknown>; /* der aktuelle Stand im Speicher gilt (noch nicht gesicherte Änderungen) */
        let neu = st, f: string | null = null; const name = String((e as { name?: unknown }).name || "");
        if (tat === "voreinstellung") { if ((VOREINSTELLUNGEN as readonly string[]).includes(name)) neu = voreinstellung(name as Voreinstellung, st); else f = "Diese Voreinstellung gibt es nicht."; }
        else f = standWertSetzen(st, { ...(e as Record<string, unknown>), tat } as unknown as Setzen);
        standSetzen(nu, neu); staendeVergessen(nu); alleStop(ich); /* Inventar und Quests kommen beim Neuladen frisch aus dem Stand */
        senden(ich, { t: "admin_stand", ok: !f, text: f || (tat === "voreinstellung" ? `Spielstand: ${name}` : "Gesetzt."), stand: ueberblick(neu), neuLaden: true }); })
        .catch((x) => { console.error("Admin-Stand:", (x as Error).message); senden(ich, { t: "admin_stand", ok: false, text: "Der Spielstand ist gerade nicht erreichbar." }); }); }
    else if (e.t === "bosswahl" && s) { /* #116: am Eingang nach der Quest – öffentlich oder eigene Instanz */ const nu = s.nutzer, t = bossWahlSetzen(nu, e.id, e.wahl, (sch) => schalter(nu, sch));
      senden(s, { t: "bosswahl", ok: Boolean(t), id: e.id, wahl: t ? e.wahl : undefined, text: t || "Das geht hier nicht." }); }
    else if (e.t === "faehre") { /* Phase 7 (#49): Überfahrt wie der Wegstein – der Server prüft und setzt die Stelle, der Browser zeigt die Überfahrt und springt */
      const r = faehreAnfrage(s, e.id, { schalter, imKampf: kampfPruefer, gesperrt: (n, reg) => Boolean(regionGesperrt(n, reg)) }); if (!r.ok) { senden(s, { t: "faehre", ok: false, text: r.text }); return; }
      alleStop(s); teleportZiel(H, s.nutzer, r.x, r.y, r.region); s.wx = r.x; s.wy = r.y;
      senden(s, { t: "faehre", ok: true, id: r.f.id, von: r.von.name, nach: r.nach.name, x: r.x, y: r.y, region: r.region, dauer: r.dauer }); }
    else if (e.t === "schiff") { /* Schiffslinien (Ausgabe 2, shared/schiffe.ts): Ziele am Kapitän (Hafen gilt als besucht) oder Überfahrt – Preis nehmen, Stelle am Ziel setzen */
      const r = schiffAnfrage(s, e as { tat?: unknown; nach?: unknown }, { kennt: merkerHat, merken: (n, m) => { merkerDazu(H.sb, n, m); }, imKampf: kampfPruefer,
        bezahlen: (n, k) => bezahlen(H.sb, n, "splitter", k), gesperrt: (n, reg) => Boolean(regionGesperrt(n, reg)) });
      if (!r.ok) { senden(s, { t: "schiff", ok: false, text: r.text }); return; }
      if (r.tat === "ziele") { senden(s, { t: "schiff", ok: true, tat: "ziele", von: r.von, kapitaen: r.kapitaen, ziele: r.ziele, neu: r.neu }); return; }
      alleStop(s); teleportZiel(H, s.nutzer, r.x, r.y, r.region); s.wx = r.x; s.wy = r.y;
      senden(s, { t: "schiff", ok: true, tat: "fahren", von: r.von.id, nach: r.nach.id, name: r.nach.name, preis: r.preis, x: r.x, y: r.y, region: r.region }); }
    else if (e.t === "zufreund") { const n = String(e.n || "").slice(0, 40), nein = (text: string) => { if (s) senden(s, { t: "zufreund", ok: false, n, text }); };
      if (s.gast) { nein("Freunde gibt es mit Konto."); return; }
      if (ankerholmLaeuft(s.nutzer)) { nein(INSEL_TEXT); return; } /* #190 */
      const f = (await freundeVon(H, s.nutzer)).find((x) => x.handle === n); if (!s) return; if (!f) { nein(`${n} ist nicht in deiner Freundesliste.`); return; }
      const z = onlineKonto(f.user_id); if (!z) { nein(`${n} ist gerade nicht online.`); return; }
      if (!WELTREGIONEN.includes(z.ort) || z.wx === undefined || z.wy === undefined) { nein(`${n} ist gerade an einem Ort, an den kein Teleport führt.`); return; }
      if (regionGesperrt(s.nutzer, z.ort)) { nein(`${gebietName(z.ort)} ist für dich noch nicht freigeschaltet – der Weg ist noch gesperrt.`); return; }
      if (kampfPruefer(f.user_id)) { nein(`${n} ist gerade im Kampf – versuch es gleich noch einmal.`); return; }
      alleStop(s); const q = teleportZiel(H, s.nutzer, z.wx, z.wy, z.ort, true); /* wie der Wegstein: die Kampfwelt setzt den Helden zum Freund, statt den alten samt alter Stelle zu übernehmen */
      senden(s, { t: "zufreund", ok: true, n, ort: z.ort, x: q.x, y: q.y }); }
    else if (e.t === "freundanfrage") { if (s.gast) return; const n = String(e.n || "").slice(0, 40), z = [...spieler].find((o) => !o.gast && o.name === n); freundeJe.delete(s.nutzer);
      if (z) { freundeJe.delete(z.nutzer); senden(z, { t: "freundanfrage", von: s.name, angenommen: Boolean(e.angenommen) }); } }
    else if (e.t === "ort") { /* Region gewechselt (laufen oder Teleport) bei bestehender Verbindung */ const neu = String((e as { ort?: unknown }).ort || ""); if (!WELTORTE.has(neu) || neu === s.ort) return;
      const alt = s.ort; for (const o of amOrt(alt)) if (o !== s) senden(o, { t: "fort", id: s.id }); s.ort = neu; s.boden = ""; s.geaendert = true; }
    else if (e.t === "blockiert") { /* die Blockierliste des Spielers (liegt auf seinem Gerät, kommt nach der Anmeldung und bei jeder Änderung) */
      const n = Array.isArray(e.namen) ? (e.namen as unknown[]).map((x) => String(x ?? "").slice(0, 40)).filter(Boolean).slice(0, 300) : []; s.blockiert = new Set(n); }
    else if (e.t === "chat") {
      const eingabe = saeubern(e.text);
      if (morvathProbe.befehl(eingabe, s, NUR_ADMIN_WELT && spieler.has(s) && ws.readyState === WebSocket.OPEN, jetzt)) return;
      const text = filtern(eingabe).text; if (!text) return; if (s.gast) { senden(s, { t: "chat", kanal: "system", text: "Zum Schreiben brauchst du ein Konto (Menü → Anmelden).", zeit: jetzt }); return; } s.chat = s.chat.filter((t) => jetzt - t < 10000); if (s.chat.length >= 5) { senden(s, { t: "chat", kanal: "system", text: "Langsamer – höchstens 5 Nachrichten in 10 Sekunden.", zeit: jetzt }); return; } s.chat.push(jetzt);
      if (text.toLowerCase() === "/aufgaben") { zeitaufgaben(H.sb, s.nutzer); return; }
      if (e.kanal === "fluestern") { const z = [...spieler].find((o) => (e.anName !== undefined ? o.name === String(e.anName) && !o.gast : o.id === e.an)); /* an einen Spieler (Kennung) oder einen Freund (Name) */ if (!z || z.gast) { senden(s, { t: "chat", kanal: "system", text: z ? "Gäste können keine Nachrichten empfangen." : "Dieser Spieler ist nicht mehr da.", zeit: jetzt }); return; }
        const m = { t: "chat", kanal: "fluestern", i: s.id, von: s.name, an: z.name, anId: z.id, text, zeit: jetzt }; if (z !== s && sperrt(z, s)) { senden(s, { t: "chat", kanal: "system", text: "Dieser Spieler nimmt gerade keine Nachrichten an.", zeit: jetzt }); return; } senden(s, m); if (z !== s) senden(z, m); return; }
      const m = { t: "chat", kanal: e.kanal === "gruppe" ? "gruppe" : "oeffentlich", i: s.id, von: s.name, text, zeit: jetzt };
      if (m.kanal === "gruppe") { if (!s.raum) { senden(s, { t: "chat", kanal: "system", text: "Du bist in keiner Gruppe.", zeit: jetzt }); return; } for (const o of spieler) if (o.raum === s.raum && !sperrt(o, s)) senden(o, m); }
      else for (const o of nahBei(s)) if (!sperrt(o, s)) senden(o, m); }
    else if (e.t === "bildzeit") { const j = Date.now(); const ende = (e as { ende?: unknown }).ende === true && !bildzeitEnde; if (j - bildzeitZuletzt >= 55_000 || ende) { bildzeitZuletzt = j; if (ende) bildzeitEnde = true; statBildzeit(e as Record<string, unknown>, j); } } /* Bildzeiten (056): höchstens eine je Minute je Verbindung, dazu die letzte beim Verlassen */
    else if (e.t === "ladezeit") { if (!ladezeitDa) ladezeitDa = statLadezeit(e as { geraet?: unknown; verbindung?: unknown; figur?: unknown; bereit?: unknown }, ws); } /* #217: einmal je Verbindung */
    else if (e.t === "held") { const h = String(e.held || ""); if (!HELDEN[h]) return; if (s.gast) { s.held = h; s.geaendert = true; senden(s, { t: "ich", id: s.id, kann: SERVER_KANN, name: s.name, held: h, stufe: 0, ort: s.ort, gast: true }); return; }
      if (s.ort !== "waldmark") { senden(s, { t: "chat", kanal: "system", text: "Den Helden wechselst du nur in der Waldmark.", zeit: jetzt }); senden(s, { t: "ich", id: s.id, kann: SERVER_KANN, name: s.name, held: s.held, stufe: s.stufe, ort: s.ort }); return; }
      try { await H.sb("/rest/v1/rpc/rpg_echtzeit_held_setzen", { method: "POST", body: JSON.stringify({ p_user: s.nutzer, p_held: h }) }); } catch (x) { console.error("Held setzen:", (x as Error).message); }
      const ep = await H.epLesen(s.nutzer).catch(() => ({} as Record<string, number>)); s.held = h; s.stufe = stufeAusEp(Number(ep[h]) || 0); s.geaendert = true; senden(s, { t: "ich", id: s.id, kann: SERVER_KANN, name: s.name, held: s.held, stufe: s.stufe, ort: s.ort }); }
  });
  const weg = () => { clearTimeout(frist); statSitzungEnde(ws); if (s && !s.gast) botSitzung(s.nutzer, false); /* #217: Spielzeit */ if (s) { auftraege.weg(s); fensterW.weg(s); aktionenW.weg(s); holzWeg(s); bergWeg(s); pflueckWeg(s); lichtWeg(s); fischWeg(s); wurmWeg(s); krautWeg(s); handwerkWeg(s); grotteWeg(s); handelWeg(s); } if (s && s.invAus) { s.invAus(); s.invAus = undefined; } if (s && s.questAus) { s.questAus(); s.questAus = undefined; } if (s && !s.gast) inventarSichern(H.sb, s.nutzer); if (s && !s.gast && s.wx !== undefined && s.wy !== undefined) void stelleMerken(H, s.nutzer, s.ort, s.wx, s.wy); /* fürs nächste Anmelden */ if (s && spieler.delete(s)) { system(s.ort, `${s.name} ist weitergezogen.`); for (const o of amOrt(s.ort)) senden(o, { t: "fort", id: s.id }); } };
  ws.on("close", (code: number, grund: Buffer) => { if (kanal.k) kanal.k.weg(code === 1000 ? 1006 : code, String(grund || "")); weg(); }); ws.on("error", () => { if (kanal.k) kanal.k.weg(1006, ""); weg(); });
  /* Herzschlag: alle 15 s ein Ping; bleiben zwei unbeantwortet, ist die Verbindung tot (iOS im Hintergrund) – weg damit, samt Kampfkanal und Gerätesperre */
  let pingsOffen = 0; ws.on("pong", () => { pingsOffen = 0; });
  const lebt = setInterval(() => { if (ws.readyState !== WebSocket.OPEN) { clearInterval(lebt); return; } if (pingsOffen >= 2) { clearInterval(lebt); console.log("Welt: Verbindung antwortet nicht mehr – getrennt"); try { ws.terminate(); } catch { /* zu */ } return; } pingsOffen++; try { ws.ping(); } catch { /* zu */ } }, 15000);
  const merken = setInterval(() => { if (ws.readyState !== WebSocket.OPEN) { clearInterval(merken); return; } if (!s || s.gast || s.wx === undefined || s.wy === undefined) return; const k = `${s.ort}:${s.wx}:${s.wy}`; if (k === s.gemerkt) return; s.gemerkt = k; void stelleMerken(H, s.nutzer, s.ort, s.wx, s.wy); }, 30000); /* zwischendurch (nur bei Änderung): auch wenn der Server abstürzt, ist die Stelle aktuell (Leitstelle 12.12.: vorher 2 min) */
}

/** 5-mal je Sekunde: jedem Spieler die anderen an seinem Ort melden (nur wenn sich etwas geändert hat, sonst alle 2 Sekunden) */
/** Eintrag je Spieler für die Liste „Spieler in Sichtweite“ */
const datenVon = (alle: Spieler[], jetzt: number) => new Map(alle.map((s) => [s, { i: s.id, n: s.name, h: s.held, ...(s.gast ? { g: 1 } : {}) /* Gast: nicht in der Kampfwelt – der Browser zeigt ihn als Mitspieler */, ...(s.a ? { a: s.a } : {}), s: s.stufe, x: s.x, y: s.y, ...(s.wx !== undefined && s.wy !== undefined ? { wx: s.wx, wy: s.wy } : {}), b: s.b, l: s.l, ...(s.w ? { w: s.w } : {}), ...(s.max ? { lp: s.lp, max: s.max } : {}), ...(() => { const p = s.gast ? undefined : petAktiv(s.nutzer); return p ? { p } : {}; })() /* #170: das Pet, das ihm folgt */ }]));
let runde = 0;
setInterval(() => { runde++; const jetzt = Date.now(), alle: Spieler[] = [];
  for (const s of spieler) { if (jetzt - s.zuletzt > 5.5 * 60 * 1000) { /* Inaktivität: der Browser meldet nach 5 Minuten selbst ab (abmeldung.ts), der Server nach 5½ – das gibt das Konto frei */ Sitz.abmelden(s.ws); try { s.ws.close(1000, "ruhe"); } catch { /* zu */ } continue; } alle.push(s); }
  /* jedem die Spieler in Sichtweite (offene Welt: nach Abstand, über Regionsgrenzen hinweg) – nur wenn sich dort etwas geändert hat, sonst alle 2 Sekunden */
  const daten = datenVon(alle, jetzt);
  const schicken: Spieler[] = [], quellen = new Map<Spieler, SQuelle>();
  for (const s of alle) { if (SD.has(s.ws)) continue; /* Spielerliste als Änderung: eigener Takt unten */ const nah = alle.filter((o) => o !== s && sehen(s, o)), key = nah.map((o) => o.id).join(",");
    if (!(s.geaendert || key !== s.sichtKey || nah.some((o) => o.geaendert) || runde % 10 === 0)) continue; s.sichtKey = key;
    senden(s, { t: "spieler", liste: nah.map((o) => daten.get(o)), online: spieler.size }); schicken.push(s); }
  for (const s of alle) s.geaendert = false;
  if (runde % 5 === 0) handelTakt(jetzt); /* #65: Abstand, Kampf, Anfragen verfallen */
  if (runde % 5 === 0) { bodenAufraeumen(jetzt); /* einmal je Sekunde: jedem, was er am Boden sieht (nur wenn es sich geändert hat) */
    for (const s of spieler) { const b = JSON.stringify(bodenSicht(s.ort, s.gast ? "" : s.nutzer, jetzt, s.wx !== undefined && s.wy !== undefined && WELTREGIONEN.includes(s.ort) ? { x: s.wx, y: s.wy } : undefined)); if (b === s.boden) continue; s.boden = b; senden(s, { t: "boden", liste: JSON.parse(b) }); } }
}, 200);
/** Spielerliste als Änderung (?sd=1) im Spieltakt: 2-mal je Sekunde statt 5-mal, nur was neu, bewegt oder weg ist (shared/spielerdelta.ts); ohne Änderung nur alle 2 Sekunden ein Lebenszeichen.
 *  Einstellbar: SPIELERLISTE_MS (Vorgabe 500 = ein Spiel-Tick). Der Browser führt die Figuren weich nach (client/src/welt3d/mitspieler.ts). */
const LISTE_MS = Math.max(100, Number(process.env.SPIELERLISTE_MS) || 500); let listeRunde = 0;
setInterval(() => { listeRunde++; const jetzt = Date.now(), alle = [...spieler].filter((s) => jetzt - s.zuletzt <= 5.5 * 60 * 1000 && s.ws.readyState === WebSocket.OPEN); if (!alle.some((s) => SD.has(s.ws))) return;
  const daten = datenVon(alle, jetzt), quellen = new Map<Spieler, SQuelle>(), lebenszeichen = listeRunde % Math.max(1, Math.round(2000 / LISTE_MS)) === 0;
  for (const s of alle) { const sd = SD.get(s.ws); if (!sd) continue; const nah = alle.filter((o) => o !== s && sehen(s, o));
    const r = spielerDeltaVon(nah.map((o) => { let q = quellen.get(o); if (!q) { q = sQuelle(daten.get(o) as SEintrag); quellen.set(o, q); } return q; }), sd.stand);
    if (sd.stand && !r.d.l && !r.d.c && !r.d.w && sd.online === spieler.size && !lebenszeichen) continue; /* nichts Neues */
    if (senden(s, { t: "spielerd", o: spieler.size, ...r.d })) { sd.stand = r.stand; sd.online = spieler.size; } else sd.stand = null; /* nicht gesendet (voller Puffer): als Nächstes wieder der Grundstand */ }
}, LISTE_MS);
export const weltZahl = () => spieler.size;
