/*
 * Riftmere – Rucksackbilder (auch Bank, Handel, Ausrüstung, Wiki) aus den aktuellen Heldenmodellen v4 (Wunsch des Nutzers 01.12.: nach dem Waffen-Update neu).
 * Je Gegenstand mit Teil (shared/gegenstaende.ts ebenen) wird das Teil so aufgelöst wie im Spiel (teilV4, held4mann.json) und aus
 * img/figuren-echt3d/held4mann.teile/<id>.glb gerendert: 256 × 256, durchsichtiger Grund, WebP – an den Pfad, den der Gegenstand als bild nennt.
 * Nur Bilder unter img/objekte3d/ausruestung/ und …/skilling/utensilien/ sowie Gegenstände mit eigenem Modell; geteilte Modelle (z. B. Rabenschwinge = Eidschwert) bleiben.
 * Aufruf (im Ordner realtime): node werkzeug/rucksackbilder.mjs [--ziel <ordner>] [gegenstand …]   (ohne --ziel: überschreibt die Bilder im Spiel)
 */
import { createRequire } from "node:module"; import { build } from "esbuild"; import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs"; import { join, dirname, extname, basename } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const HIER = new URL(".", import.meta.url).pathname, REAL = join(HIER, ".."), WURZEL = join(REAL, "..");
const a = process.argv.slice(2), zi = a.indexOf("--ziel"), ziel = zi >= 0 ? a[zi + 1] : "", nur = a.filter((x, i) => i !== zi && i !== zi + 1);
/* Daten wie im Spiel: Gegenstände und die Übersetzung der Teile (ohne Browser) */
const daten = (await build({ stdin: { contents: `export { GEGENSTAENDE } from "./shared/gegenstaende"; export { teilV4 } from "./client/src/welt3d/held4";`, resolveDir: REAL, loader: "ts" }, bundle: true, write: false, format: "cjs", platform: "node", logLevel: "error" })).outputFiles[0].text;
const mod = { exports: {} }; new Function("module", "exports", "require", daten)(mod, mod.exports, require); const { GEGENSTAENDE: G, teilV4 } = mod.exports;
const V = JSON.parse(readFileSync(join(WURZEL, "img/figuren-echt3d/held4mann.json"), "utf8")), teile = join(WURZEL, "img/figuren-echt3d/held4mann.teile");
const genutzt = new Map(); for (const [id, g] of Object.entries(G)) if (g.ebenen) { const t = teilV4(g.ebenen[0], V, g.seltenheit); genutzt.set(t, (genutzt.get(t) || 0) + 1); }
const KOPF_OBEN = /holzbeil|spitzhacke|hammer|angelrute|fischreuse|stab|szepter|fokus/; /* Werkzeuge und Stäbe: Kopf nach oben rechts */
const liste = Object.entries(G).filter(([id, g]) => g.ebenen && g.bild && (!nur.length || nur.includes(id)) && id !== "messer" /* neu vom 01.12. */
  && (/objekte3d\/(ausruestung|skilling\/utensilien)\//.test(g.bild) || genutzt.get(teilV4(g.ebenen[0], V, g.seltenheit)) === 1))
  .map(([id, g]) => { const t = teilV4(g.ebenen[0], V, g.seltenheit); return { id, bild: g.bild, url: `/img/figuren-echt3d/held4mann.teile/${t}.glb`, art: g.platz === "waffe" ? "waffe" : g.platz === "nebenhand" ? "schild" : "vorn", kopf: KOPF_OBEN.test(t), helm: g.platz === "kopf" }; })
  .filter((x) => existsSync(join(WURZEL, x.url)));
const js = (await build({ entryPoints: [join(HIER, "rucksackbild-seite.ts")], bundle: true, write: false, format: "iife", logLevel: "error" })).outputFiles[0].text;
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await br.newPage(); let n = 0;
await p.route("http://teile.test/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname), f = join(WURZEL, u); if (u === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><body style="margin:0"><script>${js}</script>` });
  if (!existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(f), headers: { "content-type": extname(f) === ".glb" ? "model/gltf-binary" : "application/octet-stream" } }); });
await p.goto("http://teile.test/");
for (const x of liste) { try { const d = await p.evaluate(([u, art, k, h]) => window.malen(u, art, k, h), [x.url, x.art, x.kopf, x.helm]);
  const aus = ziel ? join(ziel, basename(x.bild)) : join(WURZEL, x.bild); mkdirSync(dirname(aus), { recursive: true }); writeFileSync(aus, Buffer.from(d.split(",")[1], "base64")); n++; }
  catch (e) { console.log("Fehler bei", x.id, String(e.message).slice(0, 120)); } }
await br.close(); console.log(`${n} von ${liste.length} Rucksackbildern gemalt${ziel ? " nach " + ziel : ""}`);
