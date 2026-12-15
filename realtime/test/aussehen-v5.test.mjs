/* Riftmere – Helden v5 (Leitstelle 15.12.): neue Frisuren (Mann halbglatze, kurzhaar; Frau kurzhaar, dreads), eine Haarfarbe für Haare, Bart und Augenbrauen,
   Farbe des Grund-Oberteils (oberteil). Spiel, Server und Datenbank (supabase/064_rpg_held_v5.sql) erlauben dieselben Werte; die v5-Frisuren gibt es im Modell held5.
   Aufruf (im Ordner realtime): node test/aussehen-v5.test.mjs */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const WURZEL = new URL("..", import.meta.url).pathname, datei = join(tmpdir(), `riftmere-aussehen-v5-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/aussehen"; export { salonPruefen } from "./shared/salon";', resolveDir: WURZEL, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const held = (a, waffe = "schwert") => M.heldPruefen({ aussehen: a, waffe });
const mann = { g: "mann", frisur: "offen", bart: "kurz", haar: "grau", haut: "hell" }, frau = { g: "frau", frisur: "bob", bart: "ohne", haar: "orange", haut: "dunkel" };

console.log("Frisuren");
check(held({ ...mann, frisur: "halbglatze" }) && held({ ...mann, frisur: "kurzhaar" }), "Mann: Halbglatze und Kurz geschoren erlaubt");
check(held({ ...frau, frisur: "kurzhaar" }) && held({ ...frau, frisur: "dreads" }), "Frau: Kurz geschoren und Lange Dreads erlaubt");
check(!held({ ...mann, frisur: "dreads" }) && !held({ ...frau, frisur: "halbglatze" }), "jede nur beim passenden Geschlecht");
check(held({ ...mann, frisur: "glatze" }) && held({ ...mann, frisur: "zopf_eng" })?.aussehen.frisur === "langzopf", "alte Kennungen bleiben (Glatze, v3-Übersetzung)");
const V5 = { mann: JSON.parse(readFileSync(join(WURZEL, "../img/figuren-echt3d/held5/held5mann.json"), "utf8")), frau: JSON.parse(readFileSync(join(WURZEL, "../img/figuren-echt3d/held5/held5frau.json"), "utf8")) };
for (const g of ["mann", "frau"]) { const im = new Set([...(V5[g].frisuren_v5_ohne_spielkennung || []), ...(V5[g].frisuren || []).map((x) => x.v5 || x.quelle || x.id)]);
  const fehlt = Object.entries(M.FRISUREN_V5[g]).filter(([id, v]) => !M.FRISUREN[g].some((x) => x.id === id) || !im.has(v) && !(V5[g].frisuren || []).some((x) => x.id === id));
  check(!fehlt.length, `${g}: jede v5-Frisur steht in FRISUREN und im Modell held5${g}` + (fehlt.length ? " – fehlt: " + fehlt.map(([i]) => i).join(", ") : "")); }

console.log("Eine Haarfarbe");
check(!("bartfarbe" in (held(mann).aussehen)) && !("braue" in (held(mann).aussehen)), "nur ein Farbfeld haar (kein eigenes für Bart oder Brauen)");
check(M.farbeVon(held(mann).aussehen, "bart").join() === M.farbeVon(held(mann).aussehen, "haar").join(), "Bart in der Haarfarbe");

console.log("Oberteil");
check(held(mann).aussehen.oberteil === "leinen" && M.oberteilVon({ ...mann }) === "leinen", "ohne Angabe (ältere Helden): leinen – sieht aus wie bisher");
check(held({ ...mann, oberteil: "marine" })?.aussehen.oberteil === "marine", "Palettenfarbe gilt");
const V5o = { mann: JSON.parse(readFileSync(join(WURZEL, "../img/figuren-echt3d/held5/held5mann.json"), "utf8")).oberteil };
if (V5o.mann) { const im = JSON.stringify(V5o.mann); const fehlt = Object.keys(M.OBERTEILFARBEN).filter((k) => !im.includes(k)); check(!fehlt.length, "jede Oberteilfarbe hat Texturen im Modell held5" + (fehlt.length ? " – fehlt: " + fehlt.join(", ") : "")); }
else console.log("ℹ held5mann.json hat noch keine Oberteil-Texturen (Figuren, claude/held5-farben) – Prüfung folgt mit deren PR");
check(!held({ ...mann, oberteil: "pink" }) && !held({ ...mann, oberteil: "toString" }), "unbekannte Farbe abgelehnt");
const n = Object.keys(M.OBERTEILFARBEN).length; check(n >= 8 && n <= 12, `Palette mit ${n} Farben`);
check(M.STANDARD.aussehen.oberteil === "leinen" && M.OBERTEIL_STANDARD === "leinen", "Standard: leinen");
const jetzt = held(mann), neu = M.salonPruefen(jetzt, { ...mann, oberteil: "weinrot" });
check("held" in neu && neu.held.aussehen.oberteil === "weinrot" && neu.held.waffe === "schwert", "Salon: nur das Oberteil ändern ist eine Änderung");
check("fehler" in M.salonPruefen(jetzt, { ...mann, oberteil: "leinen" }), "Salon: dasselbe Oberteil ist keine Änderung");

console.log("Datenbank (supabase/064_rpg_held_v5.sql)");
const sql = readFileSync(join(WURZEL, "../supabase/064_rpg_held_v5.sql"), "utf8"), liste = (re) => { const m = sql.match(re); return m ? m[1].match(/'([a-z_]+)'/g).map((x) => x.slice(1, -1)).sort().join() : ""; };
for (const g of ["mann", "frau"]) { const soll = [...M.FRISUREN[g].map((x) => x.id), ...Object.keys(M.FRISUR_ALT[g])].sort().join();
  check(liste(new RegExp(`p_g = '${g}' and coalesce\\(p_frisur, ''\\) not in \\(([^)]*)\\)`)) === soll, `${g}: Frisuren gleich wie im Spiel`); }
check(liste(/p_oberteil, ''\) in \(([^)]*)\)/) === Object.keys(M.OBERTEILFARBEN).sort().join(), "Oberteilfarben gleich wie im Spiel");
console.log(f ? `\nAussehen v5: ${f} FEHLER` : "\nAussehen v5: alles in Ordnung"); process.exit(f ? 1 : 0);
