/*
 * Riftmere – Admin-Welt: Boss-Kammern sind für Admins nie leer (Bug 08.12., z. B. Frostwitwe).
 * Der Admin-Stand hat oft keinen Queststand; vorher gab instanzFassung dann „leer“. Jetzt gilt für Kennungen der Admin-Welt („admin:…“)
 * die gewählte Fassung (stark als Standard, quest wählbar). Gegenprobe: Riftmere 1 (normale Kennung) bleibt unverändert – ohne Quest leer.
 * Aufruf (im Ordner realtime): node test/admin-bosskammern.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
const datei = join(tmpdir(), `riftmere-admin-bosskammern-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karten"; export * from "./shared/kampfwerte"; export { startAusruestung } from "./shared/gegenstaende"; export { INSTANZEN } from "./shared/bosse"; export { QUEST_STAERKE } from "./shared/boss"; export { weltJeSpieler, bossWahlSetzen, wahlenVergessen, instanzAus, instanzSchluessel, adminBossFassungSetzen, adminFassungenVergessen } from "./server/src/bosse";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { Sim, MONSTER, KARTEN, kampfwerte, NULL_XP, xpFuer, startAusruestung, INSTANZEN, QUEST_STAERKE, weltJeSpieler, bossWahlSetzen, wahlenVergessen, instanzAus, instanzSchluessel, adminBossFassungSetzen, adminFassungenVergessen } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const X = { ...NULL_XP, geschick: xpFuer(60), staerke: xpFuer(60), defense: xpFuer(60), lp: xpFuer(70) - xpFuer(10) };
const neueWelt = () => { const s = Sim.welt(16, undefined, true), U = KARTEN.welt.ursprung; s.ursprung = [U[0], U[1]]; s.wesen = s.wesen.filter((w) => w.held); return { s, U }; };
const held = (s, U, wx, wy) => { const id = s.beitreten("schildwaechter", 0, { x: wx - U[0], y: wy - U[1] }, kampfwerte(X, startAusruestung("schwert"), 1)), h = s.nach(id); h.max = h.lp = 1e6; s.eingabe({ t: "auto", an: false }, id); return { id, h }; };
const F = INSTANZEN.find((d) => d.id === "eishoehle_hochpass"), QF = F.questStaerke || QUEST_STAERKE, P = [11760.5, 9615.5], ADMIN = "admin:0000-aaaa", ohne = () => false;
const bossIn = (s, key) => s.wesen.find((w) => !w.held && w.typ === "frostwitwe" && (w.instanz || "") === key);

console.log("\n1 · Gegenprobe Riftmere 1: ohne Quest bleibt die Kammer leer");
{ const { s, U } = neueWelt(), { id } = held(s, U, ...P);
  weltJeSpieler(s, id, "otto", ...P, ohne); const key = s.nach(id).instanz;
  check(key === "eishoehle_hochpass:otto:leer" && !bossIn(s, key), "normale Kennung ohne Queststand: leere Kopie, keine Frostwitwe");
  check(!bossWahlSetzen("otto", "eishoehle_hochpass", "instanz", ohne), "normale Kennung ohne Quest: keine Wahl am Eingang");
  check(!adminBossFassungSetzen("otto", "quest"), "die Fassung wählen geht nur in der Admin-Welt"); }

console.log("\n2 · Admin-Welt, Standard: starke Fassung (wie nach der Quest)");
wahlenVergessen(); adminFassungenVergessen();
{ const { s, U } = neueWelt(), { id } = held(s, U, ...P);
  weltJeSpieler(s, id, ADMIN, ...P, ohne);
  check(!s.nach(id).instanz, "Admin ohne Queststand: öffentlich in der gemeinsamen Welt, wo der starke Boss steht (keine leere Kopie)");
  check(Boolean(bossWahlSetzen(ADMIN, "eishoehle_hochpass", "instanz", ohne)), "der Admin kann „eigene Instanz“ wählen");
  weltJeSpieler(s, id, ADMIN, ...P, ohne); const key = s.nach(id).instanz, b = bossIn(s, key);
  check(key === `eishoehle_hochpass:${ADMIN}:stark` && b && b.max === MONSTER.frostwitwe.lp, `eigene Instanz: Frostwitwe in voller Stärke (${b && b.max}/${MONSTER.frostwitwe.lp} Leben)`);
  const I = instanzAus(key); check(I && I.nutzer === ADMIN && I.fassung === "stark" && I.def === F, "der Schlüssel zerlegt sich richtig, obwohl die Admin-Kennung einen Doppelpunkt hat"); }

console.log("\n3 · Admin-Welt, Quest-Fassung gewählt: schwächer, allein");
wahlenVergessen(); adminFassungenVergessen();
{ const { s, U } = neueWelt(), { id } = held(s, U, ...P);
  check(adminBossFassungSetzen(ADMIN, "quest") === "quest" && !adminBossFassungSetzen(ADMIN, "irgendwas"), "Fassung „quest“ wählbar, Unsinn abgewiesen");
  weltJeSpieler(s, id, ADMIN, ...P, ohne); const key = s.nach(id).instanz, b = bossIn(s, key);
  check(key === `eishoehle_hochpass:${ADMIN}` && b && b.max === Math.round(MONSTER.frostwitwe.lp * QF.leben), `Quest-Kopie: Frostwitwe mit ${Math.round(QF.leben * 100)} % Leben (${b && b.max})`);
  const I = instanzAus(key); check(I && I.nutzer === ADMIN && I.fassung === "quest", "Quest-Schlüssel mit Admin-Kennung zerlegt sich richtig");
  const an = (x) => x === F.danach; weltJeSpieler(s, id, ADMIN, ...P, an);
  check(s.nach(id).instanz === `eishoehle_hochpass:${ADMIN}`, "die gewählte Quest-Fassung gilt auch, wenn der Admin-Stand die Quest schon fertig hat"); }

console.log("\n4 · Jede Boss-Kammer mit „danach“ hat in der Admin-Welt einen Boss");
wahlenVergessen(); adminFassungenVergessen();
for (const d of INSTANZEN.filter((x) => x.danach)) { const { s, U } = neueWelt(), mx = (d.feld[0] + d.feld[2]) / 2 + 0.5, my = (d.feld[1] + d.feld[3]) / 2 + 0.5, { id } = held(s, U, mx, my);
  adminBossFassungSetzen(ADMIN, "quest"); weltJeSpieler(s, id, ADMIN, mx, my, ohne, { hat: () => true, abgeben: () => true }); /* Eintritt (Federsiegel) dabei */ const key = s.nach(id).instanz;
  const leer = !key || key.endsWith(":leer"), gegner = s.wesen.filter((w) => !w.held && w.instanz === key).length;
  check(!leer && (gegner > 0 || (d.wellen && d.wellen.length > 0)), `${d.name}: Quest-Kopie mit ${gegner} Gegner(n)`); }
check(instanzSchluessel(F, "otto", "stark") === "eishoehle_hochpass:otto:stark" && instanzAus("eishoehle_hochpass:otto:leer").fassung === "leer" && instanzAus("eishoehle_hochpass:otto").nutzer === "otto", "normale Schlüssel zerlegen sich wie bisher");

console.log(f ? `\n✗ ${f} Prüfung(en) fehlgeschlagen` : "\n✓ alle Prüfungen bestanden"); process.exit(f ? 1 : 0);
