// Erzeugt netz/heilstellen.json aus realtime/shared/heilstellen.ts (Kapellen zum Beten: Ort in Godot-Feldern, Schalter, Abklingzeit) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/heilstellen.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const U = 6400;
const liste = m.exports.HEILSTELLEN.map((h) => ({ id: h.id, name: h.name, x: h.x - U, y: h.y - U, weit: h.weit, schalter: h.schalter, abkling_min: h.abkling / 60000, zu: h.zu, geheilt: h.geheilt, voll: h.voll }));
fs.writeFileSync(path.join(hier, "../heilstellen.json"), JSON.stringify(liste));
console.log("heilstellen.json:", liste.map((h) => h.id).join(", "));
