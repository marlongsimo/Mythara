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
const datei2 = join(tmpdir(), `riftmere-aktionen-f-${process.pid}.mjs`); await build({ entryPoints: [new URL("../server/src/fenster.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei2, logLevel: "error" });
let f0 = 0; const check0 = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f0++; };
console.log("\nOhne Server");
{ const r = A.aktionenFuer({ art: "figur", id: "odo" }, null);
  check0(r.liste.length === 1 && r.liste[0].id === "reden" && r.liste[0].tun.auftrag.dann.t === "rede" && r.liste[0].tun.auftrag.ziel.art === "npc", "Figur: „Sprechen“ als Auftrag (hingehen, dann rede)"); }
{ const inv = { angelegt: { ring: "ring_waage" }, angelegtD: { ring: { reise: 3 } }, rucksack: ["hafenanhaenger"] };
  const r = A.aktionenFuer({ art: "ding", id: "ring", platz: "ausruestung" }, inv), k = A.aktionenFuer({ art: "ding", id: "0", platz: "rucksack" }, inv);
  check0(r.liste.length === 3 && r.liste.at(-1).id === "info" && r.liste.slice(0, 2).every((a) => a.tun.nachricht.t === "schmuck" && a.tun.nachricht.platz === "ring") && /3\/5/.test(r.kopf), `Ring der Waage angelegt: zwei Reiseziele, Kopf mit Ladungen („${r.kopf}“)`);
  check0(k.liste.length === 2 && k.liste[0].tun.nachricht.fach === 0 && /Kielmund/.test(k.liste[0].text), "Hafenanhänger im Rucksack: Reise nach Kielmund (fach)"); }
{ const n = A.aktionenFuer({ art: "npc", id: "odo" }, null).liste; check0(n.length === 1 && n[0].id === "reden" && n[0].haupt === true && A.zielPruefen({ art: "npc", id: 7 }).id === "7", "„npc“ wie „figur“ (Format der App), Sprechen ist die Hauptaktion (haupt), id als Text"); }
check0(!A.aktionenFuer({ art: "bank", id: "x" }, null).liste.length && A.zielPruefen({ art: "bank", id: "x" }), "„bank“ angenommen, leere Liste (Bankfenster öffnet die App)");
check0(!A.aktionenFuer({ art: "gegner", id: "x" }, null).liste.length && !A.aktionenFuer({ art: "figur", id: "gibtsnicht" }, null).liste.length && !A.zielPruefen({ art: "boese", id: "x" }), "Unbekanntes: leere Liste (die App nimmt ihr eigenes Menü)");
{ const gesendet = [], nachrichten = [], auftraege = [], s = {}; const H = A.aktionenEinrichten({ senden: (x, m) => gesendet.push(m), inv: () => ({ angelegt: {}, rucksack: ["hafenanhaenger"] }), nachricht: (x, m) => nachrichten.push(m), auftrag: (x, a) => auftraege.push(a) });
  H.frage(s, { ziel: { art: "ding", id: "0", platz: "rucksack" } }); const m = gesendet.at(-1);
  check0(m.t === "aktionen" && m.liste.length === 2 && !("tun" in m.liste[0]), "Antwort {t:\"aktionen\", ziel, kopf, liste:[{id, text, sym}]} – ohne Innereien");
  H.wahl(s, { ziel: { art: "ding", id: "0", platz: "rucksack" }, id: m.liste[0].id }); check0(nachrichten.at(-1)?.t === "schmuck" && nachrichten.at(-1).ziel === "kielmund", "Wahl: der Server schickt „schmuck“ an sich selbst");
  H.wahl(s, { ziel: { art: "ding", id: "1", platz: "rucksack" }, id: m.liste[0].id }); check0(gesendet.at(-1).t === "aktion" && gesendet.at(-1).ok === false && nachrichten.length === 1, "Wahl zu einem anderen Ziel als dem gezeigten: abgelehnt");
  H.frage(s, { ziel: { art: "figur", id: "odo" } }); H.wahl(s, { ziel: { art: "figur", id: "odo" }, id: "reden" }); check0(auftraege.at(-1)?.dann.t === "rede", "Figur: Wahl startet den Auftrag"); }
console.log("\nAlle Zielarten (Format Godot-Spiel 18.12., aktionen_alle)");
{ const st = A.zielPruefen({ art: "stelle", x: 6440.5, y: 6436 }), ka = A.zielPruefen({ art: "karte", x: 10, y: 20, punkt: "Osthof" }), ob = A.zielPruefen({ art: "objekt", typ: "wegstein", id: "6440,6436" }), sp = A.zielPruefen({ art: "spieler", id: 42, name: "Kai" });
  check0(st && st.id === "6440.5,6436" && st.x === 6440.5 && ka && ka.punkt === "Osthof" && ob && ob.typ === "wegstein" && sp && sp.id === "42" && sp.name === "Kai", "stelle/karte (id = „x,y“), objekt mit typ, spieler mit name: angenommen, Felder bleiben");
  check0([st, ka, ob, sp].every((z) => Array.isArray(A.aktionenFuer(z, null).liste)) && !A.zielPruefen({ art: "stelle" }) && !A.zielPruefen({ art: "karte", x: "a", y: 1 }), "jede Zielart bekommt eine Liste (heute leer = eigenes Menü); kaputte Stellen: abgelehnt");
  const m = A.aktionenFuer({ art: "ding", id: "eidschwert", platz: "markt" }, null), h = A.zielPruefen({ art: "ding", id: "3", platz: "handel" });
  check0(m.liste.length === 1 && m.liste[0].id === "info" && h && h.platz === "handel" && Array.isArray(A.aktionenFuer(h, null).liste), "Marktangebot (platz markt): Info; Handelsfach (platz handel): angenommen"); }
console.log("\nGegenstand-Info (18.12.)");
{ const inv = { angelegt: { waffe: "eidschwert_episch" }, rucksack: ["heiltrank", { g: "echoschneide", d: { ladungen: 12 } }], bank: [["sternenszepter_mythisch", 1]] };
  const w = A.aktionenFuer({ art: "ding", id: "waffe", platz: "ausruestung" }, inv), r = A.aktionenFuer({ art: "ding", id: "0", platz: "rucksack" }, inv), e = A.aktionenFuer({ art: "ding", id: "1", platz: "rucksack" }, inv);
  const b = A.aktionenFuer({ art: "ding", id: "0", platz: "bank" }, inv), l = A.aktionenFuer({ art: "ding", id: "eidzweihaender", platz: "laden" }, null);
  check0([w, r, e, b].every((x) => x.liste.length === 1 && x.liste[0].id === "info" && x.liste[0].tun.fenster), "jeder Gegenstand (Ausrüstung, Rucksack, Bank): genau „Info“");
  const F = w.liste[0].tun.fenster, txt = JSON.stringify(F);
  check0(F.titel && /Episch · Einhandschwert \| Epic · One-handed sword/.test(txt) && /Angriffstempo \| Attack speed/.test(txt) && /4 Ticks \(2 s\)/.test(txt) && /Handelbar \| Tradeable/.test(txt) && F.teile.some((t) => t.art === "bild" && t.ding === "eidschwert_episch") && F.farbe === "#6f8cff", `Waffe: Titel in Seltenheitsfarbe, Seltenheit, Takt, Werte, handelbar, Bild (${F.titel})`);
  const E = JSON.stringify(e.liste[0].tun.fenster); check0(/Ladungen \| Charges","rechts":"12"/.test(E) && /nein \| no/.test(E) && /Nachhall|Geladen/.test(E), "Waffe mit Ladungen: Ladungen 12, geladen nicht handelbar, Passive");
  const RF = JSON.stringify(A.aktionenFuer({ art: "ding", id: "magierrobe_mythisch", platz: "laden" }, null).liste[0].tun.fenster);
  check0(/Verteidigung Magie \| Magic defence/.test(RF) && l.liste[0].id === "info" && !A.aktionenFuer({ art: "ding", id: "gibtsnicht", platz: "laden" }, null).liste.length, "Ladenware (platz laden): Info; Rüstung mit Abwehr Nah/Fern/Magie; Unbekanntes: nichts");
  const { fensterPruefen } = await import(datei2); check0([w, r, e, b, l].every((x) => typeof fensterPruefen(x.liste[0].tun.fenster) === "object"), "jedes Info-Fenster besteht die Prüfung der Server-Fenster (Bausteine, Längen)"); }

const { starte, starkerHeld } = await import("./questwelt.mjs");
const W = await starte({ sb: 8945, srv: 8946, helden: { kai: starkerHeld({ rucksack: [{ g: "ring_waage", n: 1, d: { reise: 2 } }] }) }, env: { SCHMUCK: "an" } });
const { check, spieler, sende, schlaf, warte } = W; if (f0) check(false, `${f0} Fehler im Teil ohne Server`);
const s = await spieler("kai", "osthof"); await warte(s, (m) => m.t === "inventar"); await schlaf(300);
console.log("\nMit dem Spielserver");
check((s.msgs.ich || []).some((m) => Array.isArray(m.kann) && m.kann.includes("aktionen") && m.kann.includes("aktionen_alle")), "kann enthält „aktionen“ und „aktionen_alle“");
{ const fach = s.inv.rucksack.findIndex((x) => x && (x === "ring_waage" || x.g === "ring_waage")); sende(s, { t: "aktionen", ziel: { art: "ding", id: String(fach), platz: "rucksack" } });
  const a = await warte(s, (m) => m.t === "aktionen", 3000); check(a && a.liste.length === 3 && a.liste.slice(0, 2).every((x) => x.id.startsWith("reise:")) && a.liste[2].id === "info", `Ring der Waage im Rucksack: ${a && a.liste.map((x) => x.text.split(" |")[0]).join(", ")}`);
  sende(s, { t: "aktion", ziel: { art: "ding", id: String(fach), platz: "rucksack" }, id: a.liste[0].id }); const r = await warte(s, (m) => m.t === "schmuck", 3000);
  check(r && typeof r.ok === "boolean", `Wahl: der Server antwortet wie auf „schmuck“ (${r && (r.ok ? "Reise" : r.text)})`); }
{ sende(s, { t: "aktionen", ziel: { art: "ding", id: "waffe", platz: "ausruestung" } }); const a = await warte(s, (m) => m.t === "aktionen" && m.ziel && m.ziel.id === "waffe", 3000);
  check(a && a.liste.some((x) => x.id === "info"), "angelegte Waffe: „Info“ im Menü");
  sende(s, { t: "aktion", ziel: { art: "ding", id: "waffe", platz: "ausruestung" }, id: "info" }); const f = await warte(s, (m) => m.t === "fenster" && String(m.id).startsWith("info_"), 3000);
  check(f && f.titel && Array.isArray(f.teile) && f.teile.some((t) => t.art === "liste"), `„Info“ öffnet das Server-Fenster (${f && f.titel})`); }
{ sende(s, { t: "aktionen", ziel: { art: "gegner", id: "x" } }); const a = await warte(s, (m) => m.t === "aktionen", 3000); check(a && Array.isArray(a.liste) && a.liste.length === 0, "nichts bekannt: leere Liste"); }
s.ws.close(); await schlaf(300);
W.ende("Aktionsmenü");
