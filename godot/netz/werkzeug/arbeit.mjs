// Erzeugt netz/arbeit.json: was der Held für die anderen als „Arbeit“ meldet (shared/arbeit.ts) – Werkzeugmodelle (Holzbeil, Spitzhacke, Angelrute), Werk-Bewegungen je Handwerks-Tat
// und welche Tat zu welchem Rezept gehört (shared/handwerk.ts werkTat). Die Tabellen BEIL/HACKEN/WERK stammen aus client/src/welt3d (holz3d.ts, berg3d.ts, handwerk3d.ts) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const H = lade("shared/handwerk.ts"), G = lade("shared/gegenstaende.ts");
const UT = "img/objekte3d/skilling/utensilien/";
const BEIL = { holzbeil_training: "training", holzbeil_einfach: "gewoehnlich", holzbeil_selten: "", holzbeil_episch: "episch", holzbeil_legendaer: "legendaer", holzbeil_mythisch: "mythisch" };
const HACKEN = { spitzhacke_training: "training", spitzhacke_einfach: "gewoehnlich", spitzhacke_selten: "", spitzhacke_episch: "episch", spitzhacke_legendaer: "legendaer", spitzhacke_mythisch: "mythisch" };
const beil = Object.fromEntries(Object.entries(BEIL).map(([g, s]) => [g, `${UT}holzbeil${s ? "." + s : ""}.glb`]));
const hacke = Object.fromEntries(Object.entries(HACKEN).map(([g, s]) => [g, `${UT}spitzhacke${s ? "." + s : ""}.glb`]));
const HAMMER = "../" + UT + "hammer.glb", MESSER = "../" + UT + "messer.glb";
const werk = { ofen: { clips: ["werk_ofen", "zauber_stab"], werkzeug: "" }, haemmern: { clips: ["werk_hammer", "angriff"], werkzeug: HAMMER }, weben: { clips: ["werk_weben", "trinken"], werkzeug: "" },
  schnitzen: { clips: ["werk_schnitzen", "stich"], werkzeug: "" }, fuegen: { clips: ["werk_fuegen", "trinken"], werkzeug: "" }, naehen: { clips: ["werk_naehen", "werk_fuegen", "trinken"], werkzeug: "" },
  messer: { clips: ["schnitzen", "werk_schnitzen", "stich"], werkzeug: MESSER, links: "werkstueck.stamm" }, spannen: { clips: ["bogen_spannen", "werk_fuegen", "trinken"], werkzeug: "" } };
const tat = Object.fromEntries(H.REZEPTE.map((r) => [r.id, H.werkTat(r)]));
const aus = { beil, hacke, angel: G.GEGENSTAENDE.angelrute.modell3d, werk, tat, hieb_clip: { holz: "", berg: "hieb2h" } };
fs.writeFileSync(path.join(hier, "../arbeit.json"), JSON.stringify(aus)); console.log("arbeit.json:", Object.keys(beil).length, "Beile,", Object.keys(hacke).length, "Hacken,", Object.keys(tat).length, "Rezepte,", aus.angel);
