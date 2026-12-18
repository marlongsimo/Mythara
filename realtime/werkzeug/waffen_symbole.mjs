/* Rucksack-Bilder der vier Nischenwaffen (Etappe 1) aus den Quellmodellen unter fabrik/assets/waffe.*: freigestellt, 256 x 256, lange Waffen schräg.
   Aufruf im Ordner realtime: node werkzeug/waffen_symbole.mjs  (Chromium und three.js aus node_modules; schreibt img/objekte3d/ausruestung/bilder/<id>.png, danach per PIL zu webp) */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFileSync, existsSync, writeFileSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const W = new URL("../../", import.meta.url).pathname, ZIEL = W + "img/objekte3d/ausruestung/bilder/";
const WAFFEN = { mondsichel: "waffe.mondsichel/v001/quelle/mondsichel.glb", wuestenwind: "waffe.wuestenwind/v001/quelle/wuestenwind.glb", arkanum: "waffe.arkanum/v001/quelle/arkanum.glb", eisenwacht_schildbogen: "waffe.eisenwacht_schildbogen/v001/quelle/eisenwacht_schildbogen.glb" };
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary" };
const seite = `<!doctype html><script type="importmap">{"imports":{"three":"/realtime/node_modules/three/build/three.module.js","three/addons/":"/realtime/node_modules/three/examples/jsm/"}}</script>
<body style="margin:0;background:transparent"><canvas id=c width=512 height=512></canvas><script type=module>
import * as THREE from "three"; import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
window.zeige = async (url) => { const r = new THREE.WebGLRenderer({ canvas: document.getElementById("c"), alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setClearColor(0, 0); r.setSize(512, 512);
  const g = await new GLTFLoader().loadAsync(url), s = new THREE.Scene(); s.add(g.scene); s.add(new THREE.HemisphereLight(0xffffff, 0x556070, 2.2)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 3, 4); s.add(d);
  const b = new THREE.Box3().setFromObject(g.scene), z = b.getCenter(new THREE.Vector3()), gr = b.getSize(new THREE.Vector3()); g.scene.position.sub(z);
  const lang = ["x", "y", "z"].sort((a, c) => gr[c] - gr[a])[0]; if (lang === "x") g.scene.rotation.z = Math.PI / 2; if (lang === "z") g.scene.rotation.x = Math.PI / 2; g.scene.rotation.z += -Math.PI / 4; g.scene.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(g.scene), m = Math.max(b2.max.x - b2.min.x, b2.max.y - b2.min.y) * 0.54, k = new THREE.OrthographicCamera(-m, m, m, -m, -50, 50); k.position.set(0, 0, 10);
  r.render(s, k); return true; };</script>`;
const srv = createServer((q, a) => { const p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") { a.setHeader("content-type", "text/html"); return a.end(seite); }
  const f = p.startsWith("/fabrik/") ? join(W, p) : join(W, p); if (!existsSync(f)) { a.statusCode = 404; return a.end(); } a.setHeader("content-type", MIME[extname(f)] || "application/octet-stream"); a.end(readFileSync(f)); }).listen(8790);
const br = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] }), p = await br.newPage({ viewport: { width: 512, height: 512 } });
p.on("pageerror", (e) => console.log("Seitenfehler", e.message)); await p.goto("http://localhost:8790/");
for (const [id, pfad] of Object.entries(WAFFEN)) { await p.evaluate((u) => window.zeige(u), "/fabrik/assets/" + pfad);
  await p.locator("#c").screenshot({ path: ZIEL + id + ".png", omitBackground: true }); console.log("ok", id); }
await br.close(); srv.close();
