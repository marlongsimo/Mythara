// Erzeugt netz/splitternetz.json aus realtime/shared/splitternetz.ts und wegstein.ts: Splittersteine (Etappe 1) und die alten Wegstein-Ziele
// (für den Übergang und solange das Splitternetz aus ist) – nicht von Hand ändern. Weltfelder minus 6400 = Godot-Felder.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const lade = (datei) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, datei)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
  const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const N = lade("shared/splitternetz.ts"), W = lade("shared/wegstein.ts"), U = 6400, r2 = (v) => Math.round(v * 100) / 100;
const steine = N.SPLITTERSTEINE.map((z) => ({ id: z.id, name: z.name, region: z.region, ...(z.x !== undefined ? { x: r2(z.x - U), y: r2(z.y - U) } : {}),
  ...(z.quest ? { quest: z.quest } : {}), ...(z.ersetzt ? { ersetzt: z.ersetzt } : {}), ...(z.spaeter ? { spaeter: z.spaeter } : {}), sperre: z.sperre }));
const alt = W.WEGSTEIN_ZIELE.map((z) => ({ id: z.id, name: z.name, quest: z.quest, wenn: z.wenn, sperre: z.sperre }));
fs.writeFileSync(path.join(hier, "../splitternetz.json"), JSON.stringify({ preis: N.STEIN_PREIS, weit: N.STEIN_WEIT, steine, alt }));
console.log("splitternetz.json:", steine.length, "Steine,", alt.length, "alte Ziele");
