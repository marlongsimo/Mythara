/*
 * Riftmere – Hauptstadt Kielmund (#174): die vier kleinen Stadt-Quests Ende zu Ende: echter Spielserver (localhost:8866), nachgebildete Supabase (localhost:8865), echte Welt.
 * Seit der Questprüfung (09.12.) ist „Lichter im Nebel“ der erste Teil von G3 „Was das Wrack verschweigt“ (Ida bis zur Liste bei Kranich, Wrack-Teil: g3-welt)
 * und „Suppe für die Altstadt“ der zweite Teil von G4 „Netze für die Möwenbucht“ (Cora startet nach der Übergabe der Räucherheringe an Bente, Netz-Teil: g4-welt).
 * Zugleich: Ida „Lichter im Nebel“ (Kisten, Wiebke am Leuchtfeuer, drei Lichtzeichen, Strandräuber am Wrack, Liste, Kranich), Bea „Kiel auf Stapel“ (Segeltuch, Eisen,
 * Eiche von Hofwächter Raimund in Erlengrund, Stapellauf), Cora „Suppe für die Altstadt“ (Mühlbarsche vom Fischmarkt, Heringe am Kai, Bente in der Möwenbucht, Fischsuppe,
 * Räucherheringe, Speisung am Tempel), Dora „Der Brief des Ratsherrn“ (vier Viertel). Alle nach G1, Lohn mit „abholen“; Tom (ohne G1) ist die Gegenprobe.
 * Aufruf: node test/kielmund-welt.test.mjs   (nach node build.mjs und python3 werkzeug/weltzonen.py)
 */
import { starte, starkerHeld, MYTHISCH, QUESTS, QB } from "./questwelt.mjs";
/** Stand einer laufenden Quest, in der genau diese Schritte erledigt sind (Zähler voll) */
const mit = (q, ids) => QB.stand({ phase: "laeuft", bits: ids.reduce((b, id) => b | (1 << q.schritte.findIndex((x) => x.id === id)), 0),
  z: q.schritte.filter((x) => x.anzahl).map((x) => (ids.includes(x.id) ? x.anzahl : 0)), angeboten: true });

const VOR = ["die_gesperrte_strasse", "kueste_die_suedstrasse"];
const viel = (g, n) => Array.from({ length: n }, () => g);
const Q = (id) => QUESTS.find((q) => q.id === id);
const LI = Q("kueste_was_das_wrack_verschweigt"), KIEL = Q("kielmund_kiel_auf_stapel"), SUPPE = Q("kueste_netze_fuer_die_moewenbucht"), BRIEF = Q("kielmund_brief_des_ratsherrn");
const W = await starte({ sb: 8865, srv: 8866, helden: { /* localhost:8865 · localhost:8866 */
  ida: starkerHeld({ fertig: [...VOR, "obstwiesen_fallobst", "westmark_das_rote_banner"], angelegt: MYTHISCH }),
  bea: starkerHeld({ fertig: VOR, berufe: { schneiderei: 30, schmieden: 30 }, rucksack: ["hammer", ...viel("garn", 4), ...viel("erz_eisen", 4), ...viel("stamm_tanne", 2)] }),
  cora: starkerHeld({ fertig: VOR, staende: { [SUPPE.id]: mit(SUPPE, ["netz", "netz_geben", "heringe", "raeuchern", "heringe_geben"]) }, berufe: { fischen: 40, kochen: 99 }, rucksack: ["angelrute", { g: "wurm", n: 40 }, ...viel("garn", 4), ...viel("krug_wasser", 2)] }),
  dora: starkerHeld({ fertig: VOR }),
  tom: starkerHeld({}) } });
const { check, spieler, sprich, objekt, stand, erl, fertig, kampf, kampfBis, anzahl, schlaf, herstellen, fischen, stelle } = W;
/** ansprechen, während eine Kampfverbindung offen ist (der Server kennt Skills und Heldenlevel nur daher) */
async function mitHeld(s, q, npc, a) { const F = q.figuren.find((x) => x.id === npc), z = await kampf(s.name, F.x + 1, F.y); const ok = await sprich(s, q, npc, a); if (z) { z.ws.close(); await schlaf(2500); } return ok; }
/** ein Rezept so oft herstellen, bis der Schritt erledigt ist (verbrannt zählt nicht) */
async function bis(s, q, schritt, x, y, rezept, n = 6) { let r = "ok"; for (let i = 0; i < n && r === "ok" && !erl(s, q, schritt); i++) r = await herstellen(s, x, y, rezept); return r; }

