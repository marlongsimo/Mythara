// node lauf.mjs <plaene.json> <ausordner>   – plaene.json: [[name, bauplan], ...]
import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "fs"; import path from "path";
const [liste, aus] = process.argv.slice(2); const L = JSON.parse(fs.readFileSync(liste, "utf8")); fs.mkdirSync(aus, { recursive: true });
const js = fs.readFileSync(new URL("vorschau.js", import.meta.url));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage({ viewport: { width: 700, height: 700 } });
await p.route("http://lokal/**", (rt) => { const u = new URL(rt.request().url()); rt.fulfill(u.pathname === "/" ? { body: '<!doctype html><body style="margin:0"><script type="module" src="/v.js"></script>', contentType: "text/html" } : { body: js, contentType: "text/javascript" }); });
p.on("pageerror", (e) => console.error("FEHLER", e.message)); await p.goto("http://lokal/"); await p.waitForFunction("window.bereit", null, { timeout: 60000 });
const werte = {};
for (const [name, plan, blick] of L) { const e = await p.evaluate(([pl, bl]) => window.zeichne(pl, bl), [plan, blick]); fs.writeFileSync(path.join(aus, name + ".png"), Buffer.from(e.bild.split(",")[1], "base64")); werte[name] = e.groesse; console.log(name, e.groesse); }
fs.writeFileSync(path.join(aus, "werte.json"), JSON.stringify(werte)); await b.close();
