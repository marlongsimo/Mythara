/*
 * Riftmere – Ankerholm (#190): Arvids Treibholz (Hotfix 09.12.). Arvid gibt den Eichenstamm nur, wenn man kein Holz für die Esse hat. Bisher zählte jeder „stamm_“ –
 * wer eine vierte Kiefer gefällt hatte (Telse nimmt nur drei), bekam kein Treibholz, Kiefer brennt aber nicht in der Esse: kein Barren, die Quest steckte fest.
 * Aufruf (im Ordner realtime): node test/ankerholm-treibholz.test.mjs
 */
import { build } from "esbuild"; import { writeFileSync, unlinkSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const r = await build({ stdin: { contents: 'export { QUEST_ANKERHOLM } from "./shared/quest_ankerholm"; export { REZEPTE } from "./shared/handwerk";', resolveDir: ".", loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent" });
const datei = new URL("./ankerholm-treibholz.gebaut.mjs", import.meta.url); writeFileSync(datei, r.outputFiles[0].text);
const { QUEST_ANKERHOLM, REZEPTE } = await import(datei.href); unlinkSync(datei);
const treib = [...JSON.stringify(QUEST_ANKERHOLM).matchAll(/"g":"stamm_eiche"[^}]*?"gleich":"([^"]+)"/g)].map((m) => m[1]);
check(treib.length >= 1, `Arvids Treibholz hat eine Gleichwertig-Regel (${treib.join(" | ")})`);
const re = new RegExp(JSON.parse('"' + (treib[0] || "") + '"')), holz = REZEPTE.find((x) => x.id === "barren_kupfer").zutaten.find((z) => z.g.some((g) => g.startsWith("stamm_"))).g;
check(!re.test("stamm_kiefer"), "ein übriger Kiefernstamm zählt nicht als Treibholz (er brennt nicht in der Esse)");
check(holz.every((g) => re.test(g)), `jedes Esse-Holz für den Kupferbarren zählt (${holz.join(", ")}) – damit gibt Arvid kein zweites Treibholz`);
check(!holz.includes("stamm_kiefer"), "Gegenprobe: Kiefer ist kein Esse-Holz");
console.log(f ? `\nAnkerholm Treibholz: ${f} FEHLER` : "\nAnkerholm Treibholz: alles in Ordnung"); process.exit(f ? 1 : 0);
