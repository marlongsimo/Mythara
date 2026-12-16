/*
 * Riftmere – Lagerscheine (Etappe 1, ENTWURF, Schalter aus; shared/lagerschein.ts, server/src/inventar.ts), ohne Server-Verbindung:
 *  – Schein = Fach mit d.schein; stapelt in einem Fach, auch was sonst nicht stapelt; Stapelbares und Gebundenes wird kein Schein
 *  – nicht benutzbar: zählt nicht bei anzahlVon/hat/besitzt, abgeben nimmt ihn nicht, anlegen und trinken lehnen ab
 *  – tragen, handeln, Boden: bleibt Schein und stapelt; Bank: Einzahlen löst ihn auf (normales Bankfach)
 *  – Schalter aus: „als Lagerschein abheben“ gibt normale Gegenstände
 *  – Bestand bleibt gleich (nichts verloren, nichts doppelt)
 * Aufruf: node test/lagerschein.test.mjs
 */
process.env.ANKERHOLM = "0";
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "lagerschein.gebaut.mjs");
await build({ stdin: { contents: `export * as I from "../server/src/inventar.ts"; export * as L from "../shared/lagerschein.ts"; export { anzeigeName, RUCKSACK_PLAETZE } from "../shared/gegenstaende.ts";`, resolveDir: HIER, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { I, L, anzeigeName, RUCKSACK_PLAETZE } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };
const DB = {}, sb = async (pfad, init) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const laden = async (u, rucksack, extra = {}) => { DB[u] = { waffe: "schwert", quests: { x: 1 }, inventar: { angelegt: {}, rucksack, v: 3, ...extra } }; return I.inventarLaden(sb, u); };
const R = (u) => I.inventarVon(u).rucksack, S = { schein: true };
const bestand = (u) => { const m = {}, v = I.inventarVon(u), dazu = (g, n) => { if (g && n) m[g] = (m[g] || 0) + n; };
  for (const x of v.rucksack) if (x) dazu(typeof x === "string" ? x : x.g, typeof x === "string" ? 1 : x.n); for (const g of Object.values(v.angelegt)) dazu(g, 1); for (const [g, n] of v.bank || []) dazu(g, n); return m; };
const gleich = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => (a[k] || 0) === (b[k] || 0));

console.log("\nRegeln");
check(L.lagerscheinAn() === L.LAGERSCHEIN_AN && L.lagerscheinAn("an") === true && L.lagerscheinAn("aus") === false, `Schalter: ohne Umgebung wie ETAPPE1_AN (jetzt ${L.LAGERSCHEIN_AN ? "an" : "aus"}); LAGERSCHEIN=an/aus schlägt ihn`);
check(L.scheinMoeglich("erz_eisen") && L.scheinMoeglich("ritterschwert") && L.scheinMoeglich("fischsuppe"), "Erz, Waffe, Essen können Schein werden");
check(!L.scheinMoeglich("splitter") && !L.scheinMoeglich("heiltrank") && !L.scheinMoeglich("ritterschwert", { gebunden: true }) && !L.scheinMoeglich("eidschwert", { ladungen: 5 }) && !L.scheinMoeglich("wegstein"), "nicht: Splitter, Stapelbares (Tränke), Gebundenes, Geladenes, Questgegenstände");
check(anzeigeName("erz_eisen", S) === "Lagerschein: Eisenerz", `Name: „${anzeigeName("erz_eisen", S)}“`);

console.log("\nLaden und Stapeln");
{ await laden("a", [{ g: "erz_eisen", n: 40, d: S }, "erz_eisen", { g: "heiltrank", n: 3, d: S }, { g: "fischsuppe", n: 5, d: S }]); const r = R("a");
  check(r[0].n === 40 && r[0].d.schein && r[1] === "erz_eisen" && r[2].n === 3 && !r[2].d && r[3].n === 5 && r[3].d.schein, "40 Eisenerz als Schein in einem Fach; der Trank (stapelt ohnehin) verliert den Merker; 5 Fischsuppen als Schein");
  I.aufnehmen(sb, "a", "erz_eisen", 25, false, S); check(R("a")[0].n === 65 && R("a").filter(Boolean).length === 4, "weitere 25 als Schein: stapeln auf denselben Schein (65), kein neues Fach");
  I.aufnehmen(sb, "a", "erz_eisen", 1); check(R("a")[4] === "erz_eisen", "ein echtes Erz bleibt ein eigenes Fach (stapelt nicht mit dem Schein)"); }

console.log("\nNicht benutzbar");
{ await laden("b", [{ g: "erz_eisen", n: 10, d: S }, { g: "ritterschwert", n: 2, d: S }, { g: "fischsuppe", n: 3, d: S }, { g: "holzbeil_einfach", n: 1, d: S }]);
  check(I.anzahlVon("b", "erz_eisen") === 0 && !I.hat("b", "erz_eisen"), "Erz-Schein zählt nicht als Erz (Handwerk, Quest „bring 10 Erz“)");
  check(!I.abgeben(sb, "b", "erz_eisen") && R("b")[0].n === 10, "Questabgabe nimmt nichts vom Schein");
  check(/Lagerschein/.test(I.anlegen(sb, "b", 1) || "") && !I.inventarVon("b").angelegt.waffe, "Schwert-Schein lässt sich nicht anlegen");
  check(I.trankNehmen(sb, "b", 2) === null && R("b")[2].n === 3, "Fischsuppen-Schein lässt sich nicht essen");
  check(!I.besitzt("b").includes("holzbeil_einfach"), "Holzbeil-Schein ist kein Werkzeug"); }

console.log("\nHandel, Boden, Bank");
{ await laden("c", [{ g: "erz_eisen", n: 30, d: S }, { g: "splitter", n: 100 }]); await laden("d", [null, "ritterschwert", { g: "erz_eisen", n: 5, d: S }]);
  const vor = [bestand("c"), bestand("d")];
  check(I.angebotPruefen("c", [{ g: "erz_eisen", n: 20, d: S }], 0) === null && I.angebotPruefen("c", [{ g: "erz_eisen", n: 1 }], 0) !== null, "Schein lässt sich anbieten (mit Merker); echtes Erz, das es nicht gibt, nicht");
  check(I.handelTauschen(sb, "c", "d", [{ g: "erz_eisen", n: 20, d: S }], 0, [{ g: "ritterschwert", n: 1 }], 0) === null, "Tausch 20 Erz (Schein) gegen ein Schwert");
  check(R("c")[0].n === 10 && R("d")[2].n === 25 && R("d")[2].d.schein && R("d").filter(Boolean).length === 1 && R("c").some((x) => x === "ritterschwert"), "beim Empfänger stapelt der Schein auf seinen Schein (25, kein neues Fach), der Geber behält 10 und hat das Schwert");
  const nach = [bestand("c"), bestand("d")]; check(gleich({ ...vor[0], erz_eisen: vor[0].erz_eisen + vor[1].erz_eisen, ritterschwert: 1 }, { ...nach[0], erz_eisen: nach[0].erz_eisen + nach[1].erz_eisen }), "zusammen gleich viel Erz und Schwerter wie vorher");
  const h = I.herausnehmen(sb, "c", 0); check(h && h.n === 10 && h.d && h.d.schein, "fallen lassen: der ganze Schein auf einmal, mit Merker");
  check(I.aufnehmen(sb, "c", h.g, h.n, true, h.d) === 10 && R("c")[0].n === 10 && R("c")[0].d.schein, "wieder aufheben: bleibt Schein");
  const b0 = bestand("c"); check(I.bankEinzahlen(sb, "c", "erz_eisen", 0) === null && !R("c")[0] && I.inventarVon("c").bank.some((b) => b[0] === "erz_eisen" && b[1] === 10 && !b[2]), "einzahlen: die Bank löst den Schein auf (10 Eisenerz, normales Bankfach)");
  check(gleich(b0, bestand("c")), "Bank: nichts verloren, nichts doppelt");
  process.env.LAGERSCHEIN = "aus"; check(I.bankAbheben(sb, "c", "erz_eisen", 3, undefined, true) === null && R("c").filter((x) => x && (x === "erz_eisen" || x.g === "erz_eisen")).length === 3 && !R("c").some((x) => x && x.d && x.d.schein), "Schalter aus: „als Lagerschein abheben“ gibt normale Gegenstände (3 Fächer)"); delete process.env.LAGERSCHEIN; }

console.log("\nTod (wie, Nutzer 01.12.): ein Schein zählt Stück für Stück");
{ await laden("t", [{ g: "eidschwert", n: 10, d: S }, { g: "erz_eisen", n: 500, d: S }, "hirtenstab"], { angelegt: { waffe: "ritterschwert" } });
  const vor = bestand("t"), weg = I.todAnwenden(sb, "t", "normal"), r = R("t"), nach = bestand("t"), gefallen = {};
  for (const p of weg) gefallen[p.g] = (gefallen[p.g] || 0) + p.n;
  const behaltenStueck = Object.values(nach).reduce((a, b) => a + b, 0);
  check(r[0] && r[0].g === "eidschwert" && r[0].n === 5 && r[0].d.schein, `vom Schein mit 10 Eidschwertern bleiben 5 (die 5 wertvollsten Stücke), weiter als Schein (${JSON.stringify(r[0])})`);
  check(behaltenStueck === 5, `insgesamt behält man 5 Stücke, nicht 5 Plätze (${JSON.stringify(nach)})`);
  check(weg.some((p) => p.g === "eidschwert" && p.n === 5 && p.d && p.d.schein) && weg.some((p) => p.g === "erz_eisen" && p.n === 500 && p.d && p.d.schein), "auf dem Haufen: 5 Eidschwerter und 500 Eisenerz, jeweils als Schein");
  check(Object.keys(vor).every((g) => (vor[g] || 0) === (nach[g] || 0) + (gefallen[g] || 0)), "was bleibt + was fällt = vorher (nichts verloren, nichts doppelt)"); }
{ await laden("u", [{ g: "erz_eisen", n: 3, d: S }]); const weg = I.todAnwenden(sb, "u", "normal");
  check(!weg.length && R("u")[0].n === 3 && R("u")[0].d.schein, "ein kleiner Schein (3 Stück) bleibt ganz, wenn er unter die 5 fällt");
  const g = I.todAnwenden(sb, "u", "gefaehrlich"); check(g.length === 1 && g[0].n === 3 && !R("u")[0], "gefährlicher Tod: der ganze Schein fällt"); }

console.log("\nEinlösen an der Bank (lagerscheine.md, Nutzer 30.11.): Teilmenge, nach Platz");
{ await laden("e1", [{ g: "erz_eisen", n: 50, d: S }]); const vor = bestand("e1"), r = I.scheinEinloesen(sb, "e1", 0, 10), x = R("e1");
  check(r.k === 10 && !r.text && x[0].n === 40 && x[0].d.schein && x.filter((q) => q === "erz_eisen" || (q && q.g === "erz_eisen" && !(q.d && q.d.schein))).reduce((n, q) => n + (typeof q === "string" ? 1 : q.n), 0) === 10, `50 Scheine, „10“ → 10 echte Erze, 40 bleiben Schein (${JSON.stringify(r)})`);
  check(gleich(vor, bestand("e1")), "Bestand gleich"); check(I.anzahlVon("e1", "erz_eisen") === 10, "die echten zählen jetzt (anzahlVon 10)"); }
{ const voll = Array.from({ length: RUCKSACK_PLAETZE }, (_, i) => (i === 0 ? { g: "erz_eisen", n: 50, d: S } : i <= 2 ? null : "hirtenstab"));
  await laden("e2", voll); const r = I.scheinEinloesen(sb, "e2", 0, 10), x = R("e2");
  check(r.k === 2 && /Nur 2/.test(r.text || "") && x[0].n === 48 && x[0].d.schein, `nur 2 Fächer frei: 2 umgewandelt, 48 bleiben Schein, Meldung (${JSON.stringify(r)})`); }
{ await laden("e3", [{ g: "erz_eisen", n: 3, d: S }]); const r = I.scheinEinloesen(sb, "e3", 0, 0), x = R("e3");
  check(r.k === 3 && !x.some((q) => q && q.d && q.d.schein) && I.anzahlVon("e3", "erz_eisen") === 3, "„alle“: der ganze Schein wird echt, das Fach des Scheins wird frei"); }
{ const voll = Array.from({ length: RUCKSACK_PLAETZE }, (_, i) => (i === 0 ? { g: "erz_eisen", n: 1, d: S } : "hirtenstab"));
  await laden("e4", voll); const r = I.scheinEinloesen(sb, "e4", 0, 1);
  check(r.k === 1 && R("e4")[0] === "erz_eisen", "voller Rucksack, Schein mit 1 Stück: das freie Fach des Scheins reicht"); }
{ const voll = Array.from({ length: RUCKSACK_PLAETZE }, (_, i) => (i === 0 ? { g: "erz_eisen", n: 5, d: S } : "hirtenstab"));
  await laden("e5", voll); const vor = bestand("e5"), r = I.scheinEinloesen(sb, "e5", 0, 0);
  check(r.k === 0 && /voll/.test(r.text || "") && R("e5")[0].n === 5 && R("e5")[0].d.schein && gleich(vor, bestand("e5")), "voller Rucksack, 5 Stück: nichts umgewandelt, Schein unverändert"); }
{ await laden("e6", ["erz_eisen", { g: "fischsuppe", n: 4, d: S }]);
  check(/kein Lagerschein/.test(I.scheinEinloesen(sb, "e6", 0, 1).text || "") && /kein Lagerschein/.test(I.scheinEinloesen(sb, "e6", 9, 1).text || ""), "kein Schein oder leeres Fach: abgelehnt");
  const r = I.scheinEinloesen(sb, "e6", 1, 2); check(r.k === 2 && R("e6")[1].n === 2 && I.anzahlVon("e6", "fischsuppe") === 2, "Essen-Schein: 2 von 4 werden echte Fischsuppe"); }

console.log(f ? `\nLagerscheine: ${f} FEHLER` : "\nLagerscheine: alles in Ordnung"); process.exit(f ? 1 : 0);
