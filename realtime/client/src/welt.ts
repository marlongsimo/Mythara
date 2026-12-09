/* (Stand 25.11.2026, Regionswechsel) 
 * Mythara Echtzeit – die gemeinsame Welt im Client: andere Spieler sehen (Name, Stufe, Leben), Chat, aktiver Held.
 * Verbindung zum Spielserver mit ?welt=1&ort=<ort> (nur mit Spielerkonto). Name, Held und Stufe bestimmt der Server.
 * Den Helden wechselt man nur in der Waldmark – der Server lehnt den Wechsel anderswo ab.
 */
import { SpielerLeser, type SDelta } from "../../shared/spielerdelta";
import { etappenHierSetzen } from "../../shared/etappen";
import { arbeitMelden, arbeitJetzt, arbeitKey } from "./arbeit";
import type { Arbeit } from "../../shared/arbeit";
import { GAESTE_CODE } from "../../shared/gaeste";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { abmelden, kuerzlichAktiv, beimAbmelden, restAus } from "./abmeldung";
import { freundHinzufuegen } from "./freunde";
import { skillsLesen, skillsSchreiben, xpDrops, stufenBanner } from "./skills";
import { QUESTS as QUESTS_B } from "../../shared/quests";
import { neuErledigt, laeuft as laeuftB, lage as lageB, gueltig as gueltigB } from "../../shared/questbau";
import { SKILL_NAME } from "../../shared/kampfwerte";
import { inventarSender, inventarVomServer, wirkungenSetzen } from "./inventar";
import { WIRKUNGEN } from "../../shared/wirkungen";
import { wirkanzeigeStarten } from "./wirkanzeige";
import Phaser from "phaser";
import { HELDEN, HELDENREIHE } from "../../shared/config";
import { heldenFigur, richten } from "./modulfigur";
import { aktiverHeld } from "./held";
import { Held, heldPruefen, aussehenSchluessel } from "../../shared/aussehen";
import { kontoName, kontoToken, kontoRpc } from "./konto";
import { gruppe, serverAdresse } from "./gruppe";
import { KanalWs } from "./kanal";
import { kanalFabrikSetzen } from "./netz";

export interface Fremder { /** Gast (ohne Konto): nicht in der Kampfwelt */ g?: number; /** #170: das Pet, das ihm folgt (shared/pets.ts) */ p?: string; /** arbeitet gerade (#67, shared/arbeit.ts) */ w?: Arbeit; i: number; n: string; h: string; /** gewähltes Aussehen (Heldeneditor) */ a?: Held; s: number; x: number; y: number; /** Weltfelder (offene Welt) – gilt vor x/y, auch über Regionsgrenzen */ wx?: number; wy?: number; b: number; l: number; lp?: number; max?: number }
export interface Ich { id: number; name: string; held: string; stufe: number; ort: string; festerHeld?: boolean; gast?: boolean; /** zuletzt gemerkte Stelle in der Welt (Weltfelder; null = Start der Region) */ pos?: { region: string; x: number | null; y: number | null } }
type Kanal = "oeffentlich" | "gruppe" | "system" | "fluestern";
/** #217 Spielerstatistik: Ladezeit dieses Einstiegs (ms seit dem Aufruf der Seite) – einmal an den Server, sobald angemeldet */
let verbindungMs = 0, ladezeit: { figur: number; bereit: number; geraet: string } | null = null, ladezeitGesendet = false;
export function ladezeitMelden(figur: number, bereit: number): void { ladezeit = { figur: Math.round(figur), bereit: Math.round(bereit), geraet: matchMedia("(pointer: coarse)").matches ? "handy" : "rechner" }; ladezeitSchicken(); }
function ladezeitSchicken(): void { if (!ladezeit || ladezeitGesendet || !ich || !ws || ws.readyState !== WebSocket.OPEN) return; ladezeitGesendet = true;
  ws.send(JSON.stringify({ t: "ladezeit", verbindung: verbindungMs || null, figur: ladezeit.figur, bereit: ladezeit.bereit, geraet: ladezeit.geraet })); }
/** Listen der Sammelstellen (leere Bäume, Adern, Fanggründe …): die letzte merken – seit dem frühen Verbinden (Ladezeit 01.12.) kann sie ankommen,
 *  bevor die 3D-Welt zuhört; die Sammelwelten lesen sie beim Anlegen nach (letzteListe) */
const listen = new Map<string, unknown>();
function listeMelden(ereignis: string, weg: unknown): void { listen.set(ereignis, weg); window.dispatchEvent(new CustomEvent(ereignis, { detail: weg })); }
export const letzteListe = (ereignis: string): unknown => listen.get(ereignis);
/** „ich“ kam an, als noch keine Hand mit ich da war (früh verbunden): beim Betreten nachreichen */
let ichOffen = false;
export interface Hand { spieler?(l: Fremder[]): void; fort?(id: number): void; ich?(i: Ich): void; blase?(id: number, text: string, von?: string): void }
/** Zonen Stufe 3: der Kampfkanal über diese Verbindung (kanal.ts) */
let kanal: KanalWs | null = null;
let ws: WebSocket | null = null, ich: Ich | null = null, hand: Hand = {}, ort = "", versuch = 0, gesendet: { x: number; y: number; t: number; l: number; w?: string } = { x: NaN, y: NaN, t: 0, l: -1 };
const nachrichten: { kanal: Kanal; von?: string; an?: string; i?: number; text: string; zeit: number }[] = [];
let fremde: Fremder[] = [], online = 0;
/** Wer gerade am selben Ort ist (ohne mich) und wie viele insgesamt in der Welt sind */
export const weltSpieler = (): Fremder[] => fremde.slice();
export const weltOnline = (): number => online;
export const weltIch = (): Ich | null => ich;

/** Die Welt betreten (je Seite einmal). Ohne Konto oder ohne Server: nur der Chat zeigt einen Hinweis. */
export function weltBetreten(o: string, h: Hand): void { wirkanzeigeStarten(); const schon = ws && ort === o, wechsel = Boolean(ws) && ort !== o; ort = o; hand = h; chatAnzeigen();
  if (schon) { /* Ladezeit 01.12.: die 3D-Welt verbindet schon beim Start (ohne Hand) – was bis jetzt kam, bekommt die Hand nachgereicht */
    if (ichOffen && ich && h.ich) { ichOffen = false; h.ich(ich); } if (fremde.length && h.spieler) h.spieler(fremde); return; }
  if (wechsel) { fremde = []; bodenJetzt = []; window.dispatchEvent(new CustomEvent("ez-boden")); senden({ t: "ort", ort: o }); return; } /* andere Region bei bestehender Verbindung: dem Server melden (Boden, Mitspieler, Chat in der Nähe gelten je Region) – 25.11.2026 */
  if (!serverAdresse()) { chatSystem("Ohne Spielserver bist du allein unterwegs."); return; }
  if (!kontoName()) chatSystem("Als Gast siehst du die anderen Spieler. Zum Schreiben brauchst du ein Konto."); void verbinden(); }
let verbindet = false;
/* Ein Konto spielt nur auf einem Gerät (Server: sitz.ts): jede Seite hat eine eigene Kennung. Mit ihr darf dieselbe Seite nach einem Funkloch oder
   Neuladen jederzeit wieder hinein; jedes andere Gerät wird abgewiesen (4410), bis abgemeldet wurde oder die Frist nach dem Abbruch abgelaufen ist. */
const sitz = (k: string, v?: string | null): string | null => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* privat */ } return null; };
const GERAET = sitz("rift_geraet") || ((): string => { const g = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sitz("rift_geraet", g); return g; })();
/* „schon verbunden“ übersteht ein Neuladen (z. B. nach dem Einfrieren): auch das ist kein frisches Anmelden */
let verbundenGewesen = sitz("rift_verbunden") === "1";
/** Für die Kampf-/Weltzonen-Verbindung: dieselbe Geräteregel */
export function geraetAngaben(): { geraet: string; wieder: boolean } { return { geraet: GERAET, wieder: verbundenGewesen }; }
/* iPhone: nach dem Zurückkommen in die App sofort neu verbinden, statt die Wartezeit abzusitzen; eine Verbindung, die iOS still geschlossen hat, schließen */
/* Wachhund (26.11.2026): iOS schließt die Verbindung im Hintergrund oft still – readyState bleibt OPEN, es kommt nur nichts mehr. Darum ein eigenes
   Lebenszeichen: bei sichtbarer Seite alle 2 s {"t":"puls"}, der Server antwortet sofort (zählt nicht als Aktivität). Kam 5 s lang gar nichts
   (auch kein Zustand der Kampfwelt), wird neu verbunden – ohne Wartezeit; die Kampfwelt folgt von selbst (kampf.ts). */
