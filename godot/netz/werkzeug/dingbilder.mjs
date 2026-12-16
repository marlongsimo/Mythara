// Fehlende Gegenstandsbilder für das HUD nachziehen: hud/bilder/ding/ding_<id>.webp aus dem „bild“ in realtime/shared/gegenstaende.ts (Liste nach stdout, Kopie macht ci/dingbilder.py).
// Start (aus godot): node netz/werkzeug/dingbilder.mjs > /tmp/liste.json   (braucht realtime/node_modules)
import { createRequire } from "node:module"; import path from "node:path";
import { RT } from "../../pfade.mjs";
const req = createRequire(path.join(RT, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(RT, "shared/gegenstaende.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const aus = {}; for (const [id, g] of Object.entries(m.exports.GEGENSTAENDE)) if (g && typeof g.bild === "string" && g.bild) aus[id] = g.bild;
console.log(JSON.stringify(aus));
