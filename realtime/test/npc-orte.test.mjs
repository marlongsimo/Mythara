/*
 * Riftmere – Positionen der Händler und Quest-Figuren aus realtime/welt/npc_orte.json (Leitstelle 15.12., Werkstatt).
 * Jeder Händler (ohne Trödler) und jede Quest-Figur hat einen gültigen Eintrag, die Werte kommen im Spiel an, keine Leichen in der Datei.
 * Aufruf (im Ordner realtime): node test/npc-orte.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync, readFileSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-npc-orte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { LAEDEN } from "./shared/laeden"; export { QUESTS } from "./shared/quests"; export { QUEST_FUER_DIE_WACHT } from "./shared/quest_jagd"; export * from "./shared/npc_orte";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const S = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const J = JSON.parse(readFileSync(new URL("../welt/npc_orte.json", import.meta.url), "utf8"));
const inWelt = (o) => o.x > 0 && o.y > 0 && o.x < 100000 && o.y < 100000 && Math.hypot(o.blick[0], o.blick[1]) > 0;

const laeden = Object.values(S.LAEDEN).filter((L) => !String(L.id).startsWith("troedler"));
const ohne = laeden.filter((L) => !S.ortGueltig(J.laeden[L.id], true) || !inWelt(J.laeden[L.id]));
check(laeden.length > 50 && !ohne.length, `jeder Händler hat eine gültige Stelle in npc_orte.json (${laeden.length}${ohne.length ? "; fehlt/ungültig: " + ohne.map((L) => L.id).join(", ") : ""})`);
const abw = laeden.filter((L) => { const o = J.laeden[L.id]; return o && (L.x !== o.x || L.y !== o.y || L.blick[0] !== o.blick[0] || L.blick[1] !== o.blick[1] || L.vor[0] !== o.vor[0] || L.vor[1] !== o.vor[1]); });
check(!abw.length, "die Stellen aus der Datei kommen in LAEDEN an" + (abw.length ? ": " + abw.map((L) => L.id).join(", ") : ""));

const figuren = new Map(); for (const q of new Set([...S.QUESTS, S.QUEST_FUER_DIE_WACHT])) for (const g of q.figuren || []) figuren.set(g.id, g);
const fehlt = [...figuren.keys()].filter((id) => !S.ortGueltig(J.figuren[id]) || !inWelt(J.figuren[id]));
check(figuren.size > 50 && !fehlt.length, `jede Quest-Figur hat eine gültige Stelle in npc_orte.json (${figuren.size}${fehlt.length ? "; fehlt/ungültig: " + fehlt.join(", ") : ""})`);
const fabw = [...figuren.values()].filter((g) => { const o = J.figuren[g.id]; return o && (g.x !== o.x || g.y !== o.y || g.blick[0] !== o.blick[0] || g.blick[1] !== o.blick[1]); });
check(!fabw.length, "die Stellen aus der Datei kommen bei den Quest-Figuren an" + (fabw.length ? ": " + fabw.map((g) => g.id).join(", ") : ""));

const leichenL = Object.keys(J.laeden).filter((id) => !S.LAEDEN[id]), leichenF = Object.keys(J.figuren).filter((id) => !figuren.has(id));
check(!leichenL.length && !leichenF.length, "keine Einträge ohne Händler bzw. Figur" + (leichenL.length + leichenF.length ? ": " + [...leichenL, ...leichenF].join(", ") : ""));

/* ungültige Einträge werden nicht übernommen (die Stelle aus dem Code bleibt) */
{ const z = { x: 1, y: 2, blick: [0, 1], vor: [1, 3] }; S.ortSetzen(z, { x: "a", y: 5, blick: [0, 1] }, true); S.ortSetzen(z, { x: 9, y: 9, blick: [0] }); S.ortSetzen(z, { x: 9, y: 9, blick: [1, 0] }, true);
  check(z.x === 1 && z.y === 2, "ungültige Einträge (keine Zahl, Blick kein Paar, Händler ohne Kundenstelle) bleiben unbeachtet");
  S.ortSetzen(z, { x: 7, y: 8, blick: [1, 0], vor: [7, 9] }, true); check(z.x === 7 && z.y === 8 && z.vor[1] === 9 && z.blick[0] === 1, "gültiger Eintrag wird übernommen"); }
console.log(f ? `\nNPC-Orte: ${f} FEHLER` : "\nNPC-Orte: alles in Ordnung"); process.exit(f ? 1 : 0);
