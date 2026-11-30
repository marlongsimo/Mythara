/*
 * Riftmere – Update-Ablauf (#209), Logik ohne Server (server/src/update.ts): Countdown 15 min, Erinnerungen 10/5/1, Sperre ab 10, Live-Gang,
 * Anmeldung zu danach, Zeitpunkt „19:00“ in Berliner Zeit (Sommer und Winter), Plan nicht in der Vergangenheit.
 * Aufruf (im Ordner realtime): node test/update.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const DATEI = join(tmpdir(), `riftmere-update-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/update"; export { weltJeSpieler, UPDATE_SPERRE } from "./server/src/bosse"; export { INSTANZEN } from "./shared/bosse";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: DATEI, logLevel: "error" });
const U = await import(DATEI); unlinkSync(DATEI);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const MIN = 60000, T0 = Date.parse("2026-12-01T17:00:00Z"); /* 18:00 in Berlin */

console.log("Zeitpunkt");
check(U.zeitpunktAus("19:00", T0) === Date.parse("2026-12-01T18:00:00Z"), "„19:00“ am Nachmittag: heute 19:00 Berliner Zeit (Winter, UTC+1)");
check(U.zeitpunktAus("19:00", Date.parse("2026-12-01T18:30:00Z")) === Date.parse("2026-12-02T18:00:00Z"), "„19:00“ nach 19 Uhr: morgen");
check(U.zeitpunktAus("19:00", Date.parse("2026-07-01T10:00:00Z")) === Date.parse("2026-07-01T17:00:00Z"), "im Sommer: 19:00 = 17:00 UTC");
check(U.zeitpunktAus("2026-12-01T19:00:00+01:00") === Date.parse("2026-12-01T18:00:00Z") && U.zeitpunktAus(12345) === 12345, "ISO-Zeit und ms");
check(U.zeitpunktAus("25:00") === null && U.zeitpunktAus("morgen") === null && U.zeitpunktAus(null) === null, "Unlesbares: null");
U.updateZuruecksetzen();
check(U.planSetzen({ um: T0 - MIN, text: "" }, T0) !== null && U.planVon() === null, "Zeitpunkt in der Vergangenheit: abgelehnt");
check(U.planSetzen({ um: T0 + 20 * 24 * 60 * MIN, text: "" }, T0) !== null, "mehr als 14 Tage voraus: abgelehnt");

