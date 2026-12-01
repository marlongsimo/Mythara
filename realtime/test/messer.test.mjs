/*
 * Riftmere – #221 Messer: Schnitzen und Spannen im Rucksack (server/src/handwerk.ts, shared/handwerk.ts), ohne Server-Verbindung:
 *  – Messer + Stamm → ungespannter Bogen / Armbrustschaft (das Messer bleibt), Teil + Sehne → Waffe; je 2 Ticks; Menge (so viele wie gewünscht und da)
 *  – ohne Messer: abgelehnt; Messer unterwegs weg: Abbruch „werkzeug“
 *  – nur im Stehen: wer losgeht, bricht ab (kleines Wackeln durch Rundung nicht)
 *  – XP: Schnitzen + Spannen = Werkbank in einem Schritt
 *  – Messer auf Stamm (rucksackRezepte): alle Schnitzereien aus diesem Stamm zur Wahl
 * Den Gegenstand „messer“ trägt die Integration ein – fehlt er noch, legt der Test ihn zum Prüfen selbst an.
 * Aufruf: node test/messer.test.mjs
 */
process.env.ANKERHOLM = "0"; process.env.HANDWERK_TICK_MS = "10"; process.env.HANDWERK_GLUT = "0";
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "messer.gebaut.mjs");
await build({ stdin: { contents: `export * as H from "../server/src/handwerk.ts"; export * as I from "../server/src/inventar.ts"; export { GEGENSTAENDE } from "../shared/gegenstaende.ts"; export { REZEPTE, rezept, rucksackRezepte, MESSER } from "../shared/handwerk.ts";`, resolveDir: HIER, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { H, I, GEGENSTAENDE, REZEPTE, rezept, rucksackRezepte, MESSER } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };
const echt = Boolean(GEGENSTAENDE[MESSER]); if (!echt) GEGENSTAENDE[MESSER] = { id: MESSER, name: "Messer", art: "Werkzeug", seltenheit: "anfaenger" };
console.log(`\nMesser (${echt ? "Gegenstand eingetragen" : "Gegenstand fehlt noch – für den Test angelegt"})`);
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const nachrichten = []; H.handwerkEinrichten({ sb, senden: (s, m) => nachrichten.push({ s, ...m }) });
const laden = async (u, rucksack) => { DB[u] = { waffe: "bogen", quests: { x: 1 }, inventar: { angelegt: {}, rucksack, v: 3, berufe: { handwerk: 400_000 } } }; return I.inventarLaden(sb, u); };
let uhr = Date.now() + 1000; const takt = (n = 1) => { for (let k = 0; k < n; k++) { uhr += 1000; H.handwerkTakt(uhr); } };
const stopp = (s) => nachrichten.filter((m) => m.s === s && m.tat === "stop").pop();
const TEIL = "ungespannt_mondkurzbogen_gewoehnlich", BOGEN = "mondkurzbogen_gewoehnlich", SPANNEN = BOGEN + "_spannen";

console.log("\nRezepte");
{ const t = rezept(TEIL), sp = rezept(SPANNEN), w = rezept(BOGEN);
  check(t && t.station === "hand" && t.werkzeug === MESSER && t.ticks === 2 && t.zutaten.length === 1 && t.zutaten[0].g[0] === "stamm_tanne" && t.zutaten[0].n === 2, "Schnitzen im Rucksack: Messer (Werkzeug) + 2 Tannenstämme, 2 Ticks");
  check(sp && sp.station === "hand" && !sp.werkzeug && sp.ticks === 2 && sp.ergebnis === BOGEN, "Spannen im Rucksack: Teil + Sehne, kein Werkzeug, 2 Ticks");
  check(w && w.station === "werkbank" && !w.werkzeug && w.zutaten.some((z) => z.g[0] === "bogensehne") && t.xp + sp.xp === w.xp, `Werkbank: ein Schritt, XP = Schnitzen + Spannen (${t.xp} + ${sp.xp} = ${w.xp})`);
  const wahl = rucksackRezepte(MESSER, "stamm_tanne").map((r) => r.ergebnis);
  check(wahl.includes(TEIL) && wahl.includes("ungespannt_mondlangbogen_gewoehnlich") && wahl.includes("schaft_sternarmbrust_gewoehnlich") && wahl.every((g) => /^ungespannt_|^schaft_/.test(g)), `Messer auf Tannenstamm: ${wahl.length} Schnitzereien zur Wahl`);
  check(rucksackRezepte("bogensehne", TEIL).map((r) => r.id).join() === SPANNEN && rucksackRezepte("stamm_tanne", "stamm_tanne").length === 0, "Sehne auf ungespannten Bogen: genau das Spannen"); }

console.log("\nSchnitzen und Spannen");
{ await laden("anna", [MESSER, ...Array(5).fill("stamm_tanne"), { g: "bogensehne", n: 1 }]); const s = { nutzer: "anna", gast: false, wx: 100.5, wy: 100.5 }, xp0 = I.berufXp("anna", "handwerk");
  check(H.handwerkStart(s, TEIL, 5) === null, "Start: Menge 5 gewünscht");
  takt(4); const fertig = nachrichten.filter((m) => m.s === s && m.tat === "fertig").length;
  check(I.anzahlVon("anna", TEIL) === 2 && I.anzahlVon("anna", "stamm_tanne") === 1 && I.anzahlVon("anna", MESSER) === 1 && fertig === 2 && stopp(s) && stopp(s).grund === "zutaten", `zwei geschnitzt (5 Stämme reichen für 2), dann Ende „zutaten“; das Messer bleibt (${fertig} fertig)`);
  check(I.berufXp("anna", "handwerk") === xp0 + 2 * rezept(TEIL).xp, "XP je geschnitztem Stück");
  check(H.handwerkStart(s, SPANNEN, 3) === null, "Spannen: Menge 3 gewünscht"); takt(3);
  check(I.anzahlVon("anna", BOGEN) === 1 && I.anzahlVon("anna", TEIL) === 1 && I.anzahlVon("anna", "bogensehne") === 0 && stopp(s).grund === "zutaten", "eine Sehne: ein Bogen, dann Ende (nichts verloren)");
  check(I.berufXp("anna", "handwerk") === xp0 + 2 * rezept(TEIL).xp + rezept(SPANNEN).xp, "XP fürs Spannen"); }

console.log("\nOhne Messer");
{ await laden("ben", ["stamm_tanne", "stamm_tanne"]); const s = { nutzer: "ben", gast: false, wx: 50.5, wy: 50.5 };
  check(H.handwerkStart(s, TEIL, 1) === "Du brauchst ein Messer im Rucksack.", "ohne Messer: „Du brauchst ein Messer im Rucksack.“");
  await laden("cara", [MESSER, "stamm_tanne", "stamm_tanne", "stamm_tanne", "stamm_tanne"]); const c = { nutzer: "cara", gast: false, wx: 60.5, wy: 60.5 };
  check(H.handwerkStart(c, TEIL, 2) === null && I.abgeben(sb, "cara", MESSER), "Start, dann das Messer weggegeben"); takt(1);
  check(stopp(c) && stopp(c).grund === "werkzeug" && I.anzahlVon("cara", "stamm_tanne") === 4 && I.anzahlVon("cara", TEIL) === 0, "Messer weg: Abbruch „werkzeug“, nichts verbraucht"); }

console.log("\nNur im Stehen");
{ await laden("dora", [MESSER, ...Array(6).fill("stamm_tanne")]); const s = { nutzer: "dora", gast: false, wx: 70.5, wy: 70.5 };
  H.handwerkStart(s, TEIL, 3); s.wx += 0.2; takt(1);
  check(I.anzahlVon("dora", TEIL) === 1 && H.handwerkAktiv(s) === TEIL, "kleines Wackeln (0,2 Felder): es geht weiter");
  s.wx += 2; takt(1);
  check(stopp(s) && stopp(s).grund === "bewegt" && I.anzahlVon("dora", TEIL) === 1 && I.anzahlVon("dora", "stamm_tanne") === 4 && !H.handwerkAktiv(s), "losgegangen: Abbruch „bewegt“, das angefangene Stück verbraucht nichts");
  check(!REZEPTE.some((r) => r.station !== "hand" && r.werkzeug === MESSER), "das Messer braucht nur das Schnitzen im Rucksack, keine Werkstatt"); }

console.log(f ? `\n#221 Messer: ${f} FEHLER` : "\n#221 Messer: alles in Ordnung"); process.exit(f ? 1 : 0);
