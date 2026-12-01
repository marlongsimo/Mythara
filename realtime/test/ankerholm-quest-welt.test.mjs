/*
 * Riftmere – „Gestrandet auf Ankerholm“ (#190, A3) Ende zu Ende auf Welts Insel: echter Spielserver (localhost:8886), nachgebildete Supabase (localhost:8885), echte Welt.
 * Neo ist neu (Merker „ankerholm“, keine Waffe) und spielt die Insel durch: Telse, drei Kiefern, Beschläge bei Arvid (Kupfer, Barren, Amboss), Merles Bachlinge,
 * Haukes drei Puppen (je nur mit ihrer Kampfart), die Plünderer und der Schwarze Ole, die Übungswaffen zurück, Ablegen bei Telse mit Satzwahl
 * („Weg des Schwertes“) im Abschlussfenster – keine Questpunkte, danach Ankunft in der Waldmark. Otto (alter Held, kein Merker) ist die Gegenprobe.
 * Aufruf: node test/ankerholm-quest-welt.test.mjs   (nach node build.mjs und python3 werkzeug/weltzonen.py)
 */
import { starte, starkerHeld, QUESTS } from "./questwelt.mjs";

const neo = starkerHeld({ angelegt: {}, berufe: { holzfaellerei: 99, bergbau: 99, schmieden: 99, fischen: 99, kochen: 99 } }); neo.inventar.merker = ["ankerholm"]; /* Berufe hoch: getestet wird die Insel-Quest, nicht das Glück beim Angeln, Anbrennen und Fällen – auf dem langsamen CI-Rechner überschritt die Insel mit Level 1 die 600 s (nur 1 Bachling gebraten) */
const W = await starte({ sb: 8885, srv: 8886, env: { ANKERHOLM: "1" }, helden: { /* localhost:8885 · localhost:8886 */ neo, otto: starkerHeld() } });
const { check, spieler, sprich, stand, erl, fertig, kampf, kampfBis, anzahl, schlaf, sammeln, herstellen, fischen, sende, warte } = W;
const Q = QUESTS.find((q) => q.id === "ankerholm_gestrandet");
/** Gegenstand aus dem Rucksack anlegen */
async function anlegen(s, g) { const i = (s.inv && s.inv.rucksack || []).findIndex((f) => (f.g || f) === g); if (i < 0) return s.inv && s.inv.angelegt && Object.values(s.inv.angelegt).includes(g);
  sende(s, { t: "inv", tat: "anlegen", i }); await schlaf(1500); return Boolean(s.inv && s.inv.angelegt && Object.values(s.inv.angelegt).includes(g)); }
/** eine Übungspuppe treffen, bis der Schritt erledigt ist */
async function puppe(s, art, schritt) { const z = await kampf(s.name, 12243, 9640); if (!z) return; await schlaf(1500);
  /* auf Ankerholm setzt der Server den Helden beim Betreten ans Feuer (Systeme #190): zum Übungsplatz laufen */
  z.ws.send(JSON.stringify({ t: "lauf", x: 12244 - z.G.x0, y: 9641 - z.G.y0 })); { const t0 = Date.now(); while (!z.w.some((w) => w[2] === art) && Date.now() - t0 < 30000) await schlaf(300); }
  const p = z.w.find((w) => w[2] === art);
  if (p) { z.ws.send(JSON.stringify({ t: "ziel", id: p[0] })); const t0 = Date.now(); while (!erl(s, Q, schritt) && Date.now() - t0 < 60000) await schlaf(300); }
  z.ws.send(JSON.stringify({ t: "ziel", id: 0 })); await schlaf(800); z.ws.close(); await schlaf(2500); }

