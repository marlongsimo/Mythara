// Erzeugt netz/jagd.json aus realtime/shared/jagd.ts und quest_jagd.ts: Jagdtafeln, Jagdmeisterinnen (Name, Texte), Abbruchkosten – nicht von Hand ändern.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const lade = (datei) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, datei)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
  const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const J = lade("shared/jagd.ts"), Q = lade("shared/quest_jagd.ts"), U = 6400, r2 = (v) => Math.round(v * 100) / 100;
const aus = { weit: J.TAFEL_WEIT, abbruch_marken: J.ABBRUCH_MARKEN,
  tafeln: J.JAGD_TAFELN.map((t) => ({ id: t.id, name: t.name, x: r2(t.x - U), y: r2(t.y - U) })),
  meisterinnen: Q.JAGD_MEISTERINNEN.map((m) => ({ tafel: m.tafel, name: m.figur.name, texte: m.texte })) };
fs.writeFileSync(path.join(hier, "../jagd.json"), JSON.stringify(aus)); console.log("jagd.json:", aus.tafeln.length, "Tafeln,", aus.meisterinnen.length, "Meisterinnen");