let letzteNachricht = Date.now(), verstecktSeit = 0, pulseOffen = 0;
/** Die Verbindung gilt als tot: sofort neu (der Kampfkanal hängt daran und verbindet sich danach selbst neu) */
function neuVerbinden(grund: string): void { const alt = ws; if (!alt) return; console.warn("Welt: neu verbinden –", grund); ws = null; if (kanal) kanal.weg(1006, ""); inventarSender(null);
  try { alt.close(4000, "stumm"); } catch { /* schon zu */ } versuch = 0; void verbinden(); }
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") { verstecktSeit = Date.now(); return; }
    const weg = verstecktSeit ? Date.now() - verstecktSeit : 0; verstecktSeit = 0;
    if (ws && ws.readyState > WebSocket.OPEN) { const alt = ws; ws = null; try { alt.close(); } catch { /* schon zu */ } }
    if (!ws) { versuch = 0; void verbinden(); return; }
    if (weg > 3000 && ws.readyState === WebSocket.OPEN) { /* nach dem Hintergrund: sofort fragen – kommt binnen 1,5 s nichts, neu verbinden */
      const s = ws, vor = Date.now(); letzteNachricht = Math.min(letzteNachricht, vor - 1); try { s.send('{"t":"puls"}'); } catch { /* zu */ }
      setTimeout(() => { if (ws === s && letzteNachricht < vor) neuVerbinden("keine Antwort nach dem Hintergrund"); }, 1500); } });
  /* gezählt werden Pulse ohne jede Antwort dazwischen: hängt der Browser selbst (Laden, Grafik), gehen in der Zeit auch keine Pulse hinaus – kein Fehlalarm */
  setInterval(() => { if (document.visibilityState !== "visible" || !ws || ws.readyState !== WebSocket.OPEN) return;
    if (pulseOffen >= 3 && Date.now() - letzteNachricht > 5000) { neuVerbinden("3 Pulse ohne Antwort"); return; } pulseOffen++; try { ws.send('{"t":"puls"}'); } catch { /* zu */ } }, 2000);
  /* Netz wieder da: nicht die wachsende Wartezeit absitzen */
  addEventListener("online", () => { versuch = 0; if (!ws) void verbinden(); else if (ws.readyState === WebSocket.OPEN && Date.now() - letzteNachricht > 2500) neuVerbinden("Netz wieder da"); }); }
