// Erzeugt netz/heilorte.json aus realtime/shared/bosse.ts (BOSSE[typ].phasen[].heilorte): Kreise, in denen sich ein Boss heilt – die App markiert sie
// am Boden (figuren/effekte.gd, Rezept „markierung.heilort“), solange der Boss da ist. Felder in Godot-Feldern (Welt − 6400). Nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const B = lade("shared/bosse.ts"), U = 6400, r1 = (v) => Math.round(v * 100) / 100;
const aus = {};
for (const [typ, D] of Object.entries(B.BOSSE)) {
  const L = [];
  (D.phasen || []).forEach((P, i) => (P.heilorte || []).forEach((H) => L.push({ phase: i, ab: P.ab, x: r1(H.x - U), y: r1(H.y - U), r: H.r, unter: H.unter, text: H.text || "" })));
  if (L.length) aus[typ] = L;
}
fs.writeFileSync(path.join(hier, "../heilorte.json"), JSON.stringify(aus, null, 1)); console.log("heilorte.json:", Object.keys(aus).length, "Bosse,", Object.values(aus).reduce((s, l) => s + l.length, 0), "Heilorte");
