/*
 * Riftmere – #231 Weltobjekte mit eigenem 3D-Modell (client/src/welt3d/weltglb.ts): in der 3D-Weltansicht (echtzeit/welt3d.html, ohne Server)
 *  – der Index (werkzeug/welt/drei.mjs) trägt modell3d.url als glb an den Objektarten (z. B. das Splitterbecken)
 *  – Objekte mit glb (außer Bewuchs) kommen als 3D-Modell statt als Bild – hier ein Bildstock, ein Zelt und ein Feldstein an der Straße
 *  – sie stehen mit der Unterkante auf dem Boden (nichts steckt darin, schwebt nicht), und die Seite zeigt keine Fehler
 * Aufruf: node test/weltglb-ui.test.mjs   (nach node build.mjs und node werkzeug/welt/drei.mjs)
 */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const WURZEL = new URL("../../", import.meta.url).pathname, TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".glb": "model/gltf-binary", ".svg": "image/svg+xml" };
const ix = JSON.parse(readFileSync(join(WURZEL, "echtzeit/welt3d/index.json"), "utf8"));
{ const sb = ix.typen.find((t) => t.id === "hoehle_splitterbecken_01"), mit = ix.typen.filter((t) => t.glb);
  check(sb && sb.glb === "img/objekte3d/handwerk/splitterbecken.glb", `Index: das Splitterbecken trägt sein glb (${sb && sb.glb})`);
  check(mit.length >= 80 && mit.every((t) => existsSync(join(WURZEL, t.glb))), `Index: ${mit.length} Objektarten mit glb, jede Datei vorhanden`); }
const web = createServer((req, res) => { const p = join(WURZEL, decodeURIComponent(new URL(req.url, "http://x").pathname)); if (!p.startsWith(WURZEL) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYP[extname(p)] || "application/octet-stream" }); res.end(readFileSync(p)); }).listen(8944);
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), fehler = [];
try {
  /* an der Straße bei 6546,5 | 6561,5 steht ein Bildstock (wegrand_bildstock, von verdichten.py – kann je Bau wandern; Welt 05.12.) */
  const p = await br.newPage({ viewport: { width: 900, height: 600 } }); p.on("pageerror", (e) => fehler.push(String(e)));
  await p.goto("http://localhost:8944/echtzeit/welt3d.html?x=6546.5&y=6564&schatten=0&pruefen=1");
  const da = await p.waitForFunction(() => (window.EZ_WELTGLB || []).some((g) => /bildstock/.test(g.url)), null, { timeout: 60000 }).then(() => true).catch(() => false);
  const l = await p.evaluate(() => window.EZ_WELTGLB || []);
  check(da, `Bildstock als 3D-Modell geladen (${l.length} glb-Objekte in der Nähe: ${[...new Set(l.map((g) => g.url.split("/").pop()))].slice(0, 6).join(", ")})`);
  const b = l.find((g) => /bildstock/.test(g.url));
  check(b && Math.abs(b.unten - b.boden) < 0.02 && b.oben - b.unten > 0.5, b ? `Bildstock steht auf dem Boden: Unterkante ${b.unten.toFixed(3)}, Boden ${b.boden.toFixed(3)}, Höhe ${(b.oben - b.unten).toFixed(2)}` : "Bildstock fehlt");
  check(l.length > 0 && l.every((g) => Math.abs(g.unten - g.boden) < 0.02), `alle ${l.length} Modelle stehen mit der Unterkante auf dem Boden`);
  check(!l.some((g) => /baum|laub|akazie/.test(g.url)), "Bewuchs (Bäume) bleibt vorerst beim Bild");
  /* Stocken beim Rennen (Leitstelle 02.12.): Lambert wie die übrige Welt (keine eigenen PBR-Shader) und vor dem ersten Auftauchen vorgewärmt (compileAsync) */
  { const pbr = l.filter((g) => g.mats.some((t) => /Standard|Physical/.test(t))), kalt = l.filter((g) => !g.warm);
    check(!pbr.length && l.every((g) => g.mats.length && g.mats.every((t) => /Lambert|Basic/.test(t))), `alle Modelle mit Lambert-/Basic-Material, keins mit PBR (${pbr.map((g) => g.url.split("/").pop()).join(", ") || "keins"})`);
    check(l.length > 0 && !kalt.length, `jedes Modell erst nach dem Vorwärmen (compileAsync) gesetzt (${l.length - kalt.length}/${l.length})`); }
  await p.close();
} catch (e) { check(false, "Ausnahme: " + (e && e.stack || e)); }
finally { await br.close(); web.close(); }
check(!fehler.length, "keine Fehler auf der Seite " + fehler.slice(0, 3).join(" | "));
console.log(f ? `\n#231 Weltobjekte als 3D-Modell: ${f} FEHLER` : "\n#231 Weltobjekte als 3D-Modell: alles in Ordnung"); process.exit(f ? 1 : 0);
