/*
 * Riftmere – Bausteine für A5 (#180, Gegnerbeute in die Berufe), ohne Server-Prozess (nachgebildete Supabase):
 * besserer Köder (SammelArt.koederBesser), Wirkung „schneller laufen“ (tempo), grüne Ladung (Rezept.ladungArt, Daten.ladungArt, Treffer heilt selten),
 * Aufwertung (Rezept.aufwertung: gebunden bleibt), einmalige Reise (GegenstandDef.reise – Feld), Rabenküken als Pet des Splitterbindens.
 * Die Inhalte (Rezepte, Werte, Gegenstände) trägt Integration ein; hier mit Testrezepten.
 * Aufruf (im Ordner realtime): node test/a5-bausteine.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-a5-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as I from "./server/src/inventar"; export * as HW from "./server/src/handwerk"; export * from "./shared/gegenstaende"; export * from "./shared/kampfwerte"; export { STATIONEN, REZEPTE } from "./shared/handwerk"; export { koederFuer, hiebChance } from "./shared/sammeln"; export { tempoMal } from "./shared/wirkungen"; export { PETS, petFuerBeruf } from "./shared/pets"; export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karte"; export * from "./shared/karten";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei);
const { I, HW, STATIONEN, REZEPTE, koederFuer, tempoMal, PETS, petFuerBeruf, kampfwerte, xpFuer, NULL_XP, GRUENE_LADUNG, datenPruefen, Sim, KARTEN, FEIN, setzeKarte, begehbar } = M;
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
let ROW = []; const sb = async (pfad) => (pfad.includes("rpg_held?") ? ROW : null);
const laden = async (n, inventar) => { ROW = [{ waffe: "schwert", inventar }]; return I.inventarLaden(sb, n); };

console.log("\nBesserer Köder (Federköder)");
{ const A = { koeder: "wurm", koederBesser: { g: "federkoeder", bonus: 0.15 } };
  check(JSON.stringify(koederFuer(A, (g) => (g === "federkoeder" ? 2 : 5))) === JSON.stringify({ g: "federkoeder", bonus: 0.15 }), "mit Federköder: der wird zuerst verbraucht, Fang × 1,15");
  check(JSON.stringify(koederFuer(A, (g) => (g === "wurm" ? 5 : 0))) === JSON.stringify({ g: "wurm", bonus: 0 }), "ohne Federköder: Wurm wie bisher");
  { const S = { koederBesser: { g: "federkoeder", bonus: 0.15 } }; check(koederFuer(S, () => 0) === null && koederFuer(S, () => 1).g === "federkoeder", "ohne Pflicht-Köder (Seeaal mit der Reuse): der bessere ist freiwillig – ohne ihn wird gefangen, mit ihm mehr"); }
  check(koederFuer(A, () => 0) === "fehlt" && koederFuer({}, () => 0) === null && koederFuer({ koederBesser: { g: "federkoeder", bonus: 0.1 } }, (g) => (g === "federkoeder" ? 1 : 0)).g === "federkoeder", "ohne Köder: fehlt · ohne Köderpflicht: keiner"); }

console.log("\nSchneller laufen (Leichtfuß)");
{ const jetzt = 1e12; check(tempoMal([{ id: "leichtfuss", art: "trank", werte: { tempo: 0.1 }, bis: jetzt + 1000 }], jetzt) === 1.1 && tempoMal([{ id: "x", art: "trank", werte: { tempo: 0.1 }, bis: jetzt - 1 }], jetzt) === 1 && tempoMal(undefined) === 1, "tempo 0,1 → Laufen × 1,1, abgelaufen → × 1");
  setzeKarte(KARTEN.welt, FEIN); const s = Sim.welt(9, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; s.wesen = s.wesen.filter((w) => w.held);
  let p = null; for (let r = 0; r < 40 && !p; r++) for (let dx = -r; dx <= r && !p; dx++) { const x = 6560 + dx - U[0], y = 5820 - U[1]; if ([...Array(12).keys()].every((k) => begehbar(x + k, y))) p = { x: x + 0.5, y: y + 0.5 }; }
  const weg = (mal) => { const id = s.beitreten("schildwaechter", 0, { x: p.x, y: p.y }, kampfwerte({ ...NULL_XP }, {}, 1)), h = s.nach(id); h.tempoMal = mal; h.pfad = [{ x: p.x + 10, y: p.y }]; const x0 = h.x; for (let i = 0; i < 20; i++) s.schritt(); const d = h.x - x0; s.wesen = s.wesen.filter((w) => w !== h); return d; };
  const a = weg(1), b = weg(1.1); check(b > a * 1.05 && b < a * 1.15, `in der Kampfwelt: mit Leichtfuß weiter in derselben Zeit (${a.toFixed(2)} → ${b.toFixed(2)} Felder)`); }

console.log("\nGrüne Ladung");
const L = STATIONEN.bindestein, BEI = { nutzer: "gruen", gast: false, wx: L.x, wy: L.y }, gesendet = []; HW.handwerkEinrichten({ sb, senden: (_s, m) => gesendet.push(m) }); HW.HANDWERK_QUEST.schalter = () => true;
const arbeiten = (n = 40) => { for (let t = 1; t <= n; t++) HW.handwerkTakt(1e13 + t * 600); };
const basis = REZEPTE.find((r) => r.id === "waffe_laden_selten"); REZEPTE.push({ ...basis, id: "test_gruen", ladungArt: "gruen", zutaten: [{ g: ["seelenlicht"], n: 1 }] });
await laden("gruen", { angelegt: { waffe: "eidschwert" }, rucksack: [{ g: "splitter", n: 50 }, { g: "seelenlicht", n: 5 }], v: 2, berufe: { splitterbinden: xpFuer(40) } });
check(HW.handwerkStart(BEI, "test_gruen", 3) === null, "grüne Ladung beginnt am Bindestein"); arbeiten(10);
{ const d = I.inventarVon("gruen").angelegtD.waffe; check(d.ladungen === 3 && d.ladungArt === "gruen", `3 grüne Ladungen an der Waffe (${JSON.stringify(d)})`); }
check(/grüne Ladungen – erst am Bindestein entladen/.test(HW.handwerkStart(BEI, "waffe_laden_selten", 1) || ""), "gewöhnlich dazu laden geht nicht: erst entladen (eine Art je Waffe)");
check(datenPruefen({ ladungen: 3, ladungArt: "gruen" }).ladungArt === "gruen" && !datenPruefen({ ladungArt: "gruen" }), "gespeichert und geladen: die Art bleibt, ohne Ladung keine Art");
{ const kw = kampfwerte({ ...NULL_XP }, { waffe: "eidschwert" }, 1, {}, { geladen: true, gruen: true }), kw0 = kampfwerte({ ...NULL_XP }, { waffe: "eidschwert" }, 1, {}, { geladen: true });
  check(kw.gruen && kw.gruen.chance === GRUENE_LADUNG.chance && kw.gruen.heilt === 1 && !kw0.gruen, `Kampfwerte: grüne Ladung heilt mit ${GRUENE_LADUNG.chance * 100} % um ${GRUENE_LADUNG.heilt} LP`);
  const s = Sim.welt(4, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; s.wesen = s.wesen.filter((w) => w.held);
  const id = s.beitreten("schildwaechter", 0, { x: 160.5, y: 52.5 }, { ...kw, gruen: { chance: 1, heilt: 1 } }), h = s.nach(id); h.lp = Math.max(1, h.max - 5); s.angreifer("bandit_dolch", { x: 161.5, y: 52.5 }, id); const b = s.wesen.find((w) => w.typ === "bandit_dolch");
  /* direkt: ein Treffer des Helden (Wurf mit voller Trefferchance) */ const vor = h.lp; let n = 0; for (let i = 0; i < 30 && !n; i++) n = s.treffen(h, b, { art: "nah", grund: 5, min: 5 }, true) || 0;
  check(n > 0 && h.lp === vor + 1, `ein Treffer mit grüner Ladung (Chance 1 im Test) heilt 1 LP (${vor} → ${h.lp})`); }

