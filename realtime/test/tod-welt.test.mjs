/*
 * Riftmere – Tod (A3) Ende zu Ende im echten Kampf: echter Spielserver mit TOD=1 (localhost:8896), nachgebildete Supabase (localhost:8895).
 *  – Anna (schwach) fällt in der offenen Welt am Karawanenlager: sie behält die 5 wertvollsten Plätze und alles Nicht-Handelbare, die Splitter fallen,
 *    die Ladung ihrer „(s)“-Waffe ist weg. Der Haufen liegt am Todesort: 30 min nur für Anna, dann 30 min für alle (Dora sieht ihn), dann ist er weg.
 *  – Bert fällt in der Gruft des Grauen Hauptmanns (stärkere Fassung, eigene Instanz) – ein gefährlicher Boss (shared/bosse.ts, Block „A3 Tod“, vom Nutzer bestätigt):
 *    nur das Nicht-Handelbare bleibt, der Haufen liegt vor dem Eingang (InstanzDef.vor) im Grab des Hauptmanns.
 *  – Cleo fällt in der Quest-Fassung der Kajüte des Wrackkapitäns: sicher, nichts verloren, kein Haufen.
 * Die Zeit läuft im Server über test/tod-uhr.cjs (Date.now + Versatz aus einer Datei); sonst der unveränderte Server mit den echten Daten.
 * Aufruf (im Ordner realtime): node test/tod-welt.test.mjs   (nach node build.mjs)
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileSync, unlinkSync } from "node:fs";
import { starte, starkerHeld, roh, QUESTS, INSTANZEN, standNach, QB } from "./questwelt.mjs";

const GRUFT = INSTANZEN.find((d) => d.id === "hauptmann_gruft"), HAUPTMANN = GRUFT && GRUFT.gegner[0], VOR = GRUFT && GRUFT.vor;
const UHR = join(tmpdir(), `riftmere-tod-uhr-${process.pid}`), BOSSDATEI = join(tmpdir(), `riftmere-tod-bosse-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { BOSSE } from "./shared/bosse";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: BOSSDATEI, logLevel: "error" });
const { BOSSE } = await import(BOSSDATEI);
const vorspulen = (ms) => writeFileSync(UHR, String(ms)); vorspulen(0);

const F1 = QUESTS.find((q) => q.id === "glutsande_ende_des_grases"), G3 = QUESTS.find((q) => q.id === "kueste_was_das_wrack_verschweigt"), E4 = QUESTS.find((q) => q.id === "grauwacht_grab_des_hauptmanns");
/* Questumbau 09.12.: „Lichter im Nebel“ ist der erste Teil von G3 (nimmtAuf) – erst danach zählen die Strandräuber im Wrack und die Kajüte öffnet */
const LICHTER = [...G3.nimmtAuf[0].schritte.map((x) => x.neu)];
let ZEUGEN = standNach(G3, [], LICHTER);
for (const m of [...Array(2).fill({ art: "erlegen", typ: "strandraeuber_saebel" }), ...Array(2).fill({ art: "erlegen", typ: "strandraeuber_armbrust" }), { art: "objekt", id: "g3_kiste" }]) ZEUGEN = QB.ereignis(G3, ZEUGEN, m);
for (const id of ["bertold", "merit"]) ZEUGEN = QB.nachFolge(G3, ZEUGEN, { erledige: [id], zeilen: [] });
const QUESTDING = "holz_waldgott"; /* untauschbar */
/** ein schwacher Held (Kampfskills 0) mit diesem Inventar */
const schwach = (inventar, quests = {}) => ({ ...roh(), quests: { die_gesperrte_strasse: { s: "fertig" }, ...quests }, skill_geschick: 0, skill_staerke: 0, skill_defense: 0, skill_fernkampf: 0, skill_magie: 0, inventar: { v: 2, ...inventar } });
const TEUER = ["eidschwert_legendaer", "eisenwacht_legendaer", "sternenschild_legendaer", "eisenwachthelm_legendaer", "eisenbeinschienen_legendaer"];
const BILLIG = ["rundschild", "lederpanzer", "jagdbogen", "brot"];
const anna = schwach({ angelegt: { waffe: "eidschwert_legendaer", brust: "eisenwacht_legendaer" }, angelegtD: { waffe: { ladungen: 40 } },
  rucksack: [...TEUER.slice(2), ...BILLIG, { g: "splitter", n: 500 }, QUESTDING, { g: "ritterschwert", n: 1, d: { gebunden: true } }] });
