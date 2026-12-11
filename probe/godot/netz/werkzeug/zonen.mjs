// Erzeugt netz/zonen.json aus realtime/shared/weltzonen.ts (Kampfwelten der Regionen: Karte, Ursprung, Größe, Start) – nicht von Hand ändern.
// Start (aus probe/godot): node netz/werkzeug/zonen.mjs
import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), q = fs.readFileSync(path.resolve(hier, "../../../../realtime/shared/weltzonen.ts"), "utf8");
const o = {};
for (const z of q.split("\n").filter((l) => l.trimStart().startsWith('{"region"'))) { const d = JSON.parse(z.trim().replace(/,$/, ""));
  o[d.region] = { karte: d.karte, name: d.name, x0: d.x0, y0: d.y0, b: d.b, h: d.h, stufe: d.stufe, start: d.start, gegner: d.lager.filter((l) => !/zielscheibe|puppe/.test(l.art)).length }; }
fs.writeFileSync(path.join(hier, "../zonen.json"), JSON.stringify(o));
console.log(Object.entries(o).map(([r, z]) => `${r}:${z.karte}@${z.x0},${z.y0} g${z.gegner}`).join("\n"));
