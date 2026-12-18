/*
 * Riftmere – Hingehen und Handeln als Server-Auftrag (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teile 1 und 2):
 *  – Teil 1 ohne Server: Standplatz im Raum (Werkbank Osthof von allen Seiten), Ankunft führt „dann“ aus, Stillstand = „versperrt“,
 *    selbst laufen beendet ohne Text, Kampf bricht ab, zu lange bricht ab – jede Absage mit Text
 *  – Teil 2 mit dem Spielserver (localhost:8932): schon da → „da“ und Dialog; nicht in der Kampfwelt / unbekannt / fremde Nachricht → „ab“ mit Text
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/auftrag.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import fs from "node:fs";
const datei = join(tmpdir(), `riftmere-auftrag-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/auftrag.ts"; export { standplatz } from "./shared/standplatz.ts"; export { WERKSTAETTEN, versperrt, werkstattErreichbar } from "./shared/handwerk.ts"; export { schalterSicht } from "./shared/bank.ts"; import "./server/src/holz.ts"; import "./server/src/kraeuter.ts"; export { HOLZBAEUME } from "./shared/holz.ts"; export { KRAUTSTELLEN } from "./shared/kraeuter.ts"; export { nebenan } from "./shared/nebenan.ts";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const A = await import(datei); fs.unlinkSync(datei);
let f0 = 0; const check0 = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f0++; };

console.log("\nStandplatz (Teil 2)");
{ const W = A.WERKSTAETTEN.find((w) => w.id === "werkbank_osthof");
  const st = [[-6, 0], [6, 0], [0, -6], [0, 6]].map(([dx, dy]) => A.standplatz(W, W.x + dx, W.y + dy));
  check0(st.every((p) => p && !A.versperrt(Math.floor(p.x), Math.floor(p.y)) && A.werkstattErreichbar(p.x, p.y, W) && A.schalterSicht(p.x, p.y, W)), `Werkbank Osthof: von allen vier Seiten ein Platz im Raum (${st.map((p) => p && p.x + "|" + p.y).join(", ")})`); }
check0(A.SERVER_KANN.includes("auftrag"), "Merkmal „auftrag“ für das hallo");
{ const L = A.zielStelle({ art: "laden", id: "waffen" }), p = A.standplatz(L, 6480, 6440); check0(p && p.x === L.vor[0] && p.y === L.vor[1], `Laden „waffen“: der Kundenplatz vor dem Tresen, nicht hinter ihm (${p && p.x + "|" + p.y})`); }
check0(A.zielStelle({ art: "npc", id: "wenzel" }) && A.zielStelle({ art: "laden", id: "waffen" }).vor && A.zielStelle({ art: "station", id: "werkbank_osthof" }) && !A.zielStelle({ art: "npc", id: "gibtsnicht" }), "Ziele: Figur, Laden (mit Stehplatz), Station; Unbekanntes: null");

console.log("\nSammelstellen (Godot-Spiel 17.12.)");
{ const B = A.HOLZBAEUME.find((b) => !A.versperrt(Math.floor(b.x), Math.floor(b.y) - 1) || !A.versperrt(Math.floor(b.x) + 1, Math.floor(b.y))), Z = A.zielStelle({ art: "sammel", id: B.id }, "holz"), P = Z && A.standplatz(Z, B.x + 5, B.y + 5);
  check0(P && A.nebenan(P.x, P.y, B.x, B.y) && !A.versperrt(Math.floor(P.x), Math.floor(P.y)), `Baum ${B.id}: Standplatz auf einem der vier Nachbarfelder (${P && P.x + "|" + P.y})`);
  const K = A.KRAUTSTELLEN[0], ZK = A.zielStelle({ art: "sammel", id: K.id }, "kraut"), PK = ZK && A.standplatz(ZK, K.x + 6, K.y);
  check0(PK && Math.hypot(PK.x - K.x, PK.y - K.y) <= A.SAMMEL_STAND_MAX + 1e-9, `Kraut ${K.id}: Standplatz höchstens ${A.SAMMEL_STAND_MAX} Felder entfernt (${PK && Math.hypot(PK.x - K.x, PK.y - K.y).toFixed(2)})`);
  check0(!A.zielStelle({ art: "sammel", id: B.id }) && !A.zielStelle({ art: "sammel", id: "gibtsnicht" }, "holz"), "ohne Beruf oder unbekannte Stelle: kein Ziel"); }

console.log("\nAblauf (Teil 1, ohne Server)");
{ const gesendet = [], emits = []; let kampf = false, lauf = "ok";
  const H = A.auftragEinrichten({ senden: (s, m) => gesendet.push(m), laufen: () => lauf, imKampf: () => kampf });
  const S = (x, y) => ({ nutzer: "u", wx: x, wy: y, ws: { emit: (ev, d) => emits.push(JSON.parse(String(d))) } });
  const W = A.WERKSTAETTEN.find((w) => w.id === "werkbank_osthof"), dann = { t: "handwerk", tat: "start", rezept: "x", n: 1 };
  let s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann });
  const u = gesendet.at(-1); check0(u.phase === "unterwegs" && typeof u.x === "number" && H.laeuft(s), "fern: „unterwegs“ mit Standplatz");
  s.wx = u.x; s.wy = u.y; H.takt(); { const d = gesendet.at(-1); check0(d.phase === "da" && d.x === u.x && d.zx === W.x && d.zy === W.y && emits.at(-1).t === "handwerk" && !H.laeuft(s), "angekommen: „da“ mit Endstelle und Blickziel, dann die Nachricht wie von der App"); }
  s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); H.takt(Date.now() + A.AUFTRAG_STILL_MS + 500);
  check0(gesendet.at(-1).phase === "ab" && gesendet.at(-1).text === A.TEXT.weg, "steht still: „ab“ mit „Der Weg ist versperrt.“");
  s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); H.stop("u"); check0(gesendet.at(-1).phase === "ab" && !gesendet.at(-1).text && !H.laeuft(s), "selbst laufen: „ab“ ohne Text");
  s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); kampf = true; H.takt(); check0(gesendet.at(-1).text === A.TEXT.kampf, "Kampf beginnt: „ab“ mit „Du kämpfst gerade.“"); kampf = false;
  s = S(W.x - 8, W.y); lauf = "weg"; H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); check0(gesendet.at(-1).text === A.TEXT.weg, "kein Weg: sofort „ab“ mit Text"); lauf = "ok";
  s = S(W.x - 14, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); let x = s.wx; const t0 = Date.now();
  for (let k = 1; k * 1000 <= A.AUFTRAG_MAX_MS + 2000; k++) { s.wx = (x += 0.12); H.takt(t0 + k * 1000); } check0(gesendet.at(-1).text === A.TEXT.zeit, `zu lange unterwegs: „ab“ mit Text`);
  s = S(W.x - 93, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); { const u = gesendet.at(-1), t1 = Date.now(); let k = 0;
    for (; k <= 60; k++) { s.wx = Math.min(u.x, W.x - 93 + 2 * k); H.takt(t1 + k * 1000); if (!H.laeuft(s)) break; } check0(gesendet.at(-1).phase === "da" && k > 45, `weiter Weg (93 Felder, 2 Felder/s): „da“ nach ${k} s, nicht nach 45 s abgebrochen`); }
  s = S(W.x - 8, W.y); { const n = emits.length; H.auftrag(s, { ziel: { art: "laden", id: "waffen" } }); const st = gesendet.at(-1); check0(st.phase === "unterwegs" && H.laeuft(s), "ohne „dann“ (Laden, Kontor): nur hinlaufen");
    s.wx = st.x; s.wy = st.y; H.takt(); const d = gesendet.at(-1); check0(d.phase === "da" && emits.length === n && !H.laeuft(s) && A.SERVER_KANN.includes("auftrag_ohne_dann"), "ohne „dann“: „da“ ohne weitere Nachricht (die App öffnet ihr Fenster), Merkmal auftrag_ohne_dann"); }
  s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); { const u = gesendet.at(-1), t1 = Date.now();
    for (let k = 1; k <= 8; k++) { s.wx = u.x + 1 + (k % 2 ? 0.2 : -0.2); s.wy = u.y; H.takt(t1 + k * 500); } const d = gesendet.at(-1); check0(d.phase === "da" && !H.laeuft(s), "Ruckeln knapp vor dem Platz (1 Feld): nach kurzer Zeit „da“ statt endlos warten (Fund Laden)"); }
  s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann }); { const t1 = Date.now();
    for (let k = 1; k <= 8; k++) { s.wx = W.x - 8 + (k % 2 ? 0.3 : -0.3); H.takt(t1 + k * 500); } check0(gesendet.at(-1).text === A.TEXT.weg, "Ruckeln weit weg: „versperrt“ (Bewegung ohne Fortschritt zählt nicht)"); }
  s = S(W.x - 8, W.y); H.auftrag(s, { ziel: { art: "station", id: "werkbank_osthof" }, dann: { t: "admin_teleport", id: "x" } }); check0(gesendet.at(-1).phase === "ab" && gesendet.at(-1).text === A.TEXT.nicht, "fremde Nachricht als „dann“: abgelehnt"); }

/* ───── mit dem Spielserver ───── */
const { starte, roh } = await import("./questwelt.mjs");
const W = await starte({ sb: 8931, srv: 8932, helden: { kai: roh() } });
const { check, spieler, sende, schlaf, warte } = W; if (f0) check(false, `${f0} Fehler im Teil ohne Server`);
const s = await spieler("kai", "osthof"); await warte(s, (m) => m.t === "inventar");
check((s.msgs.ich || []).some((m) => Array.isArray(m.kann) && m.kann.includes("auftrag")), "Welt-Verbindung: „ich“ trägt kann mit „auftrag“");
console.log("\nMit dem Spielserver");
{ const Z = A.zielStelle({ art: "npc", id: "odo" }), P = A.standplatz(Z, Z.x + 2, Z.y + 2); sende(s, { t: "pos", x: 0, y: 0, wx: P.x, wy: P.y }); await schlaf(200);
  sende(s, { t: "auftrag", ziel: { art: "npc", id: "odo" }, dann: { t: "rede", npc: "odo" } });
  const a = await warte(s, (m) => m.t === "auftrag", 3000), d = await warte(s, (m) => m.t === "dialog" && m.npc === "odo", 3000);
  check(a && a.phase === "da" && d && Array.isArray(d.zeilen), `schon am Platz: „da“ und Odo spricht (${a && a.phase})`); }
{ sende(s, { t: "pos", x: 0, y: 0, wx: 6480, wy: 6440 }); await schlaf(200); sende(s, { t: "auftrag", ziel: { art: "npc", id: "odo" }, dann: { t: "rede", npc: "odo" } });
  const a = await warte(s, (m) => m.t === "auftrag", 3000); check(a && a.phase === "ab" && a.text, `weit weg, nicht in der Kampfwelt: „ab“ mit Text („${a && a.text}“)`); }
{ sende(s, { t: "auftrag", ziel: { art: "npc", id: "gibtsnicht" }, dann: { t: "rede", npc: "gibtsnicht" } }); const a = await warte(s, (m) => m.t === "auftrag", 3000); check(a && a.phase === "ab" && a.text === A.TEXT.unbekannt, "unbekanntes Ziel: „ab“ mit Text"); }
s.ws.close(); await schlaf(300);
W.ende("Server-Auftrag");