const bert = schwach({ angelegt: { waffe: "eidschwert_legendaer" }, rucksack: [...TEUER.slice(1), "rundschild", { g: "splitter", n: 200 }, QUESTDING] }, { [E4.id]: { s: "fertig" } }); /* danach: die stärkere Fassung als eigene Instanz */
const cleo = schwach({ angelegt: { waffe: "eidschwert_legendaer" }, rucksack: ["rundschild", { g: "splitter", n: 100 }] }, { [G3.id]: { s: ZEUGEN } });

const W = await starte({ sb: 8895, srv: 8896, env: { TOD: "1", TOD_UHR: UHR, NODE_OPTIONS: `--require ${new URL("./tod-uhr.cjs", import.meta.url).pathname}` },
  helden: { anna, bert, cleo, dora: starkerHeld({}) } }); /* localhost:8895 · localhost:8896 */
const { check, spieler, sende, schlaf, anzahl, stelle, kampf, warte } = W;
const alle = (s) => [...Object.values(s.inv.angelegt || {}).filter(Boolean), ...(s.inv.rucksack || []).map((x) => (typeof x === "string" ? x : x.g))];
const haufenListe = (s) => { const m = (s.msgs.todeshaufen || []).slice(-1)[0]; return m ? m.liste : []; };
/** Held in den Kampf schicken und warten, bis er fällt (er greift den nächsten Gegner dieser Arten im Umkreis `umkreis` um wx, wy an – so bleibt er am Ort,
 *  auch wenn er die ersten Gegner besiegt, #199). Liefert auch seine letzte Stelle vor dem Fall (ort, aus der Kampfverbindung). */
async function sterben(s, wx, wy, arten, ms = 420000 /* unter Last (6 Tests gleichzeitig) fiel Bert gegen den Grauen Hauptmann erst nach 240 s */, umkreis = Infinity) { const chat0 = s.chat.length; /* vor dem Verbinden: unter Last fiel Bert (10 LP, 4 Felder vor dem Boss) schon, während kampf() noch verband – die Chatzeile lag dann vor chat0, jeder weitere Tod desselben Helden wird zu Recht nicht noch einmal gebucht */
  await stelle(s, wx, wy); const z = await kampf(s.name, wx, wy); if (!z) return { z: null, tot: false };
  const lx = wx - z.G.x0, ly = wy - z.G.y0; /* die Kampfverbindung rechnet im Kampfgebiet (Weltstelle − x0/y0) */
  const t0 = Date.now(), gefallen = () => s.chat.slice(chat0).some((t) => /Du bist gefallen/.test(t)); let tot = false, zuletzt = "", ort = null;
  while (!tot && Date.now() - t0 < ms) { const ich = z.w.find((w) => w[1] === 1); if (ich && ich[7] > 0) ort = [ich[4] + z.G.x0, ich[5] + z.G.y0];
    const g = z.w.filter((w) => arten.includes(w[2]) && !w[10] && Math.hypot(w[4] - lx, w[5] - ly) <= umkreis).sort((a, b) => Math.hypot(a[4] - lx, a[5] - ly) - Math.hypot(b[4] - lx, b[5] - ly))[0]; if (g) z.ws.send(JSON.stringify({ t: "ziel", id: g[0] }));
    zuletzt = `ich ${ich ? `${ich[7]}/${ich[8]} LP bei ${ich[4]}, ${ich[5]}` : "–"}, Gegner ${g ? `${g[2]} ${g[7]}/${g[8]} LP, ${ich ? Math.hypot(g[4] - ich[4], g[5] - ich[5]).toFixed(1) : "?"} Felder` : "keiner"} (sichtbar: ${[...new Set(z.w.map((w) => w[2]))].join(",")})`;
    await schlaf(1000); tot = gefallen(); }
  for (let i = 0; i < 30 && !tot; i++) { await schlaf(1000); tot = gefallen(); } /* die Chatzeile kommt über die Weltverbindung – unter Last etwas später als der Tod */
  if (!tot) console.log("  (nicht gefallen: " + zuletzt + "; Texte " + JSON.stringify([...new Set(z.ev.filter((e) => e.a === "text").map((e) => e.t))].slice(0, 6)) + ", Ereignisse " + JSON.stringify(Object.entries(z.ev.reduce((m, e) => ((m[e.a] = (m[e.a] || 0) + 1), m), {}))) + ", Welt-Chat " + JSON.stringify(s.chat.slice(chat0).slice(-3)) + ", Weltverbindung " + ["verbindet", "offen", "schließt", "zu"][s.ws.readyState] + ", letzte Weltnachrichten " + JSON.stringify(Object.entries(s.msgs).map(([t, l]) => t + "×" + l.length)) + ")"); /* Verdacht (Bert unter Last, ohne Buchung): ohne Weltverbindung kein geladenes Inventar → kein Tod gebucht, keine Chatzeile */
  await schlaf(1500); /* Inventar und Haufen kommen über die Weltverbindung */ return { z, tot, ort }; }