console.log("Ablauf");
const um = T0 + 60 * MIN, log = [], h = { anAlle: (m) => log.push(["an", m]), chatAlle: (t) => log.push(["chat", t]), liveGehen: () => log.push(["live"]) };
check(U.planSetzen({ um, text: "Nias Salon öffnet" }, T0) === null && U.planVon().um === um, "Plan um 19:00 gesetzt");
check(U.updateTakt(h, um - 20 * MIN) === null && U.updateStand(um - 20 * MIN) === null && !U.instanzenGesperrt(um - 20 * MIN), "20 min vorher: noch nichts");
check(U.updateTakt(h, um - 15 * MIN) === "countdown", "15 min vorher: Countdown");
const c = log.find((x) => x[0] === "an")[1]; check(c.stufe === "countdown" && c.rest === 15 * MIN && c.um === um && c.text === "Nias Salon öffnet" && c.minuten === 15 && !c.sperre, "Nachricht an alle: stufe, um, rest, text, minuten, sperre");
check(/Update um 19:00 Uhr – in 15 Minuten/.test(log.find((x) => x[0] === "chat")[1]), `Chatzeile: „${log.find((x) => x[0] === "chat")[1]}“`);
check(U.updateTakt(h, um - 14 * MIN) === null, "dazwischen: nichts Neues");
check(U.updateStand(um - 12 * MIN).stufe === "countdown" && U.updateStand(um - 12 * MIN).rest === 12 * MIN, "wer sich mitten im Countdown anmeldet, bekommt den Stand");
check(U.updateTakt(h, um - 10 * MIN) === "erinnerung" && U.instanzenGesperrt(um - 10 * MIN), "10 min: Erinnerung, neue Instanzen gesperrt");
check(/gesperrt/.test(log.filter((x) => x[0] === "chat").pop()[1]), "… und das steht im Chat");
check(U.updateTakt(h, um - 5 * MIN) === "erinnerung" && U.updateTakt(h, um - 1 * MIN) === "erinnerung", "Erinnerungen bei 5 und 1 Minute");
check(log.filter((x) => x[0] === "an").map((x) => x[1].minuten).join() === "15,10,5,1", "genau vier Meldungen: 15, 10, 5, 1");
check(U.updateTakt(h, um) === "live" && log.some((x) => x[0] === "live") && log.filter((x) => x[0] === "an").pop()[1].stufe === "live", "beim Zeitpunkt: stufe „live“ an alle, dann der Live-Gang");
check(U.updateTakt(h, um + 1000) === null && U.planVon() === null, "nur einmal; der Plan ist erledigt");
check(U.anmeldungZu(um + 5 * MIN) && U.updateStand(um + 5 * MIN).stufe === "laeuft" && U.instanzenGesperrt(um + 5 * MIN), "danach: Anmeldungen zu, bis der neue Stand läuft");
check(!U.anmeldungZu(um + 31 * MIN), "spätestens nach 30 min wieder offen (falls kein neuer Stand kommt)");
U.updateZuruecksetzen(); log.length = 0;
check(U.planSetzen({ um, text: "" }, T0) === null && U.updateTakt(h, um - 3 * MIN) === "erinnerung" && log.filter((x) => x[0] === "an").length === 1 && log.find((x) => x[0] === "an")[1].minuten === 5, "Neustart mitten im Countdown (3 min vorher): nur die jüngste Meldung (5), keine nachgeholten");
check(U.planSetzen(null) === null && U.updateTakt(h, um) === null, "abgesagt: kein Live-Gang");

console.log("Instanzen (server/src/bosse.ts weltJeSpieler)");
{ /* eine Kopie, die man ohne Queststand betritt (Quest-Fassung): mit Plan in > 10 min wird sie betreten, mit Plan in < 10 min nicht */
  const stub = () => { const st = { k: undefined, gesetzt: [] }; return { st, sim: { instanzVon: () => st.k, instanzDa: () => false, instanzSetzen: (_h, k) => { st.k = k; st.gesetzt.push(k); }, instanzWeg: () => {}, sperrenSetzen: () => {} } }; };
  const mitte = (d) => [(d.feld[0] + d.feld[2]) / 2, (d.feld[1] + d.feld[3]) / 2];
  let probe = null; for (const d of U.INSTANZEN) { if (!d.feld) continue; const { st, sim } = stub(), [x, y] = mitte(d); U.updateZuruecksetzen(); U.weltJeSpieler(sim, 7, "u1", x, y, () => true, { hat: () => true, abgeben: () => true }); if (st.k) { probe = d; break; } }
  check(Boolean(probe), `eine Instanz zum Prüfen gefunden (${probe ? probe.id : "–"})`);
  if (probe) { const [x, y] = mitte(probe), jetzt = Date.now();
    U.updateZuruecksetzen(); U.planSetzen({ um: jetzt + 30 * MIN, text: "" }, jetzt); { const { st, sim } = stub(); U.weltJeSpieler(sim, 8, "u2", x, y, () => true, { hat: () => true, abgeben: () => true }); check(Boolean(st.k), "Update in 30 min: die Instanz wird noch betreten"); }
    U.updateZuruecksetzen(); U.planSetzen({ um: jetzt + 8 * MIN, text: "" }, jetzt); { const { st, sim } = stub(); let abgegeben = 0; const t = U.weltJeSpieler(sim, 9, "u3", x, y, () => true, { hat: () => true, abgeben: () => { abgegeben++; return true; } });
      check(!st.k && t === U.UPDATE_SPERRE && abgegeben === 0, `Update in 8 min: kein neuer Durchgang, kein Eintritt verbraucht („${t}“)`); }
    U.updateZuruecksetzen(); } }

console.log(f ? `Update-Ablauf (#209): ${f} FEHLER` : "Update-Ablauf (#209): alles in Ordnung"); process.exit(f ? 1 : 0);
