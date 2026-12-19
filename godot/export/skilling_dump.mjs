// Skilling-Objekte (Holz, Erz, Kräuter, Pflanzen, Seelenlichter, Fangstellen) aus den Listen des Web-Spiels -> daten/skilling.json
// usage: node skilling_dump.mjs <Ausgabe.json>   (esbuild aus realtime/node_modules)
import { createRequire as _cr } from "node:module"; import { RT } from "../pfade.mjs";
const { build } = _cr(RT + "/package.json")("esbuild");
import fs from "fs";
import { execFileSync } from "node:child_process";
const ein = `
import { HOLZBAEUME, BAEUME } from "./shared/holz";
import { ERZADERN, ADERN } from "./shared/bergbau";
import { KRAUTSTELLEN, KRAEUTER } from "./shared/kraeuter";
import { PFLANZEN_STANDORTE, PFLANZEN } from "./shared/handwerk";
import { SEELENLICHTER, LICHTER } from "./shared/splitterbinden";
import { FANGSTELLEN, WURMSTELLEN, FISCHE } from "./shared/fischen";
const aus = [];
for (const b of HOLZBAEUME) { const D = BAEUME[b.art]; if (D) aus.push({ k: "holz", id: b.id, art: b.art, x: b.x, y: b.y, modell: D.modell, leer: D.stumpf, mass: D.hoehe, name: D.name }); }
for (const a of ERZADERN) { const D = ADERN[a.art]; if (D) aus.push({ k: "erz", id: a.id, art: a.art, x: a.x, y: a.y, modell: D.modell, leer: D.leer, mass: D.groesse, farbe: D.farbe, name: D.name }); }
for (const s of KRAUTSTELLEN) { const D = KRAEUTER[s.art]; if (D) aus.push({ k: "kraut", id: s.id, art: s.art, x: s.x, y: s.y, modell: D.modell, leer: D.leer, mass: D.hoehe, name: D.name }); }
for (const p of PFLANZEN_STANDORTE) { const D = PFLANZEN[p.art]; if (D) aus.push({ k: "pflanze", id: p.id, art: p.art, x: p.x, y: p.y, modell: D.modell, leer: D.leer, mass: D.hoehe, name: D.name }); }
for (const l of SEELENLICHTER) { const D = LICHTER[l.art]; if (D) aus.push({ k: "licht", id: l.id, art: l.art, x: l.x, y: l.y, modell: "img/objekte3d/wahrzeichen/seelenlicht.glb", mass: 0.7, schweben: D.hoehe, farbe: D.farbe, name: D.name }); }
for (const f of FANGSTELLEN) aus.push({ k: "fang", id: f.id, art: f.art, x: f.x, y: f.y, name: (FISCHE as any)[f.art] ? (FISCHE as any)[f.art].name : f.art });
for (const f of WURMSTELLEN) aus.push({ k: "wurm", id: f.id, art: f.art, x: f.x, y: f.y });
process.stdout.write(JSON.stringify(aus));
`;
const { outputFiles } = await build({
  stdin: { contents: ein, resolveDir: RT, loader: "ts" },
  bundle: true, platform: "node", format: "esm", write: false, logLevel: "error"
});
const daten = execFileSync(process.execPath, ["--input-type=module"], {
  input: outputFiles[0].contents, maxBuffer: 1 << 28
});
fs.writeFileSync(process.argv[2], daten);
