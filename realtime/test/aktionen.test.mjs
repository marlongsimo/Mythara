/*
 * Riftmere – Aktionsmenü vom Server (Auftrag des Nutzers 17.12., Teil 2; Format von Godot-Spiel).
 * Ohne Server: Figur → „Sprechen“ als Auftrag; Reise-Schmuck → je Ziel „Nach … reisen“ als Nachricht „schmuck“; Unbekanntes → leer (App-Rückfall);
 * eine Wahl gilt nur aus dem zuletzt gezeigten Menü. Mit dem Spielserver (localhost:8946): Ring der Waage im Rucksack → Reiseziele, Wahl → Antwort „schmuck“.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/aktionen.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import fs from "node:fs";
const datei = join(tmpdir(), `riftmere-aktionen-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../server/src/aktionen.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const A = await import(datei); fs.unlinkSync(datei);
let f0 = 0; const check0 = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f0++; };
console.log("\nOhne Server");
{ const r = A.aktionenFuer({ art: "figur", id: "odo" }, null);
  check0(r.liste.length === 1 && r.liste[0].id === "reden" && r.liste[0].tun.auftrag.dann.t === "rede" && r.liste[0].tun.auftrag.ziel.art === "npc", "Figur: „Sprechen“ als Auftrag (hingehen, dann rede)"); }
{ const inv = { angelegt: { ring: "ring_waage" }, angelegtD: { ring: { reise: 3 } }, rucksack: ["hafenanhaenger"] };
  const r = A.aktionenFuer({ art: "ding", id: "ring", platz: "ausruestung" }, inv), k = A.aktionenFuer({ art: "ding", id: "0", platz: "rucksack" }, inv);
  check0(r.liste.length === 2 && r.liste.every((a) => a.tun.nachricht.t === "schmuck" && a.tun.nachricht.platz === "ring") && /3\/5/.test(r.kopf), `Ring der Waage angelegt: zwei Reiseziele, Kopf mit Ladungen („${r.kopf}“)`);
  check0(k.liste.length === 1 && k.liste[0].tun.nachricht.fach === 0 && /Kielmund/.test(k.liste[0].text), "Hafenanhänger im Rucksack: Reise nach Kielmund (fach)"); }
{ const n = A.aktionenFuer({ art: "npc", id: "odo" }, null).liste; check0(n.length === 1 && n[0].id === "reden" && n[0].haupt === true && A.zielPruefen({ art: "npc", id: 7 }).id === "7", "„npc“ wie „figur“ (Format der App), Sprechen ist die Hauptaktion (haupt), id als Text"); }
check0(!A.aktionenFuer({ art: "bank", id: "x" }, null).liste.length && A.zielPruefen({ art: "bank", id: "x" }), "„bank“ angenommen, leere Liste (Bankfenster öffnet die App)");
check0(!A.aktionenFuer({ art: "gegner", id: "x" }, null).liste.length && !A.aktionenFuer({ art: "figur", id: "gibtsnicht" }, null).liste.length && !A.zielPruefen({ art: "boese", id: "x" }), "Unbekanntes: leere Liste (die App nimmt ihr eigenes Menü)");
{ const gesendet = [], nachrichten = [], auftraege = [], s = {}; const H = A.aktionenEinrichten({ senden: (x, m) => gesendet.push(m), inv: () => ({ angelegt: {}, rucksack: ["hafenanhaenger"] }), nachricht: (x, m) => nachrichten.push(m), auftrag: (x, a) => auftraege.push(a) });
  H.frage(s, { ziel: { art: "ding", id: "0", platz: "rucksack" } }); const m = gesendet.at(-1);
  check0(m.t === "aktionen" && m.liste.length === 1 && !("tun" in m.liste[0]), "Antwort {t:\"aktionen\", ziel, kopf, liste:[{id, text, sym}]} – ohne Innereien");
  H.wahl(s, { ziel: { art: "ding", id: "0", platz: "rucksack" }, id: m.liste[0].id }); check0(nachrichten.at(-1)?.t === "schmuck" && nachrichten.at(-1).ziel === "kielmund", "Wahl: der Server schickt „schmuck“ an sich selbst");
  H.wahl(s, { ziel: { art: "ding", id: "1", platz: "rucksack" }, id: m.liste[0].id }); check0(gesendet.at(-1).t === "aktion" && gesendet.at(-1).ok === false && nachrichten.length === 1, "Wahl zu einem anderen Ziel als dem gezeigten: abgelehnt");
  H.frage(s, { ziel: { art: "figur", id: "odo" } }); H.wahl(s, { ziel: { art: "figur", id: "odo" }, id: "reden" }); check0(auftraege.at(-1)?.dann.t === "rede", "Figur: Wahl startet den Auftrag"); }

const { starte, starkerHeld } = await import("./questwelt.mjs");
const W = await starte({ sb: 8945, srv: 8946, helden: { kai: starkerHeld({ rucksack: [{ g: "ring_waage", n: 1, d: { reise: 2 } }] }) }, env: { SCHMUCK: "an" } });
const { check, spieler, sende, schlaf, warte } = W; if (f0) check(false, `${f0} Fehler im Teil ohne Server`);
const s = await spieler("kai", "osthof"); await warte(s, (m) => m.t === "inventar"); await schlaf(300);
console.log("\nMit dem Spielserver");
check((s.msgs.ich || []).some((m) => Array.isArray(m.kann) && m.kann.includes("aktionen")), "kann enthält „aktionen“");
{ const fach = s.inv.rucksack.findIndex((x) => x && (x === "ring_waage" || x.g === "ring_waage")); sende(s, { t: "aktionen", ziel: { art: "ding", id: String(fach), platz: "rucksack" } });
  const a = await warte(s, (m) => m.t === "aktionen", 3000); check(a && a.liste.length === 2 && a.liste.every((x) => x.id.startsWith("reise:")), `Ring der Waage im Rucksack: ${a && a.liste.map((x) => x.text.split(" |")[0]).join(", ")}`);
  sende(s, { t: "aktion", ziel: { art: "ding", id: String(fach), platz: "rucksack" }, id: a.liste[0].id }); const r = await warte(s, (m) => m.t === "schmuck", 3000);
  check(r && typeof r.ok === "boolean", `Wahl: der Server antwortet wie auf „schmuck“ (${r && (r.ok ? "Reise" : r.text)})`); }
{ sende(s, { t: "aktionen", ziel: { art: "gegner", id: "x" } }); const a = await warte(s, (m) => m.t === "aktionen", 3000); check(a && Array.isArray(a.liste) && a.liste.length === 0, "nichts bekannt: leere Liste"); }
s.ws.close(); await schlaf(300);
W.ende("Aktionsmenü");