async function verbinden() { if (verbindet || ws) return; verbindet = true; /* nie zwei Verbindungen zugleich: während auf das Token gewartet wird, gibt es noch keine – ein zweiter Aufruf öffnete sonst eine zweite (der Server wirft dann eine hinaus) */
  let token = ""; try { token = kontoName() ? await kontoToken() : ""; } finally { verbindet = false; } if (kontoName() && !token) return; if (ws) return; const g = gruppe(); /* ohne Konto: als Gast */
  const spielerLeser = new SpielerLeser(); /* je Verbindung ein eigener Stand */
  const s = new WebSocket(serverAdresse() + "?welt=1&ort=" + encodeURIComponent(ort) + (gewaehlteWelt() === "admin" ? "&weltid=admin" : "") + "&sd=1" /* versteht die Spielerliste als Änderung (shared/spielerdelta.ts) */); ws = s; /* #212: Riftmere Admin – der Server prüft das Recht */
  const austragen = beimAbmelden(() => s.close(1000, "abmelden")); /* Abmelden gibt das Konto auf dem Server frei (sitz.ts) */
  { const puls = setInterval(() => { if (ws !== s || s.readyState > 1) { clearInterval(puls); return; } if (s.readyState === 1 && kuerzlichAktiv()) s.send('{"t":"da"}'); }, 60000); } /* Lebenszeichen gegen die Inaktivität (abmeldung.ts) */
  s.onopen = () => { if (!verbindungMs) verbindungMs = Math.round(performance.now()); versuch = 0; letzteNachricht = Date.now(); pulseOffen = 0; s.send(JSON.stringify({ t: "anmeldung", token, held: lokalerHeld(), aussehen: aktiverHeld() || undefined, raum: g ? g.code : "", geraet: GERAET, wieder: verbundenGewesen })); gesendet = { x: NaN, y: NaN, t: 0, l: -1 }; };
  s.onmessage = (ev) => { if (ws === s) { letzteNachricht = Date.now(); pulseOffen = 0; } const roh = String(ev.data); /* jede Nachricht zählt für den Wachhund, auch Kampfrahmen */
    if (roh.charCodeAt(0) === 75 /* K: Kampfkanal */) { if (roh.charCodeAt(1) === 33) { try { const c = JSON.parse(roh.slice(2)) as { t?: string; code?: number; grund?: string }; if (c.t === "zu" && kanal) kanal.weg(Number(c.code) || 1000, String(c.grund || "")); } catch { /* kaputt */ } } else if (kanal) kanal.rein(roh.slice(1)); return; }
    let m: { t: string; [k: string]: unknown }; try { m = JSON.parse(roh); } catch { return; }
    if (m.t === "puls") return;
    if (m.t === "ich") { window.dispatchEvent(new CustomEvent("ez-welt-verbunden")); /* die Kampfwelt verbindet sich wieder (kampf.ts) */ ich = m as unknown as Ich; heldMerken(ich.held); ichOffen = !hand.ich; if (hand.ich) hand.ich(ich); ladezeitSchicken(); verbundenGewesen = true; sitz("rift_verbunden", "1"); if (blockiert.size) senden({ t: "blockiert", namen: [...blockiert] }); /* erst nach der Anmeldung – vorher verwirft der Server jede andere Nachricht */ }
    else if (m.t === "stufe") { if (ich && typeof m.stufe === "number") ich.stufe = m.stufe; }
    else if (m.t === "spielerd") { const l = spielerLeser.lesen(m as unknown as SDelta); if (l) { fremde = l as unknown as Fremder[]; online = Number(m.o) || fremde.length + 1; if (hand.spieler) hand.spieler(fremde); window.dispatchEvent(new CustomEvent("ez-welt-spieler")); } }
    else if (m.t === "spieler") { fremde = m.liste as Fremder[]; online = Number(m.online) || fremde.length + 1; if (hand.spieler) hand.spieler(fremde); window.dispatchEvent(new CustomEvent("ez-welt-spieler")); }
    else if (m.t === "inventar") { inventarSender(senden); inventarVomServer(m.inv as Parameters<typeof inventarVomServer>[0]); }
    else if (m.t === "quests") { const alt = questBekannt ? { ...questB } : null;
      /* Stände aller Quests (b: id → Stand, shared/quests.ts) */
      const b = (m.b && typeof m.b === "object" ? m.b : {}) as Record<string, unknown>; questB = {}; for (const q of QUESTS_B) questB[q.id] = gueltigB(q, b[q.id]);
      questPunkte = Math.max(0, Math.floor(Number(m.punkte)) || 0); questBekannt = true; if (alt) questFortschritt(alt); window.dispatchEvent(new CustomEvent("ez-quest"));
      for (const q of QUESTS_B) if (questB[q.id] === "abholbereit") window.dispatchEvent(new CustomEvent("ez-quest-abholen", { detail: q.id })); } /* #77: Lohn wartet (auch nach dem Einloggen) – das Abschlussfenster zeigen */
    else if (m.t === "teleport") { const f = teleportWarten; teleportWarten = null; if (m.text && !m.ok) { chatSystem(String(m.text)); return; } /* #190: Ankerholm – kein Teleport, ein Satz statt Restzeit */ if (f) f(Boolean(m.ok), Number(m.rest) || 0, Boolean(m.gast), typeof m.x === "number" && typeof m.y === "number" ? { x: m.x, y: m.y } : undefined); } /* ziel: gestreute Ankunft (Bot-Schutz, Server) */
    else if (m.t === "etappen") { etappenHierSetzen(Array.isArray(m.an) ? (m.an as number[]) : []); window.dispatchEvent(new CustomEvent("ez-etappen")); } /* Etappen je Welt (shared/etappen.ts, etappenbrowser.ts) */
    else if (m.t === "admin_stand") window.dispatchEvent(new CustomEvent("ez-admin-stand", { detail: m })); /* Migration 061: Spielstand der Admin-Welt (adminspielstand.ts) */
    else if (m.t === "qtext") { chatSystem(String(m.text || "")); window.dispatchEvent(new CustomEvent("ez-qtext", { detail: String(m.text || "") })); }
    else if (m.t === "dialog") { window.dispatchEvent(new CustomEvent("ez-dialog", { detail: m })); if (m.belohnung) belohnungBuchen(m.belohnung as Record<string, number>); if (m.splitter) chatSystem(`Belohnung: ${m.splitter} Splitter.`); if (m.abholen) window.dispatchEvent(new CustomEvent("ez-quest-abholen", { detail: String(m.abholen) })); }
    else if (m.t === "bosswahl") { if (m.ok && (m.wahl === "oeffentlich" || m.wahl === "instanz")) bossWahlen.set(String(m.id), m.wahl); if (m.text) chatSystem(String(m.text)); const f = bossWahlWarten; bossWahlWarten = null; if (f) f(Boolean(m.ok)); } /* #125 */
    else if (m.t === "admin_ziele" || m.t === "admin_teleport") window.dispatchEvent(new CustomEvent(m.t === "admin_ziele" ? "ez-admin-ziele" : "ez-admin-teleport", { detail: m })); /* Admin-Welt: Teleport-Menü (film.ts, welt/anschluss.ts) */
    else if (m.t === "film") window.dispatchEvent(new CustomEvent("ez-film-erlaubt", { detail: { erlaubt: (m as { erlaubt?: boolean }).erlaubt === true, studio: (m as { studio?: boolean }).studio === true } }));
    else if (m.t === "weltid") { const id = String((m as { id?: unknown }).id || "beta"); try { if (id !== gewaehlteWelt()) localStorage.setItem("rift_welt", id); } catch { /* privat */ } window.dispatchEvent(new CustomEvent("ez-welt-id", { detail: { id } })); } /* #212: kein Admin → zurück nach Riftmere 1 */ /* #212 Filmmodus (nur Admins) */
    else if (m.t === "pet") window.dispatchEvent(new CustomEvent("ez-pet", { detail: m })); /* #170: Pet gefunden (Freude) */
    else if (m.t === "handel") window.dispatchEvent(new CustomEvent("ez-handel", { detail: m })); /* #65: Handel (client/src/handel.ts) */
    else if (m.t === "abgeholt") { /* #77: der Server hat den Lohn gebucht (genau einmal) */ if (m.belohnung) belohnungBuchen(m.belohnung as Record<string, number>);
      if (m.amBoden) chatSystem(`Dein Rucksack ist voll – ${m.amBoden} ${Number(m.amBoden) === 1 ? "Gegenstand liegt" : "Gegenstände liegen"} zu deinen Füßen.`); if (typeof m.gesamtPunkte === "number") questPunkte = m.gesamtPunkte as number;
      window.dispatchEvent(new CustomEvent("ez-quest-abgeholt", { detail: m })); }
    else if (m.t === "getrunken") { const G = GEGENSTAENDE[String(m.g)]; if (!m.gebet) chatSystem(G && G.art === "Essen" ? `Du isst ${G.name === "Brot" ? "ein Brot" : G.name}` + (m.n ? `: +${m.n} Leben (${m.lp} / ${m.max})` : "") + (m.wirkung && WIRKUNGEN[String(m.wirkung)] ? `${m.n ? " –" : ":"} ${WIRKUNGEN[String(m.wirkung)].text} für ${Math.round(WIRKUNGEN[String(m.wirkung)].ms / 60000)} Minuten` : "") + "." : `Du trinkst ${G ? (/^Kleiner /.test(G.name) ? "einen " + G.name.replace(/^Kleiner/, "kleinen") : "einen " + G.name) : "einen Trank"}: +${m.n} Leben (${m.lp} / ${m.max}).`); if (m.wirkungen) wirkungenSetzen(m.wirkungen); window.dispatchEvent(new CustomEvent("ez-getrunken", { detail: m })); }
    else if (m.t === "holz") window.dispatchEvent(new CustomEvent("ez-holz", { detail: m })); /* Holzfällerei (welt3d/holz3d.ts) */
    else if (m.t === "baeume") listeMelden("ez-baeume", m.weg || []);
    else if (m.t === "berg") window.dispatchEvent(new CustomEvent("ez-berg", { detail: m })); /* Bergbau (welt3d/sammeln3d.ts) */
    else if (m.t === "adern") listeMelden("ez-adern", m.weg || []);
    else if (m.t === "pflanze") window.dispatchEvent(new CustomEvent("ez-pflanze", { detail: m })); /* Handwerk: Flachs und Hanf (welt3d/pflanzen3d.ts) */
    else if (m.t === "pflanzen") listeMelden("ez-pflanzen", m.weg || []);
    else if (m.t === "licht") window.dispatchEvent(new CustomEvent("ez-licht", { detail: m })); /* Splitterbinden: Seelenlichter (welt3d/lichter3d.ts) */
    else if (m.t === "lichter") listeMelden("ez-lichter", m.weg || []);
    else if (m.t === "fisch") window.dispatchEvent(new CustomEvent("ez-fisch", { detail: m })); /* Fischen (welt3d/fischen3d.ts) */
    else if (m.t === "fanggruende") listeMelden("ez-fanggruende", m.weg || []);
    else if (m.t === "kraut") window.dispatchEvent(new CustomEvent("ez-kraut", { detail: m })); /* Kräuterkunde (welt3d/kraeuter3d.ts, #133) */
    else if (m.t === "kraeuter") listeMelden("ez-kraeuter", m.weg || []);
    else if (m.t === "wurm") window.dispatchEvent(new CustomEvent("ez-wurm", { detail: m }));
    else if (m.t === "wurmacker") listeMelden("ez-wurmacker", m.weg || []);
    else if (m.t === "faehre") window.dispatchEvent(new CustomEvent("ez-faehre", { detail: m }));
    else if (m.t === "schiff") window.dispatchEvent(new CustomEvent("ez-schiff", { detail: m }));
    else if (m.t === "todeshaufen") window.dispatchEvent(new CustomEvent("ez-todeshaufen", { detail: m })); /* A3 Tod: eigene Todeshaufen { liste: [{ id, x, y, region, offenAb, bis, n }], neu? } – Karte (Oberfläche) */ /* Schiffslinien (Ausgabe 2): Ziele oder Überfahrt (welt3d/schiffe3d.ts) */ /* Fähre (#49): Antwort des Servers (welt/anschluss.ts) */
    else if (m.t === "splitterstein") window.dispatchEvent(new CustomEvent("ez-splitterstein", { detail: m })); /* Etappe 1: Antwort beim Binden (splitternetz.ts) */
    else if (m.t === "wegstein") window.dispatchEvent(new CustomEvent("ez-wegstein", { detail: m })); /* Wegstein: Antwort des Servers (welt/anschluss.ts) */
    else if (m.t === "schmuck") window.dispatchEvent(new CustomEvent("ez-schmuck", { detail: m }));
    /* Etappe 1: Reise-Schmuck gerieben (welt/anschluss.ts) – „jagd“ steht oben (mit Chat bei Fehler) */
    else if (m.t === "grotte") window.dispatchEvent(new CustomEvent("ez-grotte", { detail: m })); /* Lichtergrotte (grotte.ts, Etappe 2) */
    else if (m.t === "handwerk") window.dispatchEvent(new CustomEvent("ez-handwerk", { detail: m })); /* Handwerk an den Werkstätten (welt3d/handwerk3d.ts) */
    else if (m.t === "update") { updateLetzt = { ...(m as unknown as UpdateStand), versatz: Number(m.jetzt) - Date.now() }; window.dispatchEvent(new CustomEvent("ez-update", { detail: updateJetzt() })); } /* #209 Update-Countdown (Band: Oberfläche) */
    else if (m.t === "salon") window.dispatchEvent(new CustomEvent("ez-salon", { detail: m })); /* #207 Nias Salon: ok (neues Aussehen) oder nein (Grund) */
    else if (m.t === "gekauft") { const G = GEGENSTAENDE[String(m.g)]; chatSystem(`Gekauft: ${G ? G.name : m.g} für ${m.preis} Splitter.`); window.dispatchEvent(new CustomEvent("ez-gekauft", { detail: m })); }
    else if (m.t === "freunde") window.dispatchEvent(new CustomEvent("ez-freunde", { detail: Array.isArray(m.liste) ? m.liste : [] }));
    else if (m.t === "zufreund") { if (m.ok && typeof m.x === "number" && typeof m.y === "number") window.dispatchEvent(new CustomEvent("ez-zufreund", { detail: m })); else chatSystem(String(m.text || "Teleport nicht möglich.")); }
    else if (m.t === "freundanfrage") { chatSystem(m.angenommen ? `${m.von} hat deine Freundschaftsanfrage angenommen.` : `${m.von} möchte dein Freund sein – sieh unter Freunde nach.`); window.dispatchEvent(new CustomEvent("ez-freundanfrage", { detail: m })); }
    else if (m.t === "zurueck") { window.dispatchEvent(new CustomEvent("ez-zurueck", { detail: m })); if (m.text) chatSystem(String(m.text)); }
    else if (m.t === "boden") { bodenJetzt = (m.liste as BodenDing[]) || []; window.dispatchEvent(new CustomEvent("ez-boden")); }
    else if (m.t === "fort") { fremde = fremde.filter((f) => f.i !== Number(m.id)); if (hand.fort) hand.fort(Number(m.id)); }
    else if (m.t === "chat") { const n = { kanal: (m.kanal as Kanal) || "oeffentlich", von: m.von as string | undefined, an: m.an as string | undefined, i: typeof m.i === "number" ? m.i : undefined, text: String(m.text || ""), zeit: Number(m.zeit) || Date.now() };
      if (n.von && n.kanal !== "system" && blockiert.has(n.von) && !(ich && n.von === ich.name)) return; /* blockiert: weder Chat noch Sprechblase */
      chatDazu(n); if (n.kanal === "oeffentlich" && n.i !== undefined && hand.blase) hand.blase(n.i, n.text, n.von); } };
  s.onclose = (ev) => { austragen(); if (kanal && ws === s) kanal.weg(1006, ""); /* der Kampfkanal hängt an dieser Verbindung */ if (ws !== s) return; ws = null; inventarSender(null); /* getrennt: das Inventar zeigt den letzten Stand, ändern geht erst wieder verbunden */ if (ev.code === 4503) { abmelden("update"); return; } /* #209: Riftmere wird aktualisiert */ if (ev.code === GAESTE_CODE) { location.replace("anmelden.html?ansicht=registrieren&grund=gast" + (location.search ? "&weiter=" + encodeURIComponent(location.search) : "")); return; } /* Gastzugang zu (shared/gaeste.ts): zum Registrieren, die Gastsitzung wird umgewandelt */ if (ev.code === 4410) { chatSystem("Es ist aktuell schon ein Gerät in Riftmere."); abmelden("bereits", restAus(ev.reason)); return; } if (ev.code === 4409) { verbundenGewesen = false; sitz("rift_verbunden", null); /* über Willkommen → Spielen meldet man sich wieder frisch an */ chatSystem("Du bist an einem anderen Gerät unterwegs."); abmelden("anderes"); return; } if (ev.code === 1000 && ev.reason === "ruhe") { abmelden("ruhe"); return; } /* abmeldung.ts */ if (ev.code === 4401 && ev.reason === "keine anmeldung") { /* die Seite war zu beschäftigt (Laden der 3D-Welt) und hat sich nicht rechtzeitig angemeldet: gleich neu */ setTimeout(() => { if (!ws) void verbinden(); }, 1500); return; } if (ev.code === 4401 || ev.code === 4400) return;   /* 4400: diesen Ort kennt der Server (noch) nicht – nicht endlos neu verbinden */
    const warte = Math.min(30000, 2000 * 2 ** versuch++); setTimeout(() => { if (!ws) void verbinden(); }, warte); };
}
const senden = (m: object) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
/** Bildzeiten (client/src/bildzeit.ts) an den Spielserver */
export const bildzeitSenden = (m: object): void => senden(m);
/* Zonen Stufe 3: Kampfverbindungen zum selben Server laufen als Kanal über diese Verbindung – ein Gerät, eine Verbindung */
/** #212: gewählte Welt (Weltenwahl, localStorage „rift_welt“): "beta" = Riftmere 1, "admin" = Riftmere Admin (nur Admins, der Server prüft) */
export function gewaehlteWelt(): string { try { return localStorage.getItem("rift_welt") || "beta"; } catch { return "beta"; } }
/* Migration 061: Befehle für den Spielstand der Admin-Welt (adminspielstand.ts) über diese Verbindung – der Server prüft Admin und Welt */
if (typeof window !== "undefined") window.addEventListener("ez-admin-stand-befehl", (e) => { const d = (e as CustomEvent<Record<string, unknown>>).detail; if (d && d.t === "admin_stand") senden(d); });
if (typeof window !== "undefined") window.addEventListener("ez-grotte-befehl", (e) => { const d = (e as CustomEvent<Record<string, unknown>>).detail; if (d && typeof d.tat === "string") senden({ t: "grotte", ...d }); }); /* Lichtergrotte: Befehle des Fensters (grotte.ts) */
kanalFabrikSetzen((url) => { const basis = serverAdresse(), s = ws; if (!s || s.readyState !== 1 || kanal || !basis || !url.startsWith(basis + "?")) return null;
  const k = new KanalWs((t) => { if (s.readyState === 1) s.send(t); }, (x) => { if (kanal === x) kanal = null; }, url.slice(basis.length + 1)); kanal = k; return k as unknown as WebSocket; });