try {
  const [ida, bea, cora, dora, tom] = await Promise.all(["ida", "bea", "cora", "dora", "tom"].map((n) => spieler(n)));
  check(LI && KIEL && SUPPE && BRIEF && !QUESTS.some((q) => ["kielmund_lichter_im_nebel", "kielmund_suppe_fuer_die_altstadt"].includes(q.id)), "Die Stadt-Quests von Kielmund sind im Spiel, „Lichter“ und „Suppe“ in G3 und G4 aufgegangen");
  check(!(await sprich(tom, BRIEF, "edzard", "annehmen")), "Tom (ohne „Die Südstraße“): der Ratsherr bietet nichts an");

  async function lichter() {
    console.log("G3, erster Teil (früher „Lichter im Nebel“)");
    check(await mitHeld(ida, LI, "ilka", "annehmen") && stand(ida, LI).phase === "laeuft", "Ida nimmt G3 bei Hafenmeisterin Ilka Brandt am Kai an (nach G1 und B4, Heldenlevel 35)");
    await objekt(ida, LI, "kl_kisten"); check(erl(ida, LI, "kisten"), "Die Kisten ohne Siegel untersucht");
    check(await sprich(ida, LI, "wiebke", "lichter_fragen") && erl(ida, LI, "wiebke"), "Quer: Wiebke Strand am Leuchtfeuer hat die falschen Lichter gesehen");
    for (const i of [1, 2, 3]) await objekt(ida, LI, "kl_licht_" + i);
    check(["licht_1", "licht_2", "licht_3"].every((x) => erl(ida, LI, x)), "Drei falsche Lichtzeichen an der Küste gefunden");
    { const [x, y] = LI.schritte.find((s) => s.id === "raeuber").wo; const r = await kampfBis(ida, x, y, ["strandraeuber_saebel", "strandraeuber_armbrust"], () => erl(ida, LI, "raeuber"), 240000);
      check(erl(ida, LI, "raeuber"), `Zwei Strandräuber am Wrack vertrieben (${r.siege} Siege)`); }
    await objekt(ida, LI, "kl_liste"); check(erl(ida, LI, "liste"), "Die Liste der Hehler im Lager gefunden");
    check(await sprich(ida, LI, "kranich", "liste_geben") && erl(ida, LI, "liste_geben") && stand(ida, LI).phase === "laeuft", "Die Liste bei Jasper Kranich – er schickt Ida ins Wrack, G3 läuft weiter");
  }
  async function kiel() {
    console.log("„Kiel auf Stapel“");
    check(await mitHeld(bea, KIEL, "okko", "annehmen") && stand(bea, KIEL).phase === "laeuft", "Bea nimmt die Quest bei Werftmeister Okko Spant an (Handwerk 15, Schmieden 15)");
    { const r = await bis(bea, KIEL, "segel", 6453, 7327.4 + 1.2, "stoff_hanf"); check(erl(bea, KIEL, "segel") && anzahl(bea, "stoff_hanf") === 2, `Zwei Bahnen Segeltuch am Schneidertisch (${r})`); }
    { const r = await bis(bea, KIEL, "eisen", 6447.4, 7321.8 + 1.2, "barren_eisen"); check(erl(bea, KIEL, "eisen") && anzahl(bea, "barren_eisen") === 2, `Zwei Eisenbarren an der Esse, mit Tanne geheizt (${r})`); }
    check(await sprich(bea, KIEL, "hofwaechter_jost", "brief_geben") && erl(bea, KIEL, "holz") && anzahl(bea, "stamm_eiche") === 2, "Quer: Hofwächter Raimund am Holzfällerhof in Erlengrund schickt zwei Eichenstämme");
    await objekt(bea, KIEL, "kk_stapellauf"); check(erl(bea, KIEL, "stapellauf") && anzahl(bea, "stamm_eiche") === 0, "Stapellauf an der Werft – das Boot schwimmt");
    check(await sprich(bea, KIEL, "okko", "fertig") && fertig(bea, KIEL), "Abgabe bei Okko, Lohn abgeholt");
  }
  async function suppe() {
    console.log("G4, zweiter Teil (früher „Suppe für die Altstadt“)");
    check(stand(cora, SUPPE).phase === "laeuft" && erl(cora, SUPPE, "heringe_geben") && !erl(cora, SUPPE, "fischmarkt"), "Bente hat Cora zu Schwester Maren geschickt");
    check(await sprich(cora, SUPPE, "wiebke_hering", "fische_bitten") && anzahl(cora, "fisch_muehlbarsch_roh") === 2, "Zwei Mühlbarsche vom Fischmarkt");
    check(await fischen(cora, "kielmund_kai", "fisch_hering_roh", 3) && erl(cora, SUPPE, "kai_heringe"), `Drei Heringe am Kai gefangen (${anzahl(cora, "fisch_hering_roh")})`);
    check(await sprich(cora, SUPPE, "bente", "garn_geben") && erl(cora, SUPPE, "bente") && anzahl(cora, "fisch_hering_roh") === 5, "Quer: Bente Möller nimmt das Garn und schickt zwei Heringe");
    { const r = await bis(cora, SUPPE, "suppe", 6472, 7365.4 + 1.2, "fischsuppe"); check(erl(cora, SUPPE, "suppe") && anzahl(cora, "fischsuppe") === 2, `Zwei Fischsuppen am Kessel im Fischerquartier (${r})`); }
    { /* Räuchern dauert (warten): Heringe aufhängen, warten, abholen – wie in g4-welt */
      await stelle(cora, 6400.5, 7320.6 + 1.2); cora.msgs.handwerk = []; W.sende(cora, { t: "handwerk", tat: "start", rezept: "raeucherhering", menge: 5 });
      const m = await W.warte(cora, (x) => x.t === "handwerk" && ["warten", "nein", "start"].includes(x.tat), 5000);
      check(m && m.tat === "warten" && m.menge === 5, `Fünf Heringe hängen in der Räucherhütte am Hafen (${m && (m.tat + " " + (m.text || m.menge))})`);
      if (m && m.tat === "warten") { await schlaf(m.ms + 1500); cora.msgs.handwerk = []; W.sende(cora, { t: "handwerk", tat: "start", rezept: "raeucherhering", menge: 5 }); await schlaf(3000); }
      check(erl(cora, SUPPE, "suppe_raeuchern") && anzahl(cora, "raeucherhering") === 5, `Fünf Räucherheringe abgeholt (${anzahl(cora, "raeucherhering")})`); }
    await objekt(cora, SUPPE, "ks_speisung"); check(erl(cora, SUPPE, "speisung") && anzahl(cora, "fischsuppe") === 0, "Die Speisung vor dem Tempel bereitet");
    check(await sprich(cora, SUPPE, "maren", "fertig") && fertig(cora, SUPPE), "Abgabe bei Schwester Maren, Lohn abgeholt");
  }
  async function brief() {
    console.log("„Der Brief des Ratsherrn“");
    check(await sprich(dora, BRIEF, "edzard", "annehmen") && stand(dora, BRIEF).phase === "laeuft", "Dora nimmt die Quest bei Ratsherr Edzard Wellmann an");
    for (const id of ["ilka", "samira", "maren", "hanne_kombuese"]) await sprich(dora, BRIEF, id, "brief_" + id);
    check(["ilka", "samira", "maren", "hanne_kombuese"].every((id) => erl(dora, BRIEF, "brief_" + id)) && anzahl(dora, "salz") === 1 && anzahl(dora, "brot") === 1, "Briefe in alle vier Viertel gebracht (Salz und Brot zurück)");
    check(await sprich(dora, BRIEF, "edzard", "fertig") && fertig(dora, BRIEF), "Abgabe beim Ratsherrn, Lohn abgeholt");
  }
  await Promise.all([lichter(), kiel(), suppe(), brief()]);
} catch (e) { console.error(e); check(false, "Ausnahme: " + e.message); }
W.ende("Kielmund-Stadtquests (#174)");
