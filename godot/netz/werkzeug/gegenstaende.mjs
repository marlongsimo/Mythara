// Erzeugt netz/gegenstaende.json aus realtime/shared/gegenstaende.ts (Name, Art, Platz, Seltenheit, Symbol, Text) – nicht von Hand ändern.
// Start (aus godot): node netz/werkzeug/gegenstaende.mjs   (braucht realtime/node_modules: cd realtime && npm ci)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT;
const { buildSync } = createRequire(path.join(rt, "package.json"))("esbuild");
const out = buildSync({ entryPoints: [path.join(rt, "shared/gegenstaende.ts")], bundle: true, platform: "node", format: "cjs", write: false });
const m = { exports: {} }; new Function("module", "exports", "require", out.outputFiles[0].text)(m, m.exports, createRequire(import.meta.url));
const G = m.exports.GEGENSTAENDE, o = {};
for (const [id, g] of Object.entries(G)) o[id] = { name: g.name, art: g.art, platz: g.platz || "", seltenheit: g.seltenheit, symbol: g.symbol || "", stapel: g.stapel || 0, text: g.text || "", trank: Boolean(g.trank || g.heilt || g.art === "Essen" || g.art === "Trank"), ...(g.reise ? { reise: g.reise.text || "" } : {}) }; /* #180/Etappe 1: einmalige Reise (Wachtsiegel) → Netz inventar_nutzen tat „reisen“ */
/* Werte für „Werte der Ausrüstung“ (Web: rahmen.ts ausruestungsWerte): Waffe (Tempo, Reichweite, Angriffswerte, gegen Familien), Boni, Abwehr, Passiv */
const WK = ["art", "ticks", "reich", "geschick", "staerke", "fernAngriff", "fernStaerke", "genau", "magieStaerke"];
for (const [id, g] of Object.entries(G)) {
  if (g.waffe) { const w = {}; for (const k of WK) if (g.waffe[k] !== undefined) w[k] = g.waffe[k]; if (g.waffe.gegen) w.gegen = g.waffe.gegen; o[id].w = w; }
  if (g.bonus) o[id].bonus = g.bonus;
  if (g.abwehr) o[id].abwehr = g.abwehr;
  if (g.passiv) o[id].passiv = { name: g.passiv.name, chance: g.passiv.chance };
  if (g.spezial) o[id].spezial = g.spezial; }
/* Set-Boni (SETS): Teile, Name, Text, Heilung bzw. Berufsstufen */
const S = {}; for (const [id, x] of Object.entries(m.exports.SETS || {})) S[id] = { name: x.name, teile: x.teile, text: x.text || "", ...(x.heilung ? { heilung: x.heilung } : {}) };
fs.writeFileSync(path.join(hier, "../sets.json"), JSON.stringify(S));
fs.writeFileSync(path.join(hier, "../gegenstaende.json"), JSON.stringify(o));
console.log("gegenstaende.json:", Object.keys(o).length);
