/* Testwelt für den Bodenbaukasten: baut den Boden wie motor.ts gelaende() – alt (Eckfarben × Pinsel) und neu (boden3d). */
import * as THREE from "three";
import { Boden3D, bodenPuffer, type SchichtInfo } from "./boden3d";
import GELAENDE from "./gelaende.json";
import INFO from "../../out/boden_schichten.json";

const FARBE: Record<string, string> = { ".": "#4e7230", ",": "#567a33", v: "#566f34", f: "#3f4f28", m: "#5a4a32", t: "#4a3a2a", s: "#c2ad78", a: "#7f5e36", e: "#8f6b44", k: "#a1978a",
  p: "#968c7e", d: "#7a5638", h: "#5c544a", "~": "#3c7d9a", w: "#3f8296", o: "#2a3a30", F: "#6a655c", " ": "#4a5e2d" };
FARBE.i = FARBE.i || "#c7e5f6"; FARBE.I = FARBE.I || "#8cbbe0"; FARBE.wolke = "#e4ecf3";
for (const A of (GELAENDE as { arten: { zeichen: string; farbe?: string }[] }).arten) if (A.farbe && !FARBE[A.zeichen]) FARBE[A.zeichen] = A.farbe;
/* Beispiel neuer Arten: Steinweg in anderen Farben (Zeichen frei gewählt) */
const NEU = [
  { zeichen: "Q", farbe: "#b39d76", boden3d: { schicht: "kopfstein", rand: "scharf" } },  // Pflaster Sandstein
  { zeichen: "R", farbe: "#9a6a56", boden3d: { schicht: "kopfstein", rand: "scharf" } },  // Pflaster rot
  { zeichen: "D", farbe: "#55575c", boden3d: { schicht: "steinplatten", rand: "scharf" } }, // Steinplatten Basalt
  { zeichen: "K", farbe: "#b8ab8c", boden3d: { schicht: "steinplatten", rand: "scharf" } }, // Steinplatten hell
];
for (const a of NEU) FARBE[a.zeichen] = a.farbe;
const FARBEN = new Map(Object.entries(FARBE).map(([k, v]) => [k, new THREE.Color(v)]));
const farbe = (z: string) => FARBEN.get(z) || FARBEN.get(".")!;
const AUFLAGE = new Set(["k", "p", "e", "a", "d", "Q", "R", "D", "K"]);
const zufall = (x: number, y: number) => { let h = Math.imul(Math.floor(x * 7919), 374761393) + Math.imul(Math.floor(y * 6037), 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ───────── Testkarte 96 × 64 Felder ───────── */
const BREITE = 96, TIEFE = 64;
function art(X: number, Y: number): string {
  const x = X + 0.5, y = Y + 0.5, r = (cx: number, cy: number) => Math.hypot(x - cx, y - cy);
  const pfad = 31 + Math.sin(x / 9) * 5 + Math.sin(x / 3.7) * 1.2;           // Trampelpfad von West nach Ost
  if (r(78, 30) < 5.5) return "S"; if (r(78, 30) < 8) return "g"; if (r(78, 30) < 12 && zufall(X, Y) < 0.3) return "g"; // Berg
  if (x > 36 && x < 52 && y > 8 && y < 22) return x < 44 ? (y < 15 ? "p" : "Q") : (y < 15 ? "R" : "D"); // Dorfplatz, vier Pflaster
  if (x > 42 && x < 46 && y >= 22 && y < 31) return "k";                    // Steinweg vom Platz zum Pfad
  if (x > 52 && x < 55 && y > 10 && y < 13) return "K";
  if (Math.abs(y - pfad) < 1.1 && x < 70) return "e";
  if (x > 4 && x < 22 && y > 4 && y < 18) return "a";                        // Acker
  if (x > 22 && x < 30 && y > 4 && y < 10) return "d";                       // Dielen (Bühne)
  if (r(30, 46) < 4) return ",";
  if (x < 18 && y > 38) return y > 56 ? "f" : r(4, 48) < 9 ? "f" : ".";
  if (x > 22 && x < 40 && y > 40) return y > 56 ? (x < 31 ? "~" : "s") : (r(34, 50) < 5 ? "L" : (y > 52 ? "s" : "y"));
  if (x > 46 && x < 66 && y > 44) return r(56, 56) < 3.5 ? "o" : r(56, 56) < 6 ? "m" : r(56, 56) < 8 ? "t" : "v";
  if (x > 86 && y > 50) return "i";
  return ".";
}
function hoehe(X: number, Y: number): number {
  const r = Math.hypot(X - 78, Y - 30);
  let h = 1.2 * Math.sin(X / 13) * Math.cos(Y / 11) + 0.4 * Math.sin(X / 5 + Y / 7);
  h += 9 * Math.exp(-(r * r) / 60) + (r < 9 ? (9 - r) * 0.9 : 0);           // Berg mit steilem Kegel
  const a = art(Math.min(BREITE - 1, X), Math.min(TIEFE - 1, Y));
  if (a === "~" || a === "o") h -= 0.6;
  return h;
}

/* ───────── Boden wie motor.ts gelaende() ───────── */
function pinsel() { const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d")!; g.fillStyle = "rgb(228,228,228)"; g.fillRect(0, 0, n, n);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { const x = r() * n, y = r() * n, l = 6 + r() * 16, a = r() * Math.PI, v = Math.round(190 + r() * 65);
    g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 2 + r() * 4; g.lineCap = "round";
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const ALT = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.1, 1.1, 1.1) }); ALT.map = pinsel();
const BODEN3D = new Boden3D(Object.keys(FARBE), farbe, (INFO as { schichten: SchichtInfo[] }).schichten, [...(GELAENDE as { arten: never[] }).arten, ...NEU] as never);
const WASSER = new THREE.MeshLambertMaterial({ color: 0x2c6680, transparent: true, opacity: 0.9 });