/** Auf die offene Welt-Verbindung warten (höchstens ms) – damit der Kampf als Kanal darüber läuft statt über eine zweite Verbindung */
export function aufWeltWarten(ms: number): Promise<void> { return new Promise((fertig) => { const bis = Date.now() + ms; const pruefe = () => { if ((ws && ws.readyState === 1) || Date.now() > bis || (!ws && !verbindet)) { fertig(); return; } setTimeout(pruefe, 100); }; pruefe(); }); }
/* Freunde (Server: welt.ts „freunde“, „zufreund“, „freundanfrage“) */
export const freundeAbfragen = (): void => senden({ t: "freunde" });
export const zuFreund = (n: string): void => senden({ t: "zufreund", n });
export const freundMelden = (n: string, angenommen = false): void => senden({ t: "freundanfrage", n, angenommen });
export const ichName = (): string => (ich && !ich.gast ? ich.name : "");
/** Angemeldet mit Konto? null = der Server hat sich noch nicht gemeldet */
export const mitKonto = (): boolean | null => (ich ? !ich.gast : null);
/* ---------- Quests (der Server führt den Stand; Dialoge bekommt nur, wer spricht) ---------- */
let questB: Record<string, string> = {}, questBekannt = false, questPunkte = 0;
/** Summe der Questpunkte (rpg_held.questpunkte, Migration 048) */
export const questpunkte = (): number => questPunkte;
/** bekannt: der Server hat die Stände geschickt (mit Konto) */
export const questGeladen = (): boolean => questBekannt;
/** Stand einer Quest (shared/quests.ts) */
export const questStandB = (id: string): string => questB[id] || "";
/** Fortschritt melden: erledigte Schritte im Chat, Abschluss jeder Quest als Banner oben */
function questFortschritt(alt: Record<string, string>): void {
  /* Quests des Baukastens: erledigte Schritte und neue Quest im Chat (Questobjekte melden sich selbst mit ihrem Text) */
  for (const q of QUESTS_B) { const a = alt[q.id] || "", n = questStandB(q.id);
    for (const x of neuErledigt(q, a, n)) if (x.ereignis.art !== "objekt") chatSystem(q.einsteiger ? `${x.text} – erledigt.` : q.aufgabe ? `Aufgabe „${q.titel}“: ${x.text} – erledigt.` : `Quest „${q.titel}“: ${x.text} – erledigt.`);
    if (q.einsteiger || q.aufgabe) continue; /* #307: Aufgaben – keine Meldung „Neue Quest“; #190: zählt nicht als Quest – keine Meldung „Neue Quest“, kein Banner */
    if (laeuftB(q, n) && lageB(q, a).phase === "neu") chatSystem(`Neue Quest: „${q.titel}“ (Quest-Tab).`);
    if ((n === "fertig" || n === "abholbereit") && a !== "fertig" && a !== "abholbereit") stufenBanner(`Quest abgeschlossen: ${q.titel}`, "📜"); } }
/** Quest verfolgen (im Quest-Tab abgehakt): Pfeil am Helden zum nächsten Ziel */
/* Immer nur eine Quest wird verfolgt (ez_quest_verfolgt = ihre Id); früher: ez_q1_verfolgen = "1" für Quest 01 */
export function verfolgteQuest(): string { try { const v = localStorage.getItem("ez_quest_verfolgt"); if (v !== null) return v; return localStorage.getItem("ez_q1_verfolgen") === "1" ? "die_gesperrte_strasse" /* alter Merker der ersten Quest */ : ""; } catch { return ""; } }
export function questVerfolgt(id: string): boolean { return verfolgteQuest() === id; }
export function questVerfolgen(an: boolean, id: string): void { try { localStorage.setItem("ez_quest_verfolgt", an ? id : verfolgteQuest() === id ? "" : verfolgteQuest()); } catch { /* privat */ } window.dispatchEvent(new CustomEvent("ez-quest")); }
/** Quest 02: Bruchstelle oder Rutenbündel benutzen (der Server prüft Stand und Abstand); Mooshocker untersucht */
/** Holzfällerei: fällen („start“ mit Baum-id), Kernschlag („kern“), aufhören („stop“) – der Server prüft alles */
/** Heim-Teleport beim Server anfragen: antwort(ok, Restzeit in ms, gast). Ohne Verbindung (oder ohne Antwort nach 3 s): null */
let teleportWarten: ((ok: boolean, rest: number, gast: boolean, ziel?: { x: number; y: number }) => void) | null = null;
/* #125: Wahl am Boss-Eingang (öffentlich / eigene Instanz) – je Instanz gemerkt, sobald der Server sie bestätigt hat */
const bossWahlen = new Map<string, "oeffentlich" | "instanz">(); let bossWahlWarten: ((ok: boolean) => void) | null = null;
export const bossWahl = (id: string): "oeffentlich" | "instanz" => bossWahlen.get(id) || "oeffentlich";
export function bossWahlBitten(id: string, wahl: "oeffentlich" | "instanz"): Promise<boolean> { return new Promise((ok) => { if (!ws || ws.readyState !== 1) { ok(false); return; } bossWahlWarten = ok; senden({ t: "bosswahl", id, wahl }); setTimeout(() => { if (bossWahlWarten === ok) { bossWahlWarten = null; ok(false); } }, 8000); }); }
export function teleportFragen(antwort: (ok: boolean, rest: number, gast: boolean, ziel?: { x: number; y: number }) => void, ohne: () => void): void {
  if (!ws || ws.readyState !== 1) { ohne(); return; } teleportWarten = antwort; senden({ t: "teleport" });
  setTimeout(() => { if (teleportWarten === antwort) { teleportWarten = null; ohne(); } }, 3000); }
