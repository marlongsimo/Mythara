// Erzeugt netz/sammelbuch.json aus realtime/shared/sammelbuch.ts (Seiten je Gegner mit den Plätzen, Pet-Seite) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/sammelbuch.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const E = m.exports;
fs.writeFileSync(path.join(hier, "../sammelbuch.json"), JSON.stringify({ seiten: E.SAMMEL_SEITEN, pets: E.SAMMEL_PETS }));
console.log("sammelbuch.json:", E.SAMMEL_SEITEN.length, "Seiten,", E.SAMMEL_SEITEN.reduce((n, s) => n + s.plaetze.length, 0), "Plätze,", E.SAMMEL_PETS.length, "Pets");
