/*
 * Riftmere – Tod (A3, doku/konzepte/tod.md): Jede Boss-Instanz hat eine Stelle „vor“ für den Todeshaufen, und die liegt in der OFFENEN Welt
 * (Region ohne „ebene“, sonst sieht man den Haufen nicht bzw. müsste erneut durch den Untergrund) auf freiem Boden. Dazu: jeder Boss mit Instanz ist eingestuft.
 * Aufruf (im Ordner realtime): node test/tod-orte.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-tod-orte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { INSTANZEN, BOSSE } from "./shared/bosse";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { INSTANZEN, BOSSE } = await import(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const C = 32, WELT = new URL("../../echtzeit/welt/", import.meta.url).pathname, REG = new URL("../welt/regionen/", import.meta.url).pathname, cache = new Map();
const feld = (x, y) => { const cx = Math.floor(x / C), cy = Math.floor(y / C), k = cx + "_" + cy; if (!cache.has(k)) { const p = WELT + k + ".json"; cache.set(k, existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).geh : null); }
  const g = cache.get(k); return g ? (g[Math.floor(y) - cy * C] || "")[Math.floor(x) - cx * C] || "#" : "#"; };
const regionen = readdirSync(REG).filter((d) => existsSync(REG + d + "/region.json")).map((d) => JSON.parse(readFileSync(REG + d + "/region.json", "utf8")));
const regionBei = (x, y) => regionen.find((r) => x >= r.ursprung[0] * C && x < (r.ursprung[0] + r.chunks[0]) * C && y >= r.ursprung[1] * C && y < (r.ursprung[1] + r.chunks[1]) * C);
console.log("\nTodeshaufen vor dem Eingang");
const mitBoss = INSTANZEN.filter((D) => (D.gegner || []).some((g) => BOSSE[g.art] || g.art === "rotmantel") || D.tod);
check(mitBoss.length >= 9, `${mitBoss.length} Boss-Instanzen`);
for (const D of mitBoss) { const v = D.vor, R = v && regionBei(v[0], v[1]);
  check(Boolean(v && R && !R.ebene && feld(v[0], v[1]) === "."), `${D.id}: vor ${v ? v.join("|") : "fehlt"} in ${R ? R.id : "keiner Region"}${R && R.ebene ? " (" + R.ebene + ")" : ""}, Boden ${v ? feld(v[0], v[1]) : "-"}`); }
console.log("\nEinstufung");
for (const D of mitBoss) { const b = (D.gegner || []).map((g) => BOSSE[g.art]).find(Boolean); const t = D.tod || (b && b.tod);
  check(t === "sicher" || t === "gefaehrlich", `${D.id}: ${t || "ohne Einstufung"}`); }
console.log(f ? `\n${f} Fehler` : "\nTod-Orte: alles in Ordnung"); process.exit(f ? 1 : 0);