/** Boden an einer Stelle ansehen (die Weltverbindung meldet, was dort liegt) */
async function bodenBei(s, x, y, region) { s.boden = []; sende(s, { t: "ort", ort: region }); await schlaf(300); await stelle(s, x, y); await warte(s, (m) => m.t === "boden", 4000); await schlaf(1500); return s.boden; }

try {
  let annasHaufen = null, annaSah = 0; const meins = (l, H) => l.filter((b) => b.h === H.id);
  const [A, B, C, D] = await Promise.all(["anna", "bert", "cleo", "dora"].map((n) => spieler(n)));
  check(Boolean(F1 && G3 && E4 && HAUPTMANN), "F1, G3 und E4 sind im Spiel, die Gruft hat ihren Hauptmann");
  check(Boolean(VOR) && BOSSE.grauer_hauptmann && BOSSE.grauer_hauptmann.tod === "gefaehrlich", `Daten (A3): der Graue Hauptmann ist gefährlich, die Gruft hat einen Eingang (${VOR && VOR.join(", ")})`);

  console.log("Tod in der offenen Welt (Anna, Karawanenlager)");
  { const [x, y] = F1.schritte.find((q) => q.id === "raeuber_saebel").wo, vorher = alle(A);
    const r = await sterben(A, x, y, ["karawanenraeuber_saebel", "karawanenraeuber_bogen"], undefined, 15); /* nur die Räuber am Lager (#199) */ check(r.tot, `Anna fällt im echten Kampf (${r.z ? "Kampfgebiet " + r.z.G.karte : "kein Kampfgebiet"})`);
    const nachher = alle(A), H = haufenListe(A)[0];
    check(TEUER.every((g) => nachher.includes(g)) && !BILLIG.some((g) => nachher.includes(g)), `die 5 wertvollsten bleiben, das Billige nicht (${nachher.join(", ")})`);
    check(nachher.includes(QUESTDING) && nachher.includes("ritterschwert"), "Nicht-Handelbares bleibt zusätzlich (Questgegenstand, gebundenes Schwert)");
    check(anzahl(A, "splitter") === 0, `die Splitter fallen (vorher 500, jetzt ${anzahl(A, "splitter")})`);
    check(A.inv.angelegt.waffe === "eidschwert_legendaer" && !(A.inv.angelegtD && A.inv.angelegtD.waffe && A.inv.angelegtD.waffe.ladungen), "„(s)“-Waffe: sie bleibt, ihre Ladung ist weg");
    check(A.chat.some((t) => /Du bist gefallen\. Deine Sachen liegen bei .+\. Du hast 30 Minuten/.test(t)), "Chat: wo die Sachen liegen und wie lange");
    const O = r.ort || [x, y]; /* Annas letzte Stelle aus der Kampfverbindung (#199) */
    check(Boolean(H) && Math.hypot(H.x - O[0], H.y - O[1]) < 4, `Todeshaufen am Todesort (${H ? `${H.x}, ${H.y}` : "keiner"}; gefallen bei ${O.map((v) => Math.round(v)).join(", ")}, Lager ${x}, ${y})`);
    void vorher; annasHaufen = H;
    if (H) { const a0 = meins(await bodenBei(A, H.x, H.y, H.region), H), d0 = meins(await bodenBei(D, H.x, H.y, H.region), H); annaSah = a0.length;
      check(a0.length === BILLIG.length + 1 && a0.some((b) => b.g === "splitter" && b.n === 500), `Anna sieht ihren Haufen (${a0.map((b) => b.g + (b.n > 1 ? "×" + b.n : "")).join(", ")})`);
      check(d0.length === 0, "Dora sieht ihn die ersten 30 Minuten nicht"); }
    if (r.z) r.z.ws.close(); await schlaf(2500); }

  console.log("Tod in der Instanz gegen einen gefährlichen Boss (Bert, Gruft des Grauen Hauptmanns, eigene Instanz)");
  { sende(B, { t: "bosswahl", id: "hauptmann_gruft", wahl: "instanz" }); await schlaf(500);
    const r = await sterben(B, HAUPTMANN.x, HAUPTMANN.y + 4, ["grauer_hauptmann"]); check(r.tot, "Bert fällt in seiner Gruft (stärkere Fassung)");
    const nachher = alle(B), H = haufenListe(B)[0];
    check(nachher.length === 1 && nachher[0] === QUESTDING && anzahl(B, "splitter") === 0, `gefährlicher Boss: nur das Nicht-Handelbare bleibt (${nachher.join(", ") || "nichts"})`);
    check(B.chat.some((t) => /Gefährlicher Boss/.test(t)), "Chat nennt den gefährlichen Boss");
    check(Boolean(H) && Math.hypot(H.x - VOR[0], H.y - VOR[1]) < 0.6, `der Haufen liegt vor dem Eingang (${H ? `${H.x}, ${H.y}` : "keiner"}; vor ${VOR.join(", ")})`);
    if (H) { const l = (await bodenBei(B, H.x, H.y, H.region)).filter((b) => b.h === H.id); check(l.some((b) => b.g === "eidschwert_legendaer") && l.some((b) => b.g === "splitter"), `… mit allem Handelbaren (${l.map((b) => b.g).join(", ")})`); }
    if (r.z) r.z.ws.close(); await schlaf(2500); }

  console.log("Tod in der Quest-Fassung (Cleo, Kajüte während G3): sicher");
  { const P = G3.schritte.find((q) => q.id === "kapitaen").wo, vorher = alle(C).sort().join();
    const r = await sterben(C, P[0], P[1] + 4, ["wrackkapitaen", "strandraeuber_saebel", "strandraeuber_armbrust"]); check(r.tot, "Cleo fällt gegen den Wrackkapitän der Quest");
    check(alle(C).sort().join() === vorher && anzahl(C, "splitter") === 100 && haufenListe(C).length === 0 && C.chat.some((t) => /verliert niemand etwas/.test(t)), "nichts verloren, kein Haufen");
    if (r.z) r.z.ws.close(); await schlaf(2500); }

  /* Zeit vorspulen (zuletzt: der Server meldet nach einem Sprung alle Verbindungen als untätig ab – danach neu anmelden) */
  console.log("Annas Haufen über die Zeit");
  if (annasHaufen) { const H = annasHaufen;
    vorspulen(31 * 60_000); await schlaf(3000); const D1 = await spieler("dora");
    const d1 = meins(await bodenBei(D1, H.x, H.y, H.region), H); check(annaSah > 0 && d1.length === annaSah, `nach 31 min sieht ihn auch Dora (${d1.length} von ${annaSah} Stücken)`);
    vorspulen(61 * 60_000); await schlaf(3000); const [A2, D2] = await Promise.all([spieler("anna"), spieler("dora")]);
    const a2 = meins(await bodenBei(A2, H.x, H.y, H.region), H), d2 = meins(await bodenBei(D2, H.x, H.y, H.region), H); check(a2.length === 0 && d2.length === 0, `nach 61 min ist er weg (Anna ${a2.length}, Dora ${d2.length})`);
    vorspulen(0); }
} catch (e) { console.error(e); check(false, "Ausnahme: " + e.message); }
try { unlinkSync(BOSSDATEI); unlinkSync(UHR); } catch { /* schon weg */ }
W.ende("Tod (A3) im echten Kampf");