export function holzBitten(tat: "start" | "kern" | "stop", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "holz", tat, ...(id ? { id } : {}) }); }
export function bergBitten(tat: "start" | "riss" | "stop", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "berg", tat, ...(id ? { id } : {}) }); }
export function lichtBitten(tat: "start" | "stop", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "licht", tat, ...(id ? { id } : {}) }); }
export function fischBitten(tat: "start" | "stop" | "stroemung", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "fisch", tat, ...(id ? { id } : {}) }); }
export function wurmBitten(tat: "start" | "stop", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "wurm", tat, ...(id ? { id } : {}) }); }
/** Wegstein reiben: der Server prüft Ziel, Ladung, Kampf und Abklingzeit und antwortet mit „wegstein“ */
/** Etappe 1: Jagdaufträge – Nachricht an den Server ({t:"jagd", tat, …}) */
export function jagdSenden(m: { tat: "tafel"; id: string } | { tat: "waehlen"; nr: number } | { tat: "abbrechen" } | { tat: "tauschen"; id: string } | { tat: "stand" }): void { senden({ t: "jagd", ...m }); }
/** Etappe 1: Splitterstein binden (250 Splitter, Server prüft Nähe und Preis) */
export function steinBinden(id: string): void { stelleMelden(); senden({ t: "splitterstein", id }); } /* stelleMelden: der Server prüft die Nähe zum Stein (Systeme 04.12.) */
export function wegsteinReiben(ziel: string): void { stelleMelden(); senden({ t: "wegstein", ziel }); }
/** Etappe 1: Reise-Schmuck reiben (Amulett der Wacht) – angelegt ({ platz }) oder aus dem Rucksack ({ fach }); der Server prüft Ladungen, Kampf und Pause */
export function schmuckReiben(ziel: string, wo: { platz: string } | { fach: number } | { i: number }): void { stelleMelden(); senden({ t: "schmuck", ziel, ...wo }); }
/** Admin-Welt: Teleport-Ziele erfragen bzw. springen (aus film.ts über „ez-admin-befehl“; der Server prüft Admin und Welt; Antworten als ez-admin-ziele / ez-admin-teleport) */
if (typeof window !== "undefined") window.addEventListener("ez-admin-befehl", (e) => { const d = (e as CustomEvent<{ t?: string; id?: string }>).detail || {};
  if (d.t === "admin_ziele") senden({ t: "admin_ziele" }); else if (d.t === "admin_teleport") { stelleMelden(); senden({ t: "admin_teleport", id: String(d.id || "") }); } });
/** Fähre (#49): übersetzen – der Server prüft Anleger und Schalter und antwortet mit { t: "faehre", ok, … } */
/* ───────── #209 Update-Ablauf: Stand für die Oberfläche (Countdown-Band) ─────────
 * Ereignis „ez-update“ (detail: UpdateStand) bei jeder Nachricht des Servers: stufe „countdown“ (15 min vorher, auch beim Anmelden mitten im Countdown),
 * „erinnerung“ (10, 5, 1 min; minuten), „live“ (jetzt), „laeuft“ (Anmeldung während des Live-Gangs). Danach trennt der Server (4503) → Willkommensseite ?grund=update.
 * updateJetzt(): derselbe Stand mit frischem rest (ms, nach der Uhr des Servers) – fürs sekundengenaue Herunterzählen. sperre: keine neuen Instanzen mehr. */
export interface UpdateStand { stufe: "countdown" | "erinnerung" | "live" | "laeuft"; um: number; rest: number; text: string; minuten?: number; sperre: boolean; versatz: number }
let updateLetzt: UpdateStand | null = null;
export function updateJetzt(): UpdateStand | null { if (!updateLetzt) return null; const rest = Math.max(0, updateLetzt.um - (Date.now() + updateLetzt.versatz));
  return { ...updateLetzt, rest, sperre: updateLetzt.sperre || rest <= 10 * 60 * 1000 }; }
/** #207 Nias Salon: neues Aussehen gegen Splitter (der Server prüft Nähe, Preis und Aussehen) */
export function salonBitten(aussehen: unknown): void { stelleMelden(); senden({ t: "salon", aussehen }); }
export function faehreFahren(id: string): void { stelleMelden(); senden({ t: "faehre", id }); }
/** Schiffslinien (Ausgabe 2): am Kapitän die Ziele erfragen (der Hafen gilt dann als besucht) oder zu einem Hafen fahren */
export function schiffFragen(tat: "ziele" | "fahren", nach?: string): void { stelleMelden(); senden({ t: "schiff", tat, ...(nach ? { nach } : {}) }); }
export function krautBitten(tat: "start" | "stop" | "tau", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "kraut", tat, ...(id ? { id } : {}) }); }
export function pflanzeBitten(tat: "start" | "stop", id?: string): void { if (tat === "start") stelleMelden(); senden({ t: "pflanze", tat, ...(id ? { id } : {}) }); }
export function handwerkBitten(tat: "start" | "glut" | "stop", rezept?: string, menge?: number): void { if (tat === "start") stelleMelden(); senden({ t: "handwerk", tat, ...(rezept ? { rezept } : {}), ...(menge ? { menge } : {}) }); }
/** Beten an einer heilenden Stelle (shared/heilstellen.ts) – der Server prüft Schalter, Abstand und Abklingzeit */
export function betenBitten(): void { stelleMelden(); senden({ t: "beten" }); }
export function questDing(id: string, wo?: { x: number; y: number }): void { stelleMelden(); senden({ t: "qding", id, ...(wo ? { x: wo.x, y: wo.y } : {}) }); }
export function untersuchtMelden(typ: string, wo?: { x: number; y: number }): void { stelleMelden(); senden({ t: "untersucht", typ, ...(wo ? { x: wo.x, y: wo.y } : {}) }); }
/** Gespräch beginnen – vorher die genaue Stelle melden (sonst kennt der Server nach schnellem Hinlaufen nur eine ältere und sagt „Geh näher heran“) */
export function rede(npc: string): void { stelleMelden(); senden({ t: "rede", npc }); }
/** Die genaue eigene Stelle sofort melden – vor allem, wobei der Server den Abstand prüft (Reden, Fällen, Abbauen, Werken, Questdinge) */
function stelleMelden(): void { if (posZuletzt) { senden(posZuletzt); gesendet = { ...gesendet, t: performance.now() }; } }
export function antworte(npc: string, a: string): void { senden({ t: "antwort", npc, a }); }
export function dialogZu(): void { senden({ t: "dialogzu" }); }
/** Questbelohnung: die Skill-XP auf dem Gerät nachtragen (der Server hat sie schon gutgeschrieben) und als Drops zeigen */
/** #77: „Okay“ im Abschlussfenster – den Lohn dieser Quest abholen (der Server bucht genau einmal und antwortet mit „abgeholt“) */
/** „Okay“ im Abschlussfenster; wahl: die gewählte Belohnung (#146, QuestDef.belohnung.wahl) – der Server prüft sie */
export function questAbholen(id: string, wahl?: string): void { senden(wahl ? { t: "abholen", id, wahl } : { t: "abholen", id }); }
/** #65: eine Handels-Nachricht an den Server (client/src/handel.ts) */
export function handelSenden(m: object): void { const t = (m as { tat?: string }).tat; if (t === "anfrage" || t === "annehmen_anfrage") stelleMelden(); senden({ t: "handel", ...m }); } /* erst die jüngste Stelle senden (wie beim Holzfällen, Bergbau …): wer gerade herangelaufen ist, stand für den Server sonst noch weiter weg – weltPos sendet gedrosselt („Geh näher an …“) */
function belohnungBuchen(b: Record<string, number>) { const x = skillsLesen(); for (const k of Object.keys(x) as (keyof typeof x)[]) x[k] += Math.max(0, Number(b[k]) || 0);
  xpDrops(skillsLesen()); skillsSchreiben(x); xpDrops(x); window.dispatchEvent(new CustomEvent("ez-skills"));
  chatSystem(`Belohnung: ${Object.entries(b).filter(([, n]) => n > 0).map(([k, n]) => `+${n} ${SKILL_NAME[k as keyof typeof SKILL_NAME] || k}`).join(", ")}.`); }
