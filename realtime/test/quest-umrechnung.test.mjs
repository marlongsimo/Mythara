/*
 * Riftmere – #307 Zusammenlegen von Quests: Umrechnung der gespeicherten Stände beim Login (idempotent), alte Kennung zählt als erledigt,
 * kein Lohn doppelt, Questpunkte bleiben, abgelöste Quests werden neuen Spielern nicht mehr angeboten. Mit einer Test-Quest, ohne Supabase.
 * Aufruf (im Ordner realtime): node test/quest-umrechnung.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-quest-umrechnung-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as QM from "./server/src/questmotor"; export * as I from "./server/src/inventar"; export * as QB from "./shared/questbau"; export { QUESTS, questPhase, aufgegangen } from "./shared/quests";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { QM, I, QB, QUESTS, questPhase, aufgegangen } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };

/* Test-Quest B (bleibt): alte Schritte b1, b2 (Zähler 3), hinten dran die aus A: a1, a2 (Zähler 2). A hatte x1, x2 (Zähler 2). */
const S = (id, anzahl) => ({ id, text: id, ereignis: { art: "erlegen", typ: id }, ...(anzahl ? { anzahl } : {}) });
const F = { id: "test_wirt", name: "Wirt", modell: "x", x: 0, y: 0, blick: [0, 1] };
const B = { id: "test_b", titel: "B", ort: "", start: "", logNeu: "", logFertig: "", logAbgabe: "", geber: "test_wirt", figuren: [F], dialoge: {}, belohnungText: "",
  schritte: [S("b1"), S("b2", 3), S("a1"), S("a2", 2)], punkte: 3, belohnung: { splitter: 100 }, belohnungAlt: { splitter: 60 },
  nimmtAuf: [{ id: "test_a", punkte: 1, schritte: [{ alt: "x1", neu: "a1" }, { alt: "x2", neu: "a2", anzahl: 2 }] }] };
const W = { ...B, id: "test_w", schritte: [S("w1")], nimmtAuf: undefined, belohnungAlt: undefined, punkte: 1, abgeloest: true, belohnung: { splitter: 5 } };
QUESTS.push(B, W);
const roh = (o) => (id) => o[id] || "";
const L = (s) => QB.lage(B, s), bitsVon = (s) => L(s).bits, bitFuer = (id) => 1 << B.schritte.findIndex((x) => x.id === id);

console.log("\n1 · Umrechnung (shared/questbau aufnehmen)");
const aHalb = "auftrag_1_1";                 /* A: x1 erledigt, x2 bei 1/2 */
const aFertig = QB.aufnehmen(B, "", roh({ test_a: "fertig" }));
check(L(aFertig).phase === "laeuft" && bitsVon(aFertig) === (bitFuer("a1") | bitFuer("a2")) && L(aFertig).z[1] === 2, `A fertig, B neu → B läuft, A-Schritte gesetzt (${aFertig})`);
const bOffen = "auftrag_1_2_0";                /* B: b1 erledigt, b2 bei 2/3 */
const m1 = QB.aufnehmen(B, bOffen, roh({ test_a: "fertig" }));
check(bitsVon(m1) === (bitFuer("b1") | bitFuer("a1") | bitFuer("a2")) && L(m1).z[0] === 2 && L(m1).z[1] === 2, `A fertig, B offen → B-Fortschritt bleibt, A-Schritte dazu (${m1})`);
const m2 = QB.aufnehmen(B, "", roh({ test_a: aHalb }));
check(bitsVon(m2) === bitFuer("a1") && L(m2).z[1] === 1 && L(m2).phase === "laeuft", `A läuft → B läuft mit den A-Schritten an neuer Stelle (${m2})`);
check(QB.aufnehmen(B, "", roh({})) === "" && QB.aufnehmen(B, "angeboten", roh({ test_a: "angeboten" })) === "angeboten", "A neu → nichts");
check(QB.aufnehmen(B, "fertig", roh({ test_a: aHalb })) === "fertig" && QB.aufnehmen(B, "abholbereit", roh({ test_a: "fertig" })) === "abholbereit", "B fertig oder abholbereit → bleibt");
for (const [nm, sB, a] of [["A fertig", bOffen, "fertig"], ["A halb", "", aHalb], ["B offen, A halb", bOffen, aHalb]]) {
  const e1 = QB.aufnehmen(B, sB, roh({ test_a: a })), e2 = QB.aufnehmen(B, e1, roh({ test_a: a })); check(e1 === e2, `idempotent (${nm}): zweimal umrechnen = einmal`); }
