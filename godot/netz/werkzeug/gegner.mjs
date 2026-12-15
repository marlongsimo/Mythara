// Erzeugt netz/gegner_info.json aus realtime/shared/config.ts (MONSTER): Name und Bestiarium-Text („Untersuchen“) je Gegnerart – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/config.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const aus = {}; for (const [typ, d] of Object.entries(m.exports.MONSTER)) aus[typ] = { name: d.name, info: d.info || "" };
fs.writeFileSync(path.join(hier, "../gegner_info.json"), JSON.stringify(aus)); console.log("gegner_info.json:", Object.keys(aus).length, "Arten,", Object.values(aus).filter((x) => x.info).length, "mit Text");