/* ---------- Gegenstände am Boden (der Server schickt, was man sieht) ---------- */
export interface BodenDing { i: number; g: string; n: number; x: number; y: number; /** A3: gehört zu diesem Todeshaufen */ h?: number }
let bodenJetzt: BodenDing[] = [];
/** Was man in dieser Region am Boden sieht (Weltfelder) */
export const bodenListe = (): BodenDing[] => bodenJetzt;
/** Aufheben bitten (der Server prüft Sichtbarkeit, Abstand und Platz im Rucksack) */
export function aufheben(id: number | number[], wo?: { x: number; y: number }): void { senden({ ...(Array.isArray(id) ? { t: "aufheben", ids: id } : { t: "aufheben", id }), ...(wo ? { x: wo.x, y: wo.y } : {}) }); }
/** Eigene Position melden (gedrosselt: bei Bewegung höchstens 6-mal je Sekunde, sonst alle 2 Sekunden) */
let posZuletzt: Record<string, unknown> | null = null; /* die jüngste Stelle, auch wenn sie (gedrosselt) noch nicht gesendet wurde */
export function weltPos(x: number, y: number, blick: number, laeuft: boolean, wx?: number, wy?: number): void { const j = performance.now(), g = gesendet, l = laeuft ? 1 : 0; /* wx, wy: Weltfelder – der Server merkt sich die Stelle fürs nächste Anmelden */
  if (l) arbeitMelden(null); const w = arbeitJetzt(), wk = arbeitKey(); /* #67: was der Held gerade tut (wer läuft, arbeitet nicht) */
  posZuletzt = { t: "pos", x, y, b: blick, l, ...(wx !== undefined && wy !== undefined ? { wx: Math.round(wx * 100) / 100, wy: Math.round(wy * 100) / 100 } : {}), ...(w ? { w } : {}) };
  if ((Math.hypot(x - g.x, y - g.y) > 2 || l !== g.l) && j - g.t > 160 || j - g.t > 2000 || (wk !== (g.w || "") && j - g.t > 160)) { gesendet = { x, y, t: j, l, w: wk }; senden(posZuletzt); } }
export function weltLeben(lp: number, max: number): void { senden({ t: "leben", lp, max }); }
/** Helden wechseln – nur in der Waldmark (der Server prüft das) */
export function weltHeld(held: string): void { heldMerken(held); senden({ t: "held", held }); }

/* ---------- Der aktive Held: einer je Spieler, auch ohne Konto lokal gemerkt ---------- */
export function lokalerHeld(): string { try { const h = localStorage.getItem("ez_held") || ""; if (HELDEN[h]) return h; const t = JSON.parse(localStorage.getItem("ez_team") || "null"); if (t && HELDEN[t.held]) return t.held; } catch { /* privat */ } return HELDENREIHE[0]; }
function heldMerken(h: string) { if (!HELDEN[h]) return; try { localStorage.setItem("ez_held", h); localStorage.setItem("ez_team", JSON.stringify({ held: h, mit: [] })); } catch { /* privat */ } }

/* ---------- Chat ---------- */
const NAMEN: Record<string, string> = { alle: "Alle", oeffentlich: "Öffentlich", gruppe: "Gruppe", system: "System" };
let reiter = "alle";
export function chatSystem(text: string): void { chatDazu({ kanal: "system", text, zeit: Date.now() }); }
function chatDazu(m: (typeof nachrichten)[number]) { nachrichten.push(m); if (nachrichten.length > 120) nachrichten.shift(); zeichnen(); }
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
function zeichnen() { const liste = document.querySelector("#ez-chat .liste"); if (!liste) return;
  const zeige = nachrichten.filter((m) => reiter === "alle" || m.kanal === reiter);
  liste.innerHTML = zeige.slice(-60).map((m) => { const d = new Date(m.zeit), z = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    return `<p class="k-${m.kanal}"><time>[${z}]</time> ${m.kanal === "fluestern" ? `<b><a class="cn" data-cn="${esc(m.von || "")}">${esc(m.von || "")}</a> → <a class="cn" data-cn="${esc(m.an || "")}">${esc(m.an || "")}</a>:</b> ` : m.von ? `<b><a class="cn" data-cn="${esc(m.von)}" data-ci="${m.i ?? ""}">${esc(m.von)}</a>:</b> ` : ""}${esc(m.text)}</p>`; }).join("") || `<p class="leer">Noch keine Nachrichten.</p>`;
  liste.scrollTop = liste.scrollHeight; }
/** Das Chatfenster (unten in der Mitte); auf dem Handy einklappbar */
export function chatAnzeigen(): void {
  if (document.getElementById("ez-chat")) return; const c = document.createElement("div"); c.id = "ez-chat"; c.className = "ez-chat";
  c.innerHTML = `<div class="reiter">${Object.entries(NAMEN).map(([k, v]) => `<button type="button" data-k="${k}" class="${k === reiter ? "an" : ""}">${v}</button>`).join("")}<button type="button" class="klapp" aria-label="Chat ein- oder ausklappen">▾</button></div>
    <div class="liste" aria-live="polite"></div><form class="eingabe"><select aria-label="Kanal"><option value="oeffentlich">Öffentlich</option><option value="gruppe">Gruppe</option></select><input type="text" maxlength="160" placeholder="Nachricht eingeben …" autocomplete="off"><button type="submit" aria-label="Senden">➤</button></form>`;
  document.body.appendChild(c); for (const ev of ["keydown", "keyup", "pointerdown"]) c.addEventListener(ev, (e) => e.stopPropagation()); /* Tippen steuert nicht den Helden */
  (c.querySelector(".liste") as HTMLElement).addEventListener("click", (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>("a.cn"); if (!a) return; const n = a.dataset.cn || ""; if (!n || (ich && n === ich.name)) return;
    const d = fremde.find((x) => (a.dataset.ci ? x.i === Number(a.dataset.ci) : false) || x.n === n); if (d) spielerKarte(d, () => {}); else namenKarte(n); }); /* Namen im Chat antippen: Spielerkarte (Flüstern, Freund hinzufügen) */
  c.querySelectorAll<HTMLButtonElement>(".reiter button[data-k]").forEach((b) => b.onclick = () => { reiter = b.dataset.k as string; c.querySelectorAll(".reiter button").forEach((x) => x.classList.toggle("an", x === b)); zeichnen(); });
  (c.querySelector(".klapp") as HTMLElement).onclick = () => c.classList.toggle("zu");
  if (window.matchMedia("(max-width: 700px), (max-height: 500px)").matches) c.classList.add("zu");
  const f = c.querySelector("form") as HTMLFormElement, inp = c.querySelector("input") as HTMLInputElement, sel = c.querySelector("select") as HTMLSelectElement;
  f.onsubmit = (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; if (!ws || ws.readyState !== 1) { chatSystem("Nicht verbunden – Nachricht nicht gesendet."); return; } if (ich && ich.gast) { chatSystem("Zum Schreiben brauchst du ein Konto (Menü → Anmelden)."); return; }
    if (sel.value === "fluestern" && fluesterZiel) senden(fluesterZiel.id > 0 ? { t: "chat", kanal: "fluestern", an: fluesterZiel.id, text: t } : { t: "chat", kanal: "fluestern", anName: fluesterZiel.name, text: t }); /* Freunde: per Name, überall in der Welt */ else senden({ t: "chat", kanal: sel.value === "gruppe" ? "gruppe" : "oeffentlich", text: t }); inp.value = ""; };
  window.addEventListener("keydown", (e) => { if (e.key === "Enter" && document.activeElement !== inp && !(e.target instanceof HTMLInputElement)) { c.classList.remove("zu"); inp.focus(); } });
  zeichnen(); }

/** Flüstern: die nächste Nachricht geht nur an diesen Spieler (Auswahl im Chat bleibt, bis man sie umstellt); id 0 = Freund per Name */
let fluesterZiel: { id: number; name: string } | null = null;
export function fluestern(id: number, name: string): void { chatAnzeigen(); fluesterZiel = { id, name }; const c = document.getElementById("ez-chat"); if (!c) return; c.classList.remove("zu");
  const sel = c.querySelector("select") as HTMLSelectElement; let o = sel.querySelector('option[value="fluestern"]') as HTMLOptionElement | null; if (!o) { o = document.createElement("option"); o.value = "fluestern"; sel.appendChild(o); }
  o.textContent = "→ " + name; sel.value = "fluestern"; (c.querySelector("input") as HTMLInputElement).focus(); }

