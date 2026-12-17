/*
 * Riftmere – Teleport-Ziele der Admin-Welt: jedes Boss-Ziel liegt auf einem freien Feld nahe vor dem Boss (Lager stehen in halben Weltfeldern,
 * Ziele in Weltfeldern – früher waren die Boss-Ziele deshalb weit weg). Aufruf (im Ordner realtime): node test/adminziele.test.mjs
 */
import { build } from "esbuild"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const d = mkdtempSync(join(tmpdir(), "ziele-")), out = join(d, "z.mjs");
await build({ entryPoints: ["shared/adminziele.ts"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const { adminZiele, ETAPPE2_ZIELE } = await import(pathToFileURL(out).href);
const { WELTKAMPF } = await import("./sim.gebaut.mjs").then(() => ({})).catch(() => ({}));
const Z = adminZiele(), B = Z.filter((z) => z.kategorie === "boss");
check(B.length >= 10, `mindestens zehn Boss-Ziele (${B.length})`);
const weltz = await build({ entryPoints: ["shared/weltzonen.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" });
const W = await import("data:text/javascript;base64," + Buffer.from(weltz.outputFiles[0].text).toString("base64")), G = W.WELTKAMPF;
const { BOSSE } = await import("data:text/javascript;base64," + Buffer.from((await build({ entryPoints: ["shared/bosse.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" })).outputFiles[0].text).toString("base64"));
let weit = [];
const E2 = new Set(ETAPPE2_ZIELE.map((e) => e[0]));
for (const z of B) { if (E2.has(z.id)) continue; /* Etappe 2: eigene Prüfung unten */ const art = z.id.slice(5, z.id.indexOf("@")), g = G.find((q) => q.region === z.region); if (!g) { weit.push(z.id + " (kein Gebiet)"); continue; }
  const l = g.lager.filter((q) => q.art === art); if (!l.length) continue; /* Etappe-1-Bosse stehen nicht in den Lagern */
  const dist = Math.min(...l.map((q) => Math.hypot(g.x0 + 2 * q.x - z.x, g.y0 + 2 * q.y - z.y))); if (dist > 12) weit.push(`${z.id} ${dist.toFixed(0)}`); }
check(weit.length === 0, `jedes Boss-Ziel liegt höchstens 12 Felder vor dem Boss (${weit.join(", ") || "alle nah"})`);
/* Etappe 2 (Nutzer 17.12.): Lichtergrotte und die Zugänge der Skilling-Bosse – nur wo Etappe 2 in der Admin-Welt gilt, auf freiem Feld nahe am Eingang */
{ const { etappeAn } = await import("data:text/javascript;base64," + Buffer.from((await build({ entryPoints: ["shared/etappen.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" })).outputFiles[0].text).toString("base64"));
  const { versperrt } = await import("data:text/javascript;base64," + Buffer.from((await build({ entryPoints: ["shared/handwerk.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "error" })).outputFiles[0].text).toString("base64"));
  const fs = await import("node:fs"), SB = JSON.parse(fs.readFileSync("welt/skillingbosse.json", "utf8")), RB = JSON.parse(fs.readFileSync("welt/regionen/rabenmoor/spiel.json", "utf8"));
  const ein = (RB.interaktionen || []).find((o) => o && o.id === "lichtergrotte_eingang");
  const soll = { "ort:lichtergrotte": [6272 + ein.x, 6656 + ein.y], "boss:kernbaum@kernbaum_hain": [SB.kernbaum.eingang.x, SB.kernbaum.eingang.y], "boss:bohrwurm@bohrwurm_kaverne": [SB.bohrwurm.eingang.x, SB.bohrwurm.eingang.y] };
  const da = Z.filter((z) => E2.has(z.id));
  if (etappeAn(2, "admin")) {
    check(da.length === 3 && da.some((z) => z.kategorie === "ort" && /Lichtergrotte/.test(z.name)) && da.filter((z) => z.kategorie === "boss").length === 2, `Etappe 2 in der Admin-Welt: Lichtergrotte (Orte) und zwei Skilling-Bosse (${da.map((z) => z.name).join(", ")})`);
    for (const z of da) { const [ex, ey] = soll[z.id], d = Math.hypot(z.x - ex, z.y - ey);
      check(!versperrt(Math.floor(z.x), Math.floor(z.y)) && d >= 1.5 && d <= 4, `${z.name}: freies Feld ${d.toFixed(1)} Felder vor dem Eingang (${z.x}|${z.y}, ${z.region})`); }
  } else check(da.length === 0, "Etappe 2 in der Admin-Welt aus: keine Etappe-2-Ziele"); }
console.log(f ? "\n✗ " + f + " Fehler" : "\nAlles grün"); process.exit(f ? 1 : 0);
