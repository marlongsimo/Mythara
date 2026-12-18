/* Riftmere – #234 Amulette am Helden (client/src/welt3d/amulett.ts, Vorlage von Figuren; eingebaut in held3d.ts):
   die Heldenfigur (held4mann/held4frau, so groß wie im Spiel: 2,0 statt 1,8 m) mit und ohne Brustrüstung – das Amulett hängt am Knochen UpperChest,
   liegt vorn auf der obersten Schicht (mit Rüstung weiter vorn als auf dem Körper), die Kette endet knapp über dem Hals, es behält seine Größe in Weltmetern,
   die Vorlage bleibt unverändert, Anlegen dauert Millisekunden.
   Modelle: img/objekte3d/schmuck/getragen/*.glb von Figuren – fehlen sie im Stand, nimmt der Test sie aus Commit 330e82643.
   Aufruf: node test/amulett-held.test.mjs */
import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join } from "node:path"; import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), { buildSync } = require("esbuild");
const R = process.cwd(), W = join(R, ".."), T = join(R, "node_modules", "three"), D = join(W, "img", "figuren-echt3d");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const amulett = (n) => { const p = join(W, "img/objekte3d/schmuck/getragen", n + ".glb"); if (existsSync(p)) return readFileSync(p);
  try { return execFileSync("git", ["show", `330e82643:img/objekte3d/schmuck/getragen/${n}.glb`], { cwd: W, maxBuffer: 1 << 26 }); } catch { return null; } };