/* ---------- Spielerkarte und Spielerliste ---------- */
const $t = (s: string) => document.querySelector(s) as HTMLElement;
export function tafelZeigen(klasse: string, html: string, zu: () => void): HTMLElement { const f = $t("#ez-konto"); f.hidden = false;
  const schliessen = () => { removeEventListener("keydown", esc2, true); f.hidden = true; f.innerHTML = ""; f.onclick = null; zu(); };
  const esc2 = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); schliessen(); } }; addEventListener("keydown", esc2, true);
  f.innerHTML = `<div class="tafel ${klasse}"><i class="ecke a"></i><i class="ecke b"></i><i class="ecke c"></i><i class="ecke d"></i><button type="button" class="schliessen" data-t="zu" aria-label="Schließen">✕</button>${html}</div>`;
  f.onpointerdown = (e) => e.stopPropagation(); f.onkeydown = (e) => e.stopPropagation(); f.onkeyup = (e) => e.stopPropagation();
  f.onclick = (e) => { const t = (e.target as HTMLElement).closest("[data-t]") as HTMLElement | null; if (e.target === f || (t && t.dataset.t === "zu")) { schliessen(); return; } if (t && t.dataset.t === "fl") { const id = Number(t.dataset.id), n = t.dataset.n || ""; schliessen(); fluestern(id, n); } if (t && t.dataset.t === "freund") { const n = t.dataset.n || ""; schliessen(); void freundHinzufuegen(n).then((x) => { if (x) chatSystem(x); }); return; } if (t && t.dataset.t === "block") { const n = t.dataset.n || ""; schliessen(); blockieren(n, !blockiert.has(n)); return; }
    if (t && t.dataset.t === "melden") { const n = t.dataset.n || ""; schliessen(); meldenFenster(n); return; }
    if (t && t.dataset.t === "karte") { schliessen(); const d = fremde.find((x) => x.i === Number(t.dataset.id)); if (d) spielerKarte(d, zu); } };
  return f; }
/* ---------- Schutz im Chat: blockieren und melden ---------- */
/** Blockierte Spieler (Namen): liegen auf dem Gerät; der Server bekommt die Liste und stellt deren Nachrichten nicht mehr zu */
const BLOCK_SCHLUESSEL = "rift_blockiert";
const blockiert = new Set<string>(((): string[] => { try { const a = JSON.parse(localStorage.getItem(BLOCK_SCHLUESSEL) || "[]"); return Array.isArray(a) ? a.map(String).slice(0, 300) : []; } catch { return []; } })());
export function istBlockiert(n: string): boolean { return blockiert.has(n); }
export function blockierteNamen(): string[] { return [...blockiert].sort((a, b) => a.localeCompare(b)); }
export function blockieren(n: string, an: boolean): void { if (!n) return; if (an) blockiert.add(n); else blockiert.delete(n);
  try { localStorage.setItem(BLOCK_SCHLUESSEL, JSON.stringify([...blockiert])); } catch { /* privat */ }
  senden({ t: "blockiert", namen: [...blockiert] });
  if (an) { for (let k = nachrichten.length - 1; k >= 0; k--) if (nachrichten[k].von === n && nachrichten[k].kanal !== "system") nachrichten.splice(k, 1); }
  chatSystem(an ? `${n} ist blockiert – du siehst keine Nachrichten mehr von ${n}. Aufheben: Einstellungen → Blockierte Spieler.` : `${n} ist nicht mehr blockiert.`); }
/** Die zwei Knöpfe unter jeder Spielerkarte */
function schutzKnoepfe(n: string): string { if (!ich || ich.gast || n === ich.name) return "";
  return `<div class="reihe schutz"><button type="button" class="leise" data-t="block" data-n="${esc(n)}">${blockiert.has(n) ? "Nicht mehr blockieren" : "Blockieren"}</button><button type="button" class="leise warn" data-t="melden" data-n="${esc(n)}">Melden</button></div>`; }
const GRUENDE = ["Beleidigung oder Belästigung", "Hassrede oder Drohung", "Anstößige Inhalte", "Spam oder Werbung", "Betrug", "Anstößiger Name", "Sonstiges"];
/** Einen Spieler melden: Grund, eigene Worte, seine letzten Chatzeilen gehen mit; die Meldung landet im Admin-Bereich (Nachrichten) */
function meldenFenster(n: string): void {
  const f = tafelZeigen("melden", `<h2>${esc(n)} melden</h2><div class="zier"></div><p class="klein">Wir prüfen jede Meldung. Seine letzten Chat-Nachrichten werden mitgeschickt.</p>
    <form class="meldung"><label>Grund<select name="grund">${GRUENDE.map((g) => `<option>${g}</option>`).join("")}</select></label>
    <label>Was ist passiert? (freiwillig)<textarea name="text" maxlength="500" rows="3" placeholder="Kurz beschreiben …"></textarea></label>
    <label class="haken"><input type="checkbox" name="block" checked> ${esc(n)} auch blockieren</label>
    <div class="reihe"><button type="submit" class="haupt">Meldung senden</button><button type="button" data-t="zu">Abbrechen</button></div><p class="klein status" aria-live="polite"></p></form>`, () => {});
  const form = f.querySelector("form.meldung") as HTMLFormElement, st = f.querySelector(".status") as HTMLElement;
  form.onsubmit = (e) => { e.preventDefault(); e.stopPropagation(); const fd = new FormData(form), grund = String(fd.get("grund") || ""), eigen = String(fd.get("text") || "").trim().slice(0, 500), auch = fd.get("block") === "on";
    const zeilen = nachrichten.filter((m) => m.von === n && m.kanal !== "system").slice(-20).map((m) => ({ zeit: new Date(m.zeit).toISOString(), kanal: m.kanal, text: m.text }));
    const knopf = form.querySelector('button[type="submit"]') as HTMLButtonElement; knopf.disabled = true; st.textContent = "Wird gesendet …";
    kontoRpc("rpg_feedback_send", { p_art: "feedback", p_text: `Spielermeldung: ${n} – ${grund}${eigen ? ": " + eigen : ""}`, p_kontext: { meldung: true, gemeldet: n, grund, ort: ich ? ich.ort : "", chat: zeilen } })
      .then(() => { if (auch && !blockiert.has(n)) blockieren(n, true); chatSystem(`Danke – deine Meldung über ${n} ist eingegangen.`); (f.querySelector('[data-t="zu"]') as HTMLElement).click(); })
      .catch((x: Error) => { knopf.disabled = false; st.textContent = (x && x.message) || "Senden hat nicht geklappt. Versuch es gleich noch einmal."; }); }; }
/** Ein Name aus dem Chat, dessen Spieler nicht hier ist: Flüstern und Freund hinzufügen */
function namenKarte(n: string): void { const darf = Boolean(ich && !ich.gast);
  tafelZeigen("spieler", `<div class="skopf"><div><h2>${esc(n)}</h2><small>nicht hier in der Nähe</small></div></div><div class="zier"></div>
    <div class="reihe">${darf ? `<button type="button" class="haupt" data-t="fl" data-id="0" data-n="${esc(n)}">Flüstern</button><button type="button" data-t="freund" data-n="${esc(n)}">Freund hinzufügen</button>` : `<p class="klein">Dafür brauchst du ein Konto.</p>`}</div>${schutzKnoepfe(n)}`, () => {}); }
/** Ein anderer Spieler angeklickt: Name, Held, Stufe – Flüstern und Freund hinzufügen */
export function spielerKarte(d: Fremder, zu: () => void): void { const D = HELDEN[d.h] || HELDEN.schildwaechter, gast = !d.s, darf = !gast && Boolean(ich && !ich.gast);
  tafelZeigen("spieler", `<div class="skopf"><img src="../${D.bild}" alt=""><div><h2>${esc(d.n)}</h2><small>${gast ? "Gast" : `Stufe ${d.s}`} · ${D.name}, ${D.klasse}</small></div></div><div class="zier"></div>
    ${d.max ? `<p class="klein">Leben ${d.lp} / ${d.max}</p>` : ""}<div class="reihe">${darf ? `<button type="button" class="haupt" data-t="fl" data-id="${d.i}" data-n="${esc(d.n)}">Flüstern</button><button type="button" data-t="freund" data-n="${esc(d.n)}">Freund hinzufügen</button>` : `<p class="klein">${gast ? "Gäste können keine Nachrichten empfangen." : "Zum Flüstern brauchst du ein Konto."}</p>`}</div>${gast ? "" : schutzKnoepfe(d.n)}`, zu); }
/** Wer ist hier? Alle Spieler am Ort, mit Held und Stufe */
export function spielerListe(zu: () => void): void {
  const ichZeile = ich ? `<li class="ich"><img src="../${(HELDEN[ich.held] || HELDEN.schildwaechter).bild}" alt=""><b>${esc(ich.name)}</b><small>${ich.gast ? "Gast" : "Lv " + ich.stufe} · ${(HELDEN[ich.held] || HELDEN.schildwaechter).name} (du)</small></li>` : "";
  const zeilen = fremde.map((d) => `<li><button type="button" data-t="karte" data-id="${d.i}"><img src="../${(HELDEN[d.h] || HELDEN.schildwaechter).bild}" alt=""><b>${esc(d.n)}</b><small>${d.s ? "St. " + d.s : "Gast"} · ${(HELDEN[d.h] || HELDEN.schildwaechter).name}</small></button></li>`).join("");
  tafelZeigen("spielerliste", `<h2>Spieler hier</h2><div class="zier"></div><p class="klein">${ws ? `${fremde.length + (ich ? 1 : 0)} hier · ${Math.max(online, fremde.length + 1)} in den Splitterlanden unterwegs` : "Nicht mit dem Spielserver verbunden."}</p><ul class="sliste">${ichZeile}${zeilen || (ws ? `<li class="leer">Gerade niemand außer dir.</li>` : "")}</ul>`, zu); }

