// Erzeugt netz/haendler.json (Rede der Händler und Bewohner: Gruß, weitere Zeilen, Tschüss, Zu-Text, nurReden) und hud/texte/haendler.json
// (englische Fassungen aus realtime/shared/sprache/en) aus realtime/shared/laeden.ts – nicht von Hand ändern.
// Das Web redet mit Händlern lokal (welt3d/haendler3d.ts haendlerReden), ohne Server: der Server kennt nur Questfiguren.
// Start (aus godot): node netz/werkzeug/haendler.mjs   (braucht realtime/node_modules)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const { buildSync } = req("esbuild");
const lade = (f) => { const o = buildSync({ entryPoints: [path.join(rt, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const en = {}; const ed = path.join(rt, "shared/sprache/en");
for (const f of fs.readdirSync(ed)) if (f.endsWith(".json")) Object.assign(en, JSON.parse(fs.readFileSync(path.join(ed, f), "utf8")));
const aus = {}, texte = {};
const merke = (s) => { if (s && en[s]) texte[s] = en[s]; return s || ""; };
for (const L of Object.values(lade("shared/laeden.ts").LAEDEN)) if (L.haendler)
  aus[L.id] = { haendler: L.haendler, gruss: merke(L.gruss), zeilen: (L.zeilen || []).map(merke), tschuess: merke(L.tschuess), ...(L.zu ? { zu: merke(L.zu) } : {}), ...(L.nurReden ? { nurReden: true } : {}) };
fs.writeFileSync(path.join(hier, "../haendler.json"), JSON.stringify(aus));
fs.writeFileSync(path.join(hier, "../../hud/texte/haendler.json"), JSON.stringify(texte, null, 1));
console.log("haendler.json:", Object.keys(aus).length, "Händler,", Object.keys(texte).length, "englische Sätze");
