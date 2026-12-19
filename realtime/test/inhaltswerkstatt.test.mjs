// Vom Formular über einen echten Patch zu Händler, Kampfwerten und Clipfolge.
// Keine Spieldateien überschreiben. Nur temporäre Kopien der drei Tabellen ändern.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const html = readFileSync(new URL("../../godot/werkstatt/inhalte.html", import.meta.url), "utf8");
const logik = html.slice(html.indexOf("function ergaenzen("), html.indexOf("let entwurf="));
const { ergaenzen, differenz } = new Function(logik + "\nreturn { ergaenzen, differenz };")();
const temp = mkdtempSync(join(tmpdir(), "werkstatt-"));
try {
  const d = join(temp, "realtime/shared");
  mkdirSync(d, { recursive: true });
  const dateien = ["gegenstaende_neu.json", "gegenstaende_angebote.json", "angriffsclips.json"];
  const alt = ["{}\n", "{}\n", '{"waffen":{},"gegner":{},"bossphasen":{}}'];
  const tabellen = alt.map(t => JSON.parse(t));
  const klinge = { id: "werkstatt_probe", laden: "waffen", archetyp: "klinge", name: "Probe", text: "Test", staerke: 22,
    preis: 600, clips: ["hieb1h", "stich"] };
  for (const defekt of [{id: "constructor"}, {clips: ["../x"]}, {preis: -5}, {staerke: 0.3}])
    assert.throws(() => ergaenzen(tabellen, {...klinge, ...defekt}));
  ergaenzen(tabellen, klinge);
  assert.throws(() => ergaenzen(tabellen, klinge));
  const patch = dateien.map((f,i) => {
    writeFileSync(join(d, f), alt[i]);
    return differenz(f, alt[i], tabellen[i]);
  }).join("");
  execFileSync("git", ["apply", "-"], {cwd: temp, input: patch});
  const { outputFiles } = await build({
    stdin: { contents: ["gegenstaende","laeden","kampfwerte","angriffsclips"].map(n => 'export * from "./'+n+'";').join("\n"),
      resolveDir: fileURLToPath(new URL("../shared/", import.meta.url)), loader: "ts" },
    plugins: [{ name: "entwurf", setup(b) {
      b.onLoad({filter: /(?:gegenstaende_neu|gegenstaende_angebote|angriffsclips)\.json$/}, ({path}) =>
        ({contents: readFileSync(join(d, path.split(/[\\/]/).pop()), "utf8"), loader:"json"}));
    }}], bundle:true, write:false, platform:"node", format:"cjs",
  });
  const m = {exports:{}};
  new Function("module","exports","require",outputFiles[0].text)(m,m.exports,createRequire(import.meta.url));
  const { GEGENSTAENDE, billigsterPreis, kampfwerte, NULL_XP, ANGRIFFSCLIPS } = m.exports;
  assert.equal(GEGENSTAENDE[klinge.id].waffe.staerke,22);
  assert.equal(billigsterPreis(klinge.id),600);
  const w = kampfwerte(NULL_XP, {waffe:klinge.id}, 0).waffe;
  assert.equal(w.clipWaffe,klinge.id);
  assert.deepEqual([1,2,3].map(() => ANGRIFFSCLIPS.waehle(w, w.clipWaffe)), ["hieb1h","stich","hieb1h"]);
  console.log("Werkstattentwurf, Git-Patch, Händler, Ausrüstung und Angriffsfolge geprüft");
} finally {
  rmSync(temp,{recursive:true,force:true});
}
