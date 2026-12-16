/*
 * Riftmere – Sicherheitsprüfung 16.12. (kleine Bugfixes): mitten im Kampf keine Bank, kein Verkauf, kein Heim-Teleport und keine „abreise“ ohne Reiseziel
 * des Servers (der Held bleibt in der Welt); „ablegen“ nur mit echten Plätzen. Echter Spielserver (localhost:8858), nachgebildete Supabase (localhost:8857),
 * Kampf mit einem Mooshocker am Moosrain (passiv, der Held greift an).
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/sicherheit-kampf.test.mjs
 */
import { starte, roh } from "./questwelt.mjs";
const kai = { ...roh(), inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [{ g: "splitter", n: 100 }, "kleiner_heiltrank"], v: 2 } };
const W = await starte({ sb: 8857, srv: 8858, helden: { kai }, env: { HEIM_KAMPF_RUHE_MS: "3000" } }); /* Nutzer 16.12.: 15 s nach dem Kampf – im Test 3 s */
const { check, spieler, sende, schlaf, warte, kampf } = W;
const s = await spieler("kai", "waldmark"); await warte(s, (m) => m.t === "inventar");
/* ablegen mit einem Namen aus dem Objekt-Prototyp: abgelehnt, nichts im Rucksack */
const vorher = JSON.stringify(s.inv.rucksack); s.chat = [];
sende(s, { t: "inv", tat: "ablegen", platz: "constructor" }); await schlaf(400);
check(s.chat.some((t) => /nichts angelegt/.test(t)) && JSON.stringify(s.inv.rucksack) === vorher, "ablegen „constructor“: abgelehnt, Rucksack unverändert");
/* Kampf am Moosrain */
const z = await kampf("kai", 6576, 6418);
check(z && z.w.some((w) => w[1] === 1), "Held in der Kampfwelt");
const ich = () => z.w.find((w) => w[1] === 1), moos = () => z.w.filter((w) => w[2] === "mooshocker" && !w[10]).sort((a, b) => Math.hypot(a[4] - ich()[4], a[5] - ich()[5]) - Math.hypot(b[4] - ich()[4], b[5] - ich()[5]))[0];
let imKampf = false;
for (let i = 0; i < 100 && !imKampf; i++) { const m = moos(); if (m) z.ws.send(JSON.stringify({ t: "ziel", id: m[0] })); await schlaf(200); imKampf = z.ev.some((e) => e.a === "hieb" || e.a === "schaden"); }
check(imKampf, "Kampf mit einem Mooshocker begonnen");
/* Bank am Schalter der Waldmark (Stelle vom Client gemeldet): im Kampf abgelehnt */
sende(s, { t: "pos", x: 0, y: 0, wx: 6457.6, wy: 6427.1 }); await schlaf(150); s.chat = [];
sende(s, { t: "bank", tat: "alles", was: "rucksack" }); await schlaf(400);
check(s.chat.some((t) => /Mitten im Kampf/.test(t)) && !(s.inv.bank && s.inv.bank.length), "Bank im Kampf: „Mitten im Kampf geht das nicht.“, nichts eingezahlt");
s.chat = []; sende(s, { t: "verkaufen", laden: "x", fach: 1 }); await schlaf(300);
check(s.chat.some((t) => /Mitten im Kampf/.test(t)), "Verkaufen im Kampf: abgelehnt");
/* Heim-Teleport im Kampf */
sende(s, { t: "teleport" }); const tp = await warte(s, (m) => m.t === "teleport");
check(tp && tp.ok === false && tp.kampf === true && tp.rest > 0 && tp.rest <= 3000 && /noch im Kampf – in \d+ s/.test(tp.text || ""), `Heim-Teleport im Kampf: abgelehnt mit Restzeit (${tp && tp.rest} ms, „${tp && tp.text}“)`);
/* abreise im Kampf: der Held bleibt */
const id = ich() && ich()[0]; z.ws.send(JSON.stringify({ t: "abreise" })); await schlaf(1200);
check(id && z.ws.readyState === 1 && z.w.some((w) => w[0] === id && w[1] === 1 && !w[10]), "abreise im Kampf: der Held bleibt in der Welt");
/* nach dem Kampf: erst nach der Ruhezeit (Nutzer 16.12.: 15 s, hier 3 s), immer – auch ohne Kampf-Sperre der Etappe */
z.ws.close(); await schlaf(500);
const antworten = []; for (let i = 0; i < 20; i++) { sende(s, { t: "teleport" }); const a = await warte(s, (m) => m.t === "teleport"); antworten.push(a); if (a && a.ok) break; await schlaf(800); }
const ok = antworten.findIndex((a) => a && a.ok), davor = antworten.slice(0, ok);
check(ok > 0 && davor.every((a) => a && a.kampf === true && a.rest > 0 && a.rest <= 3000) && davor.some((a) => a.rest < 3000), `nach dem Kampf erst gesperrt, Restzeit läuft ab (${davor.map((a) => a && a.rest).join(", ")} ms)`);
check(ok > 0, "nach der Ruhezeit: der Heim-Teleport geht");
s.ws.close(); await schlaf(300);
W.ende("Sicherheit im Kampf");
