/*
 * Riftmere – Jagdaufträge (Etappe 1; shared/jagd.ts, server/src/jagd.ts), ohne Server-Prozess:
 *  – Angebote: 3 verschiedene, passend zum Heldenlevel, nur erreichbare Regionen, keine Bosse; Tafel nur aus der Nähe; Schalter aus: nichts
 *  – Wahl nur aus den gezeigten Angeboten, immer nur ein Auftrag; Menge aus MonsterDef.jagd (sonst aus der Stufe)
 *  – Abschüsse zählen (falsche Art nicht), Meldung je Abschuss; beim letzten: Splitter und Marken, Auftrag weg (kein XP-Bonus am Ende)
 *  – Kampf-XP ×1,5 je Treffer am Auftragsgegner (5 Schaden: 30 statt 20 XP), andere Gegner normal
 *  – mit offenem Auftrag: die Tafel öffnet den Dialog der Jagdmeisterin; tauschen gegen 5 Marken oder nach 1 h kostenlos, dann neue Angebote
 *  – Angebote nach Nähe zur Tafel gewichtet (Gewicht 2), das Level-Fenster bleibt; Questmotor: jagd_angenommen, jagd_fertig
 *  – Abbruch: kostet 5 Marken, mit weniger erst nach 1 h kostenlos; der Stand übersteht das Speichern (Inventar)
 *  – Simulation: jeder Held mit Schaden am Gegner meldet den Abschuss („beteiligt“), auch in der Gruppe
 * Aufruf: node test/jagd.test.mjs
 */