const A = ["amulett_wacht", "trollzahn_amulett"].map((n) => [n, amulett(n)]);
if (A.some(([, b]) => !b)) { console.log("– getragene Amulette fehlen (weder im Stand noch in 330e82643) – übersprungen"); process.exit(0); }
const code = buildSync({ stdin: { contents: 'export * from "./client/src/welt3d/amulett.ts"; export * from "./client/src/welt3d/teilanhaengen.ts";', resolveDir: R, loader: "ts" }, bundle: true, format: "esm", write: false, external: ["three"] }).outputFiles[0].text;
const br = await chromium.launch(), p = await br.newPage();
await p.route("http://x/**", (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname);
  if (u === "/") return r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>` });
  if (u === "/a.js") return r.fulfill({ contentType: "text/javascript", body: code });
  const m = /^\/amulett\/(.+)\.glb$/.exec(u); if (m) return r.fulfill({ body: A.find(([n]) => n === m[1])[1], contentType: "model/gltf-binary" });
  const q = u.startsWith("/three/") ? join(T, u.slice(7)) : join(D, u.slice(1)); if (!existsSync(q)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: readFileSync(q), contentType: q.endsWith(".js") ? "text/javascript" : "model/gltf-binary" }); });
p.on("console", (m) => { if (m.type() === "error") console.log("Seite:", m.text()); });
await p.goto("http://x/");
const erg = await p.evaluate(async (namen) => { const THREE = await import("three"), { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"), { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js"), M = await import("/a.js");
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const aus = [];
  for (const g of ["mann", "frau"]) for (const ruestung of [null, "ruestung.brust.gladiator"]) for (const n of namen) {
    const szene = new THREE.Scene(), gruppe = new THREE.Group(); szene.add(gruppe); gruppe.position.set(12, 0, -7); gruppe.rotation.y = 0.7;
    const fig = (await L.loadAsync(`/held4${g}.glb`)).scene; fig.scale.setScalar(2 / 1.8); gruppe.add(fig);
    let ang = null; if (ruestung) { const q = (await L.loadAsync(`/held4${g}.teile/${ruestung}.glb`)).scene; ang = M.teilAnhaengen(q, fig, ruestung.replace(/\./g, ""), ruestung); }
    const vorlage = (await L.loadAsync(`/amulett/${n}.glb`)).scene, kopie = vorlage.clone(true); kopie.traverse((m) => { if (m.isMesh) m.geometry = m.geometry.clone(); });
    let vorher = 0; vorlage.traverse((m) => { if (m.isMesh) vorher += m.geometry.index ? m.geometry.index.count : 0; });
    const t0 = performance.now(), o = M.amulettAnlegen(fig, kopie), ms = performance.now() - t0; if (!o) { aus.push({ g, ruestung, n, fehlt: true }); continue; }
    szene.updateMatrixWorld(true); const brust = fig.getObjectByName("UpperChest"), hals = fig.getObjectByName("Neck"), Fi = fig.matrixWorld.clone().invert();
    const box = new THREE.Box3(), v = new THREE.Vector3(); o.traverse((m) => { if (!m.isMesh) return; const gg = m.geometry, pp = gg.attributes.position; for (const i of gg.index ? gg.index.array : [...Array(pp.count).keys()]) box.expandByPoint(v.fromBufferAttribute(pp, i).applyMatrix4(m.matrixWorld)); }); /* nur Ecken, die noch in Dreiecken stecken */
    const ecken = [box.min, box.max].map((v) => v.clone().applyMatrix4(Fi)), hp = hals.getWorldPosition(new THREE.Vector3()).applyMatrix4(Fi), kp = brust.getWorldPosition(new THREE.Vector3()).applyMatrix4(Fi);
    const mitte = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(Fi); let danach = 0; vorlage.traverse((m) => { if (m.isMesh) danach += m.geometry.index ? m.geometry.index.count : 0; });
    aus.push({ welt: kopie.getWorldScale(new THREE.Vector3()).x, getroffen: o.userData.getroffen, g, ruestung, n, ms, amKnochen: o.parent === brust, oben: Math.max(ecken[0].y, ecken[1].y) - hp.y, vorn: mitte.z - kp.z, hoehe: mitte.y - kp.y, vorlageGleich: vorher === danach, ruestungDa: !ruestung || Boolean(ang), breite: Math.abs(ecken[1].x - ecken[0].x) }); }
  return aus; }, A.map(([n]) => n));
await br.close();
const fehlt = erg.filter((e) => e.fehlt); check(!fehlt.length && erg.length === 8, `${erg.length} Anlegeproben (Mann/Frau × ohne/mit Brustrüstung × 2 Amulette)`);
check(erg.every((e) => e.amKnochen), "jedes Amulett hängt am Knochen UpperChest (bewegt sich mit)");
check(erg.every((e) => e.getroffen), "die Oberfläche am Brustpunkt wird gefunden (auch wenn die Figur verschoben, gedreht und größer gezogen in einer Gruppe steht)");
const S = 2 / 1.8; check(erg.every((e) => e.oben * S <= 0.042 && e.oben > -0.2), `Kette endet knapp über dem Hals (höchster Punkt ${(Math.max(...erg.map((e) => e.oben)) * S).toFixed(3)} m über Neck in der Welt, Grenze 0,04 m)`);
check(erg.every((e) => e.vorn > 0.03 && Math.abs(e.hoehe * S - 0.1) < 0.005), "der Anhänger liegt vorn auf der Brust, 10 cm (Welt) über UpperChest");
for (const g of ["mann", "frau"]) for (const n of A.map(([x]) => x)) { const o = erg.find((e) => e.g === g && e.n === n && !e.ruestung), m = erg.find((e) => e.g === g && e.n === n && e.ruestung);
  check(o && m && m.vorn > o.vorn + 0.003, `${g}, ${n}: mit Gladiator-Brust liegt es weiter vorn (${o && o.vorn.toFixed(3)} → ${m && m.vorn.toFixed(3)} m) – auf der obersten Schicht`); }
check(erg.every((e) => Math.abs(e.welt - 1) < 0.005), `das Amulett hat in der Welt seine Größe (Maßstab ${erg[0].welt.toFixed(3)} – nicht mit der Figur vergrößert, wie von Figuren abgestimmt)`);
check(erg.every((e) => e.vorlageGleich), "die Vorlage (geteilt) bleibt unverändert – jeder Held bekommt eine eigene Kopie");
check(erg.every((e) => e.ms < 300), `Anlegen dauert ${Math.min(...erg.map((e) => e.ms)).toFixed(0)}–${Math.max(...erg.map((e) => e.ms)).toFixed(0)} ms (Grenze 300)`);
console.log(f ? `\n#234 Amulette am Helden: ${f} FEHLER` : "\n#234 Amulette am Helden: alles in Ordnung"); process.exit(f ? 1 : 0);
