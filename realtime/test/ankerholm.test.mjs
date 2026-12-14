/*
 * Riftmere – Systeme für die Einsteiger-Insel Ankerholm (#190), ohne Server-Prozess (nachgebildete Supabase):
 * Schalter und neue Figuren (Merker „ankerholm“, ohne Waffe; alte Helden nicht), Bed.merker, Übungspuppen (nur eine Kampfart),
 * Auswahl ganzer Sätze im Abschlussfenster (belohnung.wahl mit name/mit), „nehmen“ auch angelegter Gegenstände, QuestDef.ankunft.
 * Mit einer Testquest – die echte („Gestrandet auf Ankerholm“) schreibt die Rolle Quests.
 * Aufruf (im Ordner realtime): node test/ankerholm.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-ankerholm-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as QM from "./server/src/questmotor"; export * as I from "./server/src/inventar"; export * as QB from "./shared/questbau"; export { QUESTS } from "./shared/quests"; export { ANKERHOLM, aufAnkerholm } from "./shared/ankerholm"; export { wahlPruefen } from "./shared/belohnungswahl"; export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karte"; export * from "./shared/karten"; export * from "./shared/kampfwerte";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { QM, I, QB, QUESTS, ANKERHOLM, aufAnkerholm, wahlPruefen, Sim, KARTEN, FEIN, setzeKarte, kampfwerte, NULL_XP, MONSTER, begehbar } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const ROWS = {}, GESETZT = [];
const sb = async (pfad, init) => { const b = init && init.body ? JSON.parse(init.body) : {}; if (pfad.includes("quest_setzen")) { GESETZT.push(b); return true; }
  if (pfad.includes("inventar_setzen") || pfad.includes("quest_abschluss")) return true; const u = (/user_id=eq\.([^&]+)/.exec(pfad) || [])[1]; if (pfad.includes("rpg_held?")) return ROWS[u] || []; return null; };

console.log("\nSchalter und neue Figuren");
check(typeof ANKERHOLM.an === "boolean", `Schalter ANKERHOLM.an = ${ANKERHOLM.an}`);
check(aufAnkerholm(ANKERHOLM.feuer[0], ANKERHOLM.feuer[1]) && !aufAnkerholm(6400, 6400), "das Feuer liegt auf der Insel, die Waldmark nicht");
process.env.ANKERHOLM = "0"; ROWS.aus = [{ waffe: "schwert" }]; { const e = await I.inventarLaden(sb, "aus"); check(e.inv.angelegt.waffe === "ritterschwert" && !(e.inv.merker || []).includes("ankerholm"), "Schalter aus (ANKERHOLM=0): neue Figur wie bisher (Startwaffe, kein Merker)"); }
process.env.ANKERHOLM = "1";
ROWS.neu = [{ waffe: "bogen" }]; { const e = await I.inventarLaden(sb, "neu"); check(!e.inv.angelegt.waffe && !e.inv.angelegt.brust && (e.inv.merker || []).includes("ankerholm"), "Schalter an: neue Figur ohne Waffe, mit Merker „ankerholm“"); }
ROWS.alt = [{ waffe: "stab", quests: { die_gesperrte_strasse: { s: "fertig" } } }]; { const e = await I.inventarLaden(sb, "alt"); check(e.inv.angelegt.waffe === "hirtenstab" && !(e.inv.merker || []).includes("ankerholm"), "alter Held ohne gespeichertes Inventar (hat Quests): bleibt, wie er ist"); }
ROWS.xp = [{ waffe: "schwert", skill_staerke: 500 }]; { const e = await I.inventarLaden(sb, "xp"); check(!(e.inv.merker || []).includes("ankerholm"), "alter Held mit Kampf-XP: kein Merker"); }
ROWS.gespeichert = [{ waffe: "schwert", inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [], v: 2 } }]; { const e = await I.inventarLaden(sb, "gespeichert"); check(!(e.inv.merker || []).includes("ankerholm"), "Held mit gespeichertem Inventar: kein Merker"); }

console.log("\nBedingung Bed.merker");
{ const Q = { id: "t", schritte: [] }; check(QB.gilt(Q, "", { merker: "ankerholm" }, { hat: () => false, verloren: () => false, merker: (m) => m === "ankerholm" }) && !QB.gilt(Q, "", { merker: "ankerholm" }, { hat: () => false, verloren: () => false }) && !QB.gilt(Q, "", { merker: "ankerholm" }, { hat: () => false, verloren: () => false, merker: () => false }), "gilt nur mit dem Merker (ohne Kontext.merker: nie)"); }

console.log("\nÜbungspuppen");
check(["puppe_nah", "puppe_fern", "puppe_magie"].every((t) => MONSTER[t] && MONSTER[t].zielscheibe && MONSTER[t].nurArt === t.slice(6)), "drei Puppen: Zielscheiben mit je einer Kampfart");
setzeKarte(KARTEN.welt, FEIN);
const L1 = { ...NULL_XP };
function probe(waffe) { const s = Sim.welt(5, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; s.wesen = s.wesen.filter((w) => w.held);
  let p = null; for (let r = 0; r < 40 && !p; r++) for (let dx = -r; dx <= r && !p; dx++) { const x = 6560 + dx - U[0], y = 5820 - U[1]; if ([0, 1, 2, 3].every((k) => begehbar(x + k, y))) p = { x: x + 0.5, y: y + 0.5 }; }
  const id = s.beitreten("schildwaechter", 0, { x: p.x + 1, y: p.y }, kampfwerte(L1, { waffe }, 1)), h = s.nach(id); h.zielscheibeFrei = true; return { s, h, p }; }
for (const [waffe, art] of [["ritterschwert", "nah"], ["jagdbogen", "fern"], ["hirtenstab", "magie"]]) { const { s, h, p } = probe(waffe); const erg = {};
  for (const t of ["puppe_nah", "puppe_fern", "puppe_magie"]) { s.angreifer(t, { x: p.x, y: p.y }, h.id); const z = s.wesen.filter((w) => w.typ === t).at(-1); s.zustand(); s.abziehen(z, 5, h); const ev = s.zustand().ev;
    erg[t] = ev.some((e) => e.a === "treffer" && e.typ === t && e.art === art) ? "treffer" : ev.some((e) => e.a === "text" && /spürt nur/.test(e.t)) ? "leer" : "?"; check(z.lp === z.max, `${t}: unverwundbar`); }
  check(erg["puppe_" + art] === "treffer" && Object.entries(erg).filter(([t]) => t !== "puppe_" + art).every(([, v]) => v === "leer"), `${waffe} (${art}): trifft nur die ${art === "nah" ? "rote" : art === "fern" ? "grüne" : "blaue"} Puppe, die anderen „spüren nur …“`); }

console.log("\nSätze zur Wahl, nehmen auch angelegt, Ankunft");
const SAETZE = [{ id: "nah", name: "Weg des Schwertes", g: "ritterschwert", mit: [{ g: "rundschild" }, { g: "lederpanzer" }] }, { id: "fern", name: "Weg des Bogens", g: "jagdbogen", mit: [{ g: "lederpanzer" }] },
  { id: "magie", name: "Weg des Stabes", g: "hirtenstab", mit: [{ g: "trainingshose" }] }];
const X0 = 7700, Y0 = 5600, ANK = { x: 6420, y: 6420, region: "waldmark" };
const Q = { id: "test_ankerholm", titel: "Test", ort: "test", start: "", logNeu: "neu", logFertig: "fertig", logAbgabe: "abgabe", geber: "telse", belohnungText: "", ankunft: ANK,
  voraussetzungen: [{ text: "neue Figur", wenn: { merker: "ankerholm" } }],
  belohnung: { splitter: 50, wahl: SAETZE }, figuren: [{ id: "telse", name: "Telse", modell: "npc.hafen_frau", x: X0, y: Y0, blick: [0, 1] }], schritte: [{ id: "da", text: "da", log: "da", ereignis: { art: "antwort" } }],
  dialoge: { telse: { reden: [{ wenn: { phase: ["neu"], voraussetzungen: true }, zeilen: ["Gestrandet."], antworten: ["ja"] }, { wenn: { phase: ["laeuft"] }, zeilen: ["Bereit?"], antworten: ["ablegen"] }, { zeilen: ["Du bist nicht von der Seeschwalbe."], antworten: [] }],
    optionen: [{ id: "ja", text: "Ja", folge: [{ f: { zeilen: ["Gut."], start: true, erledige: ["da"] } }] }, { id: "ablegen", text: "Ablegen", folge: [{ f: { zeilen: ["Leinen los."], abschluss: true, nehmen: [{ g: "ritterschwert" }] } }] }] } } };
QUESTS.push(Q);
{ const L = QB.lohnListe(Q).find((z) => z.art === "wahl"); check(L && L.optionen.length === 3 && L.optionen[0].id === "nah" && L.optionen[0].name === "Weg des Schwertes" && L.optionen[0].mit.map((m) => m.g).join() === "rundschild,lederpanzer", "Abschlussfenster: drei Sätze mit Name und Teilen"); }
check(wahlPruefen(Q).length === 0, `Regel „Belohnung zur Auswahl“: alle Teile auch anders zu bekommen (${wahlPruefen(Q).join("; ") || "ok"})`);
check(wahlPruefen({ ...Q, belohnung: { wahl: [{ g: "lederpanzer", mit: [{ g: "rundschild" }] }, { g: "lederpanzer" }] } }).some((t) => /dieselben Kennung|derselben Kennung/.test(t)), "zwei Wahlen mit gleicher Kennung: Fehler (id setzen)");
/* ein alter Held bekommt die Quest nicht */
ROWS.alt2 = [{ waffe: "schwert", inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [], v: 2 } }]; await I.inventarLaden(sb, "alt2"); QM.staendeLaden("alt2", {}, sb);
{ const r = QM.motorReden(sb, "alt2", "telse", X0, Y0); check(r.dialog && /nicht von der Seeschwalbe/.test(r.dialog.zeilen[0].text), "alter Held ohne Merker: Telse bietet die Quest nicht an"); }
/* neue Figur: Quest annehmen, Haukes Schwert in der Hand */
ROWS.anna = [{ waffe: "schwert" }]; await I.inventarLaden(sb, "anna"); QM.staendeLaden("anna", {}, sb);
{ const r = QM.motorReden(sb, "anna", "telse", X0, Y0); check(r.dialog && /Gestrandet/.test(r.dialog.zeilen[0].text), "neue Figur mit Merker: Telse bietet die Quest an"); }
await QM.motorAntworten(sb, "anna", "telse", "ja", { x: X0, y: Y0 });
I.aufnehmen(sb, "anna", "ritterschwert", 1, false); { const i = I.inventarVon("anna"), k = i.rucksack.findIndex((x) => x && (typeof x === "string" ? x : x.g) === "ritterschwert") /* #220: Fach */; I.anlegen(sb, "anna", k); }
check(I.inventarVon("anna").angelegt.waffe === "ritterschwert" && I.anzahlVon("anna", "ritterschwert") === 0 && I.anzahlMitAngelegt("anna", "ritterschwert") === 1, "das geliehene Schwert ist angelegt (nicht im Rucksack)");
QM.motorReden(sb, "anna", "telse", X0, Y0); { const r = await QM.motorAntworten(sb, "anna", "telse", "ablegen", { x: X0, y: Y0 });
  check(!r.fehler && r.abholen === Q.id && !I.inventarVon("anna").angelegt.waffe, `„nehmen“ nimmt das angelegte Schwert (${r.fehler || "ok"}), der Lohn wartet aufs Abholen`); }
{ const r = await QM.motorAbholen(sb, "anna", Q.id, { x: X0, y: Y0 }); check(r.wahlFehlt, "ohne Wahl: nichts gebucht"); }
{ const r = await QM.motorAbholen(sb, "anna", Q.id, { x: X0, y: Y0 }, "jagdbogen"); check(r.wahlFehlt, "die Kennung eines Satzes ist seine id, nicht der Gegenstand"); }
{ ROWS.anna = [{ waffe: "schwert", quests: {} }]; const r = await QM.motorAbholen(sb, "anna", Q.id, { x: X0, y: Y0 }, "nah"); const i = I.inventarVon("anna"), hat = (g) => I.kompakt(i.rucksack).some((x) => (typeof x === "string" ? x : x.g) === g);
  check(!r.fehler && r.gewaehlt === "nah" && hat("ritterschwert") && hat("rundschild") && hat("lederpanzer") && !hat("jagdbogen") && !hat("hirtenstab"), `Satz „Weg des Schwertes“ gewählt: Schwert, Schild und Lederpanzer im Rucksack (${r.fehler || (r.gegenstaende || []).join(", ")})`); }
console.log("\nEinsteiger-Quest zählt nicht als Quest (Nutzer, KANON)");
{ const E = { ...Q, id: "test_einsteiger", einsteiger: true, punkte: 3 }, N = { ...Q, id: "test_normal", punkte: 3 }; QUESTS.push(E, N);
  check(!QB.lohnListe(E).some((z) => z.art === "punkte") && QB.lohnListe(N).some((z) => z.art === "punkte"), "Abschlussfenster: keine Questpunkt-Zeile");
  check(QB.abschlussTitel(E) === "Bereit zum Ablegen" && QB.abschlussTitel(N) === "Quest abgeschlossen!" && QB.abschlussTitel({ ...E, abschlussTitel: "X" }) === "X", "eigene Überschrift „Bereit zum Ablegen“");
  QM.staendeLaden("bert", { test_einsteiger: { s: "fertig" }, test_normal: { s: "fertig" } }, sb); check(QM.questpunkte("bert") === 3, `Questpunkte zählen nur die normale Quest (${QM.questpunkte("bert")})`); }
console.log(f ? `\nAnkerholm: ${f} FEHLER` : "\nAnkerholm: alles in Ordnung");
process.exit(f ? 1 : 0);
