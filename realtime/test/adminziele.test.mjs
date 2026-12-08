/*
 * Riftmere – Teleport-Ziele der Admin-Welt: jedes Boss-Ziel liegt auf einem freien Feld nahe vor dem Boss (Lager stehen in halben Weltfeldern,
 * Ziele in Weltfeldern – früher waren die Boss-Ziele deshalb weit weg). Aufruf (im Ordner realtime): node test/adminziele.test.mjs
 */
import { build } from "esbuild"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const d = mkdtempSync(join(tmpdir(), "ziele-")), out = join(d, "z.mjs");
await build({ entryPoints: ["shared/adminziele.ts"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const { adminZiele } = await import(pathToFileURL(out).href);
const { WELTKAMPF } = await import("./sim.gebaut.mjs").then(() => ({})).catch(() => ({}));
const Z = adminZiele(), B = Z.filter((z) => z.kategorie === "boss");
check(B.length >= 10, `mindestens zehn Boss-Ziele (${B.length})`);
const weltz = await build({ entryPoints: ["shared/weltzonen.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" });
const W = await import("data:text/javascript;base64," + Buffer.from(weltz.outputFiles[0].text).toString("base64")), G = W.WELTKAMPF;
const { BOSSE } = await import("data:text/javascript;base64," + Buffer.from((await build({ entryPoints: ["shared/bosse.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" })).outputFiles[0].text).toString("base64"));
let weit = [];
for (const z of B) { const art = z.id.slice(5, z.id.indexOf("@")), g = G.find((q) => q.region === z.region); if (!g) { weit.push(z.id + " (kein Gebiet)"); continue; }
  const l = g.lager.filter((q) => q.art === art); if (!l.length) continue; /* Etappe-1-Bosse stehen nicht in den Lagern */
  const dist = Math.min(...l.map((q) => Math.hypot(g.x0 + 2 * q.x - z.x, g.y0 + 2 * q.y - z.y))); if (dist > 12) weit.push(`${z.id} ${dist.toFixed(0)}`); }
check(weit.length === 0, `jedes Boss-Ziel liegt höchstens 12 Felder vor dem Boss (${weit.join(", ") || "alle nah"})`);
console.log(f ? "\n✗ " + f + " Fehler" : "\nAlles grün"); process.exit(f ? 1 : 0);
