// Erzeugt netz/wirkungen.json aus realtime/shared/wirkungen.ts (Name, Text wie „Defense +2“, Symbol, Dauer) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = path.resolve(hier, "../../../../realtime"), req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/wirkungen.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const aus = Object.fromEntries(Object.values(m.exports.WIRKUNGEN).map((w) => [w.id, { name: w.name, text: w.text, symbol: w.symbol, art: w.art, ms: w.ms }]));
fs.writeFileSync(path.join(hier, "../wirkungen.json"), JSON.stringify(aus)); console.log("wirkungen.json:", Object.keys(aus).length);
