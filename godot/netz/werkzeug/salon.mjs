// Erzeugt netz/salon.json aus realtime/shared/salon.ts (Nias Salon: Ort in Godot-Feldern, Preis, Texte) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/salon.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const S = m.exports.SALON, U = 6400;
// Weitere Salons (Werkstatt, ws_…): SALONS = [{id, x, y, region}], nia zuerst (shared/salon.ts); ohne die Liste nur Nias Salon
const salons = (m.exports.SALONS || [{ id: "nia", x: S.x, y: S.y, region: S.region }]).map((q) => ({ id: q.id, x: q.x - U, y: q.y - U, region: q.region }));
fs.writeFileSync(path.join(hier, "../salon.json"), JSON.stringify({ salons, name: S.name, wer: S.wer, region: S.region, x: S.x - U, y: S.y - U, weit: S.weit, preis: S.preis, waehrung: S.waehrung, gruss: S.gruss, ja: S.ja, nein: S.nein, danach: S.danach }));
console.log("salon.json:", S.name, "bei", S.x - U, S.y - U, "Preis", S.preis, S.waehrung);