/* ---------- Sprechblasen über den Köpfen ---------- */
/** Eine Sprechblase, die einem Punkt folgt (wo: Bildschirmkoordinaten der Szene, jeden Frame neu) und nach einigen Sekunden verschwindet */
export function sprechblase(scene: Phaser.Scene, wo: () => { x: number; y: number } | null, text: string): void {
  const t = text.length > 60 ? text.slice(0, 58) + "…" : text, b = scene.add.text(0, 0, t, { fontFamily: "Inter, sans-serif", fontSize: "13px", color: "#2a2014", backgroundColor: "#f3e6c4", padding: { x: 8, y: 5 }, wordWrap: { width: 190 }, align: "center" }).setOrigin(0.5, 1).setResolution(2).setDepth(99990);
  const alt = (scene as unknown as { __blasen?: Phaser.GameObjects.Text[] }).__blasen || []; (scene as unknown as { __blasen: Phaser.GameObjects.Text[] }).__blasen = alt;
  const folge = () => { const p = wo(); if (!p) { weg(); return; } b.setPosition(p.x, p.y); }; const weg = () => { scene.events.off("update", folge); b.destroy(); const i = alt.indexOf(b); if (i >= 0) alt.splice(i, 1); };
  folge(); scene.events.on("update", folge); alt.push(b); scene.time.delayedCall(Math.min(9000, 3500 + t.length * 60), weg); }

/* ---------- Andere Spieler in einer Szene ---------- */
/** Alle Heldenbilder laden (für Mitspieler) – im preload einer Szene aufrufen */
export function heldenLaden(scene: Phaser.Scene): void { for (const k of HELDENREIHE) { const D = HELDEN[k]; if (D.figur && !scene.textures.exists("figur-" + k)) scene.load.image("figur-" + k, "../" + D.figur); if (D.lauf && !scene.textures.exists("lauf-" + k)) scene.load.spritesheet("lauf-" + k, "../" + D.lauf, { frameWidth: 176, frameHeight: 176 }); } }
interface Figur { sp: Phaser.GameObjects.Sprite; nm: Phaser.GameObjects.Text; lb: Phaser.GameObjects.Graphics; d: Fremder; x: number; y: number; laeuft: boolean; held: string; a: string }
/** Mitspieler darstellen: f = Bildmaßstab der Szenenkoordinaten, gross = Körperhöhe am Bildschirm, tiefe = Zeichentiefe zu einer y-Koordinate */
export class Mitspieler {
  figuren = new Map<number, Figur>();
  constructor(private scene: Phaser.Scene, private o: { f: number; gross: number; tiefe: (y: number) => number; auslassen?: (name: string) => boolean; karte?: { breit: number; hoch: number }; /** Verschiebung in Bildpunkten (offene Welt: Ursprung der Region) */ versatz?: { x: number; y: number } }) {}
  /** Welcher Mitspieler liegt unter dem Zeiger? (Liste der getroffenen Objekte, z. B. aus input.hitTestPointer) */
  unter(treffer: Phaser.GameObjects.GameObject[]): Fremder | null { for (const f of this.figuren.values()) if (treffer.includes(f.sp)) return f.d; return null; }
  /** Sprechblase über einem Mitspieler */
  blase(id: number, text: string): void { const f = this.figuren.get(id); if (!f) return; sprechblase(this.scene, () => (this.figuren.get(id) === f ? { x: f.sp.x, y: f.sp.y - this.o.gross - 30 } : null), text); }
  liste(l: Fremder[]): void { const da = new Set<number>();
    for (const d of l) { if (this.o.auslassen && this.o.auslassen(d.n)) continue; da.add(d.i); let f = this.figuren.get(d.i);
      if (!f || f.held !== d.h || f.a !== (d.a ? aussehenSchluessel(d.a) : "")) { if (f) this.weg(d.i); f = this.neu(d); } f.d = d; }
    for (const id of [...this.figuren.keys()]) if (!da.has(id)) this.weg(id); }
  weg(id: number): void { const f = this.figuren.get(id); if (!f) return; f.sp.destroy(); f.nm.destroy(); f.lb.destroy(); this.figuren.delete(id); const u = document.querySelector(`#ez-karte u[data-sp="${id}"]`); if (u) u.remove(); }
  private neu(d: Fremder): Figur { const D = HELDEN[d.h] || HELDEN.schildwaechter, fu = D.fuss || [0.5, 0.94], s = this.scene;
    const v = this.o.versatz || { x: 0, y: 0 }, eigen = d.a ? heldPruefen(d.a) : null, sp = heldenFigur(s, d.x * this.o.f + v.x, d.y * this.o.f + v.y, d.h, this.o.gross, undefined, eigen).setOrigin(fu[0], fu[1]); sp.setScale(this.o.gross * (D.gross || 1) / sp.height); sp.setInteractive({ useHandCursor: true });
    const nm = s.add.text(0, 0, "", { fontFamily: "Cinzel, Georgia, serif", fontSize: "14px", color: "#f3e3b5", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5, 1).setResolution(2).setDepth(99980);
    if (D.lauf && !s.anims.exists("lauf-" + d.h)) s.anims.create({ key: "lauf-" + d.h, frames: s.anims.generateFrameNumbers("lauf-" + d.h, {}), frameRate: 11, repeat: -1 });
    const f: Figur = { sp, nm, lb: s.add.graphics().setDepth(99979), d, x: d.x, y: d.y, laeuft: false, held: d.h, a: eigen ? aussehenSchluessel(eigen) : "" }; this.figuren.set(d.i, f); return f; }
  /** Jeden Frame: weich zur gemeldeten Stelle, Namensschild mit Stufe, Lebensbalken wenn verletzt oder im Kampf */
  schritt(dt: number): void { for (const f of this.figuren.values()) { const d = f.d, D = HELDEN[f.held] || HELDEN.schildwaechter, k = Math.min(1, dt * 10);
    f.x += (d.x - f.x) * k; f.y += (d.y - f.y) * k; const v = this.o.versatz || { x: 0, y: 0 }, x = f.x * this.o.f + v.x, y = f.y * this.o.f + v.y, g = this.o.gross;
    f.sp.setPosition(x, y + 3).setDepth(this.o.tiefe(f.y)); richten(f.sp, Math.cos(d.b), Math.sin(d.b)); if (Math.abs(Math.cos(d.b)) > 0.25) f.sp.setFlipX(Math.cos(d.b) < 0);
    const l = Boolean(d.l); if (l !== f.laeuft && D.lauf) { f.laeuft = l; if (l) { const L = D.laufMass || [0.5, 0.946, 0.91]; f.sp.play("lauf-" + f.held); f.sp.setOrigin(L[0], L[1]).setScale(g / (L[2] * 176)); } else { const fu = D.fuss || [0.5, 0.94]; f.sp.stop(); f.sp.setTexture("figur-" + f.held); f.sp.setOrigin(fu[0], fu[1]).setScale(g * (D.gross || 1) / f.sp.height); } }
    const text = d.s ? `${d.n} · Lv ${d.s}` : d.n; if (f.nm.text !== text) f.nm.setText(text); f.nm.setPosition(x, y - g - 12);
    if (this.o.karte) { let u = document.querySelector(`#ez-karte u[data-sp="${d.i}"]`) as HTMLElement | null; const k = document.getElementById("ez-karte"); if (!u && k) { u = document.createElement("u"); u.className = "freund"; u.dataset.sp = String(d.i); k.appendChild(u); }
      if (u) { u.title = d.n; u.style.left = (100 * f.x / this.o.karte.breit) + "%"; u.style.top = (100 * f.y / this.o.karte.hoch) + "%"; } }
    f.lb.clear(); if (d.max && d.lp !== undefined) { const w = 54, a = Math.max(0, Math.min(1, d.lp / d.max)); f.lb.fillStyle(0x000000, 0.7).fillRect(x - w / 2 - 1, y - g - 10, w + 2, 7).fillStyle(a > 0.5 ? 0x5fc35a : a > 0.25 ? 0xe0b040 : 0xd04a3a, 1).fillRect(x - w / 2, y - g - 9, w * a, 5); } } }
}
/* Für Prüfungen im Browser */
(window as unknown as Record<string, unknown>).EZW = { ich: () => ich, chat: () => nachrichten.slice(), held: weltHeld, spieler: weltSpieler };
