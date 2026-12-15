// Erzeugt hud/daten/quest_texte.json (Schritttexte, Questlog-Sätze, Abschluss-Texte, Lohnliste) aus realtime/shared/quests.ts + questbau.ts – nicht von Hand ändern.
// Start (aus godot): node hud/werkzeug/quest_texte.mjs   (braucht realtime/node_modules mit esbuild)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), req = createRequire(path.join(RT, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(RT, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const { QUESTS } = lade("shared/quests.ts"), B = lade("shared/questbau.ts");
const aus = {};
for (const q of QUESTS) {
  const daenach = ((q.belohnungText || "").split(/·\s*danach:\s*/i)[1] || "").trim();
  aus[q.id] = {
    titel: q.titel, abschlussTitel: B.abschlussTitel(q), glueckwunsch: q.glueckwunsch || "", danach: daenach,
    log: { neu: q.logNeu || "", fertig: q.logFertig || "", abgabe: q.logAbgabe || "", angeboten: q.logAngeboten || "" },
    schritte: q.schritte.map((s) => ({ id: s.id, text: s.text || "", log: s.log || "", ...(s.anzahl ? { anzahl: s.anzahl } : {}), ...(s.gruppe ? { gruppe: s.gruppe } : {}), nach: s.nach || [] })),
    lohn: B.lohnListe(q), punkte: B.questPunkteVon(q),
  };
}
const ziel = path.join(hier, "../daten/quest_texte.json");
fs.writeFileSync(ziel, JSON.stringify(aus));
console.log("quest_texte.json:", Object.keys(aus).length, "Quests,", Object.values(aus).reduce((n, q) => n + q.schritte.length, 0), "Schritte,", (fs.statSync(ziel).size / 1024).toFixed(0), "KB");
