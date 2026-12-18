/*
 * Riftmere – Tod (A3; shared/tod.ts, server/src/tod.ts, inventar.todAnwenden), ohne Server-Prozess (nachgebildete Supabase):
 * 5 wertvollste Plätze und alles Nicht-Handelbare bleiben, Splitter fallen immer, Ladung der „(s)“-Waffen geht verloren,
 * Todeshaufen 30 min nur für den Besitzer, dann 30 min für alle, dann weg; je Tod ein eigener Haufen;
 * sicher (Quest-Fassung, sichere Bosse/Instanzen) und gefährlich; in einer Instanz vor dem Eingang. Schalter AUS bis A3.
 * Aufruf (im Ordner realtime): node test/tod.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-tod-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/tod"; export * as I from "./server/src/inventar"; export * as T from "./server/src/tod"; export { BOSSE, INSTANZEN } from "./shared/bosse"; export { GEGENSTAENDE } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { TOD, todWert, todAufteilen, I, T, BOSSE, INSTANZEN, GEGENSTAENDE } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const ROWS = {}; const sb = async (pfad) => { if (pfad.includes("inventar_setzen")) return true; const u = (/user_id=eq\.([^&]+)/.exec(pfad) || [])[1]; if (pfad.includes("rpg_held?")) return ROWS[u] || []; return null; };
const G = (g) => typeof g === "string" ? g : g.g, hat = (inv, g) => I.kompakt(inv.rucksack).some((x) => G(x) === g) || Object.values(inv.angelegt).includes(g);

console.log("\nRegeln");
process.env.TOD = "0"; check(!T.todAn(), "TOD=0 schaltet ihn aus (ältere Tests)"); delete process.env.TOD; check(T.todAn() === TOD.an, `ohne Umgebung gilt der Schalter (TOD.an = ${TOD.an})`);
check(TOD.behalten === 5 && TOD.zeiten.privat === 30 * 60_000 && TOD.zeiten.offen === 30 * 60_000, "5 Plätze behalten · Haufen 30 min privat, 30 min für alle");
check(todWert("eidschwert_legendaer") > todWert("ritterschwert") && todWert("splitter") >= 0, `Wert aus dem Laden bzw. Grundwert (Eidschwert ${todWert("eidschwert_legendaer")}, Trainingsschwert ${todWert("ritterschwert")})`);
{ const roh = Object.keys(GEGENSTAENDE).find((g) => GEGENSTAENDE[g].art === "Rohstoff" || /erz/.test(g)); check(roh && todWert(roh) > 0, `Rohstoffe haben einen Wert (${roh}: ${roh ? todWert(roh) : "–"}) – todWert überschreibt ihn`); }
{ const P = [{ g: "erz_eisen", n: 200, i: 0 }, { g: "eidschwert_legendaer", n: 1, angelegt: "waffe" }, { g: "ritterschwert", n: 1, i: 1 }, { g: "erz_eisen", n: 1, i: 3 }, { g: "splitter", n: 500, i: 2 }];
  const { bleibt, faellt } = todAufteilen(P, "normal", 2); check(todWert("erz_eisen") > 0 && todWert("erz_eisen") * 200 > todWert("ritterschwert") && bleibt.map((p) => p.g + p.n).sort().join() === "eidschwert_legendaer1,erz_eisen200" && faellt.some((p) => p.g === "splitter"),
    `ein Stapel zählt mit seinem Gesamtwert (200 Eisenerz = ${todWert("erz_eisen") * 200} schlägt das Trainingsschwert ${todWert("ritterschwert")}), Splitter fallen immer`); }
{ const P = [{ g: "a1", n: 1, i: 0 }]; const quest = Object.keys(GEGENSTAENDE).find((g) => GEGENSTAENDE[g].untauschbar);
  const Q = [{ g: quest, n: 1, i: 0 }, { g: "ritterschwert", n: 1, i: 1, d: { gebunden: true } }, { g: "rundschild", n: 1, i: 2 }];
  const n = todAufteilen(Q, "normal", 0), g = todAufteilen(Q, "gefaehrlich"), s = todAufteilen(Q, "sicher");
  check(n.bleibt.length === 2 && n.faellt.map((p) => p.g).join() === "rundschild", "Nicht-Handelbares (Quest, gebunden) bleibt zusätzlich zu den 5");
  check(g.bleibt.length === 2 && g.faellt.map((p) => p.g).join() === "rundschild", "gefährlicher Boss: alles außer dem Nicht-Handelbaren fällt");
  check(s.faellt.length === 0, "sicher: nichts fällt"); void P; }
{ const P = [{ g: "rundschild", n: 1, i: 0 }, { g: "rundschild", n: 1, angelegt: "nebenhand" }]; check(todAufteilen(P, "normal", 1).bleibt[0].angelegt === "nebenhand", "gleicher Wert: das Angelegte gewinnt"); }

console.log("\nInventar und Todeshaufen");
process.env.TOD = "1"; check(T.todAn(), "TOD=1 schaltet ihn zum Testen ein");
const Rs = ["eidschwert_legendaer", "eisenwacht_legendaer", "ritterschwert", "rundschild", "lederpanzer", "jagdbogen", "hirtenstab"].filter((g) => GEGENSTAENDE[g]);
const quest = Object.keys(GEGENSTAENDE).find((g) => GEGENSTAENDE[g].untauschbar);
ROWS.anna = [{ waffe: "schwert", inventar: { angelegt: { waffe: "eidschwert_legendaer" }, angelegtD: { waffe: { ladungen: 40 } }, rucksack: [...Rs.slice(1), { g: "splitter", n: 300 }, quest], v: 2 } }];
await I.inventarLaden(sb, "anna"); const vor = I.inventarVon("anna");
const t0 = 1_000_000_000_000, X = 6700.5, Y = 6000.5; const r = T.todBuchen(sb, "anna", "normal", X, Y, t0), nach = I.inventarVon("anna");
const behalten = [...Object.values(nach.angelegt), ...I.kompakt(nach.rucksack).map(G)];
check(behalten.filter((g) => g !== quest).length === 5 && hat(nach, quest) && !hat(nach, "splitter"), `5 wertvollste und das Questding bleiben, die Splitter nicht (${behalten.join(", ")})`);
check(nach.angelegt.waffe === "eidschwert_legendaer" && !(nach.angelegtD && nach.angelegtD.waffe && nach.angelegtD.waffe.ladungen), "die geladene Waffe bleibt, ihre Ladung ist weg");
check(r.haufen && r.haufen.n === (I.kompakt(vor.rucksack).length + 1) - (behalten.length) && /Du bist gefallen\. Deine Sachen liegen bei .+\. Du hast 30 Minuten/.test(r.text), `Todeshaufen mit ${r.haufen ? r.haufen.n : 0} Stücken, Chatzeile: „${r.text}“`);
const sicht = (wer, t) => I.bodenSicht("", wer, t, { x: X, y: Y }).filter((b) => b.h === r.haufen.id);
check(sicht("anna", t0 + 1000).length === r.haufen.n && sicht("ben", t0 + 1000).length === 0, "die ersten 30 min sieht ihn nur Anna");
check(sicht("ben", t0 + 31 * 60_000).length === r.haufen.n, "danach 30 min für alle");
check(sicht("anna", t0 + 61 * 60_000).length === 0, "nach 60 min ist er weg");
check(sicht("anna", t0 + 1000).some((b) => b.g === "splitter" && b.n === 300), "die Splitter liegen auf dem Haufen (300)");
check(T.haufenVon("anna", t0 + 1000).length === 1 && T.haufenVon("anna", t0 + 1000)[0].offenAb === t0 + 30 * 60_000, "für die Karte: Stelle, Region, offenAb, bis");
{ const r2 = T.todBuchen(sb, "anna", "normal", X + 10, Y, t0 + 60_000); check(T.haufenVon("anna", t0 + 70_000).length === (r2.haufen ? 2 : 1), "erneuter Tod: ein eigener Haufen, der alte läuft weiter"); }
{ const b = I.bodenSicht("", "anna", t0 + 1000, { x: X, y: Y }).filter((x) => x.h === r.haufen.id).map((x) => x.i), feh = []; for (const id of b) { const e = I.bodenAufheben(sb, "anna", "", id, X, Y, t0 + 2000); if (e) feh.push(e); }
  check(!feh.length || feh.every((e) => /voll/.test(e)), `„Alles nehmen“: alle Stücke des Haufens auf einmal aufheben (${feh[0] || "ok"})`);
  if (!feh.length) { const vorher = T.haufenVon("anna", t0 + 3000).length; check(!I.haufenLiegt(r.haufen.id, t0 + 3000) && T.haufenLeer(r.haufen.id) === "anna" && T.haufenVon("anna", t0 + 3000).length === vorher - 1, "ganz aufgehoben: der Haufen verschwindet aus der Liste des Besitzers (neue Liste an seine Karte)"); } }
ROWS.ben = [{ waffe: "schwert", inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [{ g: "splitter", n: 10 }], v: 2 } }]; await I.inventarLaden(sb, "ben");
{ const s = T.todBuchen(sb, "ben", "sicher", X, Y, t0); check(!s.haufen && hat(I.inventarVon("ben"), "splitter") && /verliert niemand etwas/.test(s.text), "sicherer Tod: kein Haufen, nichts verloren"); }

console.log("\nWelche Regel gilt");
const IQ = INSTANZEN.find((d) => d.gegner && d.gegner.some((g) => BOSSE[g.art])) || INSTANZEN[0];
{ const fs = await import("node:fs"), k = fs.readFileSync("client/src/welt/kampf.ts", "utf8"), a = fs.readFileSync("client/src/welt/anschluss.ts", "utf8");
  check(/aufAnkerholm\(this\.zone\.x0 \+ ich\[4\]/.test(k) && /zurück ans Feuer/.test(k) && /ez_tod_insel/.test(a) && /am Feuer der Mannschaft wieder zu dir gekommen/.test(a), "Ankerholm im Browser: nach dem Tod „ans Feuer“, nicht „Waldmark“ (welt/kampf.ts, anschluss.ts)"); }
{ const h = { id: 1, typ: "schildwaechter", x: 52, y: 42, held: true }, p = { id: 2, typ: "bandit_dolch", x: 53, y: 42, zielId: 1 }; const a = T.todArtBei(h, [h, p], [12160, 9600]); check(a.art === "sicher", `Ankerholm (Einsteiger-Insel, Bucht der Plünderer): Tod ist sicher, kein Haufen (${a.art} · ${a.grund})`); check(T.todArtBei(h, [h, p], [6400, 6400]).art === "normal", "Gegenprobe Waldmark: normaler Tod"); }
{ const h = { id: 1, typ: "schildwaechter", x: 10, y: 10, held: true, instanz: `${IQ.id}:anna:quest` }; const a = T.todArtBei(h, [h], [0, 0]); check(a.art === "sicher", `Quest-Fassung (${IQ.id}): immer sicher`); }
{ const alt = IQ.vor, altTod = IQ.tod; IQ.vor = [100, 200]; IQ.tod = "gefaehrlich"; const h = { id: 1, typ: "schildwaechter", x: 10, y: 10, held: true, instanz: `${IQ.id}:anna:stark` }; const a = T.todArtBei(h, [h], [0, 0]);
  check(a.art === "gefaehrlich" && a.x === 100 && a.y === 200, "Instanz (starke Fassung): Regel der Instanz, Haufen vor dem Eingang (vor)"); IQ.vor = alt; IQ.tod = altTod; }
{ const typ = Object.keys(BOSSE)[0], alt = BOSSE[typ].tod; BOSSE[typ].tod = "sicher"; const h = { id: 1, typ: "schildwaechter", x: 10, y: 10, held: true }, b = { id: 2, typ, x: 12, y: 10, zielId: 1 };
  check(T.todArtBei(h, [h, b], [0, 0]).art === "sicher", `offene Welt: der angreifende Boss (${typ}) bestimmt die Regel`); BOSSE[typ].tod = "gefaehrlich"; check(T.todArtBei(h, [h, b], [0, 0]).art === "gefaehrlich", "… auch gefährlich");
  BOSSE[typ].tod = alt; check(T.todArtBei(h, [h, { ...b, x: 80, zielId: 0 }], [0, 0]).art === "normal", "ohne Boss in der Nähe: normal"); }
check(Object.values(BOSSE).every((b) => b.tod === undefined || b.tod === "sicher" || b.tod === "gefaehrlich"), "Feld BossDef.tod: nur „sicher“ oder „gefaehrlich“ (Einstufung: Integration mit dem Nutzer)");
console.log(f ? `\nTod: ${f} FEHLER` : "\nTod: alles in Ordnung");
process.exit(f ? 1 : 0);