const PRUEF = BODEN3D.pruefMaterial();
function boden(neu: boolean, kaputt = false, pruef = false): THREE.Group {
  const grp = new THREE.Group(), C = 32;
  const z = (X: number, Y: number) => (X < 0 || Y < 0 || X >= BREITE || Y >= TIEFE ? "." : art(X, Y));
  for (let cy = 0; cy < TIEFE / C; cy++) for (let cx = 0; cx < BREITE / C; cx++) {
    const x0 = cx * C, y0 = cy * C, h = (lx: number, ly: number) => hoehe(lx + x0, ly + y0), zz = (tx: number, ty: number) => z(tx + x0, ty + y0);
    const unter = (q: string) => (AUFLAGE.has(q) ? "." : q);
    const U: number[][] = []; for (let ly = 0; ly <= C; ly++) for (let lx = 0; lx <= C; lx++) { let r = 0, g = 0, b = 0;
      for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const f = farbe(unter(zz(lx + dx, ly + dy))); r += f.r; g += f.g; b += f.b; }
      const j = 1 + (zufall((lx + x0) * 0.7, (ly + y0) * 1.3) - 0.5) * 0.14 + (zufall(Math.floor((lx + x0) / 3), Math.floor((ly + y0) / 3)) - 0.5) * 0.1 + (zufall(Math.floor((lx + x0) / 9), Math.floor((ly + y0) / 9)) - 0.5) * 0.12;
      U[ly * (C + 1) + lx] = neu ? [j, j, j] : [(r / 4) * j, (g / 4) * j, (b / 4) * j]; }
    const pos: number[] = [], col: number[] = [], uv: number[] = [], nor: number[] = [], wpos: number[] = [], P = bodenPuffer();
    for (let ty = 0; ty < C; ty++) for (let tx = 0; tx < C; tx++) {
      const q = zz(tx, ty), scharf = AUFLAGE.has(q) && !neu, fz = farbe(q), jit = 1 + (zufall((tx + x0) * 1.7, (ty + y0) * 0.9) - 0.5) * 0.12;
      const ecken = [[tx, ty], [tx + 1, ty], [tx + 1, ty + 1], [tx, ty + 1]];
      const v = ecken.map(([lx, ly]) => ({ lx, ly, p: [lx + x0, h(lx, ly), ly + y0], c: scharf ? [fz.r * jit, fz.g * jit, fz.b * jit] : U[ly * (C + 1) + lx] }));
      const tri = (tx + ty) % 2 ? [[0, 3, 1], [1, 3, 2]] : [[0, 3, 2], [0, 2, 1]];
      for (const t of tri) for (const i of t) { const e = v[i]; pos.push(...e.p); col.push(...e.c); uv.push(e.p[0] / 7, e.p[2] / 7);
        const n = new THREE.Vector3(h(e.lx - 1, e.ly) - h(e.lx + 1, e.ly), 2, h(e.lx, e.ly - 1) - h(e.lx, e.ly + 1)).normalize(); nor.push(n.x, n.y, n.z); }
      if (neu) BODEN3D.feld(P, (dx, dy) => zz(tx + dx, ty + (kaputt ? -dy : dy)), tx + x0, ty + y0);
      if (q === "~" || q === "o") for (const [ax, ay] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) wpos.push(tx + x0 + ax, -0.25, ty + y0 + ay);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere();
    if (neu) BODEN3D.anhaengen(g, P);
    const m = new THREE.Mesh(g, pruef ? PRUEF.material : neu ? BODEN3D.material : ALT); m.receiveShadow = true; grp.add(m);
    if (wpos.length && !pruef) { const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wpos, 3)); wg.computeVertexNormals(); grp.add(new THREE.Mesh(wg, WASSER)); }
  }
  return grp;
}

