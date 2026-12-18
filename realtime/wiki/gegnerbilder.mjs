/*
 * Riftmere-Wiki – Bilder der Gegner aus den echten Spielmodellen (#225, Wunsch des Nutzers: „tatsächliche Gegner-Bilder“).
 * Rendert je Gegner das Modell img/figuren-echt3d/<datei>.glb (Zuordnung wie im Spiel: GEGNER3D in client/src/welt3d/held3d.ts) im Halbprofil,
 * durchsichtiger Grund, 512 × 512, als PNG nach <ziel>/<gegner>.png. Für den Generator der Integration.
 * Aufruf (im Ordner realtime): node wiki/gegnerbilder.mjs <ziel> [gegner …]
 */
import { createRequire } from "node:module"; import { build } from "esbuild"; import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const HIER = new URL(".", import.meta.url).pathname, WURZEL = join(HIER, "../.."), ziel = process.argv[2], nur = process.argv.slice(3);
if (!ziel) { console.log("Aufruf: node wiki/gegnerbilder.mjs <ziel> [gegner …]"); process.exit(1); }
/* Zuordnung Gegner → Modell aus dem Spiel lesen (eine Quelle) */
const quelle = readFileSync(join(HIER, "../client/src/welt3d/held3d.ts"), "utf8"), liste = [...quelle.matchAll(/^\s*([a-z0-9_]+): \{ datei: "([a-z0-9_.]+)"/gm)].map((m) => ({ id: m[1], datei: m[2] })).filter((x) => !nur.length || nur.includes(x.id));
const js = (await build({ entryPoints: [join(HIER, "gegnerbild-seite.ts")], bundle: true, write: false, format: "iife", logLevel: "error", nodePaths: [join(HIER, "../node_modules")] })).outputFiles[0].text;
mkdirSync(ziel, { recursive: true });
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await br.newPage();
await p.route("http://modelle.test/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname), f = join(WURZEL, u); if (u === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><body style="margin:0;background:transparent"><script>${js}</script>` });
  if (!existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(f), headers: { "content-type": extname(f) === ".glb" ? "model/gltf-binary" : "application/octet-stream" } }); });
await p.goto("http://modelle.test/"); let n = 0;
for (const g of liste) { const url = `/img/figuren-echt3d/${g.datei}.glb`; if (!existsSync(join(WURZEL, url))) { console.log("ohne Modell:", g.id); continue; }
  try { const d = await p.evaluate((u) => window.malen(u), url); writeFileSync(join(ziel, g.id + ".png"), Buffer.from(d.split(",")[1], "base64")); n++; } catch (e) { console.log("Fehler bei", g.id, e.message.slice(0, 120)); } }
await br.close(); console.log(`${n} Gegnerbilder nach ${ziel}`);
