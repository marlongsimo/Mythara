/*
 * Riftmere – welt/stationen_verweise.json erzeugen (Wort des Nutzers 15.12.: die Werkstatt setzt Stationen neu und löscht sie).
 * Für jede Station (Werkstätten, Kochstellen, Kräuterkessel, Bankschalter, Bankkisten, Salons): wo ihre Kennung fest gebraucht wird –
 * in Quests (shared/quest*.ts), Tests (test/) oder sonstigem Code (shared, server/src, client/src). Die Werkstatt warnt damit beim Löschen;
 * test/stationen-neu.test.mjs prüft, dass die Datei aktuell ist und keine gebrauchte Kennung gelöscht ist.
 * Kennungen, die zugleich eine Stationsart sind (esse, amboss …), stehen überall als Art im Code und in Quests – sie zählen nicht (Rezepte hängen an der Art).
 * Aufruf (im Ordner realtime): node werkzeug/welt/stationen_verweise.mjs   (schreibt welt/stationen_verweise.json)
 *                             node werkzeug/welt/stationen_verweise.mjs --pruefen   (nur vergleichen; Ausgang 1, wenn veraltet)
 */
import { createRequire } from "node:module"; import { readFileSync, writeFileSync, readdirSync, statSync, unlinkSync } from "node:fs"; import { join, relative } from "node:path"; import { tmpdir } from "node:os";
const REALTIME = new URL("../..", import.meta.url).pathname, ZIEL = join(REALTIME, "welt", "stationen_verweise.json");
const { build } = createRequire(join(REALTIME, "package.json"))("esbuild");
const datei = join(tmpdir(), `riftmere-verweise-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { WERKSTAETTEN, STATIONEN } from "./shared/handwerk"; import "./shared/zunft"; export { KESSEL } from "./shared/kraeuter"; export { BANKSCHALTER, BANKKISTEN } from "./shared/bank"; export { SALONS } from "./shared/salon";', resolveDir: REALTIME, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const S = await import(datei); unlinkSync(datei);
export const ARTEN = new Set([...Object.keys(S.STATIONEN), "feuer", "herd", "backofen", "kessel", "raeucherhuette", "brunnen"]);
const ids = new Set([...S.WERKSTAETTEN, ...S.KESSEL, ...S.BANKSCHALTER, ...S.BANKKISTEN, ...S.SALONS].map((x) => x.id));
/* Dateien, die Stationen nur festlegen (nicht brauchen) */
const FESTLEGEND = new Set(["shared/handwerk.ts", "shared/bank.ts", "shared/zunft.ts", "shared/salon.ts", "shared/kraeuter.ts", "shared/kochstellen.json", "shared/stationen_orte.ts", "shared/kartensymbole.ts",
  "welt/stationen_orte.json", "welt/kraeuter_standorte.json", "welt/stationen_verweise.json", "welt/bedienstellen.json", "test/stationen-orte.test.mjs", "test/stationen-neu.test.mjs"]);
const dateien = []; const lauf = (d) => { for (const n of readdirSync(d)) { const p = join(d, n), r = relative(REALTIME, p); if (n === "node_modules" || n === "dist" || n === "sprache" || n.startsWith(".")) continue;
  if (statSync(p).isDirectory()) lauf(p); else if (/\.(ts|mjs|cjs|js)$/.test(n) && !/\.gebaut\./.test(n) && !FESTLEGEND.has(r) && r !== "shared/weltzonen.ts") dateien.push(r); } };
for (const d of ["shared", "server/src", "client/src", "test"]) lauf(join(REALTIME, d));
const art = (r) => (/^shared\/quest/.test(r) ? "quest" : r.startsWith("test/") ? "test" : "code");
const verweise = {};
for (const r of dateien.sort()) { const t = readFileSync(join(REALTIME, r), "utf8");
  for (const id of ids) { if (ARTEN.has(id)) continue; if (!t.includes(id)) continue;
    if (new RegExp(`["'\`]${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]`).test(t)) (verweise[id] ||= []).push(`${art(r)} ${r}`); } }
const sortiert = Object.fromEntries(Object.keys(verweise).sort().map((k) => [k, verweise[k]]));
const text = "{\n" + ` "hinweis": "Erzeugt von werkzeug/welt/stationen_verweise.mjs (nicht von Hand ändern). Je Stations-Kennung, wo sie fest gebraucht wird (quest/test/code). Vor dem Löschen einer Station hier nachsehen: steht sie hier, bitte erst die Verweise ändern lassen. Kennungen, die zugleich Stationsart sind (esse, amboss …), fehlen hier: Rezepte und Quests hängen an der Art, nicht an der einzelnen Station.",\n "verweise": {\n` +
  Object.entries(sortiert).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n }\n}\n";
if (process.argv.includes("--pruefen")) { const alt = (() => { try { return readFileSync(ZIEL, "utf8"); } catch { return ""; } })(); if (alt !== text) { console.log("welt/stationen_verweise.json ist veraltet – node werkzeug/welt/stationen_verweise.mjs"); process.exit(1); } console.log("welt/stationen_verweise.json ist aktuell"); }
else { writeFileSync(ZIEL, text); console.log(`welt/stationen_verweise.json: ${Object.keys(sortiert).length} Kennungen mit Verweisen (von ${ids.size})`); }
