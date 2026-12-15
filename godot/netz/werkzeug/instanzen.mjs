// Erzeugt netz/instanzen.json aus realtime/shared/bosse.ts (INSTANZEN): Boss-Räume mit Wahl „öffentlich oder eigene Instanz“ – Name, Feld (Godot-Felder), Schalter, Eintritt, Todesregel je Wahl.
// Todesregel wie client/src/bosswahl.ts todArtFuer – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const B = lade("shared/bosse.ts"), U = 6400, r1 = (v) => Math.round(v * 100) / 100;
const aus = B.INSTANZEN.map((I) => { const boss = (I.gegner || []).map((g) => B.BOSSE[g.art]).find((b) => b && b.tod);
  return { id: I.id, name: I.name, feld: [I.feld[0] - U, I.feld[1] - U, I.feld[2] - U, I.feld[3] - U], schalter: I.schalter, danach: I.danach || "", eintritt: I.eintritt || "", ohne: I.ohne || "", text: I.text || "",
    tod_oeffentlich: (boss && boss.tod) || "normal", tod_instanz: I.tod || (boss && boss.tod) || "normal", ...(I.vor ? { vor: [r1(I.vor[0] - U), r1(I.vor[1] - U)] } : {}) }; });
fs.writeFileSync(path.join(hier, "../instanzen.json"), JSON.stringify(aus)); console.log("instanzen.json:", aus.length, "Instanzen,", aus.filter((i) => i.danach).length, "mit Boss-Wahl nach der Quest");
