/*
 * Riftmere – #220 Rucksack mit festen Fächern (wie OSRS), ohne Server-Verbindung (server/src/inventar.ts):
 *  – 24 Fächer, leer = null; Neues ins erste freie Fach (nach dem Auffüllen von Stapeln); Herausnehmen lässt eine Lücke; Tauschen auf ein leeres Fach verschiebt
 *  – alter Stand v2 (kompakt) wird verlustfrei zu v3 (Fach 0 … n−1), ohne Startausrüstung doppelt nachzureichen; v3 behält jede Lücke
 *  – Übergang: invFuerBrowser (rucksack kompakt + faecher), alter Index i → Fach, tauschenKompakt
 *  – riskante Stellen: Tod, Handel, Bank, Laden, Anlegen – nichts geht verloren, nichts verdoppelt sich (Zählung über Rucksack, angelegt, Bank, Boden)
 * Aufruf: node test/rucksack-faecher.test.mjs
 */
process.env.ANKERHOLM = "0";
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "rucksack-faecher.gebaut.mjs");
await build({ entryPoints: [path.join(HIER, "..", "server", "src", "inventar.ts")], bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const I = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };
const DB = {}, gespeichert = {};
const sb = async (pfad, init) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; }
  if (pfad === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(init.body); gespeichert[a.p_user] = a.p_inventar; return true; } return null; };
const laden = async (u, inventar, waffe = "schwert") => { DB[u] = { waffe, inventar, quests: { x: 1 } }; return I.inventarLaden(sb, u); };
const R = (u) => I.inventarVon(u).rucksack, G = (x) => (x ? (typeof x === "string" ? x : x.g) : null), N = (x) => (x ? (typeof x === "string" ? 1 : x.n) : 0);
const L = (...x) => [...x, ...Array(24 - x.length).fill(null)];
/** Alles, was ein Spieler besitzt: Gegenstand → Menge (Rucksack, angelegt, Bank) */
const bestand = (u) => { const m = {}, dazu = (g, n) => { if (g && n) m[g] = (m[g] || 0) + n; }; const v = I.inventarVon(u);
  for (const x of v.rucksack) dazu(G(x), N(x)); for (const g of Object.values(v.angelegt)) dazu(g, 1); for (const [g, n] of v.bank || []) dazu(g, n); return m; };
const plus = (...ms) => { const m = {}; for (const x of ms) for (const [g, n] of Object.entries(x)) if (n) m[g] = (m[g] || 0) + n; return m; };
const ausListe = (l) => plus(...l.map((p) => ({ [p.g]: p.n })));
const gleich = (a, b) => { const k = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((x) => (a[x] || 0) || (b[x] || 0)); return k.every((x) => (a[x] || 0) === (b[x] || 0)); };
const zeig = (m) => JSON.stringify(Object.fromEntries(Object.entries(m).filter(([, n]) => n).sort()));

console.log("\nÜbernahme v2 → v3");
{ const alt = { angelegt: { waffe: "jagdbogen" }, rucksack: ["hirtenstab", { g: "splitter", n: 40 }, "gibtsnicht", { g: "heiltrank", n: 3, d: { gebunden: true } }, "eidschwert"], v: 2 };
  await laden("alt", alt, "bogen"); const r = R("alt");
  check(r.length === 24 && G(r[0]) === "hirtenstab" && N(r[1]) === 40 && G(r[2]) === "heiltrank" && r[2].d.gebunden && G(r[3]) === "eidschwert" && r.slice(4).every((x) => x === null), "kompakte Liste liegt auf Fach 0 … n−1, Rest leer (Unbekanntes fällt weg wie bisher)");
  check(!I.inventarVon("alt").angelegt.brust && I.inventarVon("alt").v === 3, "v2 → v3: keine Startausrüstung nachgereicht (der Lederpanzer kam schon mit v2), Stand 3");
  await new Promise((z) => setTimeout(z, 1700)); const s = gespeichert.alt;
  check(s && s.v === 3 && s.rucksack.length === 24 && s.rucksack[4] === null && JSON.stringify(s).length < 16000, `gleich als v3 gespeichert (24 Einträge mit null, ${s ? JSON.stringify(s).length : 0} Bytes – Migration 043 erlaubt ≤ 32 Einträge, ≤ 16 kB)`);
  const voll = Array.from({ length: 30 }, (_, k) => (k % 2 ? "hirtenstab" : "ritterschwert"));
  await laden("lang", { angelegt: {}, rucksack: voll, v: 2 }); check(I.kompakt(R("lang")).length === 24 && R("lang").length === 24, "mehr als 24 im alten Stand: die ersten 24 (wie bisher)"); }

