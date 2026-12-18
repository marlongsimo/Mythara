/*
 * Riftmere – jeder ansprechbare NPC sagt IMMER etwas (Regel des Nutzers 16.12., Hotfix Build 114):
 *  – Dialoge tragen zeilen, antworten und name zusätzlich auf oberster Ebene (die App liest sie dort; unter „dialog“ bleiben sie fürs Web)
 *  – keine Questfigur (o. Ä.): ein kurzer Dialog mit „Auf Wiedersehen.“ statt „Hier ist niemand.“; zu weit weg bleibt Chatzeile + Ende
 * Echter Spielserver (localhost:8878), nachgebildete Supabase (localhost:8877).
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/npc-antwort.test.mjs
 */
import { starte, roh } from "./questwelt.mjs";
const W = await starte({ sb: 8877, srv: 8878, helden: { kai: roh() } });
const { check, spieler, sende, schlaf, warte } = W;
const s = await spieler("kai", "osthof"); await warte(s, (m) => m.t === "inventar");
const rede = async (npc, wo) => { if (wo) { sende(s, { t: "pos", x: 0, y: 0, wx: wo[0], wy: wo[1] }); await schlaf(150); } s.chat = []; sende(s, { t: "rede", npc }); return warte(s, (m) => m.t === "dialog" && m.npc === npc, 3000); };
/* Questfigur in der Nähe (Stelle vom Client: der Test läuft mit POSITION_APP wie alle Server-Tests) */
{ const d = await rede("odo", [6546.5, 6442.5]);
  check(d && Array.isArray(d.zeilen) && d.zeilen.length > 0 && Array.isArray(d.antworten) && d.antworten.length > 0 && typeof d.name === "string" && d.name.length > 0, `Odo: zeilen, antworten und name stehen oben (${d && d.name}: „${d && d.zeilen && d.zeilen[0].text.slice(0, 50)}…“)`);
  check(d && d.dialog && JSON.stringify(d.dialog.zeilen) === JSON.stringify(d.zeilen), "…und weiter unter „dialog“ (Web)"); }
/* zu weit weg: auch dann ein kurzes Gespräch (Leitstelle 16.12., Build 114: in JEDEM Fall) */
{ const d = await rede("till", [6448, 6437.5]);
  check(d && !d.ende && Array.isArray(d.zeilen) && /näher/.test(d.zeilen[0].text) && d.antworten.length === 1 && !s.chat.length, "zu weit weg: kurzer Satz „Komm ein Stück näher …“ statt Chatzeile"); }
/* Ersatz-Dialog: „Auf Wiedersehen.“ schließt */
{ const d = await rede("kontor_steinhag_vorsteher"); sende(s, { t: "antwort", npc: "kontor_steinhag_vorsteher", a: "tschuess" }); const e = await warte(s, (m) => m.t === "dialog" && m.npc === "kontor_steinhag_vorsteher" && m !== d, 3000);
  check(d && d.zeilen && e && e.ende === true && !s.chat.length, "„Auf Wiedersehen.“ schließt den Ersatz-Dialog, ohne Chatzeile"); }
/* keine Questfigur (z. B. ein Händler ohne Quest): allgemeiner Satz */
{ const d = await rede("kontor_sandwaage_vorsteher");
  check(d && d.zeilen && d.zeilen.length === 1 && d.zeilen[0].text.length > 10 && d.antworten[0].id === "tschuess", `NPC ohne Quest: allgemeiner Satz („${d && d.zeilen && d.zeilen[0].text}“)`); }
s.ws.close(); await schlaf(300);
W.ende("NPC antwortet immer");
