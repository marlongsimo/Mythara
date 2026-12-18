// Erzeugt hud/daten/quests.json (Questbuch: Liste der Quests mit Ort, Voraussetzungen, Start, aktuellem Schritt, Lohn, empfohlener Reihenfolge)
// aus realtime/shared/quests.ts, questbau.ts und quest_reihenfolge.ts – wie das Questbuch im Web (client/src/rahmen.ts questListe). Nicht von Hand ändern.
// Start (aus godot): node hud/werkzeug/questbuch.mjs   (braucht realtime/node_modules mit esbuild)
// Einsteiger-Aufgaben (QuestDef.einsteiger, Ankerholm) zählen nicht als Quest und stehen nicht im Questbuch (#190, wie im Web).
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), req = createRequire(path.join(RT, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(RT, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const { QUESTS } = lade("shared/quests.ts"), QB = lade("shared/questbau.ts"), { EMPFOHLEN } = lade("shared/quest_reihenfolge.ts");
const rang = (id) => { const i = EMPFOHLEN.indexOf(id); return i < 0 ? EMPFOHLEN.length + 1 : i + 1; };
const aus = QUESTS.filter((q) => !q.einsteiger).map((q) => ({
  id: q.id, titel: q.titel, ort: q.ort || "", vor: (q.voraussetzungen || []).map((v) => v.text), start: q.start || "",
  jetzt: QB.questlog(q, ""), punkte: q.punkte || 0, belohnung: q.belohnungText || "", empf: rang(q.id),
}));
const ziel = path.join(hier, "../daten/quests.json");
fs.writeFileSync(ziel, JSON.stringify(aus));
console.log("quests.json (Questbuch):", aus.length, "Quests,", QUESTS.length - aus.length, "Einsteiger-Aufgaben nicht im Questbuch");