const weiter = QB.ereignis(B, m2, { art: "erlegen", typ: "a2" });
check(QB.aufnehmen(B, weiter, roh({ test_a: aHalb })) === weiter && L(weiter).z[1] === 2, "nach weiterem Fortschritt in B ändert eine neue Umrechnung nichts (Zähler nicht zurück)");

{ /* Quests: Abgabe von A war kein Schritt, in B ist sie einer – Eintrag hinter den alten Schritten zählt nur bei A fertig; Schritt ohne Ziel (neu fehlt) wird übersprungen */
  const B2 = { ...B, id: "test_b2", schritte: [...B.schritte, S("a_abgabe")], nimmtAuf: [{ ...B.nimmtAuf[0], schritte: [...B.nimmtAuf[0].schritte, { alt: "merit", neu: "gibt_es_nicht" }, { alt: "(abgabe)", neu: "a_abgabe" }] }] };
  const b = (s) => QB.lage(B2, s).bits, ab = 1 << B2.schritte.findIndex((x) => x.id === "a_abgabe");
  check((b(QB.aufnehmen(B2, "", roh({ test_a: "fertig" }))) & ab) !== 0 && (b(QB.aufnehmen(B2, "", roh({ test_a: "auftrag_3_1" }))) & ab) === 0, "Zusatz-Schritt „(abgabe)“: nur gesetzt, wenn A fertig war; Schritt ohne Ziel übersprungen"); }

console.log("\n2 · Lohn und Punkte");
check(QB.lohnVon(B, roh({ test_a: "fertig" })).splitter === 60 && QB.lohnVon(B, roh({ test_a: aHalb })).splitter === 100 && QB.lohnVon(B, roh({})).splitter === 100, "A fertig → Lohn von B in alter Höhe; sonst zusammengelegter Lohn");
check(QB.punkteBeiAbschluss(B, roh({ test_a: "fertig" })) === 2 && QB.punkteBeiAbschluss(B, roh({})) === 3, "Punkte beim Abschluss: ohne die schon gezählten von A");

console.log("\n3 · Server: Laden, Alias, Punkte, Abholen");
const GESETZT = [], ABSCHLUSS = []; let ROW = [];
const sb = async (pfad, init) => { const b = init && init.body ? JSON.parse(init.body) : {};
  if (pfad.includes("quest_setzen")) { GESETZT.push(b); return true; } if (pfad.includes("quest_abschluss_v2")) { ABSCHLUSS.push(b); return true; } if (pfad.includes("rpg_held?")) return ROW; return null; };
