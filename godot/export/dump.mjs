// Startet die echte 3D-Welt (aus realtime/client/src/welt3d) im Chromium und schreibt die Waldmark nach daten/szene.*
// Aufruf: node dump.mjs <serverordner>   (Ordner mit echtzeit/welt3d.html + welt3d.js, siehe LIESMICH)
import { createRequire } from "node:module"; const { chromium } = createRequire(process.env.PW_DIR || "/opt/node-tools/")("playwright"); import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = process.argv[2], aus = path.resolve(process.argv[3] || "../daten");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.stat(f, (e, s) => { if (e || !s.isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }); }).listen(0);
const port = srv.address().port;
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await b.newPage({ viewport: { width: 800, height: 450 } });
pg.on("console", (m) => { if (/error|fehl/i.test(m.text())) console.log("[browser]", m.text().slice(0, 200)); });
await pg.goto(`http://localhost:${port}/echtzeit/welt3d.html?x=6448&y=6437&schatten=0`);
await pg.waitForFunction(() => window.W3D && window.W3D.st && window.W3D.st.size >= 6 && !document.querySelector("#ez-lade"), null, { timeout: 120000 });
await pg.waitForTimeout(8000); // glb (Bäume, Kessel, Herd) laden nach
await pg.screenshot({ path: path.join(aus, "..", "export", "live.png") });
await pg.addScriptTag({ path: new URL("./szene_dump.js", import.meta.url).pathname });
// alle Chunks der Waldlande: Freigeben abschalten und über die Karte springen, bis alles geladen und gebaut ist
const _cd = path.join(aus, "chunks_dump.json");
const chunks = fs.existsSync(_cd) ? (() => { const j = JSON.parse(fs.readFileSync(_cd, "utf8")); return [...j.wald, ...j.bib]; })() : JSON.parse(fs.readFileSync(path.join(aus, "chunks.json"), "utf8")).map(([x, y]) => x + "_" + y);
await pg.evaluate(() => { window.W3D.freigeben = () => {}; });
const ziele = [...new Set(chunks.map((k) => { const [x, y] = k.split("_").map(Number); return `${Math.round(x / 3) * 3}_${Math.round(y / 3) * 3}`; }))];
for (const z of ziele) {
  const [cx, cy] = z.split("_").map(Number);
  await pg.evaluate(([x, y]) => window.W3D.springen(x * 32 + 16, y * 32 + 16), [cx, cy]);
  await pg.waitForTimeout(2500);
}
await pg.waitForFunction((k) => k.every((c) => window.W3D.st.get(c)?.gebaut) , chunks, { timeout: 240000 }).catch(() => console.log("nicht alle Chunks gebaut"));
await pg.waitForTimeout(15000); // Bäume (glb) nachladen
console.log("Chunks gebaut:", await pg.evaluate((k) => k.filter((c) => window.W3D.st.get(c)?.gebaut).length, chunks), "von", chunks.length);
const r = await pg.evaluate((c) => window.__dump(c), chunks);
fs.mkdirSync(aus, { recursive: true });
fs.writeFileSync(path.join(aus, "szene.bin"), Buffer.from(r.bin, "base64"));
r.json.textures.forEach((t, i) => { fs.writeFileSync(path.join(aus, `tex${i}.png`), Buffer.from(t.png, "base64")); delete t.png; });
fs.writeFileSync(path.join(aus, "szene.json"), JSON.stringify(r.json));
console.log("meshes", r.json.meshes.length, "materials", r.json.materials.length, "textures", r.json.textures.length, "geos", r.json.geos.length, "bin", (r.bin.length * 0.75 / 1e6).toFixed(1) + "MB");
await b.close(); srv.close();
