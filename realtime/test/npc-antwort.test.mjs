/*
 * Riftmere – jeder ansprechbare NPC sagt IMMER etwas (Regel des Nutzers 16.12., Hotfix Build 114):
 *  – Dialoge tragen zeilen, antworten und name zusätzlich auf oberster Ebene (die App liest sie dort; unter „dialog“ bleiben sie fürs Web)
 *  – lehnt der Questmotor ab (zu weit weg, keine Questfigur), kommt ein kurzer Dialog mit „Auf Wiedersehen.“ statt nur einer Chatzeile; dessen Abschied schließt
 * Echter Spielserver (localhost:8878), nachgebildete Supabase (localhost:8877).
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/npc-antwort.test.mjs
 */
import { starte, roh } from "./questwelt.mjs";
const W = await starte({ sb: 8877, srv: 8878, helden: { kai: roh() } });
const { check, spieler, sende, schlaf, warte } = W;
const s = await spieler("kai", "osthof"); await warte(s, (m) => m.t === "inventar");
const rede = async (npc, wo) => { if (wo) { sende(s, { t: "pos", x: 0, y: 0, wx: wo[0], wy: wo[1] }); await schlaf(150); } s.chat = []; sende(s, { t: "rede", npc }); return warte(s, (m) => m.t === "dialog" && m.npc === npc, 3000); };
/* Questfigur in der Nähe (POSITION_APP: Stelle vom Client; ohne: der Held steht, wo er steht – dann kommt der Ersatz-Dialog) */
{ const d = await rede("odo", [6546.5, 6442.5]);
  check(d && Array.isArray(d.zeilen) && d.zeilen.length > 0 && Array.isArray(d.antworten) && d.antworten.length > 0 && typeof d.name === "string" && d.name.length > 0, `Odo: zeilen, antworten und name stehen oben (${d && d.name}: „${d && d.zeilen && d.zeilen[0].text.slice(0, 50)}…“)`);
  check(d && d.dialog && JSON.stringify(d.dialog.zeilen) === JSON.stringify(d.zeilen), "…und weiter unter „dialog“ (Web)"); }
/* zu weit weg: trotzdem ein Dialog */
{ const d = await rede("till", [6448, 6437.5]);
  check(d && !d.ende && d.zeilen && d.zeilen.length === 1 && d.antworten.length === 1 && d.antworten[0].id === "tschuess" && d.name === "Till Mahler", `zu weit weg: Till sagt trotzdem etwas („${d && d.zeilen && d.zeilen[0].text}“)`);
  check(!s.chat.length, "keine nackte Chatzeile statt des Dialogs");
  sende(s, { t: "antwort", npc: "till", a: "tschuess" }); const e = await warte(s, (m) => m.t === "dialog" && m.npc === "till", 3000);
  check(e && e.ende === true, "„Auf Wiedersehen.“ schließt den Ersatz-Dialog"); }
/* keine Questfigur (z. B. ein Händler ohne Quest): allgemeiner Satz */
{ const d = await rede("kontor_sandwaage_vorsteher");
  check(d && d.zeilen && d.zeilen.length === 1 && d.zeilen[0].text.length > 10 && d.antworten[0].id === "tschuess", `NPC ohne Quest: allgemeiner Satz („${d && d.zeilen && d.zeilen[0].text}“)`); }
s.ws.close(); await schlaf(300);
W.ende("NPC antwortet immer");