const held = async (n, quests) => { ROW = [{ waffe: "schwert", inventar: { angelegt: {}, rucksack: [], v: 2 } }]; await I.inventarLaden(sb, n); QM.staendeLaden(n, quests, sb); };
check(aufgegangen().get("test_a") === B, "aufgegangen(): alte Kennung → bleibende Quest");
await held("anna", { test_a: { s: "fertig" }, test_b: { s: bOffen } });
check(QM.qStand("anna", "test_b") === m1 && GESETZT.some((g) => g.p_user === "anna" && g.p_quest === "test_b" && g.p_stand === m1), "Login: B umgerechnet und gespeichert");
check(QM.alleStaende("anna").test_a === "fertig" && QM.kontext("anna").quest("test_a") === "fertig" && questPhase("test_a", "fertig") === "fertig", "alte Kennung zählt in Bedingungen als fertig (Server und Browser)");
check(QM.questpunkte("anna") === 1, `Punkte: A fertig, B offen → A behält 1 (${QM.questpunkte("anna")})`);
const n0 = GESETZT.length; QM.staendeVergessen("anna"); await held("anna", { test_a: { s: "fertig" }, test_b: { s: m1 } });
check(GESETZT.length === n0 && QM.qStand("anna", "test_b") === m1, "zweiter Login: nichts mehr zu speichern (idempotent)");
await held("bert", { test_a: { s: aHalb } });
check(QM.alleStaende("bert").test_a === "" && QM.kontext("bert").quest("test_a") === "neu" && QM.questpunkte("bert") === 0, "A nur halb: zählt nicht als fertig, keine Punkte");
await held("cara", { test_a: { s: aHalb }, test_b: { s: "fertig" } });
check(QM.qStand("cara", "test_b") === "fertig" && QM.alleStaende("cara").test_a === "fertig" && QM.questpunkte("cara") === 3, "B fertig, A offen → B bleibt fertig, A zählt als erledigt, kein Lohn für A");
await held("dora", { test_a: { s: "fertig" }, test_b: { s: "fertig" } });
check(QM.qStand("dora", "test_b") === "fertig" && QM.questpunkte("dora") === 3, "beides fertig → B fertig, Punkte 3 (= A 1 + B alt 2)");
await held("emil", { test_a: { s: "fertig" }, test_b: { s: "abholbereit" } });
const ab = await QM.motorAbholen(sb, "emil", "test_b"), b1 = ABSCHLUSS.at(-1);
check(ab.splitter === 60 && b1.p_punkte === 2 && QM.questpunkte("emil") === 3, `Abholen nach A fertig: Lohn alt (${ab.splitter} Splitter), Buchung mit 2 Punkten, gesamt 3`);
await held("finn", { test_b: { s: "abholbereit" } });
const ab2 = await QM.motorAbholen(sb, "finn", "test_b");
check(ab2.splitter === 100 && ABSCHLUSS.at(-1).p_punkte === 3 && QM.alleStaende("finn").test_a === "fertig", "Abholen ohne A: zusammengelegter Lohn, 3 Punkte; danach zählt A als erledigt");

console.log("\n4 · Abgelöste Quest (wird zur Aufgabe)");
const k = { hat: () => false, verloren: () => false };
check(!QB.gilt(W, "", { voraussetzungen: true }, k) && !QB.gilt(W, "angeboten", { voraussetzungen: true }, k), "neuen Spielern nicht mehr angeboten");
check(QB.gilt(W, "auftrag_0", { voraussetzungen: true }, k) && QB.lage(W, "fertig").phase === "fertig", "wer sie macht oder fertig hat, behält sie");
await held("gina", { test_w: { s: "fertig" } }); check(QM.questpunkte("gina") === 1, "fertig: Punkte bleiben");

console.log("\n5 · Aufgabe statt Quest (aufgabe, aufgabeSeit)");
const A5 = { ...W, id: "test_aufgabe", abgeloest: undefined, aufgabe: true, aufgabeSeit: "2026-12-09T12:00:00Z", punkte: 2 }; QUESTS.push(A5);
check(QB.questPunkteVon(A5) === 0 && QB.abschlussTitel(A5) === "Aufgabe erledigt!" && QB.gilt(A5, "", { voraussetzungen: true }, k), "Aufgabe: weiter angeboten, keine Questpunkte, eigener Abschlusstitel");
await held("hans", { test_aufgabe: { s: "fertig", z: Date.parse("2026-12-01T10:00:00Z") / 1000 } }); check(QM.questpunkte("hans") === 2, "vor aufgabeSeit fertig: alte Punkte bleiben (2)");
await held("ida", { test_aufgabe: { s: "fertig", z: Date.parse("2026-12-10T10:00:00Z") / 1000 } }); check(QM.questpunkte("ida") === 0, "danach fertig: keine Punkte");
await held("jan", { test_aufgabe: { s: "abholbereit" } }); const ab3 = await QM.motorAbholen(sb, "jan", "test_aufgabe");
check(ABSCHLUSS.at(-1).p_quest === "test_aufgabe" && ABSCHLUSS.at(-1).p_punkte === 0 && !ab3.punkte, "Abholen einer Aufgabe: gebucht ohne Punkte");

console.log(f ? `\n✗ ${f} Prüfung(en) fehlgeschlagen` : "\nQuest-Umrechnung: alles in Ordnung"); process.exit(f ? 1 : 0);
