/*
 * Riftmere – Ankerholm (#190): keine Sackgassen, wenn man unterwegs etwas verliert (Hotfix 09.12., Prüfung der Einsteigerinsel).
 * Hauke gibt verlorene Übungswaffen auch in den Abschnitten Plünderer/Ole und Zurückgeben aus, Arvid hilft bei verlorenen Schiffsbeschlägen,
 * Merle gibt Angel und Würmer auch im Abschnitt „kosten“ (beide Fische gegessen), Arvids Treibholz zählt einen übrigen Kiefernstamm nicht.
 * Rechnet mit dem Quest-Baukasten (shared/questbau.ts) wie Server und Browser. Aufruf (im Ordner realtime): node test/ankerholm-sackgassen.test.mjs
 */
import { build } from "esbuild"; import { writeFileSync, unlinkSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const r = await build({ stdin: { contents: 'export { QUEST_ANKERHOLM } from "./shared/quest_ankerholm"; export * as QB from "./shared/questbau";', resolveDir: ".", loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent" });
const datei = new URL("./ankerholm-sackgassen.gebaut.mjs", import.meta.url); writeFileSync(datei, r.outputFiles[0].text);
const { QUEST_ANKERHOLM: Q, QB } = await import(datei.href); unlinkSync(datei);
const ids = Q.schritte.map((s) => s.id);
/** Stand: alle Schritte vor „bis“ erledigt */
const standBis = (bis) => { let st = QB.nachFolge(Q, "", { start: true, zeilen: [] }); const n = ids.indexOf(bis); if (n < 0) throw new Error("Schritt fehlt: " + bis); st = QB.nachFolge(Q, st, { erledige: ids.slice(0, n), zeilen: [] }); return st; };
const kontext = (weg = []) => ({ hat: (g) => !weg.includes(g), verloren: (g) => weg.includes(g), merker: () => true });
const antworten = (npc, bis, weg) => { const d = QB.dialog(Q, npc, standBis(bis), kontext(weg)); return d ? d.antworten.map((a) => a.id) : []; };
check(ids.includes("ole") && ids.includes("zurueck") && ids.includes("kosten"), `Schritte da (${ids.join(", ")})`);
for (const bis of ["ole", "zurueck"]) { const a = antworten("hauke_morn", bis, ["jagdbogen"]); check(a.includes("hauke_auftrag"), `Hauke im Abschnitt „${bis}“: Übungswaffen gibt es wieder (${a.join(", ")})`); }
{ const a = antworten("arvid_thorn", "zurueck", ["schiffsbeschlaege"]); check(a.includes("arvid_auftrag"), `Arvid: Beschläge verloren → „Wie mache ich Beschläge?“ (${a.join(", ")})`); }
{ const a = antworten("arvid_thorn", "zurueck", []); check(!a.includes("arvid_auftrag"), `Gegenprobe Arvid: Beschläge noch da → keine neue Ausgabe (${a.join(", ")})`); }
{ const a = antworten("merle_haff", "kosten", ["fisch_bachling_gebraten"]); check(a.includes("merle_auftrag"), `Merle im Abschnitt „kosten“: Angel und Würmer gibt es wieder (${a.join(", ")})`); }
{ const tr = [...JSON.stringify(Q).matchAll(/"g":"stamm_eiche"[^}]*?"gleich":"([^"]+)"/g)].map((m) => new RegExp(JSON.parse('"' + m[1] + '"'))); check(tr.length && tr.every((re) => !re.test("stamm_kiefer") && re.test("stamm_eiche")), "Arvids Treibholz: ein übriger Kiefernstamm zählt nicht"); }
/* Übergang Insel → Waldmark (Quelltext-Prüfung; der glatte Weg läuft in ankerholm-quest-welt) */
const { readFileSync } = await import("node:fs"), welt = readFileSync("server/src/welt.ts", "utf8"), sw = readFileSync("client/src/welt3d/spielwelt.ts", "utf8");
check(/am \? \{ x: am\.x, y: am\.y \} : \{ x: s\.wx, y: s\.wy \}/.test(welt), "Rucksack voll beim Lohn: der Rest fällt an der Ankunftsstelle (Waldmark), nicht auf der Insel");
check(/"ez-zurueck"[\s\S]{0,400}localStorage\.setItem\("ez_welt_pos"/.test(sw) && /"ez-zurueck"[\s\S]{0,700}setTimeout\(\(\) => los\(n - 1\)/.test(sw), "Sprung in die Waldmark: Stelle sofort gemerkt (Neuladen), bei offenem Fenster nachgeholt");
console.log(f ? `\nAnkerholm Sackgassen: ${f} FEHLER` : "\nAnkerholm Sackgassen: alles in Ordnung"); process.exit(f ? 1 : 0);