/* ───────── Szene wie im Spiel ───────── */
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.appendChild(r.domElement);
r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
const szene = new THREE.Scene(); szene.background = new THREE.Color(0xb9cfe0); szene.fog = new THREE.Fog(0xb9cfe0, 60, 150);
const licht = new THREE.DirectionalLight(0xffdcae, 2.9), himmel = new THREE.HemisphereLight(0xc6dcff, 0x5a4a30, 1.1);
licht.castShadow = true; const s = licht.shadow; s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -60; s.camera.right = s.camera.top = 60; s.camera.far = 200;
szene.add(licht, licht.target, himmel);
/* ein paar Klötze als Maßstab (Haus 4 × 4 m, Fässer) */
const holz = new THREE.MeshLambertMaterial({ color: 0x8a5a36 });
for (const [x, z, b, t, hh] of [[56, 14, 4, 4, 3], [48.5, 24, 0.6, 0.6, 0.9], [37, 23, 0.6, 0.6, 0.9]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(b, hh, t), holz); m.position.set(x, hoehe(Math.floor(x), Math.floor(z)) + hh / 2, z); m.castShadow = true; szene.add(m); }
const kamera = new THREE.PerspectiveCamera(42, 1, 0.5, 600);
const welten = { alt: boden(false), neu: boden(true) }; szene.add(welten.alt, welten.neu);
const pruefSzene = { gut: boden(true, false, true), kaputt: boden(true, true, true) };
/* Prüfbild: von oben, orthografisch, 8 Bildpunkte je Meter; liefert PNG */
window.pruefe = (ecke: number, kaputt: boolean) => {
  const s2 = new THREE.Scene(); s2.add(kaputt ? pruefSzene.kaputt : pruefSzene.gut); PRUEF.ecke.value = ecke;
  const k = new THREE.OrthographicCamera(0, BREITE, 0, -TIEFE, -100, 100); k.position.set(0, 50, 0); k.up.set(0, 0, -1); k.lookAt(0, 0, 0);
  k.position.set(0, 50, 0); k.updateMatrixWorld(); k.updateProjectionMatrix();
  r.setSize(BREITE * 8, TIEFE * 8, false); r.setPixelRatio(1); const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping;
  r.render(s2, k); r.toneMapping = tm; s2.clear(); return r.domElement.toDataURL("image/png");
};
window.karte = () => { const a: string[] = []; for (let y = 0; y < TIEFE; y++) { let z = ""; for (let x = 0; x < BREITE; x++) z += art(x, y); a.push(z); } return { zeilen: a, index: Object.fromEntries([...new Set(a.join(""))].concat(["."]).map((c) => [c, BODEN3D.index(c)])) }; };

declare global { interface Window { bereit: Promise<void>; zeige: (o: Record<string, number | string>) => string; fehler: string[]; pruefe: (e: number, k: boolean) => string; karte: () => { zeilen: string[]; index: Record<string, number> } } }
window.fehler = [];
window.bereit = BODEN3D.laden("./", (new URLSearchParams(location.search).get("g") === "256" ? 256 : 512));
window.zeige = (o) => {
  const w = +(o.w || 1280), hh = +(o.h || 720); r.setSize(w, hh, false); r.setPixelRatio(1); kamera.aspect = w / hh; kamera.updateProjectionMatrix();
  welten.alt.visible = o.modus === "alt"; welten.neu.visible = o.modus !== "alt";
  const zx = +o.x, zz = +o.z, zy = hoehe(Math.floor(zx), Math.floor(zz)), gieren = +(o.gieren ?? 0.6), neigen = +(o.neigen ?? 0.95), ab = +(o.abstand ?? 26);
  const cp = Math.cos(neigen), sp = Math.sin(neigen);
  kamera.position.set(zx + Math.sin(gieren) * cp * ab, zy + sp * ab, zz + Math.cos(gieren) * cp * ab); kamera.lookAt(zx, zy, zz);
  licht.position.set(zx - 30, zy + 55, zz + 22); licht.target.position.set(zx, zy, zz);
  r.render(szene, kamera); return r.domElement.toDataURL("image/jpeg", 0.9);
};
