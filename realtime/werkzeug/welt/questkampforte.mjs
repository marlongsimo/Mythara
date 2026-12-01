/*
 * World Pipeline – Kampforte der Quests (für gegnerplaetze.py): Schritte „erlegen“ mit einem Ort (wo) aus shared/quests.ts.
 * Dort stehen die Gegner der Quest; fremde Gegnerplätze in der Nähe würden sich in den Kampf mischen (f-welt: Glutgeist am Kanal).
 * Schreibt welt/questkampforte.json (Weltfelder). Liest nur – shared/ gehört den Quests.
 * Aufruf (im Ordner realtime): node werkzeug/welt/questkampforte.mjs
 */
import { buildSync } from "esbuild";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { WELT } from "./laden.mjs";

const d = mkdtempSync(join(tmpdir(), "questorte-")), f = join(d, "q.mjs");
buildSync({ stdin: { contents: 'export { QUESTS } from "./shared/quests";', resolveDir: join(WELT, ".."), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: f, logLevel: "error" });
const { QUESTS } = await import(pathToFileURL(f).href); rmSync(d, { recursive: true, force: true });
const orte = [];
for (const q of QUESTS) for (const s of q.schritte || []) {
  const wo = s.wo; if (s.ereignis?.art !== "erlegen" || !Array.isArray(wo) || wo.length < 2 || typeof wo[0] !== "number") continue;
  orte.push({ quest: q.id, schritt: s.id, gegner: s.ereignis.typ, x: wo[0], y: wo[1] });
}
writeFileSync(join(WELT, "questkampforte.json"), JSON.stringify({ hinweis: "Kampforte der Quests (questkampforte.mjs aus shared/quests.ts): Schritte „erlegen“ mit Ort. Weltfelder. gegnerplaetze.py hält dort fremde Gegner fern.", orte }, null, 1) + "\n");
console.log(`Quest-Kampforte: ${orte.length} (${new Set(orte.map((o) => o.quest)).size} Quests)`);
