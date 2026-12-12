// Erzeugt netz/handwerk.json aus realtime/shared/handwerk.ts (Stationen, Werkstätten in Godot-Feldern, Rezepte mit Zutaten) – nicht von Hand ändern.
// Start (aus probe/godot): node netz/werkzeug/handwerk.mjs   (braucht realtime/node_modules)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = path.resolve(hier, "../../../../realtime"), req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/handwerk.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const g = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/gegenstaende.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const mg = { exports: {} }; new Function("module", "exports", "require", g.outputFiles[0].text)(mg, mg.exports, req);
const H = m.exports, G = mg.exports.GEGENSTAENDE, U = 6400, nm = (id) => (G[id] ? G[id].name : id);
const stationen = Object.fromEntries(Object.values(H.STATIONEN).map((s) => [s.id, { name: s.name, tun: s.tun }]));
const werkstaetten = H.WERKSTAETTEN.map((w) => ({ id: w.id, station: w.station, name: w.name || (H.STATIONEN[w.station] || {}).name || w.station, x: w.x - U, y: w.y - U, ort: w.ort || "", ...(w.beruf ? { beruf: w.beruf } : {}) }));
// Reiter der Werkbank wie im Web (welt3d/handwerk3d.ts katVon) und das Werkzeug je Rezept: eigenes (Messer beim Schnitzen im Rucksack) oder das der Station (Amboss: Hammer, shared WERKZEUG_AN)
const katVon = (r) => r.quest ? "Aufträge" : ["Sehne und Garn", "Leder", "Stoff", "Fell"].includes(r.gruppe) ? "Rohstoffe" : /bogen/i.test(r.gruppe) ? "Bögen"
  : /Armbrust/.test(r.gruppe) ? "Armbrüste" : /Stab/.test(r.gruppe) ? "Stäbe" : /\(Leder\)/.test(r.gruppe) ? "Leder" : /\(Stoff\)/.test(r.gruppe) ? "Stoff" : "Sonstiges";
const werkzeugVon = (r) => r.werkzeug || (H.WERKZEUG_AN || {})[r.station] || "";
const rezepte = H.REZEPTE.map((r) => ({ id: r.id, station: r.station, kategorie: katVon(r), werkzeug: werkzeugVon(r), werkzeug_name: werkzeugVon(r) ? nm(werkzeugVon(r)) : "", ergebnis: r.ergebnis, name: nm(r.ergebnis), menge: r.menge || 1, level: r.level, xp: r.xp, ticks: r.ticks, gruppe: r.gruppe, beruf: H.rezeptBeruf(r),
  zutaten: r.zutaten.map((z) => ({ g: z.g, n: z.n, name: nm(z.g[0]) })), ...(r.quest ? { quest: r.quest } : {}), ...(r.warten ? { warten: r.warten } : {}) }));
fs.writeFileSync(path.join(hier, "../handwerk.json"), JSON.stringify({ weit: H.HANDWERK_WEIT, stationen, werkstaetten, rezepte }));
console.log("handwerk.json:", Object.keys(stationen).length, "Stationen,", werkstaetten.length, "Werkstätten,", rezepte.length, "Rezepte");
