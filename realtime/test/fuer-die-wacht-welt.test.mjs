/*
 * Riftmere – „Für die Wacht“ (Einführung in die Jagdaufträge, Etappe 1) Ende zu Ende: echter Spielserver (localhost:8892) mit JAGD=an, nachgebildete Supabase (localhost:8891), echte Welt.
 * Lena (Heldenlevel um 15, nach Quest 1) nimmt die Quest bei Runa Eschwald in Weidenhain an und wählt an der Jagdtafel einen Auftrag (Ereignis jagd_angenommen).
 * Mia hat die Quest schon angenommen und einen Auftrag fast erfüllt (2 von 3 Mooshockern): ein Abschuss bei Moosrain schließt ihn ab (jagd_fertig),
 * dann Abgabe bei Runa (1 QP, 10 Jagdmarken). Die Angebote der Tafel sind zufällig – den ganzen Auftrag jagt deshalb nur der Systeme-Test (test/jagd.test.mjs).
 * Tom (ohne Quest 1) ist die Gegenprobe. Ohne Tafel in Weidenhain (JAGD_TAFELN, Integration) endet der Test sofort grün.
 * Aufruf: node test/fuer-die-wacht-welt.test.mjs   (nach node build.mjs und python3 werkzeug/weltzonen.py)
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
import { starte, starkerHeld, QUESTS, xpFuer, standNach } from "./questwelt.mjs";

const datei = join(tmpdir(), `riftmere-wacht-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { jagdtafel } from "./shared/jagd"; export { QUEST_FUER_DIE_WACHT } from "./shared/quest_jagd";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { jagdtafel, QUEST_FUER_DIE_WACHT } = await import(pathToFileURL(datei).href);
const TAFEL = jagdtafel("jagdtafel_weidenhain");
const Q = QUEST_FUER_DIE_WACHT; /* im Spiel nur mit Jagd (JAGD_JETZT); der Server läuft hier mit JAGD=an */
/** Kampfskills auf Level 15 (Heldenlevel um 15) */
const lv15 = () => { const h = starkerHeld({ fertig: ["die_gesperrte_strasse"] }); for (const k of ["geschick", "staerke", "lp", "defense", "fernkampf", "magie"]) h["skill_" + k] = xpFuer(15); return h; };
const mia = starkerHeld({ fertig: ["die_gesperrte_strasse"], staende: Q ? { [Q.id]: standNach(Q, [], ["annehmen"]) } : {} }); mia.inventar.jagd = { typ: "mooshocker", soll: 3, ist: 2, seit: Date.now() };
const W = await starte({ sb: 8891, srv: 8892, env: { JAGD: "an" }, helden: { /* localhost:8891 · localhost:8892 */ lena: lv15(), mia, tom: { ...lv15(), quests: {} } } });
const { check, spieler, sprich, stand, erl, fertig, sende, warte, schlaf, kampfBis, kampf } = W;
const MOOSRAIN = [6578, 6411]; /* Mooshocker (Quest 2) */

try {
  if (!TAFEL) { console.log("(keine Jagdtafel in Weidenhain – Integration trägt die Tafel in JAGD_TAFELN ein)"); W.ende("Für die Wacht (ohne Tafel)"); }
  const [lena, m, tom] = await Promise.all(["lena", "mia", "tom"].map((n) => spieler(n, "weidenhain")));
  check(!(await sprich(tom, Q, "jagdmeisterin_runa", "annehmen")), "Tom (ohne Quest 1): Runa bietet die Quest nicht an");
  check(await sprich(lena, Q, "jagdmeisterin_runa", "annehmen") && stand(lena, Q).phase === "laeuft", "Lena nimmt „Für die Wacht“ bei Runa in Weidenhain an");
  /* an der Tafel (mit offener Kampfverbindung, damit der Server das Heldenlevel kennt) */
  { const zk = await kampf("lena", TAFEL.x + 1, TAFEL.y); sende(lena, { t: "pos", x: 0, y: 0, wx: TAFEL.x + 1, wy: TAFEL.y }); await schlaf(500);
    sende(lena, { t: "jagd", tat: "tafel", id: TAFEL.id }); const ang = await warte(lena, (x) => x.t === "jagd" && x.angebote, 6000);
    check(ang && ang.angebote.length === 3, `An der Tafel: drei Angebote (${ang ? ang.angebote.map((a) => `${a.n}× ${a.name} St. ${a.stufe}`).join(" · ") : "nichts"})`);
    if (ang) { sende(lena, { t: "jagd", tat: "waehlen", nr: ang.angebote[0].nr }); await schlaf(1500); } if (zk) { zk.ws.close(); await schlaf(1500); }
    check(erl(lena, Q, "annehmen") && !erl(lena, Q, "jagen"), `Auftrag angenommen (Ereignis jagd_angenommen): ${ang ? ang.angebote[0].n + "× " + ang.angebote[0].name : "–"}`); }
  check(await sprich(lena, Q, "jagdmeisterin_runa", "tschuess") && !fertig(lena, Q), "Lena: Runa schickt sie erst jagen");
  /* Mia: der letzte Mooshocker ihres Auftrags */
  { const r = await kampfBis(m, MOOSRAIN[0], MOOSRAIN[1], ["mooshocker"], () => erl(m, Q, "jagen"), 120000); check(erl(m, Q, "jagen"), `Mia: Auftrag erfüllt (Ereignis jagd_fertig, ${r.siege} Abschuss)`); }
  const vorMarken = m.inv.jagdmarken || 0;
  check(await sprich(m, Q, "jagdmeisterin_runa", "fertig") && fertig(m, Q), "Mia: Abgabe bei Runa, Lohn abgeholt");
  await schlaf(800); check((m.inv.jagdmarken || 0) >= vorMarken + 10, `Mia: 10 Jagdmarken für die Quest (${vorMarken} → ${m.inv.jagdmarken})`);
} catch (e) { console.error(e); check(false, "Ausnahme: " + e.message); }
W.ende("Für die Wacht (Jagdaufträge)");
