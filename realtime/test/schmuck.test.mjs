/*
 * Riftmere – Etappe 1, Amulett und Ring (Entscheidung des Nutzers 02.12.; shared/schmuck.ts, shared/etappe1.ts), ohne Server-Verbindung:
 *  – Plätze Hals und Ring nur mit dem Schalter sichtbar und belegbar; Hände und Füße vorbereitet, unsichtbar; ein gespeicherter Hals bleibt erhalten
 *  – Schmuck zählt im Kampf (nur Angriffsboni)
 *  – keine Herstellung: Schmuck gibt es vorerst nur als Beute – kein Rezept ergibt Schmuck, der Server lehnt ab
 *  – Amulett der Wacht: Ladungen am Exemplar (fehlt = voll), reiben verbraucht eine, leer geht nicht; am Bindestein je Stück eine Ladung,
 *    voll: kein Aufladen und keine Zutaten weg
 * Gegenstände und Rezepte trägt die Integration ein – der Test legt eigene Prüfstücke an.
 * Aufruf: node test/schmuck.test.mjs
 */
process.env.ANKERHOLM = "0"; process.env.HANDWERK_TICK_MS = "10"; process.env.HANDWERK_GLUT = "0"; process.env.SCHMUCK = "an";
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import path from "node:path"; import fs from "node:fs";
const HIER = path.dirname(fileURLToPath(import.meta.url)), AUS = path.join(HIER, "schmuck.gebaut.mjs");
await build({ stdin: { contents: `export * as H from "../server/src/handwerk.ts"; export * as I from "../server/src/inventar.ts"; export { GEGENSTAENDE, PLAETZE, ALLE_PLAETZE, handelbar as HANDELBAR } from "../shared/gegenstaende.ts";
  export { REZEPTE, STATIONEN } from "../shared/handwerk.ts"; export { kampfwerte } from "../shared/kampfwerte.ts"; export { NULL_XP } from "../shared/kampfwerte.ts"; export * as SM from "../shared/schmuck.ts"; export { ETAPPE1_AN } from "../shared/etappe1.ts"; export { Sim } from "../shared/sim.ts"; export { KARTEN } from "../shared/karten.ts"; export { startAusruestung } from "../shared/gegenstaende.ts";`, resolveDir: HIER, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { H, I, GEGENSTAENDE, PLAETZE, ALLE_PLAETZE, HANDELBAR, REZEPTE, STATIONEN, kampfwerte, NULL_XP, SM, ETAPPE1_AN, Sim, KARTEN, startAusruestung } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };
/* Prüfstücke (die echten trägt die Integration ein) */
GEGENSTAENDE.test_amulett = { id: "test_amulett", name: "Schwarzeisen-Amulett", platz: "hals", art: "Amulett", seltenheit: "selten", bonus: { geschick: 5, fernAngriff: 5, genau: 5 }, text: "" };
GEGENSTAENDE.test_ring = { id: "test_ring", name: "Schwarzeisen-Ring der Stärke", platz: "ring", art: "Ring", seltenheit: "selten", bonus: { staerke: 30 } /* im Test groß, damit der Max Hit sichtbar steigt */, text: "" };
GEGENSTAENDE.test_fassung = { id: "test_fassung", name: "Ringfassung", art: "Rohstoff", seltenheit: "gewoehnlich", text: "" };
GEGENSTAENDE[SM.AMULETT_DER_WACHT] = GEGENSTAENDE[SM.AMULETT_DER_WACHT] || { id: SM.AMULETT_DER_WACHT, name: "Amulett der Wacht", platz: "hals", art: "Amulett", seltenheit: "selten", text: "" };
REZEPTE.push({ id: "test_fassung", station: "esse", ergebnis: "test_fassung", level: 1, zutaten: [{ g: ["barren_kupfer"], n: 1 }], xp: 10, ticks: 2, stufe: 0, gruppe: "Schmuck" },
  { id: "test_ring", station: "bindestein", ergebnis: "test_ring", level: 1, zutaten: [{ g: ["test_fassung"], n: 1 }, { g: ["splitter"], n: 10 }], xp: 30, ticks: 2, stufe: 0, gruppe: "Schmuck" },
  { id: "test_wacht_laden", station: "bindestein", ergebnis: "reise:" + SM.AMULETT_DER_WACHT, level: 1, zutaten: [{ g: ["splitter"], n: 2 }], xp: 2, ticks: 2, stufe: 0, gruppe: "Schmuck" });
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const nachrichten = []; H.handwerkEinrichten({ sb, senden: (s, m) => nachrichten.push({ s, ...m }) }); H.HANDWERK_QUEST.schalter = () => true;
const laden = async (u, inventar) => { DB[u] = { waffe: "schwert", quests: { x: 1 }, inventar: { angelegt: {}, rucksack: [], v: 3, berufe: { splitterbinden: 400_000, schmieden: 400_000 }, ...inventar } }; return I.inventarLaden(sb, u); };
let uhr = Date.now() + 1000; const takt = (n = 1) => { for (let k = 0; k < n; k++) { uhr += 1000; H.handwerkTakt(uhr); } };
const R = (u) => I.inventarVon(u).rucksack;
const GH = (g, d) => HANDELBAR(g, d), fd = (f) => (f && typeof f === "object" ? f.d : undefined);

console.log("\nPlätze");
check(PLAETZE.some((p) => p.id === "hals") === ETAPPE1_AN && PLAETZE.some((p) => p.id === "ring") === ETAPPE1_AN, `Ausrüstungsfenster: Hals und Ring genau dann, wenn ETAPPE1_AN (jetzt ${ETAPPE1_AN ? "an" : "aus"})`);
check(["hals", "ring", "haende", "fuesse"].every((p) => ALLE_PLAETZE.includes(p)), "im Kampf zählen alle Plätze, auch Hände und Füße (vorbereitet)");
{ await laden("a", { rucksack: ["test_amulett", "test_ring"] });
  process.env.SCHMUCK = "aus"; check(I.anlegen(sb, "a", 0) !== null && !I.inventarVon("a").angelegt.hals, "Schalter aus: Amulett lässt sich nicht anlegen"); process.env.SCHMUCK = "an";
  check(I.anlegen(sb, "a", 0) === null && I.anlegen(sb, "a", 1) === null && I.inventarVon("a").angelegt.hals === "test_amulett" && I.inventarVon("a").angelegt.ring === "test_ring", "Schalter an: Amulett an den Hals, Ring an den Finger");
  check(I.invPruefen({ angelegt: { hals: "test_amulett", ring: "test_ring", brust: "test_ring" }, rucksack: [] , v: 3 }, "schwert").angelegt.hals === "test_amulett" && !I.invPruefen({ angelegt: { brust: "test_ring" }, rucksack: [], v: 3 }, "schwert").angelegt.brust, "gespeicherter Schmuck bleibt erhalten (auch wenn der Schalter später aus ist); falscher Platz fällt weg"); }

console.log("\nIm Kampf");
{ const X = { ...NULL_XP, staerke: 2_000_000, geschick: 2_000_000 }, ohne = kampfwerte(X, { waffe: "ritterschwert" }), mit = kampfwerte(X, { waffe: "ritterschwert", hals: "test_amulett", ring: "test_ring" });
  check(mit.angriff.nah > ohne.angriff.nah && mit.waffe.schaden[1] > ohne.waffe.schaden[1], `Amulett (+5 Angriff) und Ring (+30 Stärke, Prüfstück): Trefferwert ${ohne.angriff.nah} → ${mit.angriff.nah}, Max Hit ${ohne.waffe.schaden[1]} → ${mit.waffe.schaden[1]}`);
  check(JSON.stringify(mit.abwehr) === JSON.stringify(ohne.abwehr), "keine Abwehr durch Schmuck"); }

console.log("\nKeine Herstellung: Schmuck nur als Beute (Nutzer 02.12.)");
{ const echt = REZEPTE.filter((r) => !r.id.startsWith("test_")), fehler = SM.schmuckRezeptFehler(echt, GEGENSTAENDE);
  check(!fehler.length, `kein Rezept in der Liste ergibt Schmuck${fehler.length ? ": " + fehler.join(" | ") : ""}`);
  check(SM.schmuckRezeptFehler(REZEPTE, GEGENSTAENDE).join().includes("test_ring") && !SM.schmuckRezeptFehler(REZEPTE, GEGENSTAENDE).join().includes("test_wacht_laden"), "ein Schmuck-Rezept fällt auf, das Aufladen nicht");
  await laden("b", { rucksack: [{ g: "test_fassung", n: 1 }, { g: "splitter", n: 15 }] }); const B = STATIONEN.bindestein;
  const s = { nutzer: "b", gast: false, wx: B.x + 1, wy: B.y }, st = H.handwerkStart(s, "test_ring", 1); takt(2);
  check(/Beute/.test(st || "") && I.anzahlVon("b", "test_ring") === 0 && I.anzahlVon("b", "splitter") === 15 && I.anzahlVon("b", "test_fassung") === 1, `Server: Schmuck-Rezept abgelehnt, nichts verbraucht (${st})`); }

console.log("\nAmulett der Wacht");
{ const W = SM.AMULETT_DER_WACHT, RS = SM.REISE_SCHMUCK[W];
  check(RS.ladungen === 5 && RS.ziele.map((z) => z.name).join() === "Graufurt,Grauwacht,Passwacht" && RS.ziele.every((z) => Number.isFinite(z.x) && Number.isFinite(z.y) && z.region), "5 Ladungen, Ziele Graufurt, Grauwacht, Passwacht (mit Stelle)");
  { const gw = RS.ziele.find((z) => z.id === "grauwacht"), vor = SM.reiseStelle(gw, () => false), burg = SM.reiseStelle(gw, (x) => x === "grauwacht_burg" || x === "grauwacht_abtei");
    check(gw.ausgebaut && gw.ausgebaut.stufe === "burg" && vor.x === gw.x && vor.y === gw.y && burg.x === gw.ausgebaut.x && burg.y === gw.ausgebaut.y && SM.reiseStelle(gw, (x) => x === "grauwacht_abtei").y === gw.y,
      "Grauwacht: Ankunft vor dem Tor, bis die Burg ausgebaut ist (Abtei allein reicht nicht)"); }
  await laden("c", { rucksack: [W, { g: "splitter", n: 7 }] });
  check(SM.reiseRest(W, undefined) === 0 && SM.reiseRest(W, R("c")[0].d) === 5 && R("c")[0].d.frei === true, "ohne Merker leer (16.12.); altes Stück: beim Laden einmal voll mit Bestandsschutz");
  check(typeof I.reiseNehmen(sb, "c", { fach: 0 }) === "object" && SM.reiseRest(W, R("c")[0].d) === 4 && !R("c")[0].d.frei, "reiben aus dem Rucksack: 4 übrig, der Bestandsschutz endet");
  check(I.anlegen(sb, "c", 0) === null && I.inventarVon("c").angelegt.hals === W && I.inventarVon("c").angelegtD.hals.reise === 4, "angelegt: die Ladungen gehen mit");
  for (let k = 0; k < 4; k++) I.reiseNehmen(sb, "c", { platz: "hals" });
  check(/leer/.test(I.reiseNehmen(sb, "c", { platz: "hals" })) && I.inventarVon("c").angelegt.hals === W && SM.reiseRest(W, (I.inventarVon("c").angelegtD || {}).hals) === 0, "leer: reiben geht nicht, das Amulett bleibt");
  const s = { nutzer: "c", gast: false, wx: STATIONEN.bindestein.x + 1, wy: STATIONEN.bindestein.y };
  check(H.handwerkStart(s, "test_wacht_laden", 10) === null, "am Bindestein aufladen: 10 gewünscht, 7 Splitter dabei"); takt(6);
  check(I.inventarVon("c").angelegtD.hals.reise === 3 && I.anzahlVon("c", "splitter") === 1, "drei Ladungen (je 2 Splitter), dann sind die Splitter alle – keiner zu viel genommen");
  await laden("d", { rucksack: [W, { g: "splitter", n: 20 }] }); const t = { nutzer: "d", gast: false, wx: s.wx, wy: s.wy };
  check(/voll/.test(H.handwerkStart(t, "test_wacht_laden", 3) || "") && I.anzahlVon("d", "splitter") === 20, "volles Amulett: Aufladen abgelehnt, keine Splitter weg");
  I.reiseNehmen(sb, "d", { fach: 0 }); I.reiseNehmen(sb, "d", { fach: 0 }); check(H.handwerkStart(t, "test_wacht_laden", 9) === null, "zwei verbraucht, 9 Ladungen gewünscht"); takt(5);
  check(SM.reiseRest(W, R("d")[0] && R("d")[0].d) === 5 && !R("d")[0].d.frei && I.anzahlVon("d", "splitter") === 16, "nach zwei Ladungen voll: Schluss, nur 4 Splitter verbraucht");
  process.env.SCHMUCK = "aus"; check(H.handwerkStart(t, "test_wacht_laden", 1) !== null, "Schalter aus: kein Aufladen"); process.env.SCHMUCK = "an"; }

console.log("\nReise-Schmuck: leer fallen, geladen nicht handelbar, entladen (Nutzer 16.12.)");
{ const W = SM.AMULETT_DER_WACHT, B = STATIONEN.bindestein;
  check(SM.reiseRest(W, undefined) === 0 && GH(W, undefined), "neues Stück (Beute, Kauf, Markt: ohne Merker) ist leer und handelbar");
  await laden("rs1", { rucksack: [{ g: W, n: 1, d: { reise: 0 } }, { g: "splitter", n: 10 }], merker: ["reise_leer"] });
  check(SM.reiseRest(W, R("rs1")[0] && R("rs1")[0].d) === 0 && GH(W, R("rs1")[0].d) && I.marktVorrat("rs1", W) === 1, "leer: handelbar, der Markt nimmt es");
  const s = { nutzer: "rs1", gast: false, wx: B.x + 1, wy: B.y };
  check(H.handwerkStart(s, "test_wacht_laden", 1) === null, "am Bindestein eine Ladung"); takt(3);
  check(SM.reiseRest(W, R("rs1")[0].d) === 1 && !GH(W, R("rs1")[0].d) && I.marktVorrat("rs1", W) === 0 && !I.marktEntnehmen(sb, "rs1", W, 1), "geladen: nicht handelbar, der Markt lehnt ab");
  check(/nicht handelbar/.test(I.angebotPruefen("rs1", [{ g: W, n: 1, d: R("rs1")[0].d }], 0) || ""), "geladen: kein Handel mit Spielern");
  check(H.handwerkStart(s, "wacht_entladen", 1) === null, "entladen am Bindestein"); takt(3);
  check(SM.reiseRest(W, fd(R("rs1")[0])) === 0 && GH(W, fd(R("rs1")[0])) && I.marktVorrat("rs1", W) === 1, "entladen: leer und wieder handelbar");
  check(/nicht geladen/.test(H.handwerkStart(s, "wacht_entladen", 1) || ""), "leer: nichts zu entladen");
  await laden("rs2", { rucksack: [W] }); check(GH(W, R("rs2")[0].d) && SM.reiseRest(W, R("rs2")[0].d) === 5, "Bestandsschutz: altes Stück voll und handelbar");
  await laden("rs2", { rucksack: [{ g: W, n: 1, d: { reise: 5, frei: true } }], merker: ["reise_leer"] }); check(R("rs2")[0].d.frei === true, "der Bestandsschutz übersteht Speichern und Laden (einmalige Umstellung)"); }

console.log("\nRegel: Teleport ODER Boni, nie beides (Nutzer 02.12.)");
{ const echte = Object.fromEntries(Object.entries(GEGENSTAENDE).filter(([id]) => !id.startsWith("test_")));
  const fehler = SM.schmuckRegelFehler(echte); check(!fehler.length, `jeder Reise-Schmuck in der Gegenstandsliste ohne Boni und Abwehr (${Object.keys(SM.REISE_SCHMUCK).join(", ")})${fehler.length ? ": " + fehler.join(" | ") : ""}`);
  check(!SM.REISE_SCHMUCK.test_amulett && !SM.REISE_SCHMUCK.test_ring && !SM.reiseErlaubt("test_amulett", GEGENSTAENDE.test_amulett), "Werte-Schmuck kann nicht reisen");
  /* ein Verstoß wird erkannt, und der Server reist damit nicht */
  const W = SM.AMULETT_DER_WACHT, alt = GEGENSTAENDE[W]; GEGENSTAENDE[W] = { ...alt, bonus: { staerke: 2 } };
  check(SM.schmuckRegelFehler(GEGENSTAENDE).length === 1 && SM.hatWerte({ abwehr: { nah: 1, fern: 0, magie: 0 } }) && !SM.hatWerte({ bonus: { staerke: 0 } }), "ein Reise-Amulett mit Boni fällt als Verstoß auf (Nullwerte zählen nicht)");
  await laden("e", { rucksack: [W] }); check(typeof I.reiseNehmen(sb, "e", { fach: 0 }) === "string" && SM.reiseRest(W, R("e")[0].d) === 5, "Server: mit Boni kein Reiben, keine Ladung weg");
  GEGENSTAENDE[W] = alt; check(typeof I.reiseNehmen(sb, "e", { fach: 0 }) === "object", "ohne Boni: reiben geht wieder"); }

console.log("\nHafenanhänger und Berserker-Amulett (Leitstelle 02.12.)");
{ const HA = SM.REISE_SCHMUCK[SM.HAFENANHAENGER]; check(HA && HA.ladungen === 5 && HA.ziele.length === 1 && HA.ziele[0].id === "kielmund" && Number.isFinite(HA.ziele[0].x), "Hafenanhänger: Reise-Schmuck nach Kielmund, 5 Ladungen");
  GEGENSTAENDE[SM.HAFENANHAENGER] = GEGENSTAENDE[SM.HAFENANHAENGER] || { id: SM.HAFENANHAENGER, name: "Hafenanhänger", platz: "hals", art: "Amulett", seltenheit: "selten", text: "" };
  const B = SM.BERSERKER; GEGENSTAENDE[B] = GEGENSTAENDE[B] || { id: B, name: "Berserker-Amulett", platz: "hals", art: "Amulett", seltenheit: "episch", bonus: { staerke: 4 }, text: "" };
  check(!SM.REISE_SCHMUCK[B] && !SM.reiseErlaubt(B, GEGENSTAENDE[B]) && SM.hatWerte({ id: B }) && !SM.schmuckRegelFehler(GEGENSTAENDE).length, "Teleport ODER Boni: der Berserker hat Werte (auch die Sonderwirkung zählt), keinen Teleport; der Hafenanhänger keine Werte");
  SM.REISE_SCHMUCK[B] = { ladungen: 1, ziele: HA.ziele }; check(SM.schmuckRegelFehler(GEGENSTAENDE).some((t) => /Berserker/.test(t)), "trüge der Berserker einen Teleport, fiele es als Verstoß auf"); delete SM.REISE_SCHMUCK[B];
  const so = SM.sonderVon({ hals: B }); check(so.wut && so.wut.unter === 0.3 && so.wut.mal === 0.15 && so.essenWeniger === 0.2 && !SM.sonderVon({ hals: "test_amulett" }).wut, "Berserker: unter 30 % Leben +15 % Schaden, Essen heilt 20 % weniger; anderer Schmuck ohne");
  const X = { ...NULL_XP, staerke: 13_000_000, geschick: 13_000_000, lp: 13_000_000 }, kw = kampfwerte(X, { waffe: "ritterschwert", hals: B }); check(kw.wut && kw.wut.mal === 0.15 && !kampfwerte(X, { waffe: "ritterschwert" }).wut, "Kampfwerte tragen die Wut nur mit dem Amulett");
  /* im Kampf: derselbe Wurf, einmal mit vollem Leben, einmal unter 30 % */
  const s = Sim.welt(9, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; const id = s.beitreten("schildwaechter", 0, { x: 300, y: 300 }, kw), h = s.nach(id);
  const g = s.wesen.find((w) => !w.held && !w.tot); g.max = g.lp = 10_000; /* 18.12.: genug Leben für drei Würfe, egal welcher Gegner */ const wurf = () => { const lp0 = g.lp; s.zf = () => 0.5; s.treffen(h, g, { art: "nah", grund: 10 }); const n = lp0 - g.lp; g.lp = g.max; return n; };
  g.x = h.x + 1; g.y = h.y; const voll = wurf(); h.lp = Math.floor(h.max * 0.25); const wenig = wurf(); h.lp = Math.floor(h.max * 0.35); const knapp = wurf();
  check(voll >= 5 && wenig > voll && Math.abs(wenig - voll * 1.15) <= 1 && knapp === voll, `Schaden mit vollem Leben ${voll}, unter 30 % ${wenig} (×1,15), bei 35 % ${knapp} (normal)`); }

console.log(f ? `\nSchmuck: ${f} FEHLER` : "\nSchmuck: alles in Ordnung"); process.exit(f ? 1 : 0);