console.log("\nStand v3 mit Lücken");
{ await laden("v3", { angelegt: { waffe: "ritterschwert" }, rucksack: [null, "hirtenstab", null, { g: "splitter", n: 5 }, "unbekannt", ...Array(18).fill(null), "eidschwert", "apfel"], v: 3 });
  const r = R("v3"); check(G(r[1]) === "hirtenstab" && r[2] === null && N(r[3]) === 5 && r[4] === null && G(r[23]) === "eidschwert", "jedes Ding bleibt in seinem Fach, Unbekanntes wird zur Lücke");
  check(G(r[0]) === "apfel", "ein Eintrag hinter Fach 23 kommt ins erste freie Fach (nichts geht verloren)");
  const v = I.invFuerBrowser(I.inventarVon("v3")); check(v.faecher.length === 24 && v.faecher[1] === "hirtenstab" && v.faecher[2] === null && v.rucksack.length === 4 && G(v.rucksack[0]) === "apfel" && v.rucksack[1] === "hirtenstab", "Browser: faecher mit Lücken, rucksack kompakt (für den alten Browser)");
  check(I.kompaktZuFach("v3", 0) === 0 && I.kompaktZuFach("v3", 2) === 3 && I.kompaktZuFach("v3", 3) === 23 && I.kompaktZuFach("v3", 4) === -1 && I.kompaktZuFach("v3", -1) === -1, "alter Index i → Fach (0→0, 2→3, 3→23, 4 gibt es nicht)");
  check(I.fachAusBefehl("v3", { fach: 7 }) === 7 && I.fachAusBefehl("v3", { fach: 24 }) === -1 && I.fachAusBefehl("v3", { fach: "3" }) === -1 && I.fachAusBefehl("v3", { i: 2 }) === 3 && I.fachAusBefehl("v3", {}) === -1, "Befehl: fach (0 … 23) geht vor dem alten i");
  check(I.freiePlaetze("v3") === 20, `freie Fächer zählen die Lücken (${I.freiePlaetze("v3")})`); }

console.log("\nAufnehmen, Herausnehmen, Tauschen");
{ await laden("t", { angelegt: {}, rucksack: [null, "hirtenstab", null, { g: "splitter", n: 5 }], v: 3 });
  I.aufnehmen(sb, "t", "splitter", 10); check(N(R("t")[3]) === 15 && R("t")[0] === null, "Stapelbares füllt zuerst den Stapel (Fach 3), kein neues Fach");
  I.aufnehmen(sb, "t", "ritterschwert", 1); check(G(R("t")[0]) === "ritterschwert", "Neues kommt ins erste freie Fach (0)");
  I.aufnehmen(sb, "t", "heiltrank", 2, false, { gebunden: true }); check(G(R("t")[2]) === "heiltrank", "… das nächste ins nächste freie (2)");
  const h = I.herausnehmen(sb, "t", 1); check(h.g === "hirtenstab" && R("t")[1] === null && G(R("t")[2]) === "heiltrank", "Herausnehmen lässt eine Lücke, nichts rückt nach");
  check(I.tauschen(sb, "t", 0, 10) === null && R("t")[0] === null && G(R("t")[10]) === "ritterschwert", "Tauschen auf ein leeres Fach verschiebt (0 → 10)");
  check(I.tauschen(sb, "t", 10, 2) === null && G(R("t")[2]) === "ritterschwert" && G(R("t")[10]) === "heiltrank" && R("t")[10].d.gebunden, "zwei belegte Fächer tauschen (Daten bleiben am Gegenstand)");
  check(I.tauschen(sb, "t", 5, 6) !== null && I.tauschen(sb, "t", 2, 24) !== null && I.tauschen(sb, "t", -1, 2) !== null, "aus einem leeren Fach oder an ein Fach außerhalb: abgelehnt");
  const vor = JSON.stringify(R("t")); check(I.tauschenKompakt(sb, "t", 0, 99) !== null && JSON.stringify(R("t")) === vor, "alter Browser: Ziel außerhalb – abgelehnt, nichts verändert");
  /* belegt: 2 ritterschwert, 3 splitter, 10 heiltrank → kompakt [ritterschwert, splitter, heiltrank] */
  check(I.tauschenKompakt(sb, "t", 0, 3) === null && R("t")[2] === null && G(R("t")[11]) === "ritterschwert", "alter Browser: „ans Ende“ = erstes freie Fach hinter dem letzten belegten (11)");
  check(I.tauschenKompakt(sb, "t", 0, 1) === null && G(R("t")[3]) === "heiltrank" && G(R("t")[10]) === "splitter", "alter Browser: i, j der kompakten Liste tauschen die richtigen Fächer");
  check(I.trankNehmen(sb, "t", 3) !== undefined && N(R("t")[3]) === 1, "Trank aus Fach 3: eins vom Stapel"); }

