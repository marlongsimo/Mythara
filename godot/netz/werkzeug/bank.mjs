// Erzeugt netz/bank_orte.json aus realtime/shared/bank.ts: Bankschalter und Bankmitarbeiter in Godot-Feldern (Weltfeld − 6400) – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/bank.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const U = 6400, r1 = (v) => Math.round(v * 100) / 100;
const schalter = m.exports.BANKSCHALTER.map((s) => ({ id: s.id, ort: s.ort, x: r1(s.x - U), y: r1(s.y - U), bank: s.bank || "" }));
const bankiers = m.exports.BANKIERS.map((b) => ({ id: b.id, name: b.name, titel: b.titel, ort: b.ort, modell: b.modell, x: r1(b.x - U), y: r1(b.y - U), richtung: b.blick, schalter: b.schalter, bank: b.bank || "" }));
fs.writeFileSync(path.join(hier, "../bank_orte.json"), JSON.stringify({ schalter, bankiers })); console.log("bank_orte.json:", schalter.length, "Schalter,", bankiers.length, "Bankmitarbeiter");
