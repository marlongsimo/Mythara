// Erzeugt netz/zonen.json aus realtime/shared/weltzonen.ts – nicht von Hand ändern. Wie shared/karten.ts (Zonen Stufe 2, 25.11.2026):
// EINE Kampfwelt „welt“ für die ganze offene Welt, links oben bei (min x0, min y0); dazu die Rechtecke der Regionen (für {t:"ort"} beim Regionswechsel).
// Start (aus probe/godot): node netz/werkzeug/zonen.mjs
import fs from "node:fs"; import path from "node:path"; import url from "node:url"; import { createRequire } from "node:module";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), q = fs.readFileSync(path.resolve(hier, "../../../../realtime/shared/weltzonen.ts"), "utf8");
const o = {};
for (const z of q.split("\n").filter((l) => l.trimStart().startsWith('{"region"'))) { const d = JSON.parse(z.trim().replace(/,$/, ""));
  o[d.region] = { karte: d.karte, name: d.name, x0: d.x0, y0: d.y0, b: d.b, h: d.h, stufe: d.stufe, start: d.start, gegner: d.lager.filter((l) => !/zielscheibe|puppe/.test(l.art)).length }; }
/* Mehrkampf-Bereiche der einen Welt (shared/karten.ts KARTEN.welt.mehrkampf, Felder der Kampfwelt: [x0, y0, x1, y1]) */
const rt = path.resolve(hier, "../../../../realtime"), req = createRequire(path.join(rt, "package.json")), ob = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/karten.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const km = { exports: {} }; new Function("module", "exports", "require", ob.outputFiles[0].text)(km, km.exports, req);
const W = Object.values(o), x0 = Math.min(...W.map((z) => z.x0)), y0 = Math.min(...W.map((z) => z.y0));
const welt = { karte: "welt", x0, y0, b: Math.max(...W.map((z) => z.x0 + z.b)) - x0, h: Math.max(...W.map((z) => z.y0 + z.h)) - y0, mehrkampf: km.exports.KARTEN.welt.mehrkampf || [] };
fs.writeFileSync(path.join(hier, "../zonen.json"), JSON.stringify({ welt, regionen: o }));
console.log("welt", JSON.stringify(welt));
console.log(Object.keys(o).length, "Regionen");
