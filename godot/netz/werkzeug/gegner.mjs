// Erzeugt netz/gegner_info.json aus realtime/shared/config.ts (MONSTER): Name, Bestiarium-Text („Untersuchen“) und Angriffstakt (s; v2.ticks / SPIEL_TICK,
// sonst angriff.takt) je Gegnerart – nicht von Hand ändern. Die App spielt die Angriffsbewegung höchstens so lang wie dieser Takt (kampf.gd gegner_tempo).
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), rt = RT, req = createRequire(path.join(rt, "package.json"));
const o = req("esbuild").buildSync({ entryPoints: [path.join(rt, "shared/config.ts")], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" });
const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req);
const ST = m.exports.SPIEL_TICK || 2, aus = {};
for (const [typ, d] of Object.entries(m.exports.MONSTER)) {
  aus[typ] = { name: d.name, info: d.info || "" };
  const takt = d.v2 && d.v2.ticks > 0 ? d.v2.ticks / ST : (d.angriff && typeof d.angriff.takt === "number" ? d.angriff.takt : 0);
  if (takt > 0) aus[typ].takt = Math.round(takt * 1000) / 1000;
}
aus.federmutter_bogen = { ...aus.federmutter, takt: 2 };
aus.federmutter_speer = { ...aus.federmutter, takt: 2.5 };
for (const art of ["federmutter", "federmutter_bogen", "federmutter_speer"]) aus[art + "_wechsel"] = aus[art];
for (const [alt, neu] of Object.entries(req("./shared/wechselgegner.json"))) {
  aus[neu.id] = { ...aus[alt], name: neu.name, info: neu.info };
}
fs.writeFileSync(path.join(hier, "../gegner_info.json"), JSON.stringify(aus)); console.log("gegner_info.json:", Object.keys(aus).length, "Arten,", Object.values(aus).filter((x) => x.info).length, "mit Text");
