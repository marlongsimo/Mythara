/*
 * Riftmere – empfohlene Reihenfolge der Quests (shared/quest_reihenfolge.ts): jede Quest im Spiel genau einmal (außer Einsteiger-Aufgaben),
 * keine unbekannten Kennungen, und jede Quest steht hinter allen Quests, die sie als Voraussetzung verlangt.
 * Aufruf: node test/reihenfolge.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
const datei = join(tmpdir(), `riftmere-reihenfolge-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { QUESTS } from "./shared/quests"; export { ENTWUERFE } from "./shared/quest_entwuerfe"; export { EMPFOHLEN, empfohlen } from "./shared/quest_reihenfolge";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { QUESTS, ENTWUERFE, EMPFOHLEN, empfohlen } = await import(pathToFileURL(datei).href);
const entwurf = new Set(ENTWUERFE.map((e) => e.q.id)); /* abgeschaltete Quests (z. B. „Für die Wacht“ ohne Jagd) dürfen schon in der Liste stehen */
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const ids = QUESTS.filter((q) => !q.einsteiger).map((q) => q.id);
check(new Set(EMPFOHLEN).size === EMPFOHLEN.length, "keine Quest doppelt in der Liste");
{ const fehlt = ids.filter((id) => !EMPFOHLEN.includes(id)); check(!fehlt.length, "jede Quest im Spiel steht in der Liste" + (fehlt.length ? ": fehlt " + fehlt.join(", ") : "")); }
{ const fremd = EMPFOHLEN.filter((id) => !ids.includes(id) && !entwurf.has(id)); check(!fremd.length, "nur Quests, die im Spiel oder abgeschaltet sind (keine Einsteiger-Aufgaben)" + (fremd.length ? ": " + fremd.join(", ") : "")); }
{ const falsch = []; for (const q of QUESTS) for (const v of q.voraussetzungen || []) { const vor = v.wenn && v.wenn.quest && v.wenn.quest.id;
    if (vor && ids.includes(q.id) && ids.includes(vor) && empfohlen(vor) > empfohlen(q.id)) falsch.push(`${q.id} vor ${vor}`); }
  check(!falsch.length, "jede Quest steht hinter ihren Voraussetzungen" + (falsch.length ? ": " + falsch.join(", ") : "")); }
check(empfohlen("die_gesperrte_strasse") === 1 && empfohlen("gibt_es_nicht") === EMPFOHLEN.length + 1, "empfohlen(): Platz ab 1, Unbekanntes ans Ende");
console.log(f ? `\nEmpfohlene Reihenfolge: ${f} FEHLER` : "\nEmpfohlene Reihenfolge: alles in Ordnung"); process.exit(f ? 1 : 0);
