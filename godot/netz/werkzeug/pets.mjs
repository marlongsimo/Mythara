// Erzeugt netz/pets.json aus realtime/shared/pets.ts (Pets: Name, Beruf, Fundort, Text) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/pets.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const aus = {};
for (const [id, p] of Object.entries(m.exports.PETS)) aus[id] = { name: p.name, beruf: p.beruf || "", tat: p.tat || "", gruender: !!p.gruender, nur_beute: !!p.nurBeute, text: p.text || "", gegenstand: m.exports.petGegenstand(id), bild: p.bild || "" };
fs.writeFileSync(path.join(hier, "../pets.json"), JSON.stringify(aus));
console.log("pets.json:", Object.keys(aus).join(", "));
