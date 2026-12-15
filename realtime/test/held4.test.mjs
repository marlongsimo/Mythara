/*
 * Riftmere – Helden v4 (#204): Übersetzung der Teil-Kennungen (client/src/welt3d/held4.ts) gegen die echten Verzeichnisse
 * img/figuren-echt3d/held4{mann,frau}.json, und der gespeicherten Frisuren und Bärte (shared/aussehen.ts heldPruefen).
 *  – jede Teil-Kennung, die ein Gegenstand nennt (GEGENSTAENDE.ebenen), führt zu einer vorhandenen Datei der Figur
 *  – alte Frisuren und Bärte werden beim Laden übersetzt (wie json frisur_ersetzt/bart_ersetzt), gespeichert bleibt die alte Kennung
 * Aufruf (im Ordner realtime): node test/held4.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync, existsSync, unlinkSync } from "node:fs";
const WURZEL = new URL("..", import.meta.url).pathname, DATEI = join(tmpdir(), `riftmere-held4-${process.pid}.mjs`), IMG = join(WURZEL, "..", "img/figuren-echt3d");
await build({ stdin: { contents: 'export * from "./client/src/welt3d/held4"; export * from "./shared/aussehen"; export { GEGENSTAENDE } from "./shared/gegenstaende";', resolveDir: WURZEL, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: DATEI, logLevel: "error" });
const M = await import(DATEI); unlinkSync(DATEI);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };

console.log("Teile: v3-Kennungen der Gegenstände → Dateien von v4");
for (const g of ["mann", "frau"]) { const V = JSON.parse(readFileSync(join(IMG, `held4${g}.json`), "utf8")), fehlt = [], seltenheit = new Map();
  for (const G of Object.values(M.GEGENSTAENDE)) for (const e of G.ebenen || []) if (!seltenheit.has(e) && !/^amulett\./.test(e)) seltenheit.set(e, G.seltenheit); /* #234: Amulette kommen aus img/objekte3d/schmuck/getragen/ (held3d.ts), nicht aus held4*.teile */
  for (const [id, s] of seltenheit) { const v = M.teilV4(id, V, s); if (!existsSync(join(IMG, `held4${g}.teile`, v + ".glb"))) fehlt.push(`${id} → ${v}`); }
  check(fehlt.length === 0, `held4${g}: alle ${seltenheit.size} Teile der Gegenstände haben eine Datei${fehlt.length ? " – fehlt: " + fehlt.join(", ") : ""}`); }
{ const V = JSON.parse(readFileSync(join(IMG, "held4mann.json"), "utf8")), t = (id, s) => M.teilV4(id, V, s);
  check(t("ruestung.brust.eisenwacht", "selten") === "ruestung.brust.plattenpanzer.selten", "Eisenwacht → Plattenpanzer, Stufe aus der Seltenheit");
  check(t("kopf.helm.jaegerkapuze", "gewoehnlich") === "kopf.helm.waldlaeufer.gewoehnlich" && t("ruestung.beine.magierrock.episch") === "ruestung.beine.magier.episch", "Jäger → Waldläufer, Magierrock → Magier (Stufe aus der Kennung)");
  check(t("ruestung.brust.rabe", "set") === "ruestung.brust.rabenmoor" && t("kopf.helm.steinvogt") === "kopf.helm.gladiator", "Boss-Sets ohne Stufen: Rabe → Rabenmoor, Löwenwacht (Steinvogt) → Gladiator");
  check(t("ruestung.brust.lederpanzer", "anfaenger") === "ruestung.brust.trainingsleder" && t("ruestung.brust.magiepanzer") === "ruestung.brust.trainingsrobe", "Trainingsrüstungen");
  check(t("kopf.helm.eisenwacht", "anfaenger") === "kopf.helm.plattenpanzer.selten", "Grundset ohne passende Stufe: „selten“");
  check(t("waffe.schwert.ritter") === "waffe.schwert.ritter" && t("waffe.holzbeil.training") === "waffe.holzbeil.training" && t("schild.rund.gewoehnlich") === "schild.rund", "Waffen und Schilde: gleiche Kennungen; Stufe, die es nicht gibt → Grundform");
  check(t("waffe.gibtesnicht") === "waffe.gibtesnicht", "Unbekanntes Teil bleibt, wie es heißt");
  check(M.gebautVon(V, "haar", "langzopf").length === 3 && M.gebautVon(V, "bart", "zoepfe") && !M.gebautVon(V, "bart", "wikinger"), "Bezugsfarbe je Frisur und Bart (json gebaut)"); }

console.log("Frisuren und Bärte");
for (const g of ["mann", "frau"]) { const V = JSON.parse(readFileSync(join(IMG, `held4${g}.json`), "utf8"));
  const ids = M.FRISUREN[g].map((x) => x.id).filter((x) => x !== "glatze" && !M.FRISUREN_V5[g][x]).sort() /* v5-Frisuren gibt es nur am Held v5 (test/aussehen-v5) */, json = V.frisuren.map((x) => x.id).sort();
  check(ids.join() === json.join(), `${g}: Frisuren wie im Verzeichnis (${ids.join(", ")})`);
  check(Object.entries(V.frisur_ersetzt).every(([alt, neu]) => (M.FRISUR_ALT[g][alt] || alt) === neu), `${g}: Zuordnung alte → neue Frisur wie json frisur_ersetzt`);
  if (g === "mann") { check(M.BAERTE.map((x) => x.id).filter((x) => x !== "ohne").sort().join() === V.baerte.map((x) => x.id).sort().join(), "Bärte wie im Verzeichnis");
    check(Object.entries(V.bart_ersetzt).every(([alt, neu]) => (M.BART_ALT[alt] || alt) === neu), "Zuordnung alter → neuer Bart wie json bart_ersetzt"); } }
{ const alt = { aussehen: { g: "mann", frisur: "zopf_eng", bart: "wikinger", haar: "schwarz", haut: "braun" }, waffe: "bogen" }, kopie = JSON.stringify(alt), h = M.heldPruefen(alt);
  check(h && h.aussehen.frisur === "langzopf" && h.aussehen.bart === "lang" && JSON.stringify(alt) === kopie, "Gespeicherter Held mit alter Frisur: beim Laden übersetzt, die Vorlage bleibt unverändert");
  const fr = M.heldPruefen({ aussehen: { g: "frau", frisur: "pixie", bart: "stoppeln", haar: "grau", haut: "hell" }, waffe: "stab" });
  check(fr && fr.aussehen.frisur === "bob" && fr.aussehen.bart === "ohne", "Frau: Pixie → Bob, nie ein Bart");
  check(M.heldPruefen({ aussehen: { g: "mann", frisur: "knoten", bart: "zoepfe", haar: "grau", haut: "hell" }, waffe: "schwert" }) !== null, "Neue Kennungen gelten");
  check(M.heldPruefen({ aussehen: { g: "frau", frisur: "knoten", bart: "ohne", haar: "grau", haut: "hell" }, waffe: "schwert" }) === null, "Männerfrisur bei der Frau: ungültig");
  check(M.ebenenVon(h.aussehen).map((e) => e.ebene).join() === "koerper,haut,kopf.bart.wikinger,kopf.haar.zopf_eng", "2D-Ersatz (Bilder von v3): die nächste alte Frisur und der nächste alte Bart"); }

console.log(f ? `Helden v4 (#204): ${f} FEHLER` : "Helden v4 (#204): alles in Ordnung"); process.exit(f ? 1 : 0);
