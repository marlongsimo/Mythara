// Stil-Bogen: rendert Modelle mit dem Licht des Spiels (motor.ts: Sonne, Himmel, ACES 1,12) in three.js,
// je 512x512 PNG mit durchsichtigem Hintergrund + werte.json (Dreiecke, Texturen, Höhe, Helligkeit, Sättigung).
// Aufruf:  NODE_PATH=$(npm root -g) node fabrik/stil_bogen.mjs <liste.json> <ausordner>
// liste.json: [[gruppe, "figuren-echt3d/x.glb" (unter img/), name, {optionen}?, ausgabe-id?], ...]
// Optionen (für Vorher/Nachher): facetten (0..0.3), saett, hell, farben {material: "#hex"},
//   leuchtNur "regex", restLeuchten, metallAus, kleiner {"regex": faktor}
// Stil-Leitfaden: doku/stil/STILLEITFADEN.md
import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "fs"; import path from "path";
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const [liste, aus] = process.argv.slice(2);
const L = JSON.parse(fs.readFileSync(liste, "utf8"));
fs.mkdirSync(aus, { recursive: true });
const html = `<!doctype html><html><body style="margin:0;background:transparent">
<script type="importmap">{"imports":{"three":"http://lokal/realtime/node_modules/three/build/three.module.js","three/addons/":"http://lokal/realtime/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
const W = 512;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setSize(W, W); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.setClearColor(0, 0);
document.body.appendChild(r.domElement);
const lader = new GLTFLoader(); lader.setMeshoptDecoder(MeshoptDecoder);
window.zeichne = async (url, opt = {}) => {
  const g = await lader.loadAsync(url);
  let saat = 7; const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  g.scene.traverse(n => {
    if (!n.isMesh) return;
    n.material = [].concat(n.material).map(m => m.clone()); if (n.material.length === 1) n.material = n.material[0];
    for (const m of [].concat(n.material)) {
      if (opt.metallAus) { m.metalness = 0; m.metalnessMap = null; m.roughness = 0.9; m.roughnessMap = null; }
      if (opt.saett !== undefined && !(opt.leuchtNur && opt.leuchtNur.test(m.name))) { const h = {}; m.color.getHSL(h); m.color.setHSL(h.h, h.s * opt.saett, h.l * (opt.hell ?? 1)); }
      if (opt.farben && opt.farben[m.name]) m.color.set(opt.farben[m.name]);
      if (opt.leuchtNur && m.emissive) { if (!opt.leuchtNur.test(m.name)) { m.emissive.multiplyScalar(opt.restLeuchten ?? 0); } }
      if (opt.facetten) { m.flatShading = true; m.vertexColors = true; m.roughness = 0.9; m.metalness = 0; }
      m.needsUpdate = true;
    }
    if (opt.facetten) {
      const geo = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone(); const c = geo.attributes.position.count; const f = new Float32Array(c * 3);
      for (let i = 0; i < c; i += 3) { const k = 1 - opt.facetten / 2 + zufall() * opt.facetten, w = 1 + (zufall() - 0.5) * opt.facetten * 0.3; for (let j = 0; j < 3; j++) { f[(i + j) * 3] = k * w; f[(i + j) * 3 + 1] = k; f[(i + j) * 3 + 2] = k / w; } }
      geo.setAttribute("color", new THREE.BufferAttribute(f, 3));
      if (opt.kleiner) { const pos = geo.attributes.position, mats = [].concat(n.material), grs = geo.groups.length ? geo.groups : [{ start: 0, count: pos.count, materialIndex: 0 }]; for (const gr of grs) { const mn = mats[gr.materialIndex].name; const fk = Object.entries(opt.kleiner).find(([r]) => new RegExp(r).test(mn)); if (!fk) continue;
        for (const seite of [-1, 1]) { const ix = []; for (let i = gr.start; i < gr.start + gr.count; i++) if (Math.sign(pos.getX(i) || 1) === seite) ix.push(i); if (!ix.length) continue; const m = new THREE.Vector3(); ix.forEach(i => m.add(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)))); m.divideScalar(ix.length);
          ix.forEach(i => pos.setXYZ(i, m.x + (pos.getX(i) - m.x) * fk[1], m.y + (pos.getY(i) - m.y) * fk[1], m.z + (pos.getZ(i) - m.z) * fk[1])); } } } geo.deleteAttribute("normal"); geo.computeVertexNormals(); n.geometry = geo;
    }
  });
  const s = new THREE.Scene();
  const licht = new THREE.DirectionalLight(0xffdcae, 2.9); licht.position.set(-6, 10, 8);
  s.add(licht, new THREE.HemisphereLight(0xc6dcff, 0x5a4a30, 1.1));
  const o = g.scene; s.add(o);
  let anim = "";
  if (g.animations.length) {
    const c = g.animations.find(a => /^(stand|idle|ruhe|stehen)/i.test(a.name)) || g.animations.find(a => /stand|idle/i.test(a.name)) || null;
    if (c) { const m = new THREE.AnimationMixer(o); m.clipAction(c).play(); m.update(0.3); anim = c.name; }
  }
  o.updateMatrixWorld(true);
  const box = new THREE.Box3();
  let tris = 0, tex = new Set(), mats = new Set(), vfarbe = false, leuchten = false, rau = [], metall = [];
  o.traverse(n => {
    if (!n.isMesh || !n.visible) return;
    const geo = n.geometry; tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    if (geo.attributes.color) vfarbe = true;
    if (n.isSkinnedMesh) { const v = new THREE.Vector3(), cnt = geo.attributes.position.count; for (let i = 0; i < cnt; i++) { n.getVertexPosition(i, v); v.applyMatrix4(n.matrixWorld); if (v.y > -1) box.expandByPoint(v); } }
    else box.expandByObject(n);
    for (const m of [].concat(n.material)) { mats.add(m.uuid); if (m.map) tex.add(m.map.uuid); if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b > 0.05 || m.emissiveMap)) leuchten = true; rau.push(m.roughness ?? 1); metall.push(m.metalness ?? 0); }
  });
  const gr = box.getSize(new THREE.Vector3()), mi = box.getCenter(new THREE.Vector3());
  const k = new THREE.PerspectiveCamera(30, 1, 0.01, 1000);
  const rad = Math.max(gr.y, Math.max(gr.x, gr.z) * 0.9) * 0.62;
  const d = rad / Math.tan(THREE.MathUtils.degToRad(15));
  const rich = new THREE.Vector3(0.55, 0.32, 1).normalize();
  k.position.copy(mi).addScaledVector(rich, d); k.lookAt(mi);
  r.render(s, k);
  const px = new Uint8Array(W * W * 4); const gl = r.getContext(); gl.readPixels(0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let n = 0, sh = 0, sv = 0, ss = 0, hx = 0, hy = 0;
  for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 200) continue; const R = px[i] / 255, G = px[i + 1] / 255, B = px[i + 2] / 255; const mx = Math.max(R, G, B), mn = Math.min(R, G, B); const v = mx, sa = mx ? (mx - mn) / mx : 0; let h = 0; if (mx > mn) { if (mx === R) h = ((G - B) / (mx - mn)) % 6; else if (mx === G) h = (B - R) / (mx - mn) + 2; else h = (R - G) / (mx - mn) + 4; } h *= 60; n++; sv += v; ss += sa; hx += Math.cos(h * Math.PI / 180) * sa; hy += Math.sin(h * Math.PI / 180) * sa; }
  const bild = r.domElement.toDataURL("image/png");
  s.traverse(x => { if (x.geometry) x.geometry.dispose(); });
  const mit = a => a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0;
  return { bild, tris: Math.round(tris), texturen: tex.size, materialien: mats.size, vertexfarben: vfarbe, leuchten, rauheit: +mit(rau).toFixed(2), metall: +mit(metall).toFixed(2),
    hoehe: +gr.y.toFixed(2), breite: +Math.max(gr.x, gr.z).toFixed(2), anim, hell: +(sv / n).toFixed(3), saettigung: +(ss / n).toFixed(3), farbton: Math.round(((Math.atan2(hy, hx) * 180 / Math.PI) + 360) % 360) };
};
window.bereit = true;
</script></body></html>`;
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 600, height: 600 } });
await p.route("http://lokal/**", async (rt) => {
  const u = new URL(rt.request().url()); if (u.pathname === "/") return rt.fulfill({ body: html, contentType: "text/html" });
  const f = path.join(REPO, decodeURIComponent(u.pathname));
  if (!fs.existsSync(f)) return rt.fulfill({ status: 404 });
  const typ = f.endsWith(".js") ? "text/javascript" : f.endsWith(".glb") ? "model/gltf-binary" : "application/octet-stream";
  rt.fulfill({ body: fs.readFileSync(f), contentType: typ });
});
p.on("console", m => { if (m.type() === "error") console.error("KONSOLE", m.text()); });
await p.goto("http://lokal/"); await p.waitForFunction("window.bereit");
const werte = [];
for (const [gruppe, datei, name, opt, idx] of L) {
  try {
    const e = await p.evaluate(([u, o]) => { if (o && o.leuchtNur) o.leuchtNur = new RegExp(o.leuchtNur); return window.zeichne(u, o || {}); }, ["http://lokal/img/" + datei, opt]);
    const id = idx || path.basename(datei, ".glb");
    fs.writeFileSync(path.join(aus, id + ".png"), Buffer.from(e.bild.split(",")[1], "base64")); delete e.bild;
    werte.push({ gruppe, datei, name, id, ...e }); console.log(name, JSON.stringify(e));
  } catch (x) { console.error("FEHLER", datei, x.message); }
}
fs.writeFileSync(path.join(aus, "werte.json"), JSON.stringify(werte, null, 1));
await b.close();