process.env.JAGD = "an"; process.env.ANKERHOLM = "0"; process.env.ETAPPE2_WELTEN = "alle"; /* Laden der Jagdmeisterin: Handschuhe brauchen Etappe 2 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-jagd-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as J from "./shared/jagd"; export * as RG from "./shared/regeln"; export * as AK from "./server/src/aktionen"; export * as AN from "./shared/anpassung"; export * as S from "./server/src/jagd"; export * as I from "./server/src/inventar"; export * as QB from "./shared/questbau"; export { MONSTER } from "./shared/config"; export { heldenlevel } from "./shared/kampfwerte"; export { Sim } from "./shared/sim"; export { KARTEN } from "./shared/karten"; export { kampfwerte, NULL_XP } from "./shared/kampfwerte"; export { startAusruestung } from "./shared/gegenstaende";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { J, RG, AK, AN, S, I, QB, MONSTER, heldenlevel, Sim, KARTEN, kampfwerte, NULL_XP, startAusruestung } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; return ok; };
const DB = {}, sb = async (pfad) => { if (pfad.startsWith("/rest/v1/rpg_held?")) { const u = /user_id=eq\.([^&]+)/.exec(pfad)[1]; return DB[u] ? [DB[u]] : []; } return null; };
const laden = async (u, inv = {}) => { DB[u] = { waffe: "schwert", quests: {}, inventar: { angelegt: {}, rucksack: [], v: 3, ...inv } }; return I.inventarLaden(sb, u); };
let uhr = 1_000_000, lvl = 30, gesperrt = new Set(); const msg = [], auftrag = [], quest = []; let zf = 0.37; const zufall = () => { zf = (zf * 9301 + 49297) % 233280 / 233280; return zf; };
S.jagdEinrichten({ sb, senden: (n, m) => msg.push({ n, ...m }), level: () => lvl, frei: (n, r) => !gesperrt.has(r), auftrag: (n, t) => auftrag.push({ n, t }), quest: (n, art) => quest.push({ n, art }), zufall, jetzt: () => uhr });
J.JAGD_TAFELN.push({ id: "test_tafel", name: "Jagdtafel", region: "waldmark", x: 100, y: 100 });
const letzte = (n, k) => [...msg].reverse().find((m) => m.n === n && k in m);

console.log("\nAuswahl");
{ const K = J.jagdKandidaten(30, () => true);
  check(K.length >= 3 && K.every((t) => J.jagdbar(t) && !MONSTER[t].boss && Math.abs((MONSTER[t].stufe ?? MONSTER[t].planStufe) - 25) <= 20), `Level 30: ${K.length} passende Arten (Stufe 15–35), keine Bosse (${K.slice(0, 6).join(", ")} …)`);
  const K5 = J.jagdKandidaten(5, () => true), K80 = J.jagdKandidaten(80, () => true); check(K5.every((t) => (MONSTER[t].stufe ?? 1) <= 10) && K80.every((t) => (MONSTER[t].stufe ?? 1) >= 65) && K5.join() !== K80.join(), `Level 5 und 80 bekommen andere Arten (${K5.length} / ${K80.length})`);
  { check(J.HELD_MAX === heldenlevel(Object.fromEntries(["geschick", "staerke", "fernkampf", "magie", "lp", "defense"].map((k) => [k, 1e12]))), `Höchstes Heldenlevel ${J.HELD_MAX}`);
    const alle = [...J.JAGD_REGIONEN.keys()].filter((t) => J.jagdbar(t)), nie = alle.filter((t) => ![...Array(J.HELD_MAX)].some((_, i) => J.jagdKandidaten(i + 1, () => true).includes(t)));
    check(nie.length === 0, `Bugfix 09.12.: jede jagdbare Art kommt bei irgendeinem Heldenlevel dran${nie.length ? " – nie: " + nie.join(", ") : ""}`);
    if (MONSTER.eisgolem && alle.includes("eisgolem")) check(MONSTER.eisgolem.stufe > J.HELD_MAX + J.UEBER && J.jagdKandidaten(J.HELD_MAX, () => true).includes("eisgolem"), `Eisgolem (Stufe ${MONSTER.eisgolem.stufe}) beim Höchstlevel im Angebot`); }
  const reg = J.JAGD_REGIONEN.get(K[0]); check(!J.jagdKandidaten(30, (r) => !reg.includes(r)).includes(K[0]) || J.JAGD_REGIONEN.get(K[0]).length > 1, "Arten nur aus Regionen, die der Spieler betreten darf");
  const a = J.jagdAngebote(30, () => true, zufall); check(a.length === 3 && new Set(a.map((x) => x.typ)).size === 3 && a.every((x) => { const [lo, hi] = J.jagdSpanne(x.typ); return x.n >= lo && x.n <= hi && x.lohn.splitter > 0 && x.lohn.marken >= 1 && x.regionen.length > 0 && !("xp" in x.lohn); }), `3 verschiedene Angebote mit Menge in der Spanne und Lohn (${a.map((x) => `${x.n}× ${x.name}`).join(", ")})`);
  const t = K[0], alt = MONSTER[t].jagd; MONSTER[t].jagd = { min: 7, max: 7 }; check(J.jagdSpanne(t).join() === "7,7", "Spanne aus dem Gegner-Eintrag (jagd {min, max})"); MONSTER[t].jagd = { min: 1, max: 2, aus: true }; check(!J.jagdKandidaten(30, () => true).includes(t), "jagd.aus: nie als Auftrag"); MONSTER[t].jagd = alt; }

console.log("\nTafel, Wahl, Abschüsse, Lohn");
await laden("a", { rucksack: [{ g: "splitter", n: 3 }] });
check(/näher/.test(S.jagdTafel("a", "test_tafel", { x: 110, y: 100 }) || ""), "zu weit von der Tafel: nichts");
process.env.JAGD = "aus"; check(S.jagdTafel("a", "test_tafel", { x: 101, y: 100 }) !== null, "Schalter aus: die Tafel ist leer"); process.env.JAGD = "an";
check(S.jagdTafel("a", "test_tafel", { x: 101, y: 100 }) === null && letzte("a", "angebote").angebote.length === 3, "an der Tafel: 3 Angebote");
check(/nicht mehr/.test(S.jagdWaehlen("a", 9) || ""), "eine Nummer, die nicht angeboten wurde: abgelehnt");
const A = letzte("a", "angebote").angebote[1]; check(S.jagdWaehlen("a", 2) === null && I.jagdVon("a").stand.typ === A.typ && I.jagdVon("a").stand.soll === A.n && auftrag.at(-1).t === A.typ, `gewählt: ${A.n} × ${A.name} (der Held in der Simulation erfährt es)`);
{ const r = S.jagdTafel("a", "test_tafel", { x: 101, y: 100 }), d = letzte("a", "dialog"); check(r === null && d && d.dialog === "schonAuftrag" && d.auftrag.typ === A.typ && d.auftrag.soll === A.n && d.kosten === 5 && d.genug === false && d.abbruchFrei === false && I.jagdVon("a").stand, "offener Auftrag: die Tafel öffnet den Dialog der Jagdmeisterin (n/m, Kosten 5, zu wenig Marken) – der Auftrag bleibt"); }
const andere = J.jagdKandidaten(30, () => true).find((t) => t !== A.typ); S.jagdAbschuss("a", andere, { x: 100, y: 100 }); check(I.jagdVon("a").stand.ist === 0, "eine andere Art zählt nicht");
S.jagdAbschuss("a", A.typ, { x: 100, y: 100 }); check(I.jagdVon("a").stand.ist === 1 && letzte("a", "abschuss").abschuss.ist === 1, "Abschuss gezählt und gemeldet (1/" + A.n + ")");
{ const d = I.invPruefen(JSON.parse(JSON.stringify(I.inventarVon("a"))), "schwert"); check(d.jagd && d.jagd.ist === 1 && d.jagd.typ === A.typ, "Stand übersteht das Speichern (Inventar)"); }
let L = null; for (let k = 1; k < A.n; k++) L = S.jagdAbschuss("a", A.typ, { x: 100, y: 100 }) || L;
check(L && !I.jagdVon("a").stand && I.anzahlVon("a", "splitter") === 3 + A.lohn.splitter && I.jagdVon("a").marken === A.lohn.marken && letzte("a", "fertig").fertig.n === A.n && auftrag.at(-1).t === undefined,
  `fertig: +${A.lohn.splitter} Splitter, +${A.lohn.marken} Marken, kein XP-Bonus am Ende; Auftrag weg`);

check(quest.filter((q) => q.n === "a").map((q) => q.art).join() === "jagd_angenommen,jagd_fertig", "Questmotor bekommt jagd_angenommen und jagd_fertig");
{ const Q = { id: "t_wacht", schritte: [{ id: "an", ereignis: { art: "jagd_angenommen" } }, { id: "zwei", anzahl: 2, ereignis: { art: "jagd_fertig" } }], figuren: [], dialoge: {} };
  let st = QB.nachFolge(Q, "", { zeilen: [], start: true }); st = QB.ereignis(Q, st, { art: "jagd_angenommen" }); st = QB.ereignis(Q, st, { art: "jagd_fertig" }); const z1 = QB.zaehler(Q, st, "zwei"); st = QB.ereignis(Q, st, { art: "jagd_fertig" });
  check(z1 === 1 && QB.zaehler(Q, st, "zwei") === 2, "Quest-Schritte mit jagd_angenommen und jagd_fertig (zählt mit „anzahl“)"); }

console.log("\nAbbruch");
await laden("b", { jagdmarken: 2 }); S.jagdTafel("b", "test_tafel", { x: 100, y: 100 }); S.jagdWaehlen("b", 1);
check(/kostet 5 Jagdmarken/.test(S.jagdAbbrechen("b") || "") && I.jagdVon("b").stand, "2 Marken, gerade angenommen: Abbruch geht nicht (sagt, wie lange noch)");
uhr += 60 * 60 * 1000; check(S.jagdAbbrechen("b") === null && !I.jagdVon("b").stand && I.jagdVon("b").marken === 2, "nach 1 Stunde: kostenlos");
await laden("c", { jagdmarken: 12 }); S.jagdTafel("c", "test_tafel", { x: 100, y: 100 }); S.jagdWaehlen("c", 3);
check(S.jagdAbbrechen("c") === null && !I.jagdVon("c").stand && I.jagdVon("c").marken === 7, "mit 12 Marken: Abbruch kostet 5 (bleiben 7)");
await laden("d", { jagdmarken: 6 }); S.jagdTafel("d", "test_tafel", { x: 100, y: 100 }); S.jagdWaehlen("d", 1); S.jagdTafel("d", "test_tafel", { x: 100, y: 100 });
{ const d = letzte("d", "dialog"); check(d && d.genug === true, "mit 6 Marken: der Dialog bietet den Tausch an");
  const vor = msg.length; check(S.jagdTauschen("d", "test_tafel", { x: 100, y: 100 }) === null && !I.jagdVon("d").stand && I.jagdVon("d").marken === 1 && msg.slice(vor).some((m) => m.n === "d" && m.angebote && m.angebote.length === 3), "Tausch bestätigt: −5 Marken, Auftrag weg, gleich 3 neue Angebote");
  S.jagdWaehlen("d", 1); check(/kostet 5/.test(S.jagdTauschen("d", "test_tafel", { x: 100, y: 100 }) || "") && I.jagdVon("d").stand, "nur noch 1 Marke: Tausch geht nicht (Auftrag bleibt)");
  uhr += 60 * 60 * 1000 + 1; S.jagdTafel("d", "test_tafel", { x: 100, y: 100 }); check(letzte("d", "dialog").abbruchFrei === true && S.jagdTauschen("d", "test_tafel", { x: 100, y: 100 }) === null && I.jagdVon("d").marken === 1, "nach 1 Stunde: der Dialog bietet den kostenlosen Tausch an, Marken bleiben"); }
check(!I.invPruefen({ angelegt: {}, rucksack: [], v: 3, jagd: { typ: "gibtsnicht", soll: 5, ist: 0, seit: 1 }, jagdmarken: -3 }, "schwert").jagd && I.invPruefen({ angelegt: {}, rucksack: [], v: 3, jagdmarken: 9 }, "schwert").jagdmarken === 9, "unsinnige Stände fallen beim Laden weg");

console.log("\nNähe zur Tafel");
{ const K = J.jagdKandidaten(30, () => true), nah = K.find((t) => J.JAGD_REGIONEN.get(t).length), m = J.JAGD_REGIONEN.get(nah)[0];
  check(J.NAEHE_GEWICHT === 2 && J.jagdGewicht(nah) === 1 && J.jagdGewicht(nah, { x: 6450, y: 6440 }) < 1 && J.jagdGewicht(nah, { x: 6450, y: 6440 }) > 0, "Nähe-Gewicht 2 (Nutzer 02.12.); ohne Tafel ungewichtet; ferne Arten bleiben möglich (Gewicht > 0)");
  const fern = K.filter((t) => J.jagdGewicht(t, { x: 0, y: 0 }, 2) > 0).sort((a, b) => J.jagdGewicht(b, { x: 6450, y: 6440 }, 2) - J.jagdGewicht(a, { x: 6450, y: 6440 }, 2));
  check(fern.length > 3 && J.jagdGewicht(fern[0], { x: 6450, y: 6440 }, 2) > 2 * J.jagdGewicht(fern.at(-1), { x: 6450, y: 6440 }, 2), `mit Gewicht 2: nahe Arten (${fern[0]}) mehr als doppelt so oft wie ferne (${fern.at(-1)})`);
  let oft = 0; for (let k = 0; k < 200; k++) if (J.jagdAngebote(30, () => true, zufall, { tafel: { x: 6450, y: 6440 }, gewicht: 3 }).some((a) => a.typ === fern[0])) oft++;
  check(oft > 100, `gewichtet: die nächste Art in ${oft} von 200 Würfen dabei`); }

console.log("\nSimulation: Gruppe");
{ const s = Sim.welt(3, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; const X = { ...NULL_XP, staerke: 2e6, geschick: 2e6, lp: 2e6 };
  const h1 = s.beitreten("schildwaechter", 0, { x: 300, y: 300 }, kampfwerte(X, startAusruestung("schwert"), 1)), h2 = s.beitreten("schildwaechter", 0, { x: 301, y: 300 }, kampfwerte(X, startAusruestung("schwert"), 1));
  const g = s.wesen.find((w) => !w.held && !w.tot && J.jagdbar(w.typ)); s["anteile"].set(g.id, new Map([[h1, 50], [h2, 3]])); s["abziehen"](g, 1e9, s.nach(h1)); const ev = s.zustand().ev;
  const b = ev.find((e) => e.a === "beteiligt"), e1 = ev.filter((e) => e.a === "erlegt");
  check(b && b.typ === g.typ && b.ids.includes(h1) && b.ids.includes(h2) && e1.length === 1 && e1[0].besitzer === h1, `Gegner ${g.typ}: Beute an den mit dem meisten Schaden, der Jagd-Abschuss zählt für beide Helden`); }
console.log("\nKampf-XP ×1,5 am Auftragsgegner");
{ const s = Sim.welt(4, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; const X = { ...NULL_XP, staerke: 1000, geschick: 1000, lp: 20000 };
  const id = s.beitreten("schildwaechter", 0, { x: 300, y: 300 }, kampfwerte(X, startAusruestung("schwert"), 1)), h = s.nach(id), g = s.wesen.filter((w) => !w.held && !w.tot && J.jagdbar(w.typ) && w.lp > 50);
  const xpVon = (ziel, n) => { const vor = Object.values(h.xpNeu).reduce((a, b) => a + b, 0); s["abziehen"](ziel, n, h); return Object.values(h.xpNeu).reduce((a, b) => a + b, 0) - vor; };
  const ohne = xpVon(g[0], 6); s.jagdSetzen(id, g[0].typ); const mit = xpVon(g[0], 6), andere = g.find((w) => w.typ !== g[0].typ), fremd = andere ? xpVon(andere, 6) : ohne;
  check(Math.abs(mit - 1.5 * ohne) <= 1 && Math.abs(fremd - ohne) <= 1, `6 Schaden: ohne Auftrag ${ohne} XP, am Auftragsgegner ${mit} XP (×1,5), an anderen ${fremd} XP`); }
console.log("\nLaden der Jagdmeisterin (Nutzer 16.12.)");
{ process.env.JAGD = "an"; await laden("ladi", { jagdmarken: 25 }); msg.length = 0;
  S.jagdLaden("ladi", "test_tafel", { x: 160, y: 160 }); check(/näher/.test((letzte("ladi", "fehler") || {}).fehler || ""), "zu weit von der Jagdmeisterin: abgelehnt");
  S.jagdLaden("ladi", "test_tafel", { x: 104, y: 100 }); const L = letzte("ladi", "laden");
  const hs = J.JAGD_LADEN.filter((w) => w.id.startsWith("haende_")), soll = L && L.laden.waren;
  check(hs.length === 3 && hs.every((w) => w.preis === J.JAGD_PREIS_HANDSCHUHE && w.etappe === 2) && J.JAGD_PREIS_HANDSCHUHE === 20, "Laden: die 3 Handschuhe zu je 20 Jagdmarken, nur wo Etappe 2 an ist (Platz „haende“)");
  check(J.JAGD_LADEN.length === 4 && J.JAGD_LADEN.some((w) => w.id === "amulett_tapfer" && w.preis === 40 && w.etappe === 1), "dazu das Amulett des Tapferen für 40 Jagdmarken, mit Etappe 1 (Nutzer 16.12.)");
  check(L && L.laden.marken === 25 && Array.isArray(soll), `Laden zeigt Waren (${soll ? soll.map((w) => w.name + " " + w.preis).join(", ") || "keine – Etappe 2 aus" : "-"}) und 25 Marken`);
  if (soll && soll.length) { S.jagdKaufen("ladi", "test_tafel", "haende_magie", { x: 104, y: 100 });
    check(I.anzahlVon("ladi", "haende_magie") === 1 && I.jagdVon("ladi").marken === 5 && letzte("ladi", "gekauft"), "Kauf: Magie-Handschuhe im Rucksack, 20 Marken weg (5 bleiben)");
    S.jagdKaufen("ladi", "test_tafel", "haende_staerke", { x: 104, y: 100 }); check(/brauchst du 20 Jagdmarken – du hast 5/.test((letzte("ladi", "fehler") || {}).fehler || "") && I.anzahlVon("ladi", "haende_staerke") === 0 && I.jagdVon("ladi").marken === 5, "zu wenig Marken: kein Kauf, Marken bleiben");
    S.jagdKaufen("ladi", "test_tafel", "splitter", { x: 104, y: 100 }); check(/nicht/.test((letzte("ladi", "fehler") || {}).fehler || ""), "was nicht im Laden steht: abgelehnt"); } }

console.log("\nFeste Angebote, neu würfeln (Wunsch des Nutzers 19.12.)");
{ const W = { x: 100, y: 100 }, K = RG.REGELN.jagd.neuKosten; await laden("fest", { jagdmarken: 5 });
  S.jagdTafel("fest", "test_tafel", W); const a1 = letzte("fest", "angebote"); S.jagdTafel("fest", "test_tafel", W); const a2 = letzte("fest", "angebote");
  check(a1 && JSON.stringify(a1.angebote) === JSON.stringify(a2.angebote) && a1.neuKosten === K && a1.marken === 5, `zweimal an die Tafel: dieselben Angebote (Neuwürfeln kostet ${K}, Marken 5 dabei)`);
  uhr += 3 * 60 * 60 * 1000; S.jagdVergessen(); S.jagdTafel("fest", "test_tafel", W); check(JSON.stringify(letzte("fest", "angebote").angebote) === JSON.stringify(a1.angebote), "auch Stunden später und nach dem Vergessen des Speichers im Server: dieselben");
  const gespeichert = JSON.parse(JSON.stringify(I.inventarVon("fest"))); check(gespeichert.jagdAngebote && JSON.stringify(gespeichert.jagdAngebote.test_tafel) === JSON.stringify(a1.angebote), "die Angebote liegen im Inventar (überstehen einen Neustart ohne Migration)");
  await laden("fest2", gespeichert); S.jagdTafel("fest2", "test_tafel", W); check(JSON.stringify(letzte("fest2", "angebote").angebote) === JSON.stringify(a1.angebote), "aus dem gespeicherten Stand geladen: dieselben Angebote");
  await laden("kaputt", { jagdAngebote: { test_tafel: [{ nr: 1, typ: "gibtsnicht", n: 3 }], x: "quatsch" } }); check(!I.inventarVon("kaputt").jagdAngebote, "kaputte gespeicherte Angebote fallen beim Laden weg");
  check(/näher/.test(S.jagdNeu("fest", "test_tafel", { x: 120, y: 100 }) || "") && I.jagdVon("fest").marken === 5, "neu würfeln nur an der Tafel");
  const rn = S.jagdNeu("fest", "test_tafel", W); check(rn === null && I.jagdVon("fest").marken === 5 - K && letzte("fest", "angebote").angebote.every((x) => !a1.angebote.some((y) => y.typ === x.typ)), `neu gewürfelt: ${K} Marken weg, andere Arten (${letzte("fest", "angebote").angebote.map((x) => x.name).join(", ")})`);
  const a3 = letzte("fest", "angebote").angebote; S.jagdTafel("fest", "test_tafel", W); check(JSON.stringify(letzte("fest", "angebote").angebote) === JSON.stringify(a3), "danach bleiben die neuen fest");
  await laden("arm", { jagdmarken: K - 1 }); S.jagdTafel("arm", "test_tafel", W); const b1 = letzte("arm", "angebote").angebote;
  check(new RegExp(`kostet ${K} Jagdmarken`).test(S.jagdNeu("arm", "test_tafel", W) || "") && I.jagdVon("arm").marken === K - 1, "zu wenige Marken: kein Neuwürfeln");
  S.jagdWaehlen("fest", a3[0].nr); check(I.jagdVon("fest").stand && !I.inventarVon("fest").jagdAngebote, "angenommen: die gespeicherten Angebote sind weg");
  check(/schon einen Jagdauftrag/.test(S.jagdNeu("fest", "test_tafel", W) || ""), "mit laufendem Auftrag: kein Neuwürfeln");
  uhr += 60 * 60 * 1000 + 1; S.jagdAbbrechen("fest"); const vorher = msg.length; S.jagdTafel("fest", "test_tafel", W); check(msg.slice(vorher).some((m) => m.n === "fest" && m.angebote) && I.inventarVon("fest").jagdAngebote && I.inventarVon("fest").jagdAngebote.test_tafel.length === 3, "nach Annahme und Abbruch: frisch gewürfelt und wieder gespeichert");
  const z = { art: "objekt", typ: "jagdtafel", id: "test_tafel" }, e = AK.aktionenFuer(z, I.inventarVon("arm")).liste;
  check(e.length === 1 && e[0].tun.nachricht.t === "jagd" && e[0].tun.nachricht.tat === "neu" && e[0].tun.nachricht.id === "test_tafel" && e[0].text.includes(`${K} Jagdmarken`), `Aktionsmenü der Tafel: „${e[0] && e[0].text.split(" | ")[0]}“ (ohne App-Build)`);
  S.jagdWaehlen("arm", b1[0].nr); check(AK.aktionenFuer(z, I.inventarVon("arm")).liste.length === 0, "mit laufendem Auftrag: kein Eintrag im Aktionsmenü");
  const P = AN.anpassungPruefen("regeln", { jagd: { neuKosten: { wert: 7, ts: K } } }, RG.REGELN), F = AN.anpassungPruefen("regeln", { jagd: { gibts: { wert: 1, ts: 1 } }, wald: { x: { wert: 1, ts: 1 } } }, RG.REGELN);
  check(P.ok && !F.ok && F.fehler.length === 2, "Kosten in der Werkstatt anpassbar (regeln.json jagd.neuKosten); unbekannte Felder und Bereiche fallen auf"); }

console.log(f ? `\nJagdaufträge: ${f} FEHLER` : "\nJagdaufträge: alles in Ordnung"); process.exit(f ? 1 : 0);