console.log("\nAnlegen und Ablegen");
{ await laden("a", { angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: [null, null, "hirtenstab"], v: 3 });
  const vor = bestand("a"); check(I.anlegen(sb, "a", 2) === null && G(R("a")[2]) === "ritterschwert" && I.inventarVon("a").angelegt.waffe === "hirtenstab", "Anlegen aus Fach 2: das alte Schwert kommt in dasselbe Fach");
  check(I.ablegen(sb, "a", "nebenhand") === null && G(R("a")[0]) === "rundschild", "Ablegen: ins erste freie Fach");
  check(gleich(vor, bestand("a")), "nichts verloren, nichts doppelt");
  /* Zweihand bei vollem Rucksack: die Nebenhand bräuchte ein weiteres Fach */
  await laden("z", { angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: [...Array(5).fill("hirtenstab"), "jagdbogen", ...Array(18).fill("eidschwert")], v: 3 });
  const vz = JSON.stringify(I.inventarVon("z")); check(/voll/.test(I.anlegen(sb, "z", 5) || "") && JSON.stringify(I.inventarVon("z")) === vz, "Bogen (Zweihand) bei vollem Rucksack: abgelehnt, nichts verändert");
  I.herausnehmen(sb, "z", 20); const vz2 = bestand("z");
  check(I.anlegen(sb, "z", 5) === null && G(R("z")[5]) === "ritterschwert" && G(R("z")[20]) === "rundschild" && I.inventarVon("z").angelegt.waffe === "jagdbogen" && !I.inventarVon("z").angelegt.nebenhand, "mit einer Lücke: Schwert in Fach 5, Schild in die Lücke (20)");
  check(gleich(vz2, bestand("z")), "Zweihand-Tausch: nichts verloren, nichts doppelt");
  await laden("s", { angelegt: { waffe: "jagdbogen" }, rucksack: ["eidschwert", null, "rundschild"], v: 3 });
  check(I.anlegen(sb, "s", 2) === null && G(R("s")[2]) === "jagdbogen" && I.inventarVon("s").angelegt.nebenhand === "rundschild" && !I.inventarVon("s").angelegt.waffe, "Schild bei Zweihandwaffe: der Bogen kommt ins Fach des Schilds"); }

console.log("\nTod");
{ await laden("tod", { angelegt: { waffe: "eidschwert", brust: "magiepanzer" }, rucksack: [null, "ritterschwert", { g: "splitter", n: 500 }, null, "hirtenstab", { g: "heiltrank", n: 4 }, null, "rundschild", { g: "stamm_eiche", n: 1 }], v: 3 });
  const vor = bestand("tod"), vorR = R("tod"), weg = I.todAnwenden(sb, "tod", "normal"), nach = R("tod");
  check(weg.length > 0 && gleich(vor, plus(bestand("tod"), ausListe(weg))), `nach dem Tod: was bleibt + was fällt = vorher (${zeig(ausListe(weg))} fällt)`);
  check(nach.length === 24 && nach.every((x, k) => x === null || JSON.stringify(x) === JSON.stringify(vorR[k])), "was bleibt, bleibt in seinem Fach; was fällt, wird zur Lücke");
  check(weg.some((p) => p.g === "splitter" && p.n === 500) && nach[2] === null, "Splitter fallen immer (Fach 2 leer)");
  check(I.todAnwenden(sb, "tod", "sicher").length === 0, "sicherer Tod: nichts fällt"); }

