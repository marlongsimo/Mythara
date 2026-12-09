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
await build({ stdin: { contents: `export * as H from "../server/src/handwerk.ts"; export * as I from "../server/src/inventar.ts"; export { GEGENSTAENDE } from "../shared/gegenstaende.ts"; export { REZEPTE, rezept, rucksackRezepte, rucksackRezepteFuer, MESSER, werkTat, benutzenHinweis } from "../shared/handwerk.ts"; export { arbeitPruefen } from "../shared/arbeit.ts";`, resolveDir: HIER, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { H, I, GEGENSTAENDE, REZEPTE, rezept, rucksackRezepte, rucksackRezepteFuer, MESSER, werkTat, benutzenHinweis, arbeitPruefen } = await import(AUS + "?" + Date.now()); fs.unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; return ok; };
const echt = Boolean(GEGENSTAENDE[MESSER]); if (!echt) GEGENSTAENDE[MESSER] = { id: MESSER, name: "Messer", art: "Werkzeug", seltenheit: "anfaenger" };
console.log(`\nMesser (${echt ? "Gegenstand eingetragen" : "Gegenstand fehlt noch – für den Test angelegt"})`);
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const nachrichten = []; H.handwerkEinrichten({ sb, senden: (s, m) => nachrichten.push({ s, ...m }) });
const laden = async (u, rucksack, berufe = { holzkunst: 400_000 }) => { DB[u] = { waffe: "bogen", quests: { x: 1 }, inventar: { angelegt: {}, rucksack, v: 3, berufe } }; return I.inventarLaden(sb, u); };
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
{ await laden("anna", [MESSER, ...Array(5).fill("stamm_tanne"), { g: "bogensehne", n: 1 }]); const s = { nutzer: "anna", gast: false, wx: 100.5, wy: 100.5 }, xp0 = I.berufXp("anna", "holzkunst");
  check(H.handwerkStart(s, TEIL, 5) === null, "Start: Menge 5 gewünscht");
  takt(4); const fertig = nachrichten.filter((m) => m.s === s && m.tat === "fertig").length;
  check(I.anzahlVon("anna", TEIL) === 2 && I.anzahlVon("anna", "stamm_tanne") === 1 && I.anzahlVon("anna", MESSER) === 1 && fertig === 2 && stopp(s) && stopp(s).grund === "zutaten", `zwei geschnitzt (5 Stämme reichen für 2), dann Ende „zutaten“; das Messer bleibt (${fertig} fertig)`);
  check(I.berufXp("anna", "holzkunst") === xp0 + 2 * rezept(TEIL).xp, "XP je geschnitztem Stück");
  check(H.handwerkStart(s, SPANNEN, 3) === null, "Spannen: Menge 3 gewünscht"); takt(3);
  check(I.anzahlVon("anna", BOGEN) === 1 && I.anzahlVon("anna", TEIL) === 1 && I.anzahlVon("anna", "bogensehne") === 0 && stopp(s).grund === "zutaten", "eine Sehne: ein Bogen, dann Ende (nichts verloren)");
  check(I.berufXp("anna", "holzkunst") === xp0 + 2 * rezept(TEIL).xp + rezept(SPANNEN).xp, "XP fürs Spannen"); }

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

console.log("\n„Benutzen auf“: Auswahl vom Server (beide Richtungen)");
{ await laden("eva", [MESSER, ...Array(6).fill("stamm_tanne"), "ungespannt_mondlangbogen_gewoehnlich", { g: "bogensehne", n: 3 }]); const s = { nutzer: "eva", gast: false, wx: 80.5, wy: 80.5 };
  const wahl = (a, b) => { nachrichten.length = 0; H.handwerkWahl(s, a, b); return nachrichten.find((m) => m.s === s) || {}; };
  const w1 = wahl(MESSER, "stamm_tanne"), w2 = wahl("stamm_tanne", MESSER), kurz = (w1.rezepte || []).find((r) => r.ergebnis === TEIL), lang = (w1.rezepte || []).find((r) => r.ergebnis === "ungespannt_mondlangbogen_gewoehnlich");
  check(w1.tat === "wahl" && w1.rezepte.length >= 3 && JSON.stringify(w1.rezepte) === JSON.stringify(w2.rezepte), `Messer auf Holz = Holz auf Messer: ${w1.rezepte && w1.rezepte.length} Ergebnisse zur Wahl (Kurz-, Langbogen, Armbrust)`);
  check(kurz && kurz.max === 3 && kurz.kann && lang && lang.max === 2 && kurz.name && kurz.xp > 0, `max je Rezept aus den Zutaten (Kurzbogen 2 Stämme: ${kurz && kurz.max}, Langbogen 3 Stämme: ${lang && lang.max})`);
  const w3 = wahl("bogensehne", "ungespannt_mondlangbogen_gewoehnlich"), w4 = wahl("ungespannt_mondlangbogen_gewoehnlich", "bogensehne");
  check(w3.tat === "wahl" && w3.rezepte.length === 1 && w3.rezepte[0].ergebnis === "mondlangbogen_gewoehnlich" && w3.rezepte[0].max === 1 && JSON.stringify(w3) === JSON.stringify({ ...w4, a: w3.a, b: w3.b }), "Sehne auf Bogen (u) = Bogen (u) auf Sehne: genau das Spannen");
  check(wahl("stamm_tanne", "bogensehne").tat === "nein" && /Messer/.test(wahl("stamm_tanne", "bogensehne").text), `Holz auf Sehne: kein Rezept, aber ein Hinweis („${wahl("stamm_tanne", "bogensehne").text}“)`);
  check(/nicht im Rucksack/.test(wahl(MESSER, "stamm_eibe").text || ""), "was nicht im Rucksack liegt: abgelehnt");
  check(/Konto/.test((nachrichten.length = 0, H.handwerkWahl({ ...s, gast: true }, MESSER, "stamm_tanne"), nachrichten[0] || {}).text || ""), "Gast: nur mit Konto"); }

console.log("\nBugfix: Trainingsbogen im Rucksack, Meldungen");
{ const t = rezept("ungespannt_jagdbogen"), sp = rezept("jagdbogen_spannen"), w = rezept("jagdbogen");
  check(GEGENSTAENDE.ungespannt_jagdbogen && /\(u\)$/.test(GEGENSTAENDE.ungespannt_jagdbogen.name), `Zwischenteil „${GEGENSTAENDE.ungespannt_jagdbogen && GEGENSTAENDE.ungespannt_jagdbogen.name}“`);
  check(t && t.station === "hand" && t.werkzeug === MESSER && t.level === 1 && t.zutaten[0].g[0] === "stamm_eiche" && t.ticks === 2 && sp && sp.level === 1 && sp.ticks === 2 && w && t.xp + sp.xp === w.xp,
    `Messer + Eichenstamm → Trainingsbogen (u), + Sehne → Trainingsbogen, Handwerk 1, je 2 Ticks, XP ${t && t.xp} + ${sp && sp.xp} = ${w && w.xp} (Werkbank)`);
  const wahl = rucksackRezepte("stamm_eiche", MESSER).map((r) => r.ergebnis); check(wahl.join() === "ungespannt_jagdbogen", `Messer auf Eichenstamm: ${wahl.join()}`);
  await laden("fynn", [MESSER, "stamm_eiche", "bogensehne"], {}); const s = { nutzer: "fynn", gast: false, wx: 90.5, wy: 90.5 };
  check(H.handwerkStart(s, "ungespannt_jagdbogen", 1) === null, "neuer Held (Handwerk 1): Schnitzen geht"); takt(1);
  check(H.handwerkStart(s, "jagdbogen_spannen", 1) === null, "… Spannen geht"); takt(1);
  check(I.anzahlVon("fynn", "jagdbogen") === 1 && I.anzahlVon("fynn", "stamm_eiche") === 0 && I.anzahlVon("fynn", MESSER) === 1, "Trainingsbogen fertig, Messer bleibt");
  check(benutzenHinweis(MESSER, "bogensehne") !== "Nichts Interessantes passiert." && /Stamm/.test(benutzenHinweis("bogensehne", "stamm_eiche")) && /Sehne/.test(benutzenHinweis("bogensehne", "apfel")) && benutzenHinweis("apfel", "garn") === "Nichts Interessantes passiert.",
    "hilfreiche Meldungen: Messer auf Falsches, Sehne auf Stamm, Sehne auf Falsches; sonst „Nichts Interessantes passiert.“");
  await laden("gina", [MESSER, "apfel"]); const g = { nutzer: "gina", gast: false, wx: 95.5, wy: 95.5 }; nachrichten.length = 0; H.handwerkWahl(g, MESSER, "apfel");
  check(nachrichten[0] && nachrichten[0].tat === "nein" && /schnitzt du Holzstämme/.test(nachrichten[0].text), `Server-Auswahl ohne Treffer: „${nachrichten[0] && nachrichten[0].text}“`);
  const zuNiedrig = rezept("ungespannt_mondkurzbogen_gewoehnlich"); await laden("hans", [MESSER, "stamm_tanne", "stamm_tanne"], {});
  check(/Holzkunst \d+/.test(H.handwerkStart({ nutzer: "hans", gast: false, wx: 1, wy: 1 }, zuNiedrig.id, 1) || ""), `zu niedriges Level: „${H.handwerkStart({ nutzer: "hans", gast: false, wx: 1, wy: 1 }, zuNiedrig.id, 1)}“`); }

console.log("\nSehne von Hand und XP-Rechnung (Nutzer 1.12.: den ganzen Bogen unterwegs bauen, ohne XP-Verlust)");
{ const hand = rezept("bogensehne_hand"), bank = rezept("bogensehne");
  check(hand && hand.station === "hand" && !hand.werkzeug && hand.ticks === 2 && hand.level === 1 && hand.zutaten.length === 1 && hand.zutaten[0].g[0] === "flachs" && hand.xp === bank.xp && hand.wie === "bogensehne",
    `Flachs → Bogensehne von Hand: kein Werkzeug, 2 Ticks, ${hand && hand.xp} XP wie an der Werkbank, zählt für Quests wie „bogensehne“`);
  check(rucksackRezepteFuer("flachs").map((x) => x.id).join() === "bogensehne_hand" && werkTat(hand) === "weben", "Aktion am Flachs selbst: genau dieses Rezept, Bewegung „weben“");
  /* Rechnung je Waffe: Werkbank (Sehne an der Werkbank + Waffe an der Werkbank) = Rucksack (Sehne von Hand + Schnitzen + Spannen); Schnitzen und Spannen je die Hälfte */
  const fern = REZEPTE.filter((w) => w.station === "werkbank" && rezept(w.ergebnis + "_spannen")), zeilen = [], schlecht = [];
  for (const w of fern) { const sp = rezept(w.ergebnis + "_spannen"), teil = REZEPTE.find((x) => x.station === "hand" && x.werkzeug === MESSER && x.ergebnis === sp.zutaten[0].g[0]), n = w.zutaten.find((z) => z.g.includes("bogensehne")).n;
    const werkbank = n * bank.xp + w.xp, rucksack = n * hand.xp + teil.xp + sp.xp; zeilen.push(`${w.ergebnis}: ${n}×${bank.xp} + ${w.xp} = ${werkbank} | ${n}×${hand.xp} + ${teil.xp} + ${sp.xp} = ${rucksack}`);
    if (werkbank !== rucksack || Math.abs(teil.xp - sp.xp) > 1 || sp.wie !== w.id) schlecht.push(w.ergebnis); }
  if (process.env.RECHNUNG) console.log(zeilen.join("\n"));
  check(fern.length >= 16 && !schlecht.length, `${fern.length} Bögen und Armbrüste: Rucksack gesamt = Werkbank gesamt, Schnitzen und Spannen je die Hälfte (±1)${schlecht.length ? " – falsch: " + schlecht.join(", ") : ""}; z. B. ${zeilen[0]}`);
  await laden("ida", ["flachs", "flachs", "flachs"], {}); const s = { nutzer: "ida", gast: false, wx: 99.5, wy: 99.5 }, xp0 = I.berufXp("ida", "holzkunst");
  nachrichten.length = 0; H.handwerkWahl(s, "flachs", ""); const w = nachrichten.find((m) => m.s === s) || {};
  check(w.tat === "wahl" && w.rezepte.length === 1 && w.rezepte[0].id === "bogensehne_hand" && w.rezepte[0].max === 3, `Server-Auswahl für Flachs allein: Sehne von Hand, max ${w.rezepte && w.rezepte[0].max}`);
  check(H.handwerkStart(s, "bogensehne_hand", 3) === null, "drei Sehnen von Hand gewünscht"); takt(1); s.wx += 2; takt(1);
  check(I.anzahlVon("ida", "bogensehne") === 1 && I.anzahlVon("ida", "flachs") === 2 && stopp(s).grund === "bewegt" && I.berufXp("ida", "holzkunst") === xp0 + bank.xp, "eine Sehne, dann losgegangen: Abbruch „bewegt“, XP wie an der Werkbank"); }

console.log("\nBewegung");
check(werkTat(rezept(TEIL)) === "messer" && werkTat(rezept(SPANNEN)) === "spannen" && werkTat(rezept(BOGEN)) === "schnitzen", "Werk-Art: Schnitzen im Rucksack „messer“, Spannen „spannen“, Werkbank wie bisher „schnitzen“");
check(arbeitPruefen({ a: "werken", c: "schnitzen", l: "werkstueck.stamm" }).l === "werkstueck.stamm" && !arbeitPruefen({ a: "werken", l: "waffe.eidschwert" }).l && !arbeitPruefen({ a: "werken", l: "werkstueck../x" }).l, "Meldung an andere: Werkstück in der linken Hand (nur werkstueck.*)");

console.log(f ? `\n#221 Messer: ${f} FEHLER` : "\n#221 Messer: alles in Ordnung"); process.exit(f ? 1 : 0);