try {
  const [n, o] = await Promise.all([spieler("neo", "ankerholm"), spieler("otto")]);
  check(Q && Q.einsteiger && !Q.punkte, "Ankerholm ist im Spiel, als Einsteiger-Aufgabe ohne Questpunkte");
  check(!(await sprich(o, Q, "telse_brack", "annehmen")), "Otto (alter Held, kein Merker): Telse bietet nichts an");
  check(await sprich(n, Q, "telse_brack", "annehmen") && stand(n, Q).phase === "laeuft" && erl(n, Q, "telse_brack") && anzahl(n, "holzbeil_training") === 1, "Neo: Telse am Feuer, Trainings-Holzbeil");
  check(await sammeln(n, "holz", "ankerholm_kiefer_2", 12235, 9654.3, "stamm_kiefer", 3, 150000) && erl(n, Q, "kiefern"), `Drei Kiefern im Hain (${anzahl(n, "stamm_kiefer")})`);
  check(await sprich(n, Q, "telse_brack", "staemme") && erl(n, Q, "mast") && anzahl(n, "stamm_kiefer") === 0, "Die Stämme zu Telse gebracht");
  check(await sprich(n, Q, "arvid_thorn", "arvid_auftrag") && anzahl(n, "spitzhacke_training") === 1 && anzahl(n, "hammer") === 1 && anzahl(n, "stamm_eiche") === 1, "Arvid: Spitzhacke, Hammer und Treibholz");
  check(await sammeln(n, "berg", "ankerholm_kupfer_1", 12283.5, 9657, "erz_kupfer", 2, 150000) && erl(n, Q, "erz"), `Zwei Kupfererz (${anzahl(n, "erz_kupfer")})`);
  { const r = await herstellen(n, 12274.4, 9671.8 + 1.2, "barren_kupfer"); check(r === "ok" && erl(n, Q, "barren"), `Ein Kupferbarren an der Esse (${r})`); }
  { const r = await herstellen(n, 12277.4, 9671.6 + 1.2, "schiffsbeschlaege"); check(r === "ok" && erl(n, Q, "beschlaege") && anzahl(n, "schiffsbeschlaege") === 1, `Schiffsbeschläge am Amboss (${r})`); }
  check(await sprich(n, Q, "merle_haff", "merle_auftrag") && anzahl(n, "angelrute") === 1 && anzahl(n, "wurm") >= 5, "Merle: Angel und Würmer");
  { let runde = 0; while (!erl(n, Q, "braten") && runde++ < 4) {
      await fischen(n, "ankerholm_steg", "fisch_bachling_roh", Math.max(1, 2 - anzahl(n, "fisch_bachling_gebraten")), 120000);
      while (anzahl(n, "fisch_bachling_roh") && !erl(n, Q, "braten")) await herstellen(n, 12240, 9700 + 1.2, "fisch_bachling_gebraten");
      if (anzahl(n, "wurm") < 2) await sprich(n, Q, "merle_haff", "merle_auftrag"); }
    check(erl(n, Q, "fische") && erl(n, Q, "braten"), `Zwei Bachlinge gefangen und gebraten (${anzahl(n, "fisch_bachling_gebraten")} gebraten)`); }
  check(await sprich(n, Q, "merle_haff", "kosten") && erl(n, Q, "kosten"), "Merle kostet einen Bachling");
  check(await sprich(n, Q, "hauke_morn", "hauke_auftrag") && ["ritterschwert", "rundschild", "jagdbogen", "hirtenstab"].every((g) => anzahl(n, g) === 1), "Hauke leiht Schwert, Schild, Bogen und Stab");
  for (const [g, art, schritt] of [["ritterschwert", "puppe_nah", "puppe_nah"], ["jagdbogen", "puppe_fern", "puppe_fern"], ["hirtenstab", "puppe_magie", "puppe_magie"]]) {
    await anlegen(n, g); await puppe(n, art, schritt); check(erl(n, Q, schritt), `${art}: mit ${g} getroffen`); }
  await anlegen(n, "ritterschwert");
  { const r = await kampfBis(n, 12206, 9648, ["pluenderer"], () => erl(n, Q, "pluenderer"), 180000); check(erl(n, Q, "pluenderer"), `Drei Plünderer in der Bucht (${r.siege} Siege)`); }
  { const r = await kampfBis(n, 12214, 9644, ["schwarzer_ole"], () => erl(n, Q, "ole"), 180000); check(erl(n, Q, "ole"), `Der Schwarze Ole (${r.siege} Siege)`); }
  check(await sprich(n, Q, "hauke_morn", "zurueckgeben") && erl(n, Q, "zurueck") && ["ritterschwert", "rundschild", "jagdbogen", "hirtenstab"].every((g) => anzahl(n, g) === 0),
    "Hauke nimmt alle Übungswaffen zurück (auch das angelegte Schwert)");
  const vorPunkte = n.punkte;
  check(await sprich(n, Q, "telse_brack", "ablegen") && anzahl(n, "schiffsbeschlaege") === 0, "Ablegen bei Telse (Beschläge an den Mast)");
  const gW = warte(n, (m) => m.t === "abgeholt" && m.gewaehlt, 6000), anW = warte(n, (m) => m.t === "zurueck", 8000); /* beide vorher anmelden: „zurueck“ folgt sofort auf „abgeholt“ und ging unter Last sonst verloren */
  sende(n, { t: "abholen", id: Q.id, wahl: "nah" }); const g = await gW; const an = await anW; await schlaf(1500);
  check(g && g.gewaehlt === "nah" && ["ritterschwert", "rundschild", "lederpanzer"].every((x) => anzahl(n, x) === 1) && anzahl(n, "jagdbogen") === 0, `Satz „Weg des Schwertes“ gewählt: Schwert, Schild, Lederpanzer (${g ? (g.gegenstaende || []).join(", ") : "nichts"})`);
  check(fertig(n, Q) && n.punkte === vorPunkte, `Fertig, ohne Questpunkte (${vorPunkte} → ${n.punkte})`);
  check(an && an.x === 6448 && an.y === 6437.5, `Ankunft in der Waldmark (${an ? an.x + "|" + an.y : "nichts"})`);
  check(["holzbeil_training", "spitzhacke_training", "angelrute"].every((x) => anzahl(n, x) === 1), "Holzbeil, Spitzhacke und Angel behält man");
} catch (e) { console.error(e); check(false, "Ausnahme: " + e.message); }
W.ende("Ankerholm (Gestrandet auf Ankerholm)");