console.log("\nHandel");
{ await laden("ha", { angelegt: {}, rucksack: [null, "ritterschwert", { g: "splitter", n: 100 }, null, "hirtenstab"], v: 3 });
  await laden("hb", { angelegt: {}, rucksack: ["eidschwert", null, { g: "heiltrank", n: 5 }, { g: "splitter", n: 7 }], v: 3 });
  const vor = plus(bestand("ha"), bestand("hb"));
  const r = I.handelTauschen(sb, "ha", "hb", [{ g: "ritterschwert", n: 1 }], 30, [{ g: "heiltrank", n: 2 }, { g: "eidschwert", n: 1 }], 0);
  check(r === null && gleich(vor, plus(bestand("ha"), bestand("hb"))), `Tausch: zusammen genauso viel wie vorher (${zeig(vor)})`);
  check(G(R("ha")[0]) === "heiltrank" && G(R("ha")[1]) === "eidschwert" && N(R("ha")[2]) === 70 && R("ha")[3] === null && G(R("ha")[4]) === "hirtenstab", "A: Gegebenes macht sein Fach frei, Bekommenes in die ersten freien Fächer, der Rest bleibt stehen");
  check(G(R("hb")[0]) === "ritterschwert" && R("hb")[1] === null && N(R("hb")[2]) === 3 && N(R("hb")[3]) === 37, "B: Splitter auf den Stapel, Schwert ins erste freie Fach");
  /* voller Rucksack: kein Platz → nichts passiert */
  await laden("hc", { angelegt: {}, rucksack: Array(24).fill("hirtenstab"), v: 3 });
  const vc = JSON.stringify(R("hc")), vb = JSON.stringify(R("hb"));
  check(/Platz/.test(I.handelTauschen(sb, "hb", "hc", [{ g: "ritterschwert", n: 1 }, { g: "heiltrank", n: 1 }], 0, [{ g: "hirtenstab", n: 1 }], 0) || "") && JSON.stringify(R("hc")) === vc && JSON.stringify(R("hb")) === vb, "zu wenig Platz: abgelehnt, beide Rucksäcke unverändert");
  check(I.handelTauschen(sb, "hb", "hc", [{ g: "ritterschwert", n: 1 }], 0, [{ g: "hirtenstab", n: 1 }], 0) === null && G(R("hc")[23]) === "ritterschwert" && G(R("hb")[0]) === "hirtenstab", "Eins gegen eins bei vollem Rucksack: das frei werdende Fach nimmt das Neue auf");
  check(I.angebotPruefen("ha", [{ g: "ritterschwert", n: 1 }], 0) !== null && I.angebotPruefen("ha", [], 71) !== null, "was nicht (mehr) da ist, kann man nicht anbieten"); }

console.log("\nBank");
{ await laden("b", { angelegt: { waffe: "ritterschwert" }, rucksack: ["hirtenstab", null, { g: "splitter", n: 50 }, "hirtenstab", null, { g: "heiltrank", n: 3 }, "eidschwert"], v: 3 });
  const vor = bestand("b");
  check(I.bankEinzahlen(sb, "b", "hirtenstab", 0) === null && R("b")[0] === null && R("b")[3] === null && gleich(vor, bestand("b")), "Einzahlen (alle Stäbe aus zwei Fächern): Lücken, Bank +2, nichts verloren");
  check(I.bankEinzahlen(sb, "b", "splitter", 20) === null && N(R("b")[2]) === 30 && gleich(vor, bestand("b")), "Teil eines Stapels: der Stapel bleibt in seinem Fach");
  check(I.bankAbheben(sb, "b", "hirtenstab", 1) === null && G(R("b")[0]) === "hirtenstab" && gleich(vor, bestand("b")), "Abheben: ins erste freie Fach");
  check(I.bankAlles(sb, "b", "rucksack") === null && R("b").every((x) => x === null) && gleich(vor, bestand("b")), "Alles einzahlen: Rucksack leer, alles in der Bank");
  check(I.bankAbheben(sb, "b", "splitter", 0) === null && G(R("b")[0]) === "splitter" && N(R("b")[0]) === 50 && gleich(vor, bestand("b")), "Abheben eines Stapels: ein Fach");
  check(I.bankAlles(sb, "b", "ausruestung") === null && !I.inventarVon("b").angelegt.waffe && gleich(vor, bestand("b")), "Ausrüstung einzahlen: nichts verloren"); }

console.log("\nLaden und Bezahlen");
{ await laden("l", { angelegt: {}, rucksack: ["hirtenstab", null, { g: "splitter", n: 100 }], v: 3 });
  check(I.kaufen(sb, "l", "ritterschwert", 40, "splitter") === null && N(R("l")[2]) === 60 && G(R("l")[1]) === "ritterschwert", "Kaufen: bezahlt vom Stapel, das Gekaufte ins erste freie Fach");
  check(I.kaufen(sb, "l", "eidschwert", 60, "splitter") === null && G(R("l")[2]) === "eidschwert", "Den ganzen Stapel ausgegeben: das frei gewordene Fach nimmt das Gekaufte auf");
  await laden("lv", { angelegt: {}, rucksack: Array(24).fill("hirtenstab").map((x, k) => (k === 7 ? { g: "splitter", n: 5 } : x)), v: 3 });
  const vv = JSON.stringify(R("lv")); check(/voll/.test(I.kaufen(sb, "lv", "eidschwert", 2, "splitter") || "") && JSON.stringify(R("lv")) === vv, "voller Rucksack: Kauf abgelehnt, das Geld ist wieder da");
  check(I.bezahlen(sb, "lv", "splitter", 5) === null && R("lv")[7] === null, "Bezahlen mit dem ganzen Stapel: Lücke"); }

console.log(f ? `\n#220 Rucksack mit Fächern: ${f} FEHLER` : "\n#220 Rucksack mit Fächern: alles in Ordnung"); process.exit(f ? 1 : 0);
