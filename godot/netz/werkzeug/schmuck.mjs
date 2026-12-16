// Erzeugt netz/schmuck.json aus realtime/shared/schmuck.ts: Reise-Schmuck (Amulett der Wacht, Hafenanhänger) mit Ladungen und Zielen – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/schmuck.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const aus = {};
for (const [g, R] of Object.entries(m.exports.REISE_SCHMUCK)) aus[g] = { ladungen: R.ladungen, ziele: R.ziele.map((z) => ({ id: z.id, name: z.name })) };
fs.writeFileSync(path.join(hier, "../schmuck.json"), JSON.stringify(aus)); console.log("schmuck.json:", Object.keys(aus).length, "Reise-Schmuck");