console.log("\nAufwertung");
REZEPTE.push({ ...basis, id: "test_aufwertung", ergebnis: "magiepanzer", ladungArt: undefined, aufwertung: true, fuer: undefined, zutaten: [{ g: ["lederpanzer"], n: 1 }, { g: ["seelenlicht"], n: 1 }] });
await laden("auf", { angelegt: {}, rucksack: [{ g: "lederpanzer", n: 1, d: { gebunden: true } }, { g: "seelenlicht", n: 2 }, { g: "lederpanzer", n: 1 }], v: 2, berufe: { splitterbinden: xpFuer(40) } });
check(HW.handwerkStart({ ...BEI, nutzer: "auf" }, "test_aufwertung", 1) === null, "Aufwertung beginnt"); arbeiten(10);
{ const r = I.kompakt(I.inventarVon("auf").rucksack), m = r.find((x) => (typeof x === "string" ? x : x.g) === "magiepanzer");
  check(m && typeof m !== "string" && m.d && m.d.gebunden && r.filter((x) => (typeof x === "string" ? x : x.g) === "lederpanzer").length === 1, "das aufgewertete Stück bleibt gebunden (das erste Stück wurde aufgewertet)"); }

console.log("\nReise und Pet");
check(Object.values(M.GEGENSTAENDE).every((G) => !G.reise || (Number.isFinite(G.reise.x) && Number.isFinite(G.reise.y) && G.reise.region)), "GegenstandDef.reise: Stelle und Region (der Server verbraucht und versetzt, inv tat „reisen“)");
check(PETS.rabenkueken && PETS.rabenkueken.datei === "pet.rabenkueken" && PETS.rabenkueken.beruf === "splitterbinden" && PETS.rabenkueken.nurBeute && !petFuerBeruf("splitterbinden") && petFuerBeruf("bergbau") === PETS.steinbert && M.GEGENSTAENDE.pet_rabenkueken, "Rabenküken: Pet des Splitterbindens, nur als Beute (Oberster Rabenpriester) – kein Wurf beim Einfangen; Gegenstand pet_rabenkueken");
await laden("raben", { angelegt: {}, rucksack: ["pet_rabenkueken"], v: 2 });
check(I.petAktivSetzen(sb, "raben", "rabenkueken") === null && (I.inventarVon("raben").pets || []).includes("rabenkueken"), "als Beute bekommen (Gegenstand im Rucksack): das Rabenküken lässt sich rufen und zählt als gefunden");
console.log(f ? `\nA5-Bausteine: ${f} FEHLER` : "\nA5-Bausteine: alles in Ordnung");
process.exit(f ? 1 : 0);
